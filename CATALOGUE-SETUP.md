# SR Collections product catalogue

The customer storefront now displays **only real products published in Supabase**. It does not fall back to the starter/demo JSON catalogue. When the products table is empty, customers see a 'collection is being prepared' message instead of invented products.

## Add real products

1. Open the Supabase project connected to this website.
2. Open **Table Editor → products → Insert row**.
3. Add one product per row. Required field: `collection` (must be one of `SR FIORA`, `SR AVELLE`, `SR ZIVELLE`, `MOTHER & DAUGHTER`), `name`, and `price`.
4. Use `1299` for `price`, set `is_active` to `true`, and add actual public image URLs to `images` (text array) when available.
5. Set `sizes` to `{XS,S,M,L,XL,XXL,XXXL}` for co-ord sets. For other products, enter the sizes you actually offer.
6. Save the row. Refresh the Shop page; active products will appear automatically.

Do not insert sample/demo products. Upload only actual SR Collections stock/material photos. The current project does not yet include a complete seller upload dashboard, so product entry is through the Supabase Table Editor until that is implemented.

## Database migrations

Apply the migration files in filename order only if they have not already been applied. The `20261202080000_remove_demo_catalogue.sql` migration removes the exact sample product names from the earlier starter catalogue. It does not delete other product rows.
