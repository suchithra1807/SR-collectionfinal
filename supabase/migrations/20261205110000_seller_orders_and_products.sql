/*
# Seller dashboard: orders received and product management

- Sellers can read all orders, order items and customer designs (customizations), so they can
  prepare what was ordered.
- Sellers can change an order's status (pending, confirmed, shipped, delivered, cancelled).
- Sellers can add products and edit them (price, details, visibility in store).
- Customers keep their existing access. Only rows the seller is allowed to change are affected.
*/

-- Orders received
DROP POLICY IF EXISTS "Sellers can view all orders" ON public.orders;
CREATE POLICY "Sellers can view all orders"
ON public.orders FOR SELECT TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Sellers can update order status" ON public.orders;
CREATE POLICY "Sellers can update order status"
ON public.orders FOR UPDATE TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Sellers can view all order items" ON public.order_items;
CREATE POLICY "Sellers can view all order items"
ON public.order_items FOR SELECT TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Sellers can view customer designs" ON public.customizations;
CREATE POLICY "Sellers can view customer designs"
ON public.customizations FOR SELECT TO authenticated
USING (public.is_seller());

GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;
GRANT SELECT ON public.customizations TO authenticated;

-- Products: add and edit
DROP POLICY IF EXISTS "Sellers can add products" ON public.products;
CREATE POLICY "Sellers can add products"
ON public.products FOR INSERT TO authenticated
WITH CHECK (public.is_seller());

DROP POLICY IF EXISTS "Sellers can edit products" ON public.products;
CREATE POLICY "Sellers can edit products"
ON public.products FOR UPDATE TO authenticated
USING (public.is_seller())
WITH CHECK (public.is_seller());

GRANT INSERT, UPDATE ON public.products TO authenticated;
