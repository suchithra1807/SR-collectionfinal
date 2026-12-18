/*
# SR AVELLE: each photo is its own fabric

Replaces the single "40s Cotton" fabric from the previous migration with 20 separate fabrics,
one per photo ("Cotton 01" to "Cotton 20"). Each fabric's photo is served from
/assets/catalogue/avelle/. Safe to run again: it only adds fabrics that are missing.
*/

DELETE FROM public.studio_materials
WHERE collection = 'SR AVELLE' AND name = '40s Cotton';

DO $$
DECLARE
  i integer;
  label text;
BEGIN
  FOR i IN 1..20 LOOP
    label := 'Cotton ' || lpad(i::text, 2, '0');
    IF NOT EXISTS (
      SELECT 1 FROM public.studio_materials WHERE collection = 'SR AVELLE' AND name = label
    ) THEN
      INSERT INTO public.studio_materials (collection, name, image_url, sort_order)
      VALUES (
        'SR AVELLE',
        label,
        '/assets/catalogue/avelle/cotton-' || lpad(i::text, 2, '0') || '.jpg',
        i
      );
    END IF;
  END LOOP;
END $$;
