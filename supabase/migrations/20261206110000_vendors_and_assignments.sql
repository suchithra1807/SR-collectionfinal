/*
# Vendor management, assignment and vendor portal data (phase 2)

Nothing here adds vendors or capabilities. The owner enters them in the seller dashboard.

1. vendors: manufacturing units and stitching units. Each vendor gets its own login (user_id).
2. vendor_capabilities: what a vendor can do.
   - kind 'fabric' matches a fabric (for example Cotton, Viscose, Satin, Crepe).
   - kind 'garment' matches a collection (for example SR FIORA) for stitching.
3. order_assignments: which vendor has which job. One active job per order and stage (partial
   unique index), so the same job cannot be handed out twice.
4. Routing: when the owner approves an order, a manufacturing vendor is chosen automatically:
   active, has capacity, can do every fabric in the order, and has not already rejected it.
   When fabric is ready, a stitching vendor is chosen in the same way. If nobody is eligible, the
   order goes to "Needs attention" and the owner is alerted. Nothing is dropped silently.
5. Vendors only see their own jobs, and never the customer's name, address or payment details.
*/

-- 0. Notifications can also go to vendors
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_recipient_role_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_recipient_role_check
  CHECK (recipient_role IN ('owner', 'customer', 'vendor'));

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT TO authenticated
USING (
  (recipient_role = 'owner' AND public.is_seller())
  OR (recipient_role = 'customer' AND recipient_user = auth.uid())
  OR (recipient_role = 'vendor' AND recipient_user = auth.uid())
);

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read" ON public.notifications FOR UPDATE TO authenticated
USING (
  (recipient_role = 'owner' AND public.is_seller())
  OR (recipient_role = 'customer' AND recipient_user = auth.uid())
  OR (recipient_role = 'vendor' AND recipient_user = auth.uid())
)
WITH CHECK (true);

-- 1. Fabric category on materials (defaults to the material name when empty)
ALTER TABLE public.studio_materials ADD COLUMN IF NOT EXISTS fabric_category text;
UPDATE public.studio_materials SET fabric_category = 'Cotton'
WHERE collection = 'SR AVELLE' AND name LIKE 'Cotton %' AND fabric_category IS NULL;

-- 2. Vendors and capabilities
CREATE TABLE IF NOT EXISTS public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('manufacturing', 'stitching')),
  name text NOT NULL,
  city text,
  contact_phone text,
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  capacity integer NOT NULL DEFAULT 5 CHECK (capacity >= 0),
  priority integer NOT NULL DEFAULT 100,
  lead_days integer NOT NULL DEFAULT 7 CHECK (lead_days > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vendor_capabilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('fabric', 'garment')),
  value text NOT NULL,
  UNIQUE (vendor_id, kind, value)
);

-- 3. Assignments and vendor photos
CREATE TABLE IF NOT EXISTS public.order_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  stage text NOT NULL CHECK (stage IN ('manufacturing', 'stitching')),
  status text NOT NULL DEFAULT 'offered'
    CHECK (status IN ('offered', 'accepted', 'rejected', 'completed', 'reassigned')),
  assigned_by text NOT NULL DEFAULT 'system' CHECK (assigned_by IN ('system', 'owner')),
  rejection_reason text,
  offered_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  completed_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_job_per_stage
  ON public.order_assignments (order_id, stage) WHERE status IN ('offered', 'accepted');
CREATE INDEX IF NOT EXISTS idx_assignments_vendor ON public.order_assignments (vendor_id, status);

CREATE TABLE IF NOT EXISTS public.assignment_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.order_assignments(id) ON DELETE CASCADE,
  path text NOT NULL,
  note text,
  uploaded_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_capabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_photos ENABLE ROW LEVEL SECURITY;

-- Current vendor (for a signed-in vendor login)
CREATE OR REPLACE FUNCTION public.current_vendor_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.vendors WHERE user_id = auth.uid() AND is_active = true LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.current_vendor_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_vendor_id() TO authenticated;

-- Owner manages vendors
DROP POLICY IF EXISTS "Sellers manage vendors" ON public.vendors;
CREATE POLICY "Sellers manage vendors" ON public.vendors FOR ALL TO authenticated
USING (public.is_seller()) WITH CHECK (public.is_seller());
DROP POLICY IF EXISTS "Vendors view own record" ON public.vendors;
CREATE POLICY "Vendors view own record" ON public.vendors FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Sellers manage vendor capabilities" ON public.vendor_capabilities;
CREATE POLICY "Sellers manage vendor capabilities" ON public.vendor_capabilities FOR ALL TO authenticated
USING (public.is_seller()) WITH CHECK (public.is_seller());
DROP POLICY IF EXISTS "Vendors view own capabilities" ON public.vendor_capabilities;
CREATE POLICY "Vendors view own capabilities" ON public.vendor_capabilities FOR SELECT TO authenticated
USING (vendor_id = public.current_vendor_id());

DROP POLICY IF EXISTS "Sellers view all assignments" ON public.order_assignments;
CREATE POLICY "Sellers view all assignments" ON public.order_assignments FOR SELECT TO authenticated
USING (public.is_seller());
DROP POLICY IF EXISTS "Vendors view own assignments" ON public.order_assignments;
CREATE POLICY "Vendors view own assignments" ON public.order_assignments FOR SELECT TO authenticated
USING (vendor_id = public.current_vendor_id());

DROP POLICY IF EXISTS "Sellers view assignment photos" ON public.assignment_photos;
CREATE POLICY "Sellers view assignment photos" ON public.assignment_photos FOR SELECT TO authenticated
USING (public.is_seller());
DROP POLICY IF EXISTS "Vendors view own assignment photos" ON public.assignment_photos;
CREATE POLICY "Vendors view own assignment photos" ON public.assignment_photos FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.order_assignments a
               WHERE a.id = assignment_id AND a.vendor_id = public.current_vendor_id()));
DROP POLICY IF EXISTS "Vendors add photos to own jobs" ON public.assignment_photos;
CREATE POLICY "Vendors add photos to own jobs" ON public.assignment_photos FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.order_assignments a
                    WHERE a.id = assignment_id AND a.vendor_id = public.current_vendor_id()));

GRANT SELECT ON public.vendors, public.vendor_capabilities, public.order_assignments, public.assignment_photos TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.vendors, public.vendor_capabilities TO authenticated;
GRANT INSERT, UPDATE ON public.order_assignments TO authenticated;
GRANT INSERT ON public.assignment_photos TO authenticated;

-- 4. Photo storage (private): each vendor only reaches its own job folder
INSERT INTO storage.buckets (id, name, public)
VALUES ('vendor-uploads', 'vendor-uploads', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Sellers read vendor uploads" ON storage.objects;
CREATE POLICY "Sellers read vendor uploads" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vendor-uploads' AND public.is_seller());

DROP POLICY IF EXISTS "Vendors read own job uploads" ON storage.objects;
CREATE POLICY "Vendors read own job uploads" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vendor-uploads' AND EXISTS (
  SELECT 1 FROM public.order_assignments a
  WHERE a.id::text = (storage.foldername(name))[1] AND a.vendor_id = public.current_vendor_id()));

DROP POLICY IF EXISTS "Vendors upload to own job folder" ON storage.objects;
CREATE POLICY "Vendors upload to own job folder" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'vendor-uploads' AND EXISTS (
  SELECT 1 FROM public.order_assignments a
  WHERE a.id::text = (storage.foldername(name))[1] AND a.vendor_id = public.current_vendor_id()));

-- 5. Routing: choose the next eligible vendor for a stage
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
  -- Duplicate protection: never hand out a second active job for the same stage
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
    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner',
            'No eligible ' || p_stage || ' vendor',
            o.order_number || ' needs your attention. Assign a vendor manually in Orders.',
            p_order);
    RETURN NULL;
  END IF;

  INSERT INTO public.order_assignments (order_id, vendor_id, stage, status, assigned_by)
  VALUES (p_order, v_vendor, p_stage, 'offered', 'system')
  RETURNING id INTO v_job;

  IF p_stage = 'manufacturing' THEN
    UPDATE public.orders SET status = 'vendor_assignment' WHERE id = p_order;
  END IF;

  INSERT INTO public.notifications (recipient_role, recipient_user, title, body, order_id)
  SELECT 'vendor', v.user_id, 'New job assigned',
         o.order_number || ' · ' || p_stage || ' · please accept or reject', p_order
  FROM public.vendors v WHERE v.id = v_vendor AND v.user_id IS NOT NULL;

  RETURN v_job;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_stage(uuid, text) FROM PUBLIC, anon, authenticated;

-- Route automatically when the owner approves, and when fabric is ready for stitching
CREATE OR REPLACE FUNCTION public.route_order_workflow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'approved' THEN
      PERFORM public.assign_stage(NEW.id, 'manufacturing');
    ELSIF NEW.status = 'ready_for_stitching' THEN
      PERFORM public.assign_stage(NEW.id, 'stitching');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_route_workflow ON public.orders;
CREATE TRIGGER orders_route_workflow
AFTER UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.route_order_workflow();

-- 6. Vendor answers a job
CREATE OR REPLACE FUNCTION public.vendor_respond(p_assignment uuid, p_accept boolean, p_reason text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a public.order_assignments%ROWTYPE;
  v_me uuid := public.current_vendor_id();
  v_order text;
  v_vendor_name text;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT * INTO a FROM public.order_assignments WHERE id = p_assignment FOR UPDATE;
  IF NOT FOUND OR a.vendor_id <> v_me THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  IF a.status <> 'offered' THEN RAISE EXCEPTION 'This job has already been answered.'; END IF;

  SELECT order_number INTO v_order FROM public.orders WHERE id = a.order_id;
  SELECT name INTO v_vendor_name FROM public.vendors WHERE id = v_me;

  IF p_accept THEN
    UPDATE public.order_assignments SET status = 'accepted', responded_at = now() WHERE id = a.id;
    UPDATE public.orders
       SET status = CASE WHEN a.stage = 'manufacturing' THEN 'manufacturing_accepted' ELSE 'stitching_accepted' END
     WHERE id = a.order_id;
    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner', v_vendor_name || ' accepted a ' || a.stage || ' job', v_order, a.order_id);
  ELSE
    IF length(trim(coalesce(p_reason, ''))) < 3 THEN
      RAISE EXCEPTION 'Please give a reason for rejecting this job.';
    END IF;
    UPDATE public.order_assignments
       SET status = 'rejected', rejection_reason = trim(p_reason), responded_at = now()
     WHERE id = a.id;
    INSERT INTO public.notifications (recipient_role, title, body, order_id)
    VALUES ('owner', v_vendor_name || ' rejected a ' || a.stage || ' job',
            v_order || ' · ' || trim(p_reason), a.order_id);
    -- Offer it to the next eligible vendor (or alert the owner)
    PERFORM public.assign_stage(a.order_id, a.stage);
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE ALL ON FUNCTION public.vendor_respond(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_respond(uuid, boolean, text) TO authenticated;

-- 7. Vendor moves its own job forward
CREATE OR REPLACE FUNCTION public.vendor_progress(p_assignment uuid, p_to text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a public.order_assignments%ROWTYPE;
  o public.orders%ROWTYPE;
  v_me uuid := public.current_vendor_id();
  v_vendor_name text;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT * INTO a FROM public.order_assignments WHERE id = p_assignment FOR UPDATE;
  IF NOT FOUND OR a.vendor_id <> v_me THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  IF a.status <> 'accepted' THEN RAISE EXCEPTION 'Accept the job before updating its progress.'; END IF;
  SELECT * INTO o FROM public.orders WHERE id = a.order_id FOR UPDATE;
  SELECT name INTO v_vendor_name FROM public.vendors WHERE id = v_me;

  IF a.stage = 'manufacturing' THEN
    IF p_to = 'fabric_preparation' AND o.status = 'manufacturing_accepted' THEN
      UPDATE public.orders SET status = 'fabric_preparation' WHERE id = o.id;
    ELSIF p_to = 'ready_for_stitching' AND o.status = 'fabric_preparation' THEN
      UPDATE public.order_assignments SET status = 'completed', completed_at = now() WHERE id = a.id;
      UPDATE public.orders SET status = 'ready_for_stitching' WHERE id = o.id;
      INSERT INTO public.notifications (recipient_role, title, body, order_id)
      VALUES ('owner', 'Fabric ready from ' || v_vendor_name, o.order_number || ' · handing over for stitching', o.id);
    ELSE
      RAISE EXCEPTION 'That step is not available for this job.';
    END IF;
  ELSE
    IF p_to = 'stitching_in_progress' AND o.status = 'stitching_accepted' THEN
      UPDATE public.orders SET status = 'stitching_in_progress' WHERE id = o.id;
    ELSIF p_to = 'stitching_completed' AND o.status = 'stitching_in_progress' THEN
      UPDATE public.order_assignments SET status = 'completed', completed_at = now() WHERE id = a.id;
      UPDATE public.orders SET status = 'stitching_completed' WHERE id = o.id;
      INSERT INTO public.notifications (recipient_role, title, body, order_id)
      VALUES ('owner', 'Stitching completed by ' || v_vendor_name, o.order_number || ' · ready for quality check', o.id);
    ELSE
      RAISE EXCEPTION 'That step is not available for this job.';
    END IF;
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;
REVOKE ALL ON FUNCTION public.vendor_progress(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_progress(uuid, text) TO authenticated;

-- 8. What a vendor may see about its job (no customer identity, address or payment)
CREATE OR REPLACE FUNCTION public.vendor_job_detail(p_assignment uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a public.order_assignments%ROWTYPE;
  o public.orders%ROWTYPE;
  v_me uuid := public.current_vendor_id();
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT * INTO a FROM public.order_assignments WHERE id = p_assignment;
  IF NOT FOUND OR a.vendor_id <> v_me THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT * INTO o FROM public.orders WHERE id = a.order_id;

  RETURN jsonb_build_object(
    'job', jsonb_build_object(
      'id', a.id, 'stage', a.stage, 'status', a.status, 'offered_at', a.offered_at,
      'rejection_reason', a.rejection_reason),
    'order', jsonb_build_object(
      'order_number', o.order_number, 'status', o.status, 'created_at', o.created_at),
    'items', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'product', oi.product_name,
        'collection', oi.product_collection,
        'size', oi.size,
        'color', oi.color,
        'quantity', oi.quantity,
        'design', oi.customization_summary,
        'fabric', (SELECT sm.name FROM public.customizations c
                   JOIN public.studio_materials sm ON sm.id = c.catalogue_material_id
                   WHERE c.id = oi.customization_id),
        'fabric_category', (SELECT coalesce(sm.fabric_category, sm.name) FROM public.customizations c
                            JOIN public.studio_materials sm ON sm.id = c.catalogue_material_id
                            WHERE c.id = oi.customization_id)
      ) ORDER BY oi.id)
      FROM public.order_items oi WHERE oi.order_id = a.order_id), '[]'::jsonb),
    'photos', coalesce((
      SELECT jsonb_agg(jsonb_build_object('path', p.path, 'note', p.note, 'created_at', p.created_at)
                       ORDER BY p.created_at)
      FROM public.assignment_photos p WHERE p.assignment_id = a.id), '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.vendor_job_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_job_detail(uuid) TO authenticated;

-- 9. Owner: assign or change a vendor manually
CREATE OR REPLACE FUNCTION public.owner_assign_vendor(p_order uuid, p_stage text, p_vendor uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v public.vendors%ROWTYPE;
  o public.orders%ROWTYPE;
  v_job uuid;
BEGIN
  IF NOT public.is_seller() THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT * INTO v FROM public.vendors WHERE id = p_vendor;
  IF NOT FOUND OR v.kind <> p_stage THEN RAISE EXCEPTION 'That vendor does not handle this stage.'; END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found.'; END IF;

  UPDATE public.order_assignments SET status = 'reassigned'
   WHERE order_id = p_order AND stage = p_stage AND status IN ('offered', 'accepted');

  INSERT INTO public.order_assignments (order_id, vendor_id, stage, status, assigned_by)
  VALUES (p_order, p_vendor, p_stage, 'offered', 'owner')
  RETURNING id INTO v_job;

  IF p_stage = 'manufacturing' THEN
    UPDATE public.orders SET status = 'vendor_assignment' WHERE id = p_order;
  END IF;

  INSERT INTO public.notifications (recipient_role, recipient_user, title, body, order_id)
  SELECT 'vendor', v.user_id, 'New job assigned', o.order_number || ' · ' || p_stage || ' · please accept or reject', p_order
  WHERE v.user_id IS NOT NULL;

  RETURN v_job;
END;
$$;
REVOKE ALL ON FUNCTION public.owner_assign_vendor(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_assign_vendor(uuid, text, uuid) TO authenticated;

-- 10. Owner: connect a vendor to the login they created (by email)
CREATE OR REPLACE FUNCTION public.link_vendor_login(p_vendor uuid, p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
BEGIN
  IF NOT public.is_seller() THEN RAISE EXCEPTION 'Not allowed.'; END IF;
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(trim(p_email));
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No login exists for that email. Create the vendor login in Supabase first.';
  END IF;
  UPDATE public.vendors SET user_id = v_uid WHERE id = p_vendor;
END;
$$;
REVOKE ALL ON FUNCTION public.link_vendor_login(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_vendor_login(uuid, text) TO authenticated;
