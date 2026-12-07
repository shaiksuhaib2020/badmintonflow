-- Database routines and their Sydney execution privileges.
SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.adjust_student_receipt_due_date(p_student_id uuid, p_receipt_id uuid, p_expected_due_date date, p_next_due_date date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  target public.student_payments%ROWTYPE;
  actor_role text := public.get_my_role()::text;
  actor_academy uuid := public.get_my_academy_id();
  audit_line text;
  previous_authorization text;
BEGIN
  IF actor_role IS NULL OR actor_role NOT IN ('owner', 'manager') OR actor_academy IS NULL THEN
    RAISE EXCEPTION 'Only owners and managers can adjust due dates';
  END IF;

  SELECT * INTO target FROM public.student_payments
  WHERE student_id = p_student_id AND academy_id = actor_academy AND status = 'active'
    AND payment_type <> 'due_clearance' AND start_date IS NOT NULL AND next_due_date > start_date
  ORDER BY start_date DESC, created_at DESC
  LIMIT 1 FOR UPDATE;

  IF NOT FOUND OR target.id IS DISTINCT FROM p_receipt_id
     OR target.next_due_date IS DISTINCT FROM p_expected_due_date THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The current receipt or due date changed. Reopen the adjustment.';
  END IF;
  IF p_next_due_date IS NULL OR p_next_due_date <= target.start_date THEN
    RAISE EXCEPTION 'Next due date must be after coverage start';
  END IF;
  IF p_next_due_date = target.next_due_date THEN
    RAISE EXCEPTION 'The next due date is unchanged';
  END IF;

  audit_line := format('Due date adjusted from %s to %s by %s on %s',
    target.next_due_date, p_next_due_date, auth.uid(), (now() AT TIME ZONE 'Asia/Kolkata')::date);
  previous_authorization := current_setting('app.membership_due_adjustment', true);
  PERFORM set_config('app.membership_due_adjustment', 'authorized', true);
  UPDATE public.student_payments
  SET next_due_date = p_next_due_date, note = concat_ws(E'\n', NULLIF(target.note, ''), audit_line)
  WHERE id = target.id;
  PERFORM set_config('app.membership_due_adjustment', COALESCE(previous_authorization, ''), true);
END;
$function$;
REVOKE ALL ON FUNCTION public.adjust_student_receipt_due_date(uuid,uuid,date,date) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.adjust_student_receipt_due_date(uuid,uuid,date,date) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.apply_student_due_clearance()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  target public.student_payments%ROWTYPE;
  previous_authorization text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_type <> 'due_clearance' THEN RETURN NEW; END IF;
    IF NEW.status <> 'active' OR NEW.amount <= 0 OR NEW.settles_payment_id IS NULL
       OR NEW.remaining_amount <> 0 OR NEW.payment_method IS NULL THEN
      RAISE EXCEPTION 'Clearance requires an active positive receipt, original receipt, and payment mode';
    END IF;
    SELECT * INTO target FROM public.student_payments WHERE id = NEW.settles_payment_id FOR UPDATE;
    IF NOT FOUND OR target.student_id <> NEW.student_id OR target.academy_id <> NEW.academy_id
       OR target.payment_type = 'due_clearance' OR target.status = 'deleted' THEN
      RAISE EXCEPTION 'Original receipt is missing or not eligible for clearance';
    END IF;
    IF NEW.amount <> target.remaining_amount THEN
      RAISE EXCEPTION 'Outstanding balance changed. Refresh and try again.';
    END IF;
    previous_authorization := current_setting('app.due_clearance_balance_change', true);
    PERFORM set_config('app.due_clearance_balance_change', 'authorized', true);
    UPDATE public.student_payments SET remaining_amount = remaining_amount - NEW.amount WHERE id = target.id;
    PERFORM set_config('app.due_clearance_balance_change', COALESCE(previous_authorization, ''), true);
    RETURN NEW;
  END IF;
  IF OLD.payment_type = 'due_clearance' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NOT ((OLD.status = 'active' AND NEW.status = 'inactive')
              OR (OLD.status IN ('active', 'inactive') AND NEW.status = 'deleted')) THEN
        RAISE EXCEPTION 'Invalid due clearance status change';
      END IF;
      IF NEW.status = 'deleted' THEN
        SELECT * INTO target FROM public.student_payments WHERE id = OLD.settles_payment_id FOR UPDATE;
        IF NOT FOUND OR target.status = 'deleted' THEN RAISE EXCEPTION 'Original receipt is unavailable'; END IF;
        previous_authorization := current_setting('app.due_clearance_balance_change', true);
        PERFORM set_config('app.due_clearance_balance_change', 'authorized', true);
        UPDATE public.student_payments SET remaining_amount = remaining_amount + OLD.amount WHERE id = target.id;
        PERFORM set_config('app.due_clearance_balance_change', COALESCE(previous_authorization, ''), true);
      END IF;
    END IF;
  ELSIF NEW.status = 'deleted' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF EXISTS (SELECT 1 FROM public.student_payments
               WHERE settles_payment_id = OLD.id AND payment_type = 'due_clearance' AND status <> 'deleted') THEN
      RAISE EXCEPTION 'Void active due clearances before voiding their original receipt';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.apply_student_due_clearance() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_student_due_clearance() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_staff_invitation()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  caller_email TEXT;
  updated_rows INTEGER;
BEGIN
  -- Get the authenticated user's email
  SELECT email INTO caller_email
  FROM auth.users
  WHERE id = auth.uid();

  IF caller_email IS NULL THEN
    RAISE EXCEPTION 'No authenticated user found';
  END IF;

  -- Update ONLY user_id and status on the matching invited row
  UPDATE public.staff_members
  SET user_id = auth.uid(),
      status  = 'active'
  WHERE email   = caller_email
    AND user_id IS NULL
    AND status  = 'invited';

  GET DIAGNOSTICS updated_rows = ROW_COUNT;

  IF updated_rows = 0 THEN
    RAISE EXCEPTION 'No pending invitation found for email %', caller_email;
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_staff_invitation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_staff_invitation() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.enforce_people_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  current_count INTEGER;
  max_count     INTEGER;
BEGIN
  SELECT people_count INTO max_count
  FROM court_memberships
  WHERE id = NEW.membership_id;

  IF max_count IS NULL THEN
    RAISE EXCEPTION 'court_membership (%) not found', NEW.membership_id;
  END IF;

  SELECT COUNT(*) INTO current_count
  FROM court_membership_people
  WHERE membership_id = NEW.membership_id;

  -- current_count includes the row being inserted (AFTER trigger would be too late
  -- for RESTRICT; use BEFORE and count doesn't include NEW yet)
  IF current_count >= max_count THEN
    RAISE EXCEPTION 'court_membership (%) already has % people (max: %)',
      NEW.membership_id, current_count, max_count;
  END IF;

  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.enforce_people_count() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_people_count() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_academy_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT academy_id
  FROM   public.staff_members
  WHERE  user_id = auth.uid()
    AND  status  = 'active'
  LIMIT  1;
$function$;
REVOKE ALL ON FUNCTION public.get_my_academy_id() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_academy_id() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_role()
 RETURNS staff_role
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT role
  FROM   public.staff_members
  WHERE  user_id = auth.uid()
    AND  status  = 'active'
  LIMIT  1;
$function$;
REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_student_receipt_amounts()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Void receipts instead of deleting them'; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.amount <= 0 OR NEW.status <> 'active' THEN RAISE EXCEPTION 'New receipts must be active and positive'; END IF;
    IF NEW.payment_type <> 'due_clearance' AND
       (NEW.start_date IS NULL OR NEW.next_due_date IS NULL OR NEW.next_due_date <= NEW.start_date) THEN
      RAISE EXCEPTION 'New fee receipts require a coverage start and a later next due date';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.amount IS DISTINCT FROM OLD.amount OR NEW.settles_payment_id IS DISTINCT FROM OLD.settles_payment_id
     OR NEW.payment_type IS DISTINCT FROM OLD.payment_type OR NEW.academy_id IS DISTINCT FROM OLD.academy_id
     OR NEW.student_id IS DISTINCT FROM OLD.student_id OR NEW.start_date IS DISTINCT FROM OLD.start_date THEN
    RAISE EXCEPTION 'Receipt identity, amount, and coverage start cannot be edited; void and reissue it';
  END IF;
  IF OLD.status = 'deleted' AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Voided receipts cannot be restored; issue a new receipt';
  END IF;
  IF NEW.remaining_amount IS DISTINCT FROM OLD.remaining_amount AND
     (pg_trigger_depth() < 2 OR current_setting('app.due_clearance_balance_change', true) IS DISTINCT FROM 'authorized') THEN
    RAISE EXCEPTION 'Outstanding balance changes require a due clearance receipt';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_student_receipt_amounts() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guard_student_receipt_amounts() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_student_receipt_due_date()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.next_due_date IS DISTINCT FROM OLD.next_due_date AND
     current_setting('app.membership_due_adjustment', true) IS DISTINCT FROM 'authorized' THEN
    RAISE EXCEPTION 'Use the audited due-date adjustment action';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_student_receipt_due_date() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guard_student_receipt_due_date() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prevent_joining_date_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.joining_date <> OLD.joining_date THEN
    RAISE EXCEPTION
      'students.joining_date is immutable — original enrollment date cannot be changed. Student: %',
      OLD.id;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.prevent_joining_date_change() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_joining_date_change() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prevent_payment_student_id_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.student_id IS DISTINCT FROM OLD.student_id THEN
    RAISE EXCEPTION
      'student_payments.student_id is immutable after insert. '
      'Void this payment and create a new one for the correct student.';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.prevent_payment_student_id_change() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_payment_student_id_change() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_inventory_sale(p_academy_id uuid, p_inventory_item_id uuid, p_quantity integer, p_unit_price integer, p_amount integer, p_item_name text, p_category text, p_payment_method payment_method, p_date date, p_notes text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_sale_id  UUID;
  current_qty  INTEGER;
BEGIN
  -- Lock the inventory row to prevent race conditions
  SELECT quantity INTO current_qty
  FROM inventory_items
  WHERE id = p_inventory_item_id AND academy_id = p_academy_id
  FOR UPDATE;

  IF current_qty IS NULL THEN
    RAISE EXCEPTION 'Inventory item not found or does not belong to this academy';
  END IF;

  IF current_qty < p_quantity THEN
    RAISE EXCEPTION 'Insufficient stock: % available, % requested',
      current_qty, p_quantity;
  END IF;

  -- Deduct stock
  UPDATE inventory_items
  SET quantity = quantity - p_quantity
  WHERE id = p_inventory_item_id AND academy_id = p_academy_id;

  -- Record the sale
  INSERT INTO sales (
    academy_id, sale_type, item_name, category,
    inventory_item_id, quantity, unit_price, amount,
    payment_method, date, notes
  )
  VALUES (
    p_academy_id, 'inventory', p_item_name, p_category,
    p_inventory_item_id, p_quantity, p_unit_price, p_amount,
    p_payment_method, p_date, p_notes
  )
  RETURNING id INTO new_sale_id;

  RETURN new_sale_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_inventory_sale(uuid,uuid,integer,integer,integer,text,text,payment_method,date,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_inventory_sale(uuid,uuid,integer,integer,integer,text,text,payment_method,date,text) TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_student_due_clearance(p_student_id uuid, p_receipt_id uuid, p_amount integer, p_date date, p_payment_method payment_method, p_note text DEFAULT ''::text, p_transaction_id text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_id uuid;
  actor_academy uuid;
  actor_role text;
  target public.student_payments%ROWTYPE;
BEGIN
  actor_academy := public.get_my_academy_id();
  actor_role := public.get_my_role()::text;
  IF actor_academy IS NULL OR actor_role IS NULL OR actor_role NOT IN ('owner', 'manager', 'accountant', 'receptionist') THEN
    RAISE EXCEPTION 'Not authorized to collect fees';
  END IF;
  -- SECURITY DEFINER permits the row lock for receptionist callers, whose
  -- table policy intentionally denies direct UPDATE. Scope every row to the
  -- authenticated actor's academy and allowed role before performing writes.
  -- Fail closed if a future incomplete deployment removes the deduction trigger.
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.student_payments'::regclass
                 AND tgname = 'tr_student_due_clearance' AND tgenabled IN ('O', 'A')
                 AND tgfoid = 'public.apply_student_due_clearance()'::regprocedure) THEN
    RAISE EXCEPTION 'Due clearance accounting is unavailable; collection was not recorded';
  END IF;
  SELECT * INTO target FROM public.student_payments
    WHERE id = p_receipt_id AND student_id = p_student_id AND academy_id = actor_academy FOR UPDATE;
  IF NOT FOUND OR target.status = 'deleted' OR target.payment_type = 'due_clearance' THEN
    RAISE EXCEPTION 'Original receipt is missing or not eligible for clearance';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount <> target.remaining_amount THEN
    RAISE EXCEPTION 'Outstanding balance changed. Refresh and try again.';
  END IF;
  IF p_date IS NULL OR p_payment_method IS NULL THEN RAISE EXCEPTION 'Payment date and mode are required for clearance'; END IF;
  INSERT INTO public.student_payments (
    academy_id, student_id, date, amount, remaining_amount, payment_type,
    settles_payment_id, start_date, next_due_date, payment_method, status, note, transaction_id
  ) VALUES (
    actor_academy, p_student_id, p_date, p_amount, 0, 'due_clearance',
    p_receipt_id, NULL, NULL, p_payment_method, 'active', COALESCE(p_note, ''), NULLIF(btrim(p_transaction_id), '')
  ) RETURNING id INTO new_id;
  RETURN new_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_student_due_clearance(uuid,uuid,integer,date,payment_method,text,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_student_due_clearance(uuid,uuid,integer,date,payment_method,text,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reverse_inventory_sale(p_academy_id uuid, p_sale_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sale sales%ROWTYPE;
BEGIN
  SELECT * INTO v_sale
  FROM sales
  WHERE id = p_sale_id AND academy_id = p_academy_id AND sale_type = 'inventory'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory sale % not found', p_sale_id;
  END IF;

  -- Restore stock
  UPDATE inventory_items
  SET quantity = quantity + v_sale.quantity
  WHERE id = v_sale.inventory_item_id AND academy_id = p_academy_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.reverse_inventory_sale(uuid,uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reverse_inventory_sale(uuid,uuid) TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_student_pending_amount()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  target_student_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN target_student_id := OLD.student_id;
  ELSE target_student_id := NEW.student_id; END IF;
  PERFORM 1 FROM public.students WHERE id = target_student_id FOR UPDATE;
  UPDATE public.students s SET pending_amount = COALESCE((
    SELECT SUM(p.remaining_amount) FROM public.student_payments p
    WHERE p.student_id = target_student_id AND p.status <> 'deleted'
  ), 0) WHERE s.id = target_student_id;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.sync_student_pending_amount() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sync_student_pending_amount() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.update_updated_at() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_updated_at() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_attendance_batch_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM batches
    WHERE id = NEW.batch_id AND academy_id = NEW.academy_id
  ) THEN
    RAISE EXCEPTION 'attendance_records.batch_id (%) does not belong to academy %',
      NEW.batch_id, NEW.academy_id;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_attendance_batch_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_attendance_batch_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_attendance_records()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  rec_key   TEXT;
  rec_value TEXT;
BEGIN
  -- Empty records are allowed
  IF NEW.records = '{}'::JSONB THEN
    RETURN NEW;
  END IF;

  FOR rec_key, rec_value IN
    SELECT key, value #>> '{}'
    FROM jsonb_each(NEW.records)
  LOOP
    -- Validate key is a valid UUID format
    BEGIN
      PERFORM rec_key::UUID;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'attendance_records.records key "%" is not a valid UUID', rec_key;
    END;

    -- Validate value is 'present' or 'absent'
    IF rec_value NOT IN ('present', 'absent') THEN
      RAISE EXCEPTION 'attendance_records.records value for key "%" must be "present" or "absent", got "%"',
        rec_key, rec_value;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_attendance_records() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_attendance_records() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_batch_branch_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NEW.branch_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM branches
      WHERE id = NEW.branch_id AND academy_id = NEW.academy_id
    ) THEN
      RAISE EXCEPTION 'batches.branch_id (%) does not belong to academy %',
        NEW.branch_id, NEW.academy_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_batch_branch_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_batch_branch_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_court_child_membership_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM court_memberships
    WHERE id = NEW.membership_id AND academy_id = NEW.academy_id
  ) THEN
    RAISE EXCEPTION '%.membership_id (%) does not belong to academy %',
      TG_TABLE_NAME, NEW.membership_id, NEW.academy_id;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_court_child_membership_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_court_child_membership_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_court_membership_plan_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NEW.plan_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM court_plans
      WHERE id = NEW.plan_id AND academy_id = NEW.academy_id
    ) THEN
      RAISE EXCEPTION 'court_memberships.plan_id (%) does not belong to academy %',
        NEW.plan_id, NEW.academy_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_court_membership_plan_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_court_membership_plan_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_payment_student_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM students
    WHERE id = NEW.student_id AND academy_id = NEW.academy_id
  ) THEN
    RAISE EXCEPTION 'student_payments.student_id (%) does not belong to academy %',
      NEW.student_id, NEW.academy_id;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_payment_student_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_payment_student_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_sale_inventory_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NEW.inventory_item_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM inventory_items
      WHERE id = NEW.inventory_item_id AND academy_id = NEW.academy_id
    ) THEN
      RAISE EXCEPTION 'sales.inventory_item_id (%) does not belong to academy %',
        NEW.inventory_item_id, NEW.academy_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_sale_inventory_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_sale_inventory_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_staff_branch_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NEW.branch_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM branches
      WHERE id = NEW.branch_id AND academy_id = NEW.academy_id
    ) THEN
      RAISE EXCEPTION 'staff_members.branch_id (%) does not belong to academy %',
        NEW.branch_id, NEW.academy_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_staff_branch_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_staff_branch_academy() TO PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_student_fk_academy()
 RETURNS trigger
 LANGUAGE plpgsql
 STABLE
AS $function$
BEGIN
  IF NEW.batch_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM batches
      WHERE id = NEW.batch_id AND academy_id = NEW.academy_id
    ) THEN
      RAISE EXCEPTION 'students.batch_id (%) does not belong to academy %',
        NEW.batch_id, NEW.academy_id;
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM membership_types
    WHERE id = NEW.membership_type_id AND academy_id = NEW.academy_id
  ) THEN
    RAISE EXCEPTION 'students.membership_type_id (%) does not belong to academy %',
      NEW.membership_type_id, NEW.academy_id;
  END IF;

  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.validate_student_fk_academy() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_student_fk_academy() TO PUBLIC, anon, authenticated, service_role;

RESET search_path;
