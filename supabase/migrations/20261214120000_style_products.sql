/*
# SR STYLE: designs and products

- fiora_designs.collection now also allows 'SR STYLE'.
- Seeds SR STYLE: viscose designs 01-03, satin 01-03, crepe 01-02 (31 products).
  Crepe design 01 has three photographs.
- The seeded products are NOT for sale yet (is_active = false, price 0). To put one on sale, set its
  price and switch it on, for example:
    update public.products set price = 2500, price_max = 2800, is_active = true
    where collection = 'SR STYLE' and images[1] like '%style-viscose%';
- Re-running this migration updates the rows; nothing is duplicated.
*/

ALTER TABLE public.fiora_designs DROP CONSTRAINT IF EXISTS fiora_designs_collection_check;
ALTER TABLE public.fiora_designs ADD CONSTRAINT fiora_designs_collection_check
  CHECK (collection IN ('SR FIORA', 'SR ZIVELLE', 'SR STYLE'));

INSERT INTO public.fiora_designs (id, collection, material, name, sort_order) VALUES
  ('style-viscose-d01', 'SR STYLE', 'viscose', 'Design 01', 1),
  ('style-viscose-d02', 'SR STYLE', 'viscose', 'Design 02', 2),
  ('style-viscose-d03', 'SR STYLE', 'viscose', 'Design 03', 3),
  ('style-satin-d01', 'SR STYLE', 'satin', 'Design 01', 1),
  ('style-satin-d02', 'SR STYLE', 'satin', 'Design 02', 2),
  ('style-satin-d03', 'SR STYLE', 'satin', 'Design 03', 3),
  ('style-crepe-d01', 'SR STYLE', 'crepe', 'Design 01', 1),
  ('style-crepe-d02', 'SR STYLE', 'crepe', 'Design 02', 2)
ON CONFLICT (id) DO UPDATE SET collection = EXCLUDED.collection, material = EXCLUDED.material,
  name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, is_active = true;

INSERT INTO public.products (id, collection, name, description, price, price_max, images, sizes, is_active, sort_order) VALUES
  ('14afdf3a-1c46-55b3-93c9-eadca1409275'::uuid, 'SR STYLE', 'Blue Floral Bow Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 1),
  ('e3b607fb-902f-516d-8adb-cdb4bc69bcb9'::uuid, 'SR STYLE', 'Yellow Floral Bow Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 2),
  ('93207d0c-c3d7-59ff-a784-427ec97962dd'::uuid, 'SR STYLE', 'Brown Floral Bow Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 3),
  ('0e1caaf1-98f3-56a5-a206-1c6a5e61e761'::uuid, 'SR STYLE', 'Blue Dotted Bow Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 4),
  ('271e3788-4d9f-5b51-a6ff-40b5f9175fcc'::uuid, 'SR STYLE', 'Grey Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 5),
  ('c231d926-341f-5719-beb9-134cd247004b'::uuid, 'SR STYLE', 'Yellow Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 6),
  ('627feaf8-4d5a-510b-abed-aa53d80d1414'::uuid, 'SR STYLE', 'Magenta Satin Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 7),
  ('eb46e400-566b-5522-a9eb-39f36888a433'::uuid, 'SR STYLE', 'Light Blue Floral Shirt Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 8),
  ('794bda04-ee6e-5eda-9c57-eaa864d01d50'::uuid, 'SR STYLE', 'Dark Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 9),
  ('3d96c30b-599e-5d97-a667-ac3073d59065'::uuid, 'SR STYLE', 'Yellow Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 10),
  ('dffebbd8-ed63-5e38-8c9e-ea93d56be0b6'::uuid, 'SR STYLE', 'Pink Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 11),
  ('61b5860f-d780-50f9-867a-2e8f154b239b'::uuid, 'SR STYLE', 'Light Blue Floral Puff Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-viscose-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 12),
  ('32688e74-cd14-5610-9a93-123b88764b24'::uuid, 'SR STYLE', 'Pink Floral Ruffle Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 13),
  ('1feba40d-3792-5128-bbf5-a1e4bd2d770a'::uuid, 'SR STYLE', 'Black Textured Ruffle Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 14),
  ('1f36090f-9739-5d6d-ab8d-236a1acbc720'::uuid, 'SR STYLE', 'Magenta Satin Ruffle Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 15),
  ('9331e9cd-8b70-5737-a578-c55b18f105bb'::uuid, 'SR STYLE', 'Grey Print Ruffle Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 16),
  ('661275e4-5c98-558c-8a0d-4bfef8064f8c'::uuid, 'SR STYLE', 'Black Textured Sweetheart Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 17),
  ('dffd1789-7001-5fa8-89ca-9c25c3817009'::uuid, 'SR STYLE', 'Pink Floral Sweetheart Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 18),
  ('d266f0e9-a890-51da-8a72-0c4d651b5c8d'::uuid, 'SR STYLE', 'Black Bow Sweetheart Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 19),
  ('d4589b11-8921-5062-a8e0-dfaa3d2718bd'::uuid, 'SR STYLE', 'Magenta Satin Sweetheart Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 20),
  ('a3b3ed77-7e3e-5f3f-b155-0aadf2fdd113'::uuid, 'SR STYLE', 'Black Textured Halter Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 21),
  ('0b7d55f8-66e4-5257-bccf-123677fcabab'::uuid, 'SR STYLE', 'Floral Halter Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 22),
  ('01905be2-4ab0-5fe0-9224-739780d1c978'::uuid, 'SR STYLE', 'Black Print Halter Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 23),
  ('0fbf1bcd-5875-57be-86a9-b14d26021483'::uuid, 'SR STYLE', 'Satin Halter Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-satin-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 24),
  ('8f3548c5-f592-5c6e-91ed-d61aa0d1e538'::uuid, 'SR STYLE', 'Pink Bow Stripe Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 25),
  ('308c5103-1e55-5e81-b272-b60818bba0d4'::uuid, 'SR STYLE', 'Navy Floral Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 26),
  ('d92670a0-3367-5bfc-a7f8-92602814fde6'::uuid, 'SR STYLE', 'Pink Bow Print Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 27),
  ('03cc894a-4852-5559-90f3-98cccab8aa28'::uuid, 'SR STYLE', 'Navy Floral One-Shoulder Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 28),
  ('c5737538-d639-5972-9ce1-51674a42e632'::uuid, 'SR STYLE', 'Navy Daisy One-Shoulder Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 29),
  ('988a68a5-d507-54ef-80e2-6da67badab5b'::uuid, 'SR STYLE', 'Pink Bow One-Shoulder Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 30),
  ('96911ffe-5cf9-58cd-bcac-2f70e1169d07'::uuid, 'SR STYLE', 'Pink Floral One-Shoulder Top', '', 0, NULL, ARRAY['/assets/fiora/products/style-crepe-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 31)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, images = EXCLUDED.images, sizes = EXCLUDED.sizes,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.fiora_products (id, design_id, name, image_url, sort_order, product_id) VALUES
  ('style-viscose-d01-p01', 'style-viscose-d01', 'Blue Floral Bow Top', '/assets/fiora/products/style-viscose-d01-p01.jpg', 1, '14afdf3a-1c46-55b3-93c9-eadca1409275'::uuid),
  ('style-viscose-d01-p02', 'style-viscose-d01', 'Yellow Floral Bow Top', '/assets/fiora/products/style-viscose-d01-p02.jpg', 2, 'e3b607fb-902f-516d-8adb-cdb4bc69bcb9'::uuid),
  ('style-viscose-d01-p03', 'style-viscose-d01', 'Brown Floral Bow Top', '/assets/fiora/products/style-viscose-d01-p03.jpg', 3, '93207d0c-c3d7-59ff-a784-427ec97962dd'::uuid),
  ('style-viscose-d01-p04', 'style-viscose-d01', 'Blue Dotted Bow Top', '/assets/fiora/products/style-viscose-d01-p04.jpg', 4, '0e1caaf1-98f3-56a5-a206-1c6a5e61e761'::uuid),
  ('style-viscose-d02-p01', 'style-viscose-d02', 'Grey Floral Shirt Top', '/assets/fiora/products/style-viscose-d02-p01.jpg', 1, '271e3788-4d9f-5b51-a6ff-40b5f9175fcc'::uuid),
  ('style-viscose-d02-p02', 'style-viscose-d02', 'Yellow Floral Shirt Top', '/assets/fiora/products/style-viscose-d02-p02.jpg', 2, 'c231d926-341f-5719-beb9-134cd247004b'::uuid),
  ('style-viscose-d02-p03', 'style-viscose-d02', 'Magenta Satin Shirt Top', '/assets/fiora/products/style-viscose-d02-p03.jpg', 3, '627feaf8-4d5a-510b-abed-aa53d80d1414'::uuid),
  ('style-viscose-d02-p04', 'style-viscose-d02', 'Light Blue Floral Shirt Top', '/assets/fiora/products/style-viscose-d02-p04.jpg', 4, 'eb46e400-566b-5522-a9eb-39f36888a433'::uuid),
  ('style-viscose-d03-p01', 'style-viscose-d03', 'Dark Floral Puff Top', '/assets/fiora/products/style-viscose-d03-p01.jpg', 1, '794bda04-ee6e-5eda-9c57-eaa864d01d50'::uuid),
  ('style-viscose-d03-p02', 'style-viscose-d03', 'Yellow Floral Puff Top', '/assets/fiora/products/style-viscose-d03-p02.jpg', 2, '3d96c30b-599e-5d97-a667-ac3073d59065'::uuid),
  ('style-viscose-d03-p03', 'style-viscose-d03', 'Pink Floral Puff Top', '/assets/fiora/products/style-viscose-d03-p03.jpg', 3, 'dffebbd8-ed63-5e38-8c9e-ea93d56be0b6'::uuid),
  ('style-viscose-d03-p04', 'style-viscose-d03', 'Light Blue Floral Puff Top', '/assets/fiora/products/style-viscose-d03-p04.jpg', 4, '61b5860f-d780-50f9-867a-2e8f154b239b'::uuid),
  ('style-satin-d01-p01', 'style-satin-d01', 'Pink Floral Ruffle Top', '/assets/fiora/products/style-satin-d01-p01.jpg', 1, '32688e74-cd14-5610-9a93-123b88764b24'::uuid),
  ('style-satin-d01-p02', 'style-satin-d01', 'Black Textured Ruffle Top', '/assets/fiora/products/style-satin-d01-p02.jpg', 2, '1feba40d-3792-5128-bbf5-a1e4bd2d770a'::uuid),
  ('style-satin-d01-p03', 'style-satin-d01', 'Magenta Satin Ruffle Top', '/assets/fiora/products/style-satin-d01-p03.jpg', 3, '1f36090f-9739-5d6d-ab8d-236a1acbc720'::uuid),
  ('style-satin-d01-p04', 'style-satin-d01', 'Grey Print Ruffle Top', '/assets/fiora/products/style-satin-d01-p04.jpg', 4, '9331e9cd-8b70-5737-a578-c55b18f105bb'::uuid),
  ('style-satin-d02-p01', 'style-satin-d02', 'Black Textured Sweetheart Top', '/assets/fiora/products/style-satin-d02-p01.jpg', 1, '661275e4-5c98-558c-8a0d-4bfef8064f8c'::uuid),
  ('style-satin-d02-p02', 'style-satin-d02', 'Pink Floral Sweetheart Top', '/assets/fiora/products/style-satin-d02-p02.jpg', 2, 'dffd1789-7001-5fa8-89ca-9c25c3817009'::uuid),
  ('style-satin-d02-p03', 'style-satin-d02', 'Black Bow Sweetheart Top', '/assets/fiora/products/style-satin-d02-p03.jpg', 3, 'd266f0e9-a890-51da-8a72-0c4d651b5c8d'::uuid),
  ('style-satin-d02-p04', 'style-satin-d02', 'Magenta Satin Sweetheart Top', '/assets/fiora/products/style-satin-d02-p04.jpg', 4, 'd4589b11-8921-5062-a8e0-dfaa3d2718bd'::uuid),
  ('style-satin-d03-p01', 'style-satin-d03', 'Black Textured Halter Top', '/assets/fiora/products/style-satin-d03-p01.jpg', 1, 'a3b3ed77-7e3e-5f3f-b155-0aadf2fdd113'::uuid),
  ('style-satin-d03-p02', 'style-satin-d03', 'Floral Halter Top', '/assets/fiora/products/style-satin-d03-p02.jpg', 2, '0b7d55f8-66e4-5257-bccf-123677fcabab'::uuid),
  ('style-satin-d03-p03', 'style-satin-d03', 'Black Print Halter Top', '/assets/fiora/products/style-satin-d03-p03.jpg', 3, '01905be2-4ab0-5fe0-9224-739780d1c978'::uuid),
  ('style-satin-d03-p04', 'style-satin-d03', 'Satin Halter Top', '/assets/fiora/products/style-satin-d03-p04.jpg', 4, '0fbf1bcd-5875-57be-86a9-b14d26021483'::uuid),
  ('style-crepe-d01-p01', 'style-crepe-d01', 'Pink Bow Stripe Top', '/assets/fiora/products/style-crepe-d01-p01.jpg', 1, '8f3548c5-f592-5c6e-91ed-d61aa0d1e538'::uuid),
  ('style-crepe-d01-p02', 'style-crepe-d01', 'Navy Floral Top', '/assets/fiora/products/style-crepe-d01-p02.jpg', 2, '308c5103-1e55-5e81-b272-b60818bba0d4'::uuid),
  ('style-crepe-d01-p03', 'style-crepe-d01', 'Pink Bow Print Top', '/assets/fiora/products/style-crepe-d01-p03.jpg', 3, 'd92670a0-3367-5bfc-a7f8-92602814fde6'::uuid),
  ('style-crepe-d02-p01', 'style-crepe-d02', 'Navy Floral One-Shoulder Top', '/assets/fiora/products/style-crepe-d02-p01.jpg', 1, '03cc894a-4852-5559-90f3-98cccab8aa28'::uuid),
  ('style-crepe-d02-p02', 'style-crepe-d02', 'Navy Daisy One-Shoulder Top', '/assets/fiora/products/style-crepe-d02-p02.jpg', 2, 'c5737538-d639-5972-9ce1-51674a42e632'::uuid),
  ('style-crepe-d02-p03', 'style-crepe-d02', 'Pink Bow One-Shoulder Top', '/assets/fiora/products/style-crepe-d02-p03.jpg', 3, '988a68a5-d507-54ef-80e2-6da67badab5b'::uuid),
  ('style-crepe-d02-p04', 'style-crepe-d02', 'Pink Floral One-Shoulder Top', '/assets/fiora/products/style-crepe-d02-p04.jpg', 4, '96911ffe-5cf9-58cd-bcac-2f70e1169d07'::uuid)
ON CONFLICT (id) DO UPDATE SET design_id = EXCLUDED.design_id, name = EXCLUDED.name,
  image_url = EXCLUDED.image_url, sort_order = EXCLUDED.sort_order, product_id = EXCLUDED.product_id, is_active = true;
