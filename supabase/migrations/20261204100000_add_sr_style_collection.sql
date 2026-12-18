-- Add SR STYLE as a supported products collection without changing existing records.
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_collection_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_collection_check
  CHECK (collection IN ('SR FIORA', 'SR AVELLE', 'SR ZIVELLE', 'SR STYLE', 'MOTHER & DAUGHTER'));
