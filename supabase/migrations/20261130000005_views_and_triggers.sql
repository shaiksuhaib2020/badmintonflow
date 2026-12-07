-- Membership view, table triggers and automatic RLS on future public tables.
SET search_path = public, extensions;

CREATE VIEW public.student_membership WITH (security_invoker=true) AS
SELECT DISTINCT ON (student_id) student_id,
    id AS receipt_id,
    start_date,
    next_due_date
   FROM student_payments
  WHERE ((status = 'active'::payment_status) AND (payment_type <> 'due_clearance'::payment_type) AND (start_date IS NOT NULL) AND (next_due_date IS NOT NULL))
  ORDER BY student_id, start_date DESC, created_at DESC;

CREATE TRIGGER tr_academies_updated_at BEFORE UPDATE ON public.academies FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_account_entries_updated_at BEFORE UPDATE ON public.account_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_attendance_records_updated_at BEFORE UPDATE ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_attendance_validate_batch_academy BEFORE INSERT OR UPDATE OF batch_id, academy_id ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION validate_attendance_batch_academy();

CREATE TRIGGER tr_attendance_validate_records BEFORE INSERT OR UPDATE OF records ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION validate_attendance_records();

CREATE TRIGGER tr_batches_updated_at BEFORE UPDATE ON public.batches FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_batches_validate_branch_academy BEFORE INSERT OR UPDATE OF branch_id, academy_id ON public.batches FOR EACH ROW EXECUTE FUNCTION validate_batch_branch_academy();

CREATE TRIGGER tr_branches_updated_at BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_court_checkins_validate_membership_academy BEFORE INSERT OR UPDATE OF membership_id, academy_id ON public.court_check_ins FOR EACH ROW EXECUTE FUNCTION validate_court_child_membership_academy();

CREATE TRIGGER tr_court_people_validate_membership_academy BEFORE INSERT OR UPDATE OF membership_id, academy_id ON public.court_membership_people FOR EACH ROW EXECUTE FUNCTION validate_court_child_membership_academy();

CREATE TRIGGER tr_court_people_enforce_count BEFORE INSERT ON public.court_membership_people FOR EACH ROW EXECUTE FUNCTION enforce_people_count();

CREATE TRIGGER tr_court_memberships_updated_at BEFORE UPDATE ON public.court_memberships FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_court_memberships_validate_plan_academy BEFORE INSERT OR UPDATE OF plan_id, academy_id ON public.court_memberships FOR EACH ROW EXECUTE FUNCTION validate_court_membership_plan_academy();

CREATE TRIGGER tr_court_payments_validate_membership_academy BEFORE INSERT OR UPDATE OF membership_id, academy_id ON public.court_payment_entries FOR EACH ROW EXECUTE FUNCTION validate_court_child_membership_academy();

CREATE TRIGGER tr_court_plans_updated_at BEFORE UPDATE ON public.court_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_enquiries_updated_at BEFORE UPDATE ON public.enquiries FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_inventory_items_updated_at BEFORE UPDATE ON public.inventory_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_sales_updated_at BEFORE UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_sales_validate_inventory_academy BEFORE INSERT OR UPDATE OF inventory_item_id, academy_id ON public.sales FOR EACH ROW EXECUTE FUNCTION validate_sale_inventory_academy();

CREATE TRIGGER tr_staff_members_updated_at BEFORE UPDATE ON public.staff_members FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_staff_validate_branch_academy BEFORE INSERT OR UPDATE OF branch_id, academy_id ON public.staff_members FOR EACH ROW EXECUTE FUNCTION validate_staff_branch_academy();

CREATE TRIGGER tr_student_payments_updated_at BEFORE UPDATE ON public.student_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_payments_immutable_student_id BEFORE UPDATE OF student_id ON public.student_payments FOR EACH ROW EXECUTE FUNCTION prevent_payment_student_id_change();

CREATE TRIGGER tr_student_payments_validate_academy BEFORE INSERT OR UPDATE OF student_id, academy_id ON public.student_payments FOR EACH ROW EXECUTE FUNCTION validate_payment_student_academy();

CREATE TRIGGER tr_guard_student_receipt_amounts BEFORE INSERT OR DELETE OR UPDATE ON public.student_payments FOR EACH ROW EXECUTE FUNCTION guard_student_receipt_amounts();

CREATE TRIGGER tr_guard_student_receipt_due_date BEFORE UPDATE OF next_due_date ON public.student_payments FOR EACH ROW EXECUTE FUNCTION guard_student_receipt_due_date();

CREATE TRIGGER tr_student_due_clearance BEFORE INSERT OR UPDATE OF status ON public.student_payments FOR EACH ROW EXECUTE FUNCTION apply_student_due_clearance();

CREATE TRIGGER tr_sync_pending_amount_after_payment AFTER INSERT OR DELETE OR UPDATE OF remaining_amount, status, student_id ON public.student_payments FOR EACH ROW EXECUTE FUNCTION sync_student_pending_amount();

CREATE TRIGGER tr_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tr_students_immutable_joining_date BEFORE UPDATE OF joining_date ON public.students FOR EACH ROW EXECUTE FUNCTION prevent_joining_date_change();

-- Supabase may have provisioned this event trigger during project creation.
DO $baseline$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_event_trigger WHERE evtname = 'ensure_rls') THEN
        CREATE EVENT TRIGGER ensure_rls ON ddl_command_end
            WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
            EXECUTE FUNCTION public.rls_auto_enable();
    ELSIF NOT EXISTS (
        SELECT FROM pg_event_trigger WHERE evtname = 'ensure_rls'
          AND evtevent = 'ddl_command_end' AND evtenabled = 'O'
          AND evtfoid = 'public.rls_auto_enable()'::regprocedure
          AND evttags @> ARRAY['CREATE TABLE','CREATE TABLE AS','SELECT INTO']
          AND cardinality(evttags) = 3
    ) THEN
        RAISE EXCEPTION 'Existing ensure_rls event trigger differs from the Sydney baseline';
    END IF;
END;
$baseline$;

RESET search_path;
