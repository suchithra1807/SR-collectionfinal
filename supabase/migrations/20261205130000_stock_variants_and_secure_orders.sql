/*
# Stock by size and colour, secure order placement, product images

Safe, additive changes only. No existing rows are deleted or reset.

1. product_stock gets a `color` column. '' means "no colour". Primary key becomes
   (product_id, size, color). Existing stock rows keep their quantities.
2. order_items gets `color` and `customization_summary` (checkout already writes the summary).
3. A product counts as "tracked" once it has any stock row. Untracked products stay orderable
   exactly as before, so the storefront keeps working until you enter stock.
4. place_order(): validates stock, reduces it and creates the order in ONE transaction, using row
   locks, so two customers cannot buy the last piece. Prices are read from the database, not the
   browser. If anything fails, nothing is saved.
5. Cancelling an order puts its stock back.
6. product_size_availability(): tells the storefront which sizes are sold out. It reveals only
   sizes and counts, never seller data.
7. Sellers can delete products and upload product images to a public storage bucket.
*/

-- 1. Colour-level stock
ALTER TABLE public.product_stock ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '';
ALTER TABLE public.product_stock DROP CONSTRAINT IF EXISTS product_stock_pkey;
ALTER TABLE public.product_stock ADD CONSTRAINT product_stock_pkey PRIMARY KEY (product_id, size, color);

-- 2. Order line details
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS color text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS customization_summary text;

-- 3. Place an order atomically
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

    SELECT * INTO prod FROM public.products
      WHERE id = (it->>'product_id')::uuid AND is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A piece in your bag is no longer available. Please update your bag.';
    END IF;

    v_total := v_total + prod.price * v_qty;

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

    v_custom := NULL;
    IF it->>'customization_id' IS NOT NULL THEN
      SELECT id INTO v_custom FROM public.customizations
        WHERE id = (it->>'customization_id')::uuid AND user_id = uid;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, product_name, product_collection,
                                    unit_price, quantity, size, color, customization_id,
                                    customization_summary)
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
      left(it->>'customization_summary', 1000)
    );
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'total', v_total);
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, jsonb, text, text, jsonb) TO authenticated;

-- 4. Restore stock when an order is cancelled
CREATE OR REPLACE FUNCTION public.restore_stock_on_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  it record;
BEGIN
  IF new.status = 'cancelled' AND old.status IS DISTINCT FROM 'cancelled' THEN
    FOR it IN
      SELECT product_id, size, color, quantity FROM public.order_items
      WHERE order_id = new.id AND product_id IS NOT NULL AND size IS NOT NULL
    LOOP
      IF EXISTS (SELECT 1 FROM public.product_stock WHERE product_id = it.product_id) THEN
        UPDATE public.product_stock ps
           SET quantity = ps.quantity + it.quantity
         WHERE ps.product_id = it.product_id
           AND ps.size = it.size
           AND ps.color = (
             SELECT s.color FROM public.product_stock s
              WHERE s.product_id = it.product_id AND s.size = it.size
              ORDER BY (s.color = coalesce(it.color, '')) DESC, s.color
              LIMIT 1
           );
        IF NOT FOUND THEN
          INSERT INTO public.product_stock (product_id, size, color, quantity)
          VALUES (it.product_id, it.size, '', it.quantity);
        END IF;
      END IF;
    END LOOP;
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS orders_restore_stock ON public.orders;
CREATE TRIGGER orders_restore_stock
AFTER UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_cancel();

-- 5. Storefront availability (sizes only, no seller data)
CREATE OR REPLACE FUNCTION public.product_size_availability(p_product_id uuid)
RETURNS TABLE (size text, quantity integer, tracked boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sz.size,
         coalesce((SELECT sum(ps.quantity) FROM public.product_stock ps
                    WHERE ps.product_id = p_product_id AND ps.size = sz.size), 0)::integer,
         EXISTS (SELECT 1 FROM public.product_stock ps WHERE ps.product_id = p_product_id)
    FROM public.products p, unnest(p.sizes) AS sz(size)
   WHERE p.id = p_product_id AND p.is_active = true;
$$;

REVOKE ALL ON FUNCTION public.product_size_availability(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.product_size_availability(uuid) TO anon, authenticated;

-- 6. Sellers can delete products (order history keeps its name and price copies)
DROP POLICY IF EXISTS "Sellers can delete products" ON public.products;
CREATE POLICY "Sellers can delete products"
ON public.products FOR DELETE TO authenticated
USING (public.is_seller());
GRANT DELETE ON public.products TO authenticated;

-- 7. Product images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Sellers upload product images" ON storage.objects;
CREATE POLICY "Sellers upload product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-images' AND public.is_seller());

DROP POLICY IF EXISTS "Sellers update product images" ON storage.objects;
CREATE POLICY "Sellers update product images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'product-images' AND public.is_seller())
WITH CHECK (bucket_id = 'product-images' AND public.is_seller());

DROP POLICY IF EXISTS "Sellers delete product images" ON storage.objects;
CREATE POLICY "Sellers delete product images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'product-images' AND public.is_seller());

-- 8. Close the direct path: orders can only be created through place_order(), which checks stock.
REVOKE INSERT ON public.orders FROM authenticated;
REVOKE INSERT ON public.order_items FROM authenticated;
