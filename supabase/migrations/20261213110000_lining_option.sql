/*
# Lining option for SR FIORA, SR ZIVELLE and SR STYLE

- Each piece in these collections is ordered with or without lining. With lining adds a charge.
- The charge is business_settings.lining_charge (rupees per piece, 0 until the owner sets it).
  Change it in the seller dashboard settings, or with:
    update public.business_settings set value = 250 where key = 'lining_charge';
- cart_items.lining: the same piece can be in the bag once with and once without lining.
- order_items.lining / lining_charge: saved with the order, so the total and production match.
- place_order prices the lining on the server, so the browser cannot change the charge.
- lining_charge() is readable by customers so the site can show the amount.
- Lining is not offered for SR AVELLE (customised) or Mother & Daughter.
*/

ALTER TABLE public.cart_items ADD COLUMN IF NOT EXISTS lining boolean NOT NULL DEFAULT false;

-- The cart allows one line per piece, size and customization. Add lining to that rule.
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
           WHERE conrelid = 'public.cart_items'::regclass AND contype = 'u' LOOP
    EXECUTE format('ALTER TABLE public.cart_items DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_line_unique
  UNIQUE (user_id, product_id, size, customization_id, lining);

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS lining boolean NOT NULL DEFAULT false;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS lining_charge integer NOT NULL DEFAULT 0;

INSERT INTO public.business_settings (key, value, label) VALUES
  ('lining_charge', 0, 'Lining charge per piece with lining (₹) — SR FIORA, SR ZIVELLE, SR STYLE')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.lining_charge()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((SELECT value FROM public.business_settings WHERE key = 'lining_charge'), 0)::integer;
$$;
GRANT EXECUTE ON FUNCTION public.lining_charge() TO anon, authenticated;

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
  v_qty integer;
  v_size text;
  v_color text;
  v_lining boolean;
  v_line_charge integer;
  v_charge integer := public.lining_charge();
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
  IF p_method NOT IN ('cod', 'upi') THEN
    RAISE EXCEPTION 'Unknown payment method.';
  END IF;
  IF p_method = 'upi' AND length(coalesce(p_reference, '')) < 6 THEN
    RAISE EXCEPTION 'Enter the UPI transaction ID.';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your bag is empty.';
  END IF;

  -- Pass 1: check and reserve stock, and price the order from the database.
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

    IF v_lining AND prod.collection NOT IN ('SR FIORA', 'SR ZIVELLE', 'SR STYLE') THEN
      RAISE EXCEPTION '% is not available with lining.', prod.name;
    END IF;

    v_line_charge := CASE WHEN v_lining THEN v_charge ELSE 0 END;
    v_total := v_total + (prod.price + v_line_charge) * v_qty;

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
    CASE WHEN p_method = 'cod' THEN 'cod_due' ELSE 'awaiting_verification' END,
    CASE WHEN p_method = 'upi' THEN p_reference ELSE NULL END
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: order lines, with names and prices from the database.
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO prod FROM public.products WHERE id = (it->>'product_id')::uuid;
    v_lining := coalesce((it->>'lining')::boolean, false);

    v_custom := NULL;
    IF it->>'customization_id' IS NOT NULL THEN
      SELECT id INTO v_custom FROM public.customizations
        WHERE id = (it->>'customization_id')::uuid AND user_id = uid;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, product_name, product_collection,
                                    unit_price, quantity, size, color, customization_id,
                                    customization_summary, lining, lining_charge)
    VALUES (
      v_order_id,
      prod.id,
      prod.name,
      prod.collection,
      prod.price,
      greatest(1, coalesce((it->>'quantity')::integer, 1)),
      it->>'size',
      nullif(it->>'color', ''),
      v_custom,
      CASE
        WHEN v_lining AND nullif(it->>'customization_summary', '') IS NOT NULL
          THEN 'With lining · ' || left(it->>'customization_summary', 980)
        WHEN v_lining THEN 'With lining'
        ELSE left(it->>'customization_summary', 1000)
      END,
      v_lining,
      CASE WHEN v_lining THEN v_charge ELSE 0 END
    );
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'total', v_total);
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) TO authenticated;
