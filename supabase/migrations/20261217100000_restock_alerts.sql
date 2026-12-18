/*
# Restock alerts

- restock_requests: a signed-in customer asks to be told when a sold-out size is back.
- request_restock(product, size): records the request. Only for active products, sizes of that
  product, and sizes that are currently sold out.
- When stock for a size goes above zero, every pending request for that size gets a notification in
  the customer's account (notifications), and the request is closed. Nothing is sent by email.
- Customers see and manage only their own requests.
*/

CREATE TABLE IF NOT EXISTS public.restock_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  size text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  UNIQUE (user_id, product_id, size)
);

CREATE INDEX IF NOT EXISTS idx_restock_pending ON public.restock_requests (product_id, size) WHERE notified_at IS NULL;

ALTER TABLE public.restock_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers view own restock requests" ON public.restock_requests;
CREATE POLICY "Customers view own restock requests"
ON public.restock_requests FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Customers delete own restock requests" ON public.restock_requests;
CREATE POLICY "Customers delete own restock requests"
ON public.restock_requests FOR DELETE TO authenticated
USING (user_id = auth.uid());

GRANT SELECT, DELETE ON public.restock_requests TO authenticated;

-- Records a request. Refuses sizes that are in stock or not offered for the product.
CREATE OR REPLACE FUNCTION public.request_restock(p_product_id uuid, p_size text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  v_qty integer;
  v_tracked boolean;
  v_offered boolean;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to get restock alerts.';
  END IF;

  SELECT p_size = ANY (p.sizes) INTO v_offered
    FROM public.products p WHERE p.id = p_product_id AND p.is_active = true;
  IF NOT coalesce(v_offered, false) THEN
    RAISE EXCEPTION 'This size is not available for this piece.';
  END IF;

  -- Same rule as the size buttons: a product that tracks stock is sold out for any size with no
  -- stock. A product that does not track stock is always available.
  SELECT EXISTS (SELECT 1 FROM public.product_stock WHERE product_id = p_product_id) INTO v_tracked;
  SELECT coalesce(sum(quantity), 0)::integer INTO v_qty
    FROM public.product_stock
   WHERE product_id = p_product_id AND size = p_size;
  IF NOT v_tracked OR v_qty > 0 THEN
    RAISE EXCEPTION 'This size is in stock. You can add it to your bag.';
  END IF;

  INSERT INTO public.restock_requests (user_id, product_id, size)
  VALUES (uid, p_product_id, p_size)
  ON CONFLICT (user_id, product_id, size) DO UPDATE SET notified_at = NULL, created_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.request_restock(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_restock(uuid, text) TO authenticated;

-- When a size has stock again, notify everyone waiting for it, once.
CREATE OR REPLACE FUNCTION public.notify_restock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total integer;
  v_name text;
  r record;
BEGIN
  SELECT coalesce(sum(quantity), 0)::integer INTO v_total
    FROM public.product_stock
   WHERE product_id = NEW.product_id AND size = NEW.size;
  IF v_total <= 0 THEN
    RETURN NEW;
  END IF;

  SELECT name INTO v_name FROM public.products WHERE id = NEW.product_id;

  FOR r IN
    SELECT id, user_id FROM public.restock_requests
     WHERE product_id = NEW.product_id AND size = NEW.size AND notified_at IS NULL
  LOOP
    INSERT INTO public.notifications (recipient_role, recipient_user, title, body)
    VALUES (
      'customer',
      r.user_id,
      'Back in stock: ' || coalesce(v_name, 'your piece'),
      'Size ' || NEW.size || ' is available again. Add it to your bag before it sells out.'
    );
    UPDATE public.restock_requests SET notified_at = now() WHERE id = r.id;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_restock ON public.product_stock;
CREATE TRIGGER trg_notify_restock
AFTER INSERT OR UPDATE OF quantity ON public.product_stock
FOR EACH ROW EXECUTE FUNCTION public.notify_restock();
