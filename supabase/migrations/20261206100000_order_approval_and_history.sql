/*
# Order approval, full status list, activity history and alerts (phase 1)

- orders.status accepts the full fulfilment list. Existing values (pending, confirmed, shipped,
  delivered, cancelled) remain valid, so existing orders are not changed.
- approved_at, reviewed_by and rejection_reason record the owner's decision.
- order_events: a timestamped history of every order (placed, status changes, payment changes).
  Written only by database triggers. The owner sees all orders; customers see their own.
- notifications: alerts for the owner (new order) and for the customer (status changes).
- review_order(): the owner approves or rejects a pending order. Rejection needs a reason, and
  rejected orders return their stock through the existing cancel trigger.
*/

-- 1. Full status list (legacy values kept)
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (status IN (
  'pending', 'approved', 'vendor_assignment', 'manufacturing_accepted', 'fabric_preparation',
  'ready_for_stitching', 'stitching_accepted', 'stitching_in_progress', 'stitching_completed',
  'quality_check', 'packing', 'ready_for_dispatch', 'dispatched', 'in_transit', 'delivered',
  'on_hold', 'exception', 'cancelled',
  'confirmed', 'shipped'
));

-- 2. Decision fields
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS rejection_reason text;

-- 3. Activity history
CREATE TABLE IF NOT EXISTS public.order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  from_status text,
  to_status text,
  note text,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON public.order_events (order_id, created_at);
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Sellers view all order events" ON public.order_events;
CREATE POLICY "Sellers view all order events" ON public.order_events FOR SELECT TO authenticated
USING (public.is_seller());

DROP POLICY IF EXISTS "Customers view own order events" ON public.order_events;
CREATE POLICY "Customers view own order events" ON public.order_events FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));

GRANT SELECT ON public.order_events TO authenticated;

-- 4. Alerts
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_role text NOT NULL CHECK (recipient_role IN ('owner', 'customer')),
  recipient_user uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications (recipient_role, recipient_user, created_at);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT TO authenticated
USING (
  (recipient_role = 'owner' AND public.is_seller())
  OR (recipient_role = 'customer' AND recipient_user = auth.uid())
);

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read" ON public.notifications FOR UPDATE TO authenticated
USING (
  (recipient_role = 'owner' AND public.is_seller())
  OR (recipient_role = 'customer' AND recipient_user = auth.uid())
)
WITH CHECK (true);

GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

-- 5. Write history and alerts from the database itself
CREATE OR REPLACE FUNCTION public.record_order_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_events (order_id, event_type, to_status, note, actor_id)
    VALUES (NEW.id, 'order_placed', NEW.status, 'Order placed', auth.uid());

    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner', 'New order received',
            NEW.order_number || ' · ₹' || NEW.total || ' · awaiting your approval', NEW.id);

  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      INSERT INTO public.order_events (order_id, event_type, from_status, to_status, note, actor_id)
      VALUES (
        NEW.id,
        'status_changed',
        OLD.status,
        NEW.status,
        CASE WHEN NEW.status = 'cancelled' AND NEW.rejection_reason IS NOT NULL
             THEN 'Rejected: ' || NEW.rejection_reason END,
        auth.uid()
      );

      INSERT INTO public.notifications (recipient_role, recipient_user, title, body, order_id)
      VALUES (
        'customer',
        NEW.user_id,
        CASE WHEN NEW.status = 'approved' THEN 'Your order is approved'
             WHEN NEW.status = 'cancelled' THEN 'Your order was not accepted'
             ELSE 'Order update' END,
        NEW.order_number || ' · ' || replace(NEW.status, '_', ' ')
          || CASE WHEN NEW.status = 'cancelled' AND NEW.rejection_reason IS NOT NULL
                  THEN ' · ' || NEW.rejection_reason ELSE '' END,
        NEW.id
      );
    END IF;

    IF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
      INSERT INTO public.order_events (order_id, event_type, from_status, to_status, note, actor_id)
      VALUES (NEW.id, 'payment_changed', OLD.payment_status, NEW.payment_status, NULL, auth.uid());
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_record_activity_insert ON public.orders;
CREATE TRIGGER orders_record_activity_insert
AFTER INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.record_order_activity();

DROP TRIGGER IF EXISTS orders_record_activity_update ON public.orders;
CREATE TRIGGER orders_record_activity_update
AFTER UPDATE OF status, payment_status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.record_order_activity();

-- 6. The owner's decision on a pending order
CREATE OR REPLACE FUNCTION public.review_order(
  p_order_id uuid,
  p_decision text,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o public.orders%ROWTYPE;
BEGIN
  IF NOT public.is_seller() THEN
    RAISE EXCEPTION 'Not allowed.';
  END IF;

  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;
  IF o.status <> 'pending' THEN
    RAISE EXCEPTION 'Only orders awaiting approval can be reviewed. This order is %.', replace(o.status, '_', ' ');
  END IF;

  IF p_decision = 'approve' THEN
    UPDATE public.orders
       SET status = 'approved', approved_at = now(), reviewed_by = auth.uid()
     WHERE id = p_order_id;
  ELSIF p_decision = 'reject' THEN
    IF length(coalesce(trim(p_reason), '')) < 3 THEN
      RAISE EXCEPTION 'Please give a reason for rejecting the order.';
    END IF;
    UPDATE public.orders
       SET status = 'cancelled', rejection_reason = trim(p_reason), reviewed_by = auth.uid()
     WHERE id = p_order_id;
  ELSE
    RAISE EXCEPTION 'Unknown decision.';
  END IF;

  RETURN jsonb_build_object('status', (SELECT status FROM public.orders WHERE id = p_order_id));
END;
$$;

REVOKE ALL ON FUNCTION public.review_order(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_order(uuid, text, text) TO authenticated;
