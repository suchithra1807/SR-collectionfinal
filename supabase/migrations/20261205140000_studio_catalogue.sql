/*
# Studio catalogue: materials and designs with photos (SR FIORA, SR STYLE, SR ZIVELLE)

- studio_materials: a material type for a collection (for example Viscose, Satin, Crepe for SR FIORA).
- studio_designs: a design photo under one material (up to 10 per material, managed by the seller).
- Customers can read active materials and designs only. Sellers manage everything.
- customizations gets catalogue_material_id and catalogue_design_id so a customer's choice is saved
  with their design and order.
Nothing is seeded: the seller uploads the client's photos from the dashboard.
*/

CREATE TABLE IF NOT EXISTS public.studio_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection text NOT NULL CHECK (collection IN ('SR FIORA', 'SR STYLE', 'SR ZIVELLE')),
  name text NOT NULL,
  image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.studio_designs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.studio_materials(id) ON DELETE CASCADE,
  collection text NOT NULL CHECK (collection IN ('SR FIORA', 'SR STYLE', 'SR ZIVELLE')),
  name text NOT NULL,
  image_url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_studio_designs_material ON public.studio_designs (material_id);

ALTER TABLE public.studio_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_designs ENABLE ROW LEVEL SECURITY;

-- Public read of active items
DROP POLICY IF EXISTS "Anyone can view active materials" ON public.studio_materials;
CREATE POLICY "Anyone can view active materials"
ON public.studio_materials FOR SELECT TO anon, authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "Anyone can view active designs" ON public.studio_designs;
CREATE POLICY "Anyone can view active designs"
ON public.studio_designs FOR SELECT TO anon, authenticated
USING (is_active = true);

-- Sellers see and manage everything
DROP POLICY IF EXISTS "Sellers view all materials" ON public.studio_materials;
CREATE POLICY "Sellers view all materials"
ON public.studio_materials FOR SELECT TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Sellers manage materials" ON public.studio_materials;
CREATE POLICY "Sellers manage materials"
ON public.studio_materials FOR ALL TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Sellers view all designs" ON public.studio_designs;
CREATE POLICY "Sellers view all designs"
ON public.studio_designs FOR SELECT TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Sellers manage designs" ON public.studio_designs;
CREATE POLICY "Sellers manage designs"
ON public.studio_designs FOR ALL TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

GRANT SELECT ON public.studio_materials TO anon, authenticated;
GRANT SELECT ON public.studio_designs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.studio_materials TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.studio_designs TO authenticated;

-- Customer choice saved with the customization
ALTER TABLE public.customizations ADD COLUMN IF NOT EXISTS catalogue_material_id uuid REFERENCES public.studio_materials(id) ON DELETE SET NULL;
ALTER TABLE public.customizations ADD COLUMN IF NOT EXISTS catalogue_design_id uuid REFERENCES public.studio_designs(id) ON DELETE SET NULL;
GRANT INSERT (catalogue_material_id, catalogue_design_id) ON public.customizations TO authenticated;

-- Photo storage
INSERT INTO storage.buckets (id, name, public)
VALUES ('studio-catalogue', 'studio-catalogue', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can view catalogue photos" ON storage.objects;
CREATE POLICY "Anyone can view catalogue photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'studio-catalogue');

DROP POLICY IF EXISTS "Sellers upload catalogue photos" ON storage.objects;
CREATE POLICY "Sellers upload catalogue photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'studio-catalogue' AND public.is_seller());

DROP POLICY IF EXISTS "Sellers delete catalogue photos" ON storage.objects;
CREATE POLICY "Sellers delete catalogue photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'studio-catalogue' AND public.is_seller());
