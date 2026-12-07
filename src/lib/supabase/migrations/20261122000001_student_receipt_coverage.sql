-- Install before deploying the app that calls the reason-free adjustment RPC.
BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- The upper bound is exclusive so adjacent receipts can share a boundary.
-- Inactive receipts retain historical coverage. A void releases its range.
ALTER TABLE public.student_payments
  ADD CONSTRAINT student_payments_no_overlapping_coverage EXCLUDE USING gist (
    academy_id WITH =,
    student_id WITH =,
    daterange(start_date, next_due_date, '[)') WITH &&
  ) WHERE (
    status <> 'deleted' AND payment_type <> 'due_clearance'
    AND start_date IS NOT NULL AND next_due_date IS NOT NULL AND next_due_date > start_date
  );

DROP FUNCTION IF EXISTS public.adjust_student_receipt_due_date(uuid, date, text);

CREATE OR REPLACE FUNCTION public.adjust_student_receipt_due_date(
  p_student_id uuid, p_receipt_id uuid, p_expected_due_date date, p_next_due_date date
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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
$$;

REVOKE ALL ON FUNCTION public.adjust_student_receipt_due_date(uuid, uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_student_receipt_due_date(uuid, uuid, date, date) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
