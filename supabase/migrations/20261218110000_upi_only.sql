/*
# UPI only: cash on delivery is removed

- place_order accepts only UPI. Any other payment method is refused on the server, so the checkout
  cannot be bypassed.
- New orders are marked awaiting_verification (UPI). Existing cash-on-delivery orders keep their
  status and can still be handled from the seller's Orders screen.
- Pricing, stock and order lines are unchanged.
*/

CREATE OR REPLACE FUNCTION public.place_order(
  p_order_number text,
  p_address jsonb,
  p_method text,
  p_reference text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  it jsonb;
  prod public.products%ROWTYPE;
  bd jsonb;
  v_qty integer;
  v_size text;
  v_color text;
  v_lining boolean;
  v_unit integer;
  v_remaining integer;
  v_take integer;
  v_row record;
  v_total integer := 0;
  v_order_id uuid;
  v_custom uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to place an order.';
  END IF;
  IF p_method IS DISTINCT FROM 'upi' THEN
    RAISE EXCEPTION 'Only UPI payment is accepted.';
  END IF;
  IF p_method = 'upi' AND length(coalesce(p_reference, '')) < 6 THEN
    RAISE EXCEPTION 'Enter the UPI transaction ID.';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your bag is empty.';
  END IF;

  -- Pass 1: price every line from the database, check and reserve stock.
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := greatest(1, coalesce((it->>'quantity')::integer, 1));
    v_size := coalesce(it->>'size', '');
    v_color := coalesce(it->>'color', '');
    v_lining := coalesce((it->>'lining')::boolean, false);

    SELECT * INTO prod FROM public.products
      WHERE id = (it->>'product_id')::uuid AND is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A piece in your bag is no longer available. Please update your bag.';
    END IF;

    bd := public.price_breakdown(prod.id, v_size, v_lining);
    IF bd IS NULL THEN
      -- Pieces without a fabric keep their own price, with no lining.
      IF v_lining THEN
        RAISE EXCEPTION '% is not available with lining.', prod.name;
      END IF;
      v_unit := prod.price;
    ELSE
      v_unit := (bd->>'total')::integer;
    END IF;
    v_total := v_total + v_unit * v_qty;

    IF EXISTS (SELECT 1 FROM public.product_stock WHERE product_id = prod.id) THEN
      v_remaining := v_qty;
      FOR v_row IN
        SELECT color, quantity FROM public.product_stock
        WHERE product_id = prod.id
          AND size = v_size
          AND (v_color = '' OR color = v_color)
          AND quantity > 0
        ORDER BY color
        FOR UPDATE
      LOOP
        EXIT WHEN v_remaining <= 0;
        v_take := least(v_row.quantity, v_remaining);
        UPDATE public.product_stock
           SET quantity = quantity - v_take
         WHERE product_id = prod.id AND size = v_size AND color = v_row.color;
        v_remaining := v_remaining - v_take;
      END LOOP;

      IF v_remaining > 0 THEN
        RAISE EXCEPTION 'Sorry, % (size %) is out of stock. Please update your bag.', prod.name, v_size;
      END IF;
    END IF;
  END LOOP;

  INSERT INTO public.orders (user_id, order_number, status, total, shipping_address,
                             payment_method, payment_status, payment_reference)
  VALUES (
    uid,
    p_order_number,
    'pending',
    v_total,
    coalesce(p_address, '{}'::jsonb),
    p_method,
    'awaiting_verification',
    CASE WHEN p_method = 'upi' THEN p_reference ELSE NULL END
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: order lines with the full breakdown.
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO prod FROM public.products WHERE id = (it->>'product_id')::uuid;
    v_lining := coalesce((it->>'lining')::boolean, false);
    v_size := coalesce(it->>'size', '');
    bd := public.price_breakdown(prod.id, v_size, v_lining);

    v_custom := NULL;
    IF it->>'customization_id' IS NOT NULL THEN
      SELECT id INTO v_custom FROM public.customizations
        WHERE id = (it->>'customization_id')::uuid AND user_id = uid;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, product_name, product_collection,
                                    unit_price, quantity, size, color, customization_id,
                                    customization_summary, lining, lining_charge,
                                    category, fabric, metres, fabric_cost, stitching, additional)
    VALUES (
      v_order_id,
      prod.id,
      prod.name,
      prod.collection,
      CASE WHEN bd IS NULL THEN prod.price ELSE (bd->>'total')::integer END,
      greatest(1, coalesce((it->>'quantity')::integer, 1)),
      v_size,
      nullif(it->>'color', ''),
      v_custom,
      CASE
        WHEN v_lining AND nullif(it->>'customization_summary', '') IS NOT NULL
          THEN 'With lining · ' || left(it->>'customization_summary', 980)
        WHEN v_lining THEN 'With lining'
        ELSE left(it->>'customization_summary', 1000)
      END,
      v_lining,
      CASE WHEN bd IS NULL THEN 0 ELSE coalesce((bd->>'lining')::integer, 0) END,
      bd->>'category',
      bd->>'fabric',
      (bd->>'metres')::integer,
      (bd->>'fabric_cost')::integer,
      (bd->>'stitching')::integer,
      (bd->>'additional')::integer
    );
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'total', v_total);
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) TO authenticated;
