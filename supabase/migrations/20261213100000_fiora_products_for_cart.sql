/*
# SR FIORA products: cart-ready products and price ranges

- products.price_max: optional upper price. When set, the site shows the range, for example
  ₹2,295 – ₹2,544. products.price stays the lower price.
- fiora_products.product_id: links each design photograph to its products row, so customers can
  add it to the bag and buy it.
- Seeds every SR FIORA design: viscose, satin and crepe, three designs each, four products per design.
  Satin and crepe replace the earlier single-product seed. Re-running this migration updates the
  rows; nothing is duplicated.
- Prices (whole rupees, 5-6 metres): crepe 2,295-2,544; satin 2,845-3,204; viscose 3,550-4,050.
*/

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_max integer;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_max_check;
ALTER TABLE public.products ADD CONSTRAINT products_price_max_check
  CHECK (price_max IS NULL OR price_max >= price);

ALTER TABLE public.fiora_products ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products (id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_fiora_products_product ON public.fiora_products (product_id);

INSERT INTO public.fiora_designs (id, material, name, sort_order) VALUES
  ('viscose-d01', 'viscose', 'Design 01', 1),
  ('viscose-d02', 'viscose', 'Design 02', 2),
  ('viscose-d03', 'viscose', 'Design 03', 3),
  ('satin-d01', 'satin', 'Design 01', 1),
  ('satin-d02', 'satin', 'Design 02', 2),
  ('satin-d03', 'satin', 'Design 03', 3),
  ('crepe-d01', 'crepe', 'Design 01', 1),
  ('crepe-d02', 'crepe', 'Design 02', 2),
  ('crepe-d03', 'crepe', 'Design 03', 3)
ON CONFLICT (id) DO UPDATE SET material = EXCLUDED.material, name = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order, is_active = true;

INSERT INTO public.products (id, collection, name, description, price, price_max, images, sizes, is_active, sort_order) VALUES
  ('8d93d31b-2f87-53f4-a540-5919ddb6e907'::uuid, 'SR FIORA', 'Christmas Village Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 1),
  ('184783a4-8660-5dde-825d-a796827c5f12'::uuid, 'SR FIORA', 'Navy Astral Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 2),
  ('a2402b88-6bb7-5f02-ab7d-61a838bb070c'::uuid, 'SR FIORA', 'Pastel Tree-Print Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 3),
  ('9fb30c0b-eb24-5c12-9137-4b7eada0c53f'::uuid, 'SR FIORA', 'Teal Starry Swirl Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 4),
  ('624c0310-3be5-59bc-ae8c-608ce7850434'::uuid, 'SR FIORA', 'Navy Starry Collar Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 5),
  ('b866edda-347e-563a-b51c-7cdf115af0c4'::uuid, 'SR FIORA', 'Pastel Tree-Print Collar Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 6),
  ('b02b20bf-cfb3-5d63-9b92-c57cc1127b06'::uuid, 'SR FIORA', 'Christmas Village Collar Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 7),
  ('f2ddd45b-fbb3-5086-8245-bc50716f31dc'::uuid, 'SR FIORA', 'Green Waves Collar Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 8),
  ('1a9ee698-9f13-5943-adc1-fc24f039d7c7'::uuid, 'SR FIORA', 'Green Waves Babydoll Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 9),
  ('2c7b2d05-3d0d-516a-b38c-07d7f7903521'::uuid, 'SR FIORA', 'Pastel Tree-Print Babydoll Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 10),
  ('7fc661e0-4f76-5d17-86bc-d1a9e0df2166'::uuid, 'SR FIORA', 'Christmas Village Babydoll Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 11),
  ('8f203e26-babf-5f38-8997-990b71f2745c'::uuid, 'SR FIORA', 'Navy Starry Babydoll Frock', '', 3550, 4050, ARRAY['/assets/fiora/products/viscose-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 12),
  ('c04f05dc-0157-53ca-8ab9-e5830736a185'::uuid, 'SR FIORA', 'Red Rose Bow Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 13),
  ('0e649f59-e1ce-5077-b7d4-5b58c7743248'::uuid, 'SR FIORA', 'Green Rose Bow Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 14),
  ('a5bdb8e5-6369-5826-b744-88f3935fe01f'::uuid, 'SR FIORA', 'Coral Rose Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 15),
  ('b33732a1-a659-5bd9-93e6-25a5b68cfc92'::uuid, 'SR FIORA', 'Black Floral Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 16),
  ('118c0569-39f8-56fc-b0ff-4cb3474cade5'::uuid, 'SR FIORA', 'Red Floral Balloon Sleeve Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 17),
  ('a2d49dae-8125-525e-91d2-89a688c7ad5d'::uuid, 'SR FIORA', 'Black Floral Balloon Sleeve Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 18),
  ('3791ffe7-97dc-58fe-a1e2-99c76b9615ac'::uuid, 'SR FIORA', 'Rose Balloon Sleeve Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 19),
  ('b3fdc789-1f93-5bf0-a28c-ff2ee27242e9'::uuid, 'SR FIORA', 'Blue Toile Balloon Sleeve Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 20),
  ('1e17963c-7a5e-54ed-8d04-8a7e417672ea'::uuid, 'SR FIORA', 'Pink Rose Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 21),
  ('40784f10-5b76-564e-afff-e00a0985aab0'::uuid, 'SR FIORA', 'Black Floral Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 22),
  ('ab827225-18cc-56bb-bec6-53faf13b3ec7'::uuid, 'SR FIORA', 'Magenta Floral Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 23),
  ('c032953d-4fe1-565e-bb8b-ac23da69e549'::uuid, 'SR FIORA', 'Blue Toile Frock', '', 2845, 3204, ARRAY['/assets/fiora/products/satin-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 24),
  ('1ef21f36-5b06-5378-aaa3-16a0ee871ef8'::uuid, 'SR FIORA', 'Black Swirl Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d01-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 25),
  ('dbcd840a-caa1-575b-9069-fbb8bca04559'::uuid, 'SR FIORA', 'Navy Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d01-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 26),
  ('5256885f-bb9f-546d-807a-ee7187c82ae5'::uuid, 'SR FIORA', 'Sage Check Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d01-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 27),
  ('ff95a84f-e85d-5c70-80b4-45ebbab4fd7f'::uuid, 'SR FIORA', 'Gold Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d01-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 28),
  ('96878141-5dc3-5a10-9a43-e27dd6ff289b'::uuid, 'SR FIORA', 'Black Swirl Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d02-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 29),
  ('870cc652-fff7-51aa-84cb-a2e84393322e'::uuid, 'SR FIORA', 'Navy Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d02-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 30),
  ('09c9130d-1771-539d-81e5-38cd0f729767'::uuid, 'SR FIORA', 'Gold Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d02-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 31),
  ('43b6b934-8d4b-5143-ad31-55474357f401'::uuid, 'SR FIORA', 'Sage Check Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d02-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 32),
  ('4f73493b-ee20-504b-af16-851a635c952b'::uuid, 'SR FIORA', 'Black Concentric Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 33),
  ('85a2a196-bf21-5758-b6a3-dd469f98df10'::uuid, 'SR FIORA', 'Black Swirl Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 34),
  ('0c54db04-bc8a-5f87-ab97-22fa5c177af1'::uuid, 'SR FIORA', 'Gold Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 35),
  ('1810eab0-f398-5b3c-99b0-e961b522ea8a'::uuid, 'SR FIORA', 'Navy Floral Frock', '', 2295, 2544, ARRAY['/assets/fiora/products/crepe-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], true, 36)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, price_max = EXCLUDED.price_max,
  images = EXCLUDED.images, sizes = EXCLUDED.sizes, is_active = true, sort_order = EXCLUDED.sort_order;

INSERT INTO public.fiora_products (id, design_id, name, image_url, sort_order, product_id) VALUES
  ('viscose-d01-p01', 'viscose-d01', 'Christmas Village Frock', '/assets/fiora/products/viscose-d01-p01.jpg', 1, '8d93d31b-2f87-53f4-a540-5919ddb6e907'::uuid),
  ('viscose-d01-p02', 'viscose-d01', 'Navy Astral Frock', '/assets/fiora/products/viscose-d01-p02.jpg', 2, '184783a4-8660-5dde-825d-a796827c5f12'::uuid),
  ('viscose-d01-p03', 'viscose-d01', 'Pastel Tree-Print Frock', '/assets/fiora/products/viscose-d01-p03.jpg', 3, 'a2402b88-6bb7-5f02-ab7d-61a838bb070c'::uuid),
  ('viscose-d01-p04', 'viscose-d01', 'Teal Starry Swirl Frock', '/assets/fiora/products/viscose-d01-p04.jpg', 4, '9fb30c0b-eb24-5c12-9137-4b7eada0c53f'::uuid),
  ('viscose-d02-p01', 'viscose-d02', 'Navy Starry Collar Frock', '/assets/fiora/products/viscose-d02-p01.jpg', 1, '624c0310-3be5-59bc-ae8c-608ce7850434'::uuid),
  ('viscose-d02-p02', 'viscose-d02', 'Pastel Tree-Print Collar Frock', '/assets/fiora/products/viscose-d02-p02.jpg', 2, 'b866edda-347e-563a-b51c-7cdf115af0c4'::uuid),
  ('viscose-d02-p03', 'viscose-d02', 'Christmas Village Collar Frock', '/assets/fiora/products/viscose-d02-p03.jpg', 3, 'b02b20bf-cfb3-5d63-9b92-c57cc1127b06'::uuid),
  ('viscose-d02-p04', 'viscose-d02', 'Green Waves Collar Frock', '/assets/fiora/products/viscose-d02-p04.jpg', 4, 'f2ddd45b-fbb3-5086-8245-bc50716f31dc'::uuid),
  ('viscose-d03-p01', 'viscose-d03', 'Green Waves Babydoll Frock', '/assets/fiora/products/viscose-d03-p01.jpg', 1, '1a9ee698-9f13-5943-adc1-fc24f039d7c7'::uuid),
  ('viscose-d03-p02', 'viscose-d03', 'Pastel Tree-Print Babydoll Frock', '/assets/fiora/products/viscose-d03-p02.jpg', 2, '2c7b2d05-3d0d-516a-b38c-07d7f7903521'::uuid),
  ('viscose-d03-p03', 'viscose-d03', 'Christmas Village Babydoll Frock', '/assets/fiora/products/viscose-d03-p03.jpg', 3, '7fc661e0-4f76-5d17-86bc-d1a9e0df2166'::uuid),
  ('viscose-d03-p04', 'viscose-d03', 'Navy Starry Babydoll Frock', '/assets/fiora/products/viscose-d03-p04.jpg', 4, '8f203e26-babf-5f38-8997-990b71f2745c'::uuid),
  ('satin-d01-p01', 'satin-d01', 'Red Rose Bow Frock', '/assets/fiora/products/satin-d01-p01.jpg', 1, 'c04f05dc-0157-53ca-8ab9-e5830736a185'::uuid),
  ('satin-d01-p02', 'satin-d01', 'Green Rose Bow Frock', '/assets/fiora/products/satin-d01-p02.jpg', 2, '0e649f59-e1ce-5077-b7d4-5b58c7743248'::uuid),
  ('satin-d01-p03', 'satin-d01', 'Coral Rose Frock', '/assets/fiora/products/satin-d01-p03.jpg', 3, 'a5bdb8e5-6369-5826-b744-88f3935fe01f'::uuid),
  ('satin-d01-p04', 'satin-d01', 'Black Floral Frock', '/assets/fiora/products/satin-d01-p04.jpg', 4, 'b33732a1-a659-5bd9-93e6-25a5b68cfc92'::uuid),
  ('satin-d02-p01', 'satin-d02', 'Red Floral Balloon Sleeve Frock', '/assets/fiora/products/satin-d02-p01.jpg', 1, '118c0569-39f8-56fc-b0ff-4cb3474cade5'::uuid),
  ('satin-d02-p02', 'satin-d02', 'Black Floral Balloon Sleeve Frock', '/assets/fiora/products/satin-d02-p02.jpg', 2, 'a2d49dae-8125-525e-91d2-89a688c7ad5d'::uuid),
  ('satin-d02-p03', 'satin-d02', 'Rose Balloon Sleeve Frock', '/assets/fiora/products/satin-d02-p03.jpg', 3, '3791ffe7-97dc-58fe-a1e2-99c76b9615ac'::uuid),
  ('satin-d02-p04', 'satin-d02', 'Blue Toile Balloon Sleeve Frock', '/assets/fiora/products/satin-d02-p04.jpg', 4, 'b3fdc789-1f93-5bf0-a28c-ff2ee27242e9'::uuid),
  ('satin-d03-p01', 'satin-d03', 'Pink Rose Frock', '/assets/fiora/products/satin-d03-p01.jpg', 1, '1e17963c-7a5e-54ed-8d04-8a7e417672ea'::uuid),
  ('satin-d03-p02', 'satin-d03', 'Black Floral Frock', '/assets/fiora/products/satin-d03-p02.jpg', 2, '40784f10-5b76-564e-afff-e00a0985aab0'::uuid),
  ('satin-d03-p03', 'satin-d03', 'Magenta Floral Frock', '/assets/fiora/products/satin-d03-p03.jpg', 3, 'ab827225-18cc-56bb-bec6-53faf13b3ec7'::uuid),
  ('satin-d03-p04', 'satin-d03', 'Blue Toile Frock', '/assets/fiora/products/satin-d03-p04.jpg', 4, 'c032953d-4fe1-565e-bb8b-ac23da69e549'::uuid),
  ('crepe-d01-p01', 'crepe-d01', 'Black Swirl Frock', '/assets/fiora/products/crepe-d01-p01.jpg', 1, '1ef21f36-5b06-5378-aaa3-16a0ee871ef8'::uuid),
  ('crepe-d01-p02', 'crepe-d01', 'Navy Floral Frock', '/assets/fiora/products/crepe-d01-p02.jpg', 2, 'dbcd840a-caa1-575b-9069-fbb8bca04559'::uuid),
  ('crepe-d01-p03', 'crepe-d01', 'Sage Check Frock', '/assets/fiora/products/crepe-d01-p03.jpg', 3, '5256885f-bb9f-546d-807a-ee7187c82ae5'::uuid),
  ('crepe-d01-p04', 'crepe-d01', 'Gold Floral Frock', '/assets/fiora/products/crepe-d01-p04.jpg', 4, 'ff95a84f-e85d-5c70-80b4-45ebbab4fd7f'::uuid),
  ('crepe-d02-p01', 'crepe-d02', 'Black Swirl Frock', '/assets/fiora/products/crepe-d02-p01.jpg', 1, '96878141-5dc3-5a10-9a43-e27dd6ff289b'::uuid),
  ('crepe-d02-p02', 'crepe-d02', 'Navy Floral Frock', '/assets/fiora/products/crepe-d02-p02.jpg', 2, '870cc652-fff7-51aa-84cb-a2e84393322e'::uuid),
  ('crepe-d02-p03', 'crepe-d02', 'Gold Floral Frock', '/assets/fiora/products/crepe-d02-p03.jpg', 3, '09c9130d-1771-539d-81e5-38cd0f729767'::uuid),
  ('crepe-d02-p04', 'crepe-d02', 'Sage Check Frock', '/assets/fiora/products/crepe-d02-p04.jpg', 4, '43b6b934-8d4b-5143-ad31-55474357f401'::uuid),
  ('crepe-d03-p01', 'crepe-d03', 'Black Concentric Frock', '/assets/fiora/products/crepe-d03-p01.jpg', 1, '4f73493b-ee20-504b-af16-851a635c952b'::uuid),
  ('crepe-d03-p02', 'crepe-d03', 'Black Swirl Frock', '/assets/fiora/products/crepe-d03-p02.jpg', 2, '85a2a196-bf21-5758-b6a3-dd469f98df10'::uuid),
  ('crepe-d03-p03', 'crepe-d03', 'Gold Floral Frock', '/assets/fiora/products/crepe-d03-p03.jpg', 3, '0c54db04-bc8a-5f87-ab97-22fa5c177af1'::uuid),
  ('crepe-d03-p04', 'crepe-d03', 'Navy Floral Frock', '/assets/fiora/products/crepe-d03-p04.jpg', 4, '1810eab0-f398-5b3c-99b0-e961b522ea8a'::uuid)
ON CONFLICT (id) DO UPDATE SET design_id = EXCLUDED.design_id, name = EXCLUDED.name,
  image_url = EXCLUDED.image_url, sort_order = EXCLUDED.sort_order, product_id = EXCLUDED.product_id, is_active = true;
