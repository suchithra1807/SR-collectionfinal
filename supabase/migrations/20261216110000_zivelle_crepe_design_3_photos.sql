/*
# SR ZIVELLE crepe design 03: new photographs and names

Replaces the four crepe design 03 photographs and names for SR ZIVELLE.
Stays not for sale until its price is set (see SR-ZIVELLE-crepe-design-3.sql).
Run once. Re-running changes nothing further.
*/

update public.products set name = 'Maroon Star Diamond Top', images = ARRAY['/assets/fiora/products/zivelle-crepe-d03-v2-p01.jpg'] where id = '425c709f-10f7-5c19-9800-5073efae9511'::uuid;
update public.fiora_products set name = 'Maroon Star Diamond Top', image_url = '/assets/fiora/products/zivelle-crepe-d03-v2-p01.jpg' where id = 'zivelle-crepe-d03-p01';
update public.products set name = 'Grey Leaf Print Top', images = ARRAY['/assets/fiora/products/zivelle-crepe-d03-v2-p02.jpg'] where id = '32199a9b-7326-58d6-8930-626b33b16310'::uuid;
update public.fiora_products set name = 'Grey Leaf Print Top', image_url = '/assets/fiora/products/zivelle-crepe-d03-v2-p02.jpg' where id = 'zivelle-crepe-d03-p02';
update public.products set name = 'Red Navy Scallop Top', images = ARRAY['/assets/fiora/products/zivelle-crepe-d03-v2-p03.jpg'] where id = 'edc3d924-e612-5f10-a3b2-74aae33bda0a'::uuid;
update public.fiora_products set name = 'Red Navy Scallop Top', image_url = '/assets/fiora/products/zivelle-crepe-d03-v2-p03.jpg' where id = 'zivelle-crepe-d03-p03';
update public.products set name = 'Blue Floral Top', images = ARRAY['/assets/fiora/products/zivelle-crepe-d03-v2-p04.jpg'] where id = 'cbeebde8-2a3d-593e-b4fa-1aba6f7d7399'::uuid;
update public.fiora_products set name = 'Blue Floral Top', image_url = '/assets/fiora/products/zivelle-crepe-d03-v2-p04.jpg' where id = 'zivelle-crepe-d03-p04';
