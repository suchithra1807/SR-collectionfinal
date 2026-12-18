/*
 * Remove only the sample/demo products previously inserted by the starter seed migration.
 * Real products uploaded by SR Collections are not affected unless they use one of these exact demo names.
 */
DELETE FROM public.products
WHERE name IN (
  'Rosalind Floral Frock', 'Aurelia Tiered Frock', 'Seraphina Velvet Frock',
  'Celestine Georgette Frock', 'Primrose Polka Frock', 'Lumi Chanderi Frock',
  'Sage Gingham Co-ord', 'Indigo Ikat Co-ord', 'Blush Stripe Co-ord',
  'Mustard Bandhani Co-ord', 'Teal Paisley Co-ord', 'Charcoal Crepe Co-ord',
  'Kiran Bandhani Kurti', 'Meher Floral Kurti', 'Noor Ikat Kurti',
  'Tara Stripe Kurti', 'Zoya Brocade Kurti', 'Anaya Paisley Kurti',
  'Rose Garden Twinning Set', 'Emerald Festive Twinning Set',
  'Ivory Chanderi Twinning Set', 'Coral Polka Twinning Set'
);
