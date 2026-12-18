/*
# Pricing engine (from the handwritten pricing chart)

Price = fabric cost + stitching + additional charges + lining (SR AVELLE only)
  fabric cost = rate per metre x metres for the size
  additional  = extra charge + fixed charge (₹350)

Chart values:
  Rates per metre: crepe 300, viscose 300, satin 350
  Stitching: 120 for every category
  Extra charge: frock (SR FIORA) 900, top (SR STYLE) 600, coord (SR AVELLE) 600, kurti (SR ZIVELLE) 600
  Fixed charge: 350 for every category
  Lining: 200, SR AVELLE coords only
  Metres: frock 3 (all fabrics), top 2, coord 3, kurti crepe 3, kurti viscose 3, kurti satin 2
  Metres are set per size (XS to XXXL) and can be changed by the seller.

Also:
- products.fabric: the fabric a product is made in. Products without a fabric keep their own price.
- SR AVELLE products are switched off until the owner activates them.
- Orders store the full breakdown of each line.
- Lining is no longer offered for SR FIORA, SR ZIVELLE or SR STYLE.
*/

-- ---------- tables ----------

CREATE TABLE IF NOT EXISTS public.fabric_rates (
  fabric text PRIMARY KEY CHECK (fabric IN ('crepe', 'viscose', 'satin')),
  rate_per_metre integer NOT NULL CHECK (rate_per_metre >= 0)
);

CREATE TABLE IF NOT EXISTS public.category_pricing (
  category text PRIMARY KEY CHECK (category IN ('frock', 'top', 'coord', 'kurti')),
  collection text NOT NULL UNIQUE CHECK (collection IN ('SR FIORA', 'SR STYLE', 'SR AVELLE', 'SR ZIVELLE')),
  stitching integer NOT NULL CHECK (stitching >= 0),
  extra_charge integer NOT NULL CHECK (extra_charge >= 0),
  fixed_charge integer NOT NULL CHECK (fixed_charge >= 0),
  lining_charge integer NOT NULL DEFAULT 0 CHECK (lining_charge >= 0),
  lining_allowed boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.fabric_metres (
  category text NOT NULL REFERENCES public.category_pricing (category) ON DELETE CASCADE,
  fabric text NOT NULL REFERENCES public.fabric_rates (fabric) ON DELETE CASCADE,
  size text NOT NULL CHECK (size IN ('XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL')),
  metres integer NOT NULL CHECK (metres > 0),
  PRIMARY KEY (category, fabric, size)
);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS fabric text
  CHECK (fabric IN ('crepe', 'viscose', 'satin'));

ALTER TABLE public.fabric_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fabric_metres ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read fabric rates" ON public.fabric_rates;
CREATE POLICY "Anyone can read fabric rates" ON public.fabric_rates FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Sellers manage fabric rates" ON public.fabric_rates;
CREATE POLICY "Sellers manage fabric rates" ON public.fabric_rates FOR ALL TO authenticated USING (public.is_seller()) WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Anyone can read category pricing" ON public.category_pricing;
CREATE POLICY "Anyone can read category pricing" ON public.category_pricing FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Sellers manage category pricing" ON public.category_pricing;
CREATE POLICY "Sellers manage category pricing" ON public.category_pricing FOR ALL TO authenticated USING (public.is_seller()) WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Anyone can read fabric metres" ON public.fabric_metres;
CREATE POLICY "Anyone can read fabric metres" ON public.fabric_metres FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Sellers manage fabric metres" ON public.fabric_metres;
CREATE POLICY "Sellers manage fabric metres" ON public.fabric_metres FOR ALL TO authenticated USING (public.is_seller()) WITH CHECK (public.is_seller());

GRANT SELECT ON public.fabric_rates, public.category_pricing, public.fabric_metres TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.fabric_rates, public.category_pricing, public.fabric_metres TO authenticated;

-- ---------- chart values (idempotent) ----------

INSERT INTO public.fabric_rates (fabric, rate_per_metre) VALUES
  ('crepe', 300), ('viscose', 300), ('satin', 350)
ON CONFLICT (fabric) DO NOTHING;

INSERT INTO public.category_pricing (category, collection, stitching, extra_charge, fixed_charge, lining_charge, lining_allowed) VALUES
  ('frock', 'SR FIORA', 120, 900, 350, 0, false),
  ('top', 'SR STYLE', 120, 600, 350, 0, false),
  ('coord', 'SR AVELLE', 120, 600, 350, 200, true),
  ('kurti', 'SR ZIVELLE', 120, 600, 350, 0, false)
ON CONFLICT (category) DO NOTHING;

INSERT INTO public.fabric_metres (category, fabric, size, metres)
SELECT c.category, f.fabric, s.size,
  CASE
    WHEN c.category = 'frock' THEN 3
    WHEN c.category = 'top' THEN 2
    WHEN c.category = 'coord' THEN 3
    WHEN c.category = 'kurti' AND f.fabric = 'satin' THEN 2
    WHEN c.category = 'kurti' THEN 3
  END
FROM public.category_pricing c
CROSS JOIN public.fabric_rates f
CROSS JOIN (VALUES ('XS'), ('S'), ('M'), ('L'), ('XL'), ('XXL'), ('XXXL')) AS s(size)
ON CONFLICT (category, fabric, size) DO NOTHING;

-- ---------- price of one piece ----------

CREATE OR REPLACE FUNCTION public.price_breakdown(p_product_id uuid, p_size text, p_lining boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prod public.products%ROWTYPE;
  cp public.category_pricing%ROWTYPE;
  v_metres integer;
  v_rate integer;
  v_lining integer := 0;
  v_fabric_cost integer;
  v_additional integer;
  v_total integer;
BEGIN
  SELECT * INTO prod FROM public.products WHERE id = p_product_id;
  IF NOT FOUND OR prod.fabric IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO cp FROM public.category_pricing WHERE collection = prod.collection;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT metres INTO v_metres FROM public.fabric_metres
   WHERE category = cp.category AND fabric = prod.fabric AND size = p_size;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Size % is not priced for this piece.', p_size;
  END IF;

  SELECT rate_per_metre INTO v_rate FROM public.fabric_rates WHERE fabric = prod.fabric;

  IF p_lining THEN
    IF NOT cp.lining_allowed THEN
      RAISE EXCEPTION '% is not available with lining.', prod.name;
    END IF;
    v_lining := cp.lining_charge;
  END IF;

  v_fabric_cost := v_rate * v_metres;
  v_additional := cp.extra_charge + cp.fixed_charge;
  v_total := v_fabric_cost + cp.stitching + v_additional + v_lining;

  RETURN jsonb_build_object(
    'category', cp.category,
    'fabric', prod.fabric,
    'size', p_size,
    'metres', v_metres,
    'rate', v_rate,
    'fabric_cost', v_fabric_cost,
    'stitching', cp.stitching,
    'additional', v_additional,
    'lining', v_lining,
    'total', v_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.price_breakdown(uuid, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.price_breakdown(uuid, text, boolean) TO anon, authenticated;

-- ---------- product price range from the chart (lowest to highest size) ----------

CREATE OR REPLACE FUNCTION public.refresh_product_prices()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p record;
  v_lo integer;
  v_hi integer;
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_seller() THEN
    RAISE EXCEPTION 'Only the seller can update prices.';
  END IF;

  FOR p IN SELECT id FROM public.products WHERE fabric IS NOT NULL AND collection IN (SELECT collection FROM public.category_pricing) LOOP
    SELECT min((public.price_breakdown(p.id, fm.size, false)->>'total')::integer),
           max((public.price_breakdown(p.id, fm.size, false)->>'total')::integer)
      INTO v_lo, v_hi
      FROM public.fabric_metres fm
      JOIN public.category_pricing cp ON cp.category = fm.category
      JOIN public.products pr ON pr.id = p.id
     WHERE cp.collection = pr.collection AND fm.fabric = pr.fabric;

    UPDATE public.products
       SET price = v_lo,
           price_max = CASE WHEN v_hi > v_lo THEN v_hi ELSE NULL END
     WHERE id = p.id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_product_prices() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refresh_product_prices() TO authenticated;

-- ---------- orders keep the breakdown ----------

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS fabric text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS metres integer;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS fabric_cost integer;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS stitching integer;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS additional integer;

-- ---------- place_order uses the same price as the site ----------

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
  IF p_method NOT IN ('cod', 'upi') THEN
    RAISE EXCEPTION 'Unknown payment method.';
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
    CASE WHEN p_method = 'cod' THEN 'cod_due' ELSE 'awaiting_verification' END,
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

-- ---------- product data ----------

-- Each design-display product takes the fabric of its design.
UPDATE public.products p
   SET fabric = d.material
  FROM public.fiora_products fp
  JOIN public.fiora_designs d ON d.id = fp.design_id
 WHERE fp.product_id = p.id AND p.fabric IS NULL;

-- SR ZIVELLE and SR STYLE pieces are for sale now that the chart gives their prices.
UPDATE public.products SET is_active = true
 WHERE collection IN ('SR ZIVELLE', 'SR STYLE') AND fabric IS NOT NULL;

-- SR AVELLE stays unavailable until the owner activates it.
UPDATE public.products SET is_active = false WHERE collection = 'SR AVELLE';

-- Set the chart prices on every priced product.
SELECT public.refresh_product_prices();
