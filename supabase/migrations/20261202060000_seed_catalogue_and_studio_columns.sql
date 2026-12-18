/*
 * SR Collections catalogue setup.
 * Keep the catalogue empty until the owner uploads real products.
 * This migration only adds columns required by the existing studio and checkout.
 */
ALTER TABLE customizations ADD COLUMN IF NOT EXISTS collection text;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS customization_summary text;
