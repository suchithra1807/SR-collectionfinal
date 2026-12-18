/*
# SR FIORA products

- fiora_designs: a design within a fabric type (viscose, satin, crepe).
- fiora_products: one photograph per product, belonging to a design. Shown to customers as it is.

Customers read active rows only. Sellers manage everything (is_seller()).
Photographs go to the existing public 'studio-catalogue' storage bucket.

Seeded: viscose designs 01 to 03 (four products each), and satin and crepe design 01 (one product
each). The seed images are the site's own files in public/assets/fiora/products.

The earlier mannequin version of this table (fiora_designs with mannequin_url) is dropped first.
It only ever held seed rows, so nothing a seller entered is lost.
*/

DROP TABLE IF EXISTS public.fiora_products;
DROP TABLE IF EXISTS public.fiora_designs CASCADE;

CREATE TABLE public.fiora_designs (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  material text NOT NULL CHECK (material IN ('viscose', 'satin', 'crepe')),
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.fiora_products (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  design_id text NOT NULL REFERENCES public.fiora_designs (id) ON DELETE CASCADE,
  name text NOT NULL,
  image_url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fiora_designs_material ON public.fiora_designs (material, sort_order);
CREATE INDEX idx_fiora_products_design ON public.fiora_products (design_id, sort_order);

ALTER TABLE public.fiora_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fiora_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active fiora designs"
ON public.fiora_designs FOR SELECT TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Sellers view all fiora designs"
ON public.fiora_designs FOR SELECT TO authenticated
USING (public.is_seller());

CREATE POLICY "Sellers manage fiora designs"
ON public.fiora_designs FOR ALL TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

CREATE POLICY "Anyone can view active fiora products"
ON public.fiora_products FOR SELECT TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Sellers view all fiora products"
ON public.fiora_products FOR SELECT TO authenticated
USING (public.is_seller());

CREATE POLICY "Sellers manage fiora products"
ON public.fiora_products FOR ALL TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

GRANT SELECT ON public.fiora_designs, public.fiora_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.fiora_designs, public.fiora_products TO authenticated;

-- Seed data (runs once; re-running does nothing)
INSERT INTO public.fiora_designs (id, material, name, sort_order) VALUES
  ('viscose-d01', 'viscose', 'Design 01', 1),
  ('viscose-d02', 'viscose', 'Design 02', 2),
  ('viscose-d03', 'viscose', 'Design 03', 3),
  ('satin-d01', 'satin', 'Design 01', 1),
  ('crepe-d01', 'crepe', 'Design 01', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.fiora_products (id, design_id, name, image_url, sort_order) VALUES
  ('viscose-d01-p01', 'viscose-d01', 'Christmas Village Frock', '/assets/fiora/products/viscose-d01-p01.jpg', 1),
  ('viscose-d01-p02', 'viscose-d01', 'Navy Astral Frock', '/assets/fiora/products/viscose-d01-p02.jpg', 2),
  ('viscose-d01-p03', 'viscose-d01', 'Pastel Tree-Print Frock', '/assets/fiora/products/viscose-d01-p03.jpg', 3),
  ('viscose-d01-p04', 'viscose-d01', 'Teal Starry Swirl Frock', '/assets/fiora/products/viscose-d01-p04.jpg', 4),
  ('viscose-d02-p01', 'viscose-d02', 'Navy Starry Collar Frock', '/assets/fiora/products/viscose-d02-p01.jpg', 1),
  ('viscose-d02-p02', 'viscose-d02', 'Pastel Tree-Print Collar Frock', '/assets/fiora/products/viscose-d02-p02.jpg', 2),
  ('viscose-d02-p03', 'viscose-d02', 'Christmas Village Collar Frock', '/assets/fiora/products/viscose-d02-p03.jpg', 3),
  ('viscose-d02-p04', 'viscose-d02', 'Green Waves Collar Frock', '/assets/fiora/products/viscose-d02-p04.jpg', 4),
  ('viscose-d03-p01', 'viscose-d03', 'Green Waves Babydoll Frock', '/assets/fiora/products/viscose-d03-p01.jpg', 1),
  ('viscose-d03-p02', 'viscose-d03', 'Pastel Tree-Print Babydoll Frock', '/assets/fiora/products/viscose-d03-p02.jpg', 2),
  ('viscose-d03-p03', 'viscose-d03', 'Christmas Village Babydoll Frock', '/assets/fiora/products/viscose-d03-p03.jpg', 3),
  ('viscose-d03-p04', 'viscose-d03', 'Navy Starry Babydoll Frock', '/assets/fiora/products/viscose-d03-p04.jpg', 4),
  ('satin-d01-p01', 'satin-d01', 'Square Neck Bow Tie Frock', '/assets/fiora/products/satin-d01-p01.jpg', 1),
  ('crepe-d01-p01', 'crepe-d01', 'Crepe Frock', '/assets/fiora/products/crepe-d01-p01.jpg', 1)
ON CONFLICT (id) DO NOTHING;
