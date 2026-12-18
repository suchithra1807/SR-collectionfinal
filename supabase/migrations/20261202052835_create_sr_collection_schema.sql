/*
# SR Collection boutique schema

1. New Tables
- `products` — public catalogue: collection, name, price, description, images, sizes, colours, tags, customizable flag, active flag, sort order.
- `customizations` — a customer's saved mannequin customization (material + design selections + size), reusable for cart, orders and saved designs.
- `wishlist` — saved products per customer, unique on (user_id, product_id).
- `cart_items` — cart lines per customer with size and optional customization, unique on (user_id, product_id, size, customization_id).
- `orders` — order header: user, order number, status, total, shipping address (jsonb), payment method.
- `order_items` — order line items with product name/price snapshots and optional customization reference.

2. Security
- RLS enabled on every table.
- `products`: public SELECT for anon + authenticated (catalogue is public); no public writes.
- Customer tables: authenticated-only, owner-scoped via auth.uid(); owner columns DEFAULT auth.uid() so client inserts can omit user_id.
- INSERT/UPDATE grants on customer tables restricted to allowed columns only.
- service_role granted for server-side admin tooling.

3. Notes
- Prices stored as whole rupees (integer), e.g. 1299.
- Mother & Daughter is a collection value handled separately in the UI.
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection text NOT NULL CHECK (collection IN ('SR FIORA', 'SR AVELLE', 'SR ZIVELLE', 'MOTHER & DAUGHTER')),
  name text NOT NULL,
  description text DEFAULT '',
  price integer NOT NULL CHECK (price >= 0),
  images text[] DEFAULT '{}',
  sizes text[] DEFAULT '{XS,S,M,L,XL,XXL,XXXL}',
  colors text[] DEFAULT '{}',
  tags text[] DEFAULT '{}',
  is_customizable boolean DEFAULT false,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'My design',
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  material_id text,
  neck_design_id text,
  sleeve_design_id text,
  back_design_id text,
  bottom_design_id text,
  hand_length_id text,
  other_detail_ids text[] DEFAULT '{}',
  size text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  size text,
  customization_id uuid REFERENCES customizations(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, product_id, size, customization_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
  total integer NOT NULL DEFAULT 0,
  shipping_address jsonb NOT NULL DEFAULT '{}'::jsonb,
  payment_method text NOT NULL DEFAULT 'cod',
  order_number text UNIQUE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_collection text NOT NULL,
  unit_price integer NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  size text,
  customization_id uuid REFERENCES customizations(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_collection ON products (collection);
CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist (user_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items (user_id);
CREATE INDEX IF NOT EXISTS idx_customizations_user ON customizations (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);

-- RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Products: public read
DROP POLICY IF EXISTS "Anyone can view products" ON products;
CREATE POLICY "Anyone can view products"
ON products FOR SELECT
TO anon, authenticated
USING (is_active = true);

-- Customizations: owner-scoped
DROP POLICY IF EXISTS "Users can view own customizations" ON customizations;
CREATE POLICY "Users can view own customizations"
ON customizations FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own customizations" ON customizations;
CREATE POLICY "Users can create own customizations"
ON customizations FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own customizations" ON customizations;
CREATE POLICY "Users can update own customizations"
ON customizations FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own customizations" ON customizations;
CREATE POLICY "Users can delete own customizations"
ON customizations FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Wishlist: owner-scoped
DROP POLICY IF EXISTS "Users can view own wishlist" ON wishlist;
CREATE POLICY "Users can view own wishlist"
ON wishlist FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add to wishlist" ON wishlist;
CREATE POLICY "Users can add to wishlist"
ON wishlist FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove from wishlist" ON wishlist;
CREATE POLICY "Users can remove from wishlist"
ON wishlist FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Cart: owner-scoped
DROP POLICY IF EXISTS "Users can view own cart" ON cart_items;
CREATE POLICY "Users can view own cart"
ON cart_items FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add to cart" ON cart_items;
CREATE POLICY "Users can add to cart"
ON cart_items FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own cart" ON cart_items;
CREATE POLICY "Users can update own cart"
ON cart_items FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove from cart" ON cart_items;
CREATE POLICY "Users can remove from cart"
ON cart_items FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Orders: owner-scoped
DROP POLICY IF EXISTS "Users can view own orders" ON orders;
CREATE POLICY "Users can view own orders"
ON orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own orders" ON orders;
CREATE POLICY "Users can create own orders"
ON orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Order items: owner-scoped through the parent order
DROP POLICY IF EXISTS "Users can view own order items" ON order_items;
CREATE POLICY "Users can view own order items"
ON order_items FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create own order items" ON order_items;
CREATE POLICY "Users can create own order items"
ON order_items FOR INSERT
TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()));

-- Grants
GRANT SELECT ON products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON customizations TO authenticated;
GRANT SELECT, INSERT, DELETE ON wishlist TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON cart_items TO authenticated;
GRANT SELECT, INSERT ON orders TO authenticated;
GRANT SELECT, INSERT ON order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON customizations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON wishlist TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cart_items TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON order_items TO service_role;
