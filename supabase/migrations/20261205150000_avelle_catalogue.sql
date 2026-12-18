/*
# SR AVELLE fabrics in the studio catalogue

1. Allows 'SR AVELLE' in studio_materials and studio_designs.
2. Adds the "40s Cotton" fabric with its 20 design photos (served from /assets/catalogue/avelle/).
   Runs once: it does nothing if the fabric already exists. Sellers can still hide, rename
   (by re-adding) or delete these entries from the Designs tab.
*/

ALTER TABLE public.studio_materials DROP CONSTRAINT IF EXISTS studio_materials_collection_check;
ALTER TABLE public.studio_materials
  ADD CONSTRAINT studio_materials_collection_check
  CHECK (collection IN ('SR FIORA', 'SR STYLE', 'SR ZIVELLE', 'SR AVELLE'));

ALTER TABLE public.studio_designs DROP CONSTRAINT IF EXISTS studio_designs_collection_check;
ALTER TABLE public.studio_designs
  ADD CONSTRAINT studio_designs_collection_check
  CHECK (collection IN ('SR FIORA', 'SR STYLE', 'SR ZIVELLE', 'SR AVELLE'));

DO $$
DECLARE
  mid uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.studio_materials WHERE collection = 'SR AVELLE' AND name = '40s Cotton'
  ) THEN
    INSERT INTO public.studio_materials (collection, name, image_url, sort_order)
    VALUES ('SR AVELLE', '40s Cotton', '/assets/catalogue/avelle/cotton-01.jpg', 1)
    RETURNING id INTO mid;

    INSERT INTO public.studio_designs (material_id, collection, name, image_url, sort_order)
    SELECT mid,
           'SR AVELLE',
           'Design ' || lpad(g::text, 2, '0'),
           '/assets/catalogue/avelle/cotton-' || lpad(g::text, 2, '0') || '.jpg',
           g
    FROM generate_series(1, 20) AS g;
  END IF;
END $$;
