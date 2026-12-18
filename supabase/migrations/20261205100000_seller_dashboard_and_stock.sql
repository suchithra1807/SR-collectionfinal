/*
# Seller dashboard: sellers, per-size stock

1. New tables
- `sellers`: auth users allowed into the private seller dashboard. Rows are added by you
  (SQL editor / service role) — customers can never insert themselves.
- `product_stock`: quantity on hand for each product and size.

2. Security
- `is_seller()` checks the signed-in user against `sellers`. Only sellers can read or change stock.
- Customers have no access to `sellers` or `product_stock`, so stock is not exposed on the storefront.
- Sellers can read all products (including inactive ones) so they can manage stock for them.
*/

CREATE TABLE IF NOT EXISTS public.sellers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_stock (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size text NOT NULL,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  PRIMARY KEY (product_id, size)
);

ALTER TABLE public.sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_stock ENABLE ROW LEVEL SECURITY;

-- Role check used by policies and by the dashboard.
CREATE OR REPLACE FUNCTION public.is_seller()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.sellers WHERE user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.is_seller() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_seller() TO authenticated, service_role;

-- A seller can see their own seller row only (used to confirm access).
DROP POLICY IF EXISTS "Sellers can view own seller row" ON public.sellers;
CREATE POLICY "Sellers can view own seller row"
ON public.sellers FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Sellers can see every product, including inactive ones.
DROP POLICY IF EXISTS "Sellers can view all products" ON public.products;
CREATE POLICY "Sellers can view all products"
ON public.products FOR SELECT
TO authenticated
USING (public.is_seller());

-- Stock: sellers only.
DROP POLICY IF EXISTS "Sellers can view stock" ON public.product_stock;
CREATE POLICY "Sellers can view stock"
ON public.product_stock FOR SELECT
TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Sellers can add stock" ON public.product_stock;
CREATE POLICY "Sellers can add stock"
ON public.product_stock FOR INSERT
TO authenticated
WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Sellers can update stock" ON public.product_stock;
CREATE POLICY "Sellers can update stock"
ON public.product_stock FOR UPDATE
TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Sellers can remove stock rows" ON public.product_stock;
CREATE POLICY "Sellers can remove stock rows"
ON public.product_stock FOR DELETE
TO authenticated
USING (public.is_seller());

-- Record who changed the stock last.
CREATE OR REPLACE FUNCTION public.touch_product_stock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS product_stock_touch ON public.product_stock;
CREATE TRIGGER product_stock_touch
BEFORE INSERT OR UPDATE ON public.product_stock
FOR EACH ROW EXECUTE FUNCTION public.touch_product_stock();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_stock TO authenticated;
GRANT SELECT ON public.sellers TO authenticated;

/*
To make someone a seller, run this in the SQL editor after they have signed up
(replace the email):

INSERT INTO public.sellers (user_id, display_name)
SELECT id, 'SR Seller' FROM auth.users WHERE email = 'seller@example.com'
ON CONFLICT (user_id) DO NOTHING;
*/
