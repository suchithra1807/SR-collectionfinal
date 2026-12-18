/*
# Automation, retries and exception alerts (phase 3)

1. business_settings: owner-editable timings (production days, vendor response time, stall time,
   low-stock threshold). Defaults are set here and can be changed in the dashboard.
2. Orders get a due date when the owner approves them.
3. Routing retries: when no vendor is free, the order is retried on every check, not left stuck.
   Alerts are sent once, not on every check.
4. run_order_checks(): one function that does everything below. It is called by pg_cron every
   15 minutes if the extension is enabled, and by the "Check now" button for the owner.
   - Vendor did not respond in time → offer the job to the next eligible vendor.
   - Accepted job with no activity for too long → alert the owner.
   - Order past its due date and not delivered → alert the owner.
   - Order in "Needs attention" → retry assignment.
5. Low stock: the owner is alerted when a size drops to the threshold.
*/

-- 1. Settings
CREATE TABLE IF NOT EXISTS public.business_settings (
  key text PRIMARY KEY,
  value numeric NOT NULL,
  label text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.business_settings (key, value, label) VALUES
  ('production_days', 10, 'Production time after approval (days)'),
  ('vendor_response_hours', 24, 'Hours a vendor has to accept or reject a job'),
  ('stall_hours', 48, 'Hours without activity before a job is flagged'),
  ('low_stock_threshold', 3, 'Pieces left that count as low stock')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Sellers manage settings" ON public.business_settings;
CREATE POLICY "Sellers manage settings" ON public.business_settings FOR ALL TO authenticated
USING (public.is_seller()) WITH CHECK (public.is_seller());
GRANT SELECT, UPDATE ON public.business_settings TO authenticated;

CREATE OR REPLACE FUNCTION public.get_setting(p_key text)
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT value FROM public.business_settings WHERE key = p_key;
$$;

-- 2. Due date
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS due_at timestamptz;

-- The owner's approval now sets the due date too
CREATE OR REPLACE FUNCTION public.review_order(p_order_id uuid, p_decision text, p_reason text DEFAULT NULL)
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
       SET status = 'approved',
           approved_at = now(),
           reviewed_by = auth.uid(),
           due_at = now() + make_interval(days => public.get_setting('production_days')::int)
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

-- 3. Routing with retries and no repeated alerts
CREATE OR REPLACE FUNCTION public.assign_stage(p_order uuid, p_stage text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o public.orders%ROWTYPE;
  v_needs text[];
  v_cap_kind text;
  v_vendor uuid;
  v_job uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.order_assignments
             WHERE order_id = p_order AND stage = p_stage AND status IN ('offered', 'accepted')) THEN
    RETURN NULL;
  END IF;

  SELECT * INTO o FROM public.orders WHERE id = p_order;
  IF NOT FOUND OR o.status IN ('cancelled', 'delivered') THEN
    RETURN NULL;
  END IF;

  IF p_stage = 'manufacturing' THEN
    v_cap_kind := 'fabric';
    v_needs := ARRAY(
      SELECT DISTINCT lower(coalesce(sm.fabric_category, sm.name))
      FROM public.order_items oi
      JOIN public.customizations c ON c.id = oi.customization_id
      JOIN public.studio_materials sm ON sm.id = c.catalogue_material_id
      WHERE oi.order_id = p_order
    );
  ELSE
    v_cap_kind := 'garment';
    v_needs := ARRAY(
      SELECT DISTINCT lower(oi.product_collection)
      FROM public.order_items oi
      WHERE oi.order_id = p_order AND oi.product_collection IS NOT NULL AND oi.product_collection <> ''
    );
  END IF;

  SELECT v.id INTO v_vendor
  FROM public.vendors v
  WHERE v.kind = p_stage
    AND v.is_active
    AND coalesce(array_length(v_needs, 1), 0) > 0
    AND (SELECT count(*) FROM public.order_assignments a
          WHERE a.vendor_id = v.id AND a.status IN ('offered', 'accepted')) < v.capacity
    AND NOT EXISTS (SELECT 1 FROM public.order_assignments r
                    WHERE r.order_id = p_order AND r.stage = p_stage
                      AND r.vendor_id = v.id AND r.status = 'rejected')
    AND NOT EXISTS (
      SELECT 1 FROM unnest(v_needs) AS need
      WHERE NOT EXISTS (SELECT 1 FROM public.vendor_capabilities vc
                        WHERE vc.vendor_id = v.id AND vc.kind = v_cap_kind AND lower(vc.value) = need)
    )
  ORDER BY v.priority, v.created_at
  LIMIT 1;

  IF v_vendor IS NULL THEN
    UPDATE public.orders SET status = 'exception' WHERE id = p_order AND status <> 'exception';
    -- Alert once per order and stage per 6 hours; the retry keeps trying in the background
    IF NOT EXISTS (SELECT 1 FROM public.notifications
                   WHERE order_id = p_order AND recipient_role = 'owner'
                     AND title = 'No eligible ' || p_stage || ' vendor'
                     AND created_at > now() - interval '6 hours') THEN
      INSERT INTO public.notifications (recipient_role, title, body, order_id)
      VALUES ('owner', 'No eligible ' || p_stage || ' vendor',
              o.order_number || ' needs your attention. Assign a vendor manually in Orders, or it will be retried automatically.',
              p_order);
    END IF;
    RETURN NULL;
  END IF;

  INSERT INTO public.order_assignments (order_id, vendor_id, stage, status, assigned_by)
  VALUES (p_order, v_vendor, p_stage, 'offered', 'system')
  RETURNING id INTO v_job;

  IF p_stage = 'manufacturing' THEN
    UPDATE public.orders SET status = 'vendor_assignment' WHERE id = p_order;
  ELSIF o.status = 'exception' THEN
    UPDATE public.orders SET status = 'ready_for_stitching' WHERE id = p_order;
  END IF;

  INSERT INTO public.notifications (recipient_role, recipient_user, title, body, order_id)
  SELECT 'vendor', v.user_id, 'New job assigned',
         o.order_number || ' · ' || p_stage || ' · please accept or reject', p_order
  FROM public.vendors v WHERE v.id = v_vendor AND v.user_id IS NOT NULL;

  RETURN v_job;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_stage(uuid, text) FROM PUBLIC, anon, authenticated;

-- 4. The scheduled check
CREATE OR REPLACE FUNCTION public.run_order_checks()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a record;
  o record;
  v_reassigned integer := 0;
  v_stalled integer := 0;
  v_overdue integer := 0;
  v_retried integer := 0;
  v_stage text;
BEGIN
  -- a) Offers nobody answered in time: hand them to the next eligible vendor
  FOR a IN
    SELECT x.*, ord.order_number FROM public.order_assignments x
    JOIN public.orders ord ON ord.id = x.order_id
    WHERE x.status = 'offered'
      AND x.offered_at < now() - make_interval(hours => public.get_setting('vendor_response_hours')::int)
  LOOP
    UPDATE public.order_assignments
       SET status = 'rejected', rejection_reason = 'No response in time', responded_at = now()
     WHERE id = a.id;
    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner', 'Vendor did not respond', a.order_number || ' · ' || a.stage || ' job passed to the next vendor', a.order_id);
    PERFORM public.assign_stage(a.order_id, a.stage);
    v_reassigned := v_reassigned + 1;
  END LOOP;

  -- b) Accepted jobs with no activity for too long: alert the owner once per day
  FOR a IN
    SELECT x.*, ord.order_number,
           (SELECT max(e.created_at) FROM public.order_events e WHERE e.order_id = x.order_id) AS last_activity
    FROM public.order_assignments x
    JOIN public.orders ord ON ord.id = x.order_id
    WHERE x.status = 'accepted'
  LOOP
    IF coalesce(a.last_activity, a.responded_at, a.offered_at)
         < now() - make_interval(hours => public.get_setting('stall_hours')::int)
       AND NOT EXISTS (SELECT 1 FROM public.notifications n
                       WHERE n.order_id = a.order_id AND n.title LIKE 'Stalled%'
                         AND n.created_at > now() - interval '24 hours') THEN
      INSERT INTO public.notifications (recipient_role, title, body, order_id)
      VALUES ('owner', 'Stalled: ' || a.stage || ' job', a.order_number || ' · no progress for a while. Check with the vendor.', a.order_id);
      v_stalled := v_stalled + 1;
    END IF;
  END LOOP;

  -- c) Orders past their due date
  FOR o IN
    SELECT ord.id, ord.order_number FROM public.orders ord
    WHERE ord.due_at IS NOT NULL AND ord.due_at < now()
      AND ord.status NOT IN ('delivered', 'cancelled')
      AND NOT EXISTS (SELECT 1 FROM public.notifications n
                      WHERE n.order_id = ord.id AND n.title = 'Order is overdue'
                        AND n.created_at > now() - interval '24 hours')
  LOOP
    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner', 'Order is overdue', o.order_number || ' is past its due date', o.id);
    v_overdue := v_overdue + 1;
  END LOOP;

  -- d) Orders waiting in "Needs attention": try again now that capacity may have changed
  FOR o IN
    SELECT ord.id FROM public.orders ord WHERE ord.status = 'exception'
  LOOP
    v_stage := CASE WHEN EXISTS (SELECT 1 FROM public.order_assignments x
                                 WHERE x.order_id = o.id AND x.stage = 'manufacturing' AND x.status = 'completed')
                    THEN 'stitching' ELSE 'manufacturing' END;
    IF public.assign_stage(o.id, v_stage) IS NOT NULL THEN
      v_retried := v_retried + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('reassigned', v_reassigned, 'stalled', v_stalled,
                            'overdue', v_overdue, 'retried', v_retried);
END;
$$;
REVOKE ALL ON FUNCTION public.run_order_checks() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.run_order_checks() TO authenticated;

-- The owner's "Check now" button calls this; it refuses anyone who is not a seller
CREATE OR REPLACE FUNCTION public.owner_run_checks()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_seller() THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  RETURN public.run_order_checks();
END;
$$;
REVOKE ALL ON FUNCTION public.owner_run_checks() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_run_checks() TO authenticated;

-- Automatic schedule (only if the pg_cron extension is enabled in Supabase)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sr-order-checks') THEN
      PERFORM cron.unschedule('sr-order-checks');
    END IF;
    PERFORM cron.schedule('sr-order-checks', '*/15 * * * *', 'select public.run_order_checks();');
  END IF;
END $$;

-- 5. Low stock alert
CREATE OR REPLACE FUNCTION public.warn_low_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_threshold numeric := public.get_setting('low_stock_threshold');
BEGIN
  IF NEW.quantity <= v_threshold AND (OLD.quantity IS NULL OR OLD.quantity > v_threshold) THEN
    SELECT name INTO v_name FROM public.products WHERE id = NEW.product_id;
    INSERT INTO public.notifications (recipient_role, title, body)
    VALUES ('owner', 'Low stock',
            coalesce(v_name, 'A product') || ' · ' || NEW.size
              || CASE WHEN NEW.color <> '' THEN ' · ' || NEW.color ELSE '' END
              || ' · ' || NEW.quantity || ' left');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS product_stock_low_stock ON public.product_stock;
CREATE TRIGGER product_stock_low_stock
AFTER UPDATE OF quantity ON public.product_stock
FOR EACH ROW EXECUTE FUNCTION public.warn_low_stock();
