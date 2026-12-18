/*
# SR ZIVELLE: designs and products

- fiora_designs.collection: which collection a design belongs to (SR FIORA or SR ZIVELLE).
  Existing SR FIORA designs are set to 'SR FIORA'.
- Seeds SR ZIVELLE: viscose designs 01-03, satin 01-03, crepe 01-02, four products each (32 products).
- The seeded products are NOT for sale yet (is_active = false, price 0). They show in the design
  display with "being prepared". To put one on sale, set its price and switch it on, for example:
    update public.products set price = 2500, price_max = 2800, is_active = true
    where collection = 'SR ZIVELLE' and images[1] like '%zivelle-viscose%';
  Use the matching material in the filter (viscose, satin or crepe).
- Re-running this migration updates the rows; nothing is duplicated.
*/

ALTER TABLE public.fiora_designs ADD COLUMN IF NOT EXISTS collection text NOT NULL DEFAULT 'SR FIORA';
ALTER TABLE public.fiora_designs DROP CONSTRAINT IF EXISTS fiora_designs_collection_check;
ALTER TABLE public.fiora_designs ADD CONSTRAINT fiora_designs_collection_check
  CHECK (collection IN ('SR FIORA', 'SR ZIVELLE'));
CREATE INDEX IF NOT EXISTS idx_fiora_designs_collection ON public.fiora_designs (collection, material, sort_order);

INSERT INTO public.fiora_designs (id, collection, material, name, sort_order) VALUES
  ('zivelle-viscose-d01', 'SR ZIVELLE', 'viscose', 'Design 01', 1),
  ('zivelle-viscose-d02', 'SR ZIVELLE', 'viscose', 'Design 02', 2),
  ('zivelle-viscose-d03', 'SR ZIVELLE', 'viscose', 'Design 03', 3),
  ('zivelle-satin-d01', 'SR ZIVELLE', 'satin', 'Design 01', 1),
  ('zivelle-satin-d02', 'SR ZIVELLE', 'satin', 'Design 02', 2),
  ('zivelle-satin-d03', 'SR ZIVELLE', 'satin', 'Design 03', 3),
  ('zivelle-crepe-d01', 'SR ZIVELLE', 'crepe', 'Design 01', 1),
  ('zivelle-crepe-d02', 'SR ZIVELLE', 'crepe', 'Design 02', 2)
ON CONFLICT (id) DO UPDATE SET collection = EXCLUDED.collection, material = EXCLUDED.material,
  name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, is_active = true;

INSERT INTO public.products (id, collection, name, description, price, price_max, images, sizes, is_active, sort_order) VALUES
  ('90867752-06b7-5cc2-9987-08f8b36a6573'::uuid, 'SR ZIVELLE', 'Blue Polka Dot Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 1),
  ('f5d74230-3f15-522e-9203-dfe9511a4ad3'::uuid, 'SR ZIVELLE', 'Blue Floral Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 2),
  ('6f814cd7-4485-5231-b9c2-c01f489e1fe3'::uuid, 'SR ZIVELLE', 'Green Print Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 3),
  ('649dbbd3-8448-5ad8-a87e-6f7037a9eaa2'::uuid, 'SR ZIVELLE', 'Blue Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 4),
  ('2ff75c2d-7e1b-598c-8634-39d415458263'::uuid, 'SR ZIVELLE', 'Blue Polka Dot Wrap Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 5),
  ('9fbb3cd3-4c00-50c8-8b83-0f080d62c4a1'::uuid, 'SR ZIVELLE', 'Blue Floral Tie Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 6),
  ('406aae8a-2e50-570e-8b50-a58487b5fd1c'::uuid, 'SR ZIVELLE', 'Green Print Tie Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 7),
  ('38311bd1-82bd-58e5-8e87-5168aa808c8c'::uuid, 'SR ZIVELLE', 'Pink Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 8),
  ('d0b7ec4d-4bb7-5ed0-8590-5c46ae6d12d5'::uuid, 'SR ZIVELLE', 'Blue Polka Dot Smocked Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 9),
  ('fcbfab64-f94c-549d-ae3d-57d6cf9b908a'::uuid, 'SR ZIVELLE', 'Navy Polka Dot Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 10),
  ('9837035c-941c-5036-9a09-0dc35bb87347'::uuid, 'SR ZIVELLE', 'Pink Floral Smocked Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 11),
  ('d99b2a9e-f56f-5847-8f88-d302ffc35892'::uuid, 'SR ZIVELLE', 'Green Floral Smocked Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-viscose-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 12),
  ('a0da2aaf-b4bf-5c00-b18f-07a23c0d354f'::uuid, 'SR ZIVELLE', 'Red Floral Cowl Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 13),
  ('7a328f44-7277-5ad5-9c8f-d384104f96cb'::uuid, 'SR ZIVELLE', 'Black Floral Cowl Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 14),
  ('c2aba801-2e3d-5252-b320-2b178363374b'::uuid, 'SR ZIVELLE', 'Olive Floral Cowl Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 15),
  ('e851d430-ea8a-5445-af60-07d93f004ddf'::uuid, 'SR ZIVELLE', 'Pink Floral Cowl Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 16),
  ('9f15453a-dd0c-5f74-962e-100578f4fc4c'::uuid, 'SR ZIVELLE', 'Red Floral Wrap Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 17),
  ('ce002cec-63cd-575f-b1a1-8bab4853778c'::uuid, 'SR ZIVELLE', 'Cream Floral Wrap Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 18),
  ('8ac7dd15-e31c-56e8-9e54-ec4b075e5ea0'::uuid, 'SR ZIVELLE', 'Black Floral Wrap Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 19),
  ('c4c0a175-d210-53ba-8d53-4fff2055a2d6'::uuid, 'SR ZIVELLE', 'Sunflower Wrap Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 20),
  ('e1731105-2750-571d-a970-ab40537f8a2f'::uuid, 'SR ZIVELLE', 'Red Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 21),
  ('e6a3f72c-a245-54a8-b6bf-7581c11f6a1e'::uuid, 'SR ZIVELLE', 'Mustard Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 22),
  ('1a596adc-94e4-5fa8-a37c-e7d3be4fdc9e'::uuid, 'SR ZIVELLE', 'Cream Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 23),
  ('cd1297c7-67c4-5330-a112-3a3d15fcdceb'::uuid, 'SR ZIVELLE', 'Dark Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-satin-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 24),
  ('19ab3b8f-828f-5246-a0d8-c1e0fdc2ea60'::uuid, 'SR ZIVELLE', 'Maroon Check Shirred Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 25),
  ('60f02b14-a7d6-572f-8267-1e0bf4d85b0f'::uuid, 'SR ZIVELLE', 'Red Scallop Shirred Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 26),
  ('bc29b2b2-a66a-5ac9-97d3-7d165e84b941'::uuid, 'SR ZIVELLE', 'Grey Print Shirred Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 27),
  ('9a388307-95bd-504a-b951-13e97176d25f'::uuid, 'SR ZIVELLE', 'Blue Floral Shirred Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 28),
  ('403c8f88-314d-516d-8632-266c8a5e0699'::uuid, 'SR ZIVELLE', 'Blue Floral Square Neck Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 29),
  ('9e3dc040-c9fe-5ac3-a5b3-28ffd0cb026e'::uuid, 'SR ZIVELLE', 'Red Scallop Square Neck Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 30),
  ('ecc886b8-4f97-5031-9db2-4f9620bb57b6'::uuid, 'SR ZIVELLE', 'Brown Diamond Asymmetric Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 31),
  ('d917e269-d66a-50a0-abfd-0a1c9fb3a8e9'::uuid, 'SR ZIVELLE', 'Grey Print Peplum Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 32)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, images = EXCLUDED.images, sizes = EXCLUDED.sizes,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.fiora_products (id, design_id, name, image_url, sort_order, product_id) VALUES
  ('zivelle-viscose-d01-p01', 'zivelle-viscose-d01', 'Blue Polka Dot Top', '/assets/fiora/products/zivelle-viscose-d01-p01.jpg', 1, '90867752-06b7-5cc2-9987-08f8b36a6573'::uuid),
  ('zivelle-viscose-d01-p02', 'zivelle-viscose-d01', 'Blue Floral Top', '/assets/fiora/products/zivelle-viscose-d01-p02.jpg', 2, 'f5d74230-3f15-522e-9203-dfe9511a4ad3'::uuid),
  ('zivelle-viscose-d01-p03', 'zivelle-viscose-d01', 'Green Print Top', '/assets/fiora/products/zivelle-viscose-d01-p03.jpg', 3, '6f814cd7-4485-5231-b9c2-c01f489e1fe3'::uuid),
  ('zivelle-viscose-d01-p04', 'zivelle-viscose-d01', 'Blue Floral Puff Top', '/assets/fiora/products/zivelle-viscose-d01-p04.jpg', 4, '649dbbd3-8448-5ad8-a87e-6f7037a9eaa2'::uuid),
  ('zivelle-viscose-d02-p01', 'zivelle-viscose-d02', 'Blue Polka Dot Wrap Top', '/assets/fiora/products/zivelle-viscose-d02-p01.jpg', 1, '2ff75c2d-7e1b-598c-8634-39d415458263'::uuid),
  ('zivelle-viscose-d02-p02', 'zivelle-viscose-d02', 'Blue Floral Tie Top', '/assets/fiora/products/zivelle-viscose-d02-p02.jpg', 2, '9fbb3cd3-4c00-50c8-8b83-0f080d62c4a1'::uuid),
  ('zivelle-viscose-d02-p03', 'zivelle-viscose-d02', 'Green Print Tie Top', '/assets/fiora/products/zivelle-viscose-d02-p03.jpg', 3, '406aae8a-2e50-570e-8b50-a58487b5fd1c'::uuid),
  ('zivelle-viscose-d02-p04', 'zivelle-viscose-d02', 'Pink Floral Puff Top', '/assets/fiora/products/zivelle-viscose-d02-p04.jpg', 4, '38311bd1-82bd-58e5-8e87-5168aa808c8c'::uuid),
  ('zivelle-viscose-d03-p01', 'zivelle-viscose-d03', 'Blue Polka Dot Smocked Top', '/assets/fiora/products/zivelle-viscose-d03-p01.jpg', 1, 'd0b7ec4d-4bb7-5ed0-8590-5c46ae6d12d5'::uuid),
  ('zivelle-viscose-d03-p02', 'zivelle-viscose-d03', 'Navy Polka Dot Top', '/assets/fiora/products/zivelle-viscose-d03-p02.jpg', 2, 'fcbfab64-f94c-549d-ae3d-57d6cf9b908a'::uuid),
  ('zivelle-viscose-d03-p03', 'zivelle-viscose-d03', 'Pink Floral Smocked Top', '/assets/fiora/products/zivelle-viscose-d03-p03.jpg', 3, '9837035c-941c-5036-9a09-0dc35bb87347'::uuid),
  ('zivelle-viscose-d03-p04', 'zivelle-viscose-d03', 'Green Floral Smocked Top', '/assets/fiora/products/zivelle-viscose-d03-p04.jpg', 4, 'd99b2a9e-f56f-5847-8f88-d302ffc35892'::uuid),
  ('zivelle-satin-d01-p01', 'zivelle-satin-d01', 'Red Floral Cowl Top', '/assets/fiora/products/zivelle-satin-d01-p01.jpg', 1, 'a0da2aaf-b4bf-5c00-b18f-07a23c0d354f'::uuid),
  ('zivelle-satin-d01-p02', 'zivelle-satin-d01', 'Black Floral Cowl Top', '/assets/fiora/products/zivelle-satin-d01-p02.jpg', 2, '7a328f44-7277-5ad5-9c8f-d384104f96cb'::uuid),
  ('zivelle-satin-d01-p03', 'zivelle-satin-d01', 'Olive Floral Cowl Top', '/assets/fiora/products/zivelle-satin-d01-p03.jpg', 3, 'c2aba801-2e3d-5252-b320-2b178363374b'::uuid),
  ('zivelle-satin-d01-p04', 'zivelle-satin-d01', 'Pink Floral Cowl Top', '/assets/fiora/products/zivelle-satin-d01-p04.jpg', 4, 'e851d430-ea8a-5445-af60-07d93f004ddf'::uuid),
  ('zivelle-satin-d02-p01', 'zivelle-satin-d02', 'Red Floral Wrap Top', '/assets/fiora/products/zivelle-satin-d02-p01.jpg', 1, '9f15453a-dd0c-5f74-962e-100578f4fc4c'::uuid),
  ('zivelle-satin-d02-p02', 'zivelle-satin-d02', 'Cream Floral Wrap Top', '/assets/fiora/products/zivelle-satin-d02-p02.jpg', 2, 'ce002cec-63cd-575f-b1a1-8bab4853778c'::uuid),
  ('zivelle-satin-d02-p03', 'zivelle-satin-d02', 'Black Floral Wrap Top', '/assets/fiora/products/zivelle-satin-d02-p03.jpg', 3, '8ac7dd15-e31c-56e8-9e54-ec4b075e5ea0'::uuid),
  ('zivelle-satin-d02-p04', 'zivelle-satin-d02', 'Sunflower Wrap Top', '/assets/fiora/products/zivelle-satin-d02-p04.jpg', 4, 'c4c0a175-d210-53ba-8d53-4fff2055a2d6'::uuid),
  ('zivelle-satin-d03-p01', 'zivelle-satin-d03', 'Red Floral Shirt Top', '/assets/fiora/products/zivelle-satin-d03-p01.jpg', 1, 'e1731105-2750-571d-a970-ab40537f8a2f'::uuid),
  ('zivelle-satin-d03-p02', 'zivelle-satin-d03', 'Mustard Floral Shirt Top', '/assets/fiora/products/zivelle-satin-d03-p02.jpg', 2, 'e6a3f72c-a245-54a8-b6bf-7581c11f6a1e'::uuid),
  ('zivelle-satin-d03-p03', 'zivelle-satin-d03', 'Cream Floral Shirt Top', '/assets/fiora/products/zivelle-satin-d03-p03.jpg', 3, '1a596adc-94e4-5fa8-a37c-e7d3be4fdc9e'::uuid),
  ('zivelle-satin-d03-p04', 'zivelle-satin-d03', 'Dark Floral Shirt Top', '/assets/fiora/products/zivelle-satin-d03-p04.jpg', 4, 'cd1297c7-67c4-5330-a112-3a3d15fcdceb'::uuid),
  ('zivelle-crepe-d01-p01', 'zivelle-crepe-d01', 'Maroon Check Shirred Top', '/assets/fiora/products/zivelle-crepe-d01-p01.jpg', 1, '19ab3b8f-828f-5246-a0d8-c1e0fdc2ea60'::uuid),
  ('zivelle-crepe-d01-p02', 'zivelle-crepe-d01', 'Red Scallop Shirred Top', '/assets/fiora/products/zivelle-crepe-d01-p02.jpg', 2, '60f02b14-a7d6-572f-8267-1e0bf4d85b0f'::uuid),
  ('zivelle-crepe-d01-p03', 'zivelle-crepe-d01', 'Grey Print Shirred Top', '/assets/fiora/products/zivelle-crepe-d01-p03.jpg', 3, 'bc29b2b2-a66a-5ac9-97d3-7d165e84b941'::uuid),
  ('zivelle-crepe-d01-p04', 'zivelle-crepe-d01', 'Blue Floral Shirred Top', '/assets/fiora/products/zivelle-crepe-d01-p04.jpg', 4, '9a388307-95bd-504a-b951-13e97176d25f'::uuid),
  ('zivelle-crepe-d02-p01', 'zivelle-crepe-d02', 'Blue Floral Square Neck Top', '/assets/fiora/products/zivelle-crepe-d02-p01.jpg', 1, '403c8f88-314d-516d-8632-266c8a5e0699'::uuid),
  ('zivelle-crepe-d02-p02', 'zivelle-crepe-d02', 'Red Scallop Square Neck Top', '/assets/fiora/products/zivelle-crepe-d02-p02.jpg', 2, '9e3dc040-c9fe-5ac3-a5b3-28ffd0cb026e'::uuid),
  ('zivelle-crepe-d02-p03', 'zivelle-crepe-d02', 'Brown Diamond Asymmetric Top', '/assets/fiora/products/zivelle-crepe-d02-p03.jpg', 3, 'ecc886b8-4f97-5031-9db2-4f9620bb57b6'::uuid),
  ('zivelle-crepe-d02-p04', 'zivelle-crepe-d02', 'Grey Print Peplum Top', '/assets/fiora/products/zivelle-crepe-d02-p04.jpg', 4, 'd917e269-d66a-50a0-abfd-0a1c9fb3a8e9'::uuid)
ON CONFLICT (id) DO UPDATE SET design_id = EXCLUDED.design_id, name = EXCLUDED.name,
  image_url = EXCLUDED.image_url, sort_order = EXCLUDED.sort_order, product_id = EXCLUDED.product_id, is_active = true;
