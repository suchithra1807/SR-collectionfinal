/*
# SR ZIVELLE crepe design 03

Adds crepe design 03 to SR ZIVELLE (four products). Not for sale yet: is_active = false, price 0.
Set the price and switch it on when ready, for example:
  update public.products set price = 2500, price_max = 2800, is_active = true
  where collection = 'SR ZIVELLE' and images[1] like '%zivelle-crepe-d03%';
Re-running this migration updates the rows; nothing is duplicated.
*/

INSERT INTO public.fiora_designs (id, collection, material, name, sort_order) VALUES
  ('zivelle-crepe-d03', 'SR ZIVELLE', 'crepe', 'Design 03', 3)
ON CONFLICT (id) DO UPDATE SET collection = EXCLUDED.collection, material = EXCLUDED.material,
  name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, is_active = true;

INSERT INTO public.products (id, collection, name, description, price, price_max, images, sizes, is_active, sort_order) VALUES
  ('425c709f-10f7-5c19-9800-5073efae9511'::uuid, 'SR ZIVELLE', 'Black Concentric Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d03-p01.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 37),
  ('32199a9b-7326-58d6-8930-626b33b16310'::uuid, 'SR ZIVELLE', 'Black Swirl Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d03-p02.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 38),
  ('edc3d924-e612-5f10-a3b2-74aae33bda0a'::uuid, 'SR ZIVELLE', 'Gold Floral Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d03-p03.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 39),
  ('cbeebde8-2a3d-593e-b4fa-1aba6f7d7399'::uuid, 'SR ZIVELLE', 'Navy Floral Top', '', 0, NULL, ARRAY['/assets/fiora/products/zivelle-crepe-d03-p04.jpg'], ARRAY['XS','S','M','L','XL','XXL','XXXL'], false, 40)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, images = EXCLUDED.images, sizes = EXCLUDED.sizes,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.fiora_products (id, design_id, name, image_url, sort_order, product_id) VALUES
  ('zivelle-crepe-d03-p01', 'zivelle-crepe-d03', 'Black Concentric Top', '/assets/fiora/products/zivelle-crepe-d03-p01.jpg', 1, '425c709f-10f7-5c19-9800-5073efae9511'::uuid),
  ('zivelle-crepe-d03-p02', 'zivelle-crepe-d03', 'Black Swirl Top', '/assets/fiora/products/zivelle-crepe-d03-p02.jpg', 2, '32199a9b-7326-58d6-8930-626b33b16310'::uuid),
  ('zivelle-crepe-d03-p03', 'zivelle-crepe-d03', 'Gold Floral Top', '/assets/fiora/products/zivelle-crepe-d03-p03.jpg', 3, 'edc3d924-e612-5f10-a3b2-74aae33bda0a'::uuid),
  ('zivelle-crepe-d03-p04', 'zivelle-crepe-d03', 'Navy Floral Top', '/assets/fiora/products/zivelle-crepe-d03-p04.jpg', 4, 'cbeebde8-2a3d-593e-b4fa-1aba6f7d7399'::uuid)
ON CONFLICT (id) DO UPDATE SET design_id = EXCLUDED.design_id, name = EXCLUDED.name,
  image_url = EXCLUDED.image_url, sort_order = EXCLUDED.sort_order, product_id = EXCLUDED.product_id, is_active = true;
