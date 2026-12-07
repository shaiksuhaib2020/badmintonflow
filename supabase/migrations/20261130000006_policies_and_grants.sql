-- Sydney row policies and explicit access for existing objects.
SET search_path = public, extensions;

CREATE POLICY "academies_select" ON public.academies
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((id = get_my_academy_id()));

CREATE POLICY "academies_update" ON public.academies
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)))
    WITH CHECK (((id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "account_entries_delete" ON public.account_entries
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "account_entries_insert" ON public.account_entries
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "account_entries_select" ON public.account_entries
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "account_entries_update" ON public.account_entries
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "attendance_delete" ON public.attendance_records
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "attendance_insert" ON public.attendance_records
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role]))));

CREATE POLICY "attendance_select" ON public.attendance_records
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role]))));

CREATE POLICY "attendance_update" ON public.attendance_records
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "batches_delete" ON public.batches
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "batches_insert" ON public.batches
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "batches_select" ON public.batches
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role]))));

CREATE POLICY "batches_update" ON public.batches
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "branches_delete" ON public.branches
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "branches_insert" ON public.branches
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "branches_select" ON public.branches
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "branches_update" ON public.branches
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "court_check_ins_delete" ON public.court_check_ins
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_check_ins_insert" ON public.court_check_ins
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_check_ins_select" ON public.court_check_ins
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_membership_people_delete" ON public.court_membership_people
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_membership_people_insert" ON public.court_membership_people
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_membership_people_select" ON public.court_membership_people
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_memberships_insert" ON public.court_memberships
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_memberships_select" ON public.court_memberships
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_memberships_update" ON public.court_memberships
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "court_payment_entries_insert" ON public.court_payment_entries
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_payment_entries_select" ON public.court_payment_entries
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_payment_entries_update" ON public.court_payment_entries
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "court_plans_delete" ON public.court_plans
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "court_plans_insert" ON public.court_plans
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "court_plans_select" ON public.court_plans
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "court_plans_update" ON public.court_plans
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "custom_expense_categories_delete" ON public.custom_expense_categories
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "custom_expense_categories_insert" ON public.custom_expense_categories
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "custom_expense_categories_select" ON public.custom_expense_categories
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "enquiries_delete" ON public.enquiries
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "enquiries_insert" ON public.enquiries
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "enquiries_select" ON public.enquiries
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "enquiries_update" ON public.enquiries
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "events_delete" ON public.events
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "events_insert" ON public.events
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "events_select" ON public.events
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "events_update" ON public.events
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "inventory_delete" ON public.inventory_items
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "inventory_insert" ON public.inventory_items
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "inventory_select" ON public.inventory_items
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "inventory_update" ON public.inventory_items
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "message_logs_insert" ON public.message_logs
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "message_logs_select" ON public.message_logs
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "sales_delete" ON public.sales
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))));

CREATE POLICY "sales_insert" ON public.sales
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "sales_select" ON public.sales
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "sales_update" ON public.sales
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "staff_delete" ON public.staff_members
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "staff_insert" ON public.staff_members
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)));

CREATE POLICY "staff_select" ON public.staff_members
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "staff_update" ON public.staff_members
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role)))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "student_payments_delete" ON public.student_payments
    AS PERMISSIVE FOR DELETE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role]))));

CREATE POLICY "student_payments_insert" ON public.student_payments
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "student_payments_select" ON public.student_payments
    AS PERMISSIVE FOR SELECT TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "student_payments_update" ON public.student_payments
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

CREATE POLICY "students_insert" ON public.students
    AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))));

CREATE POLICY "students_select" ON public.students
    AS PERMISSIVE FOR SELECT TO authenticated
    USING ((academy_id = get_my_academy_id()));

CREATE POLICY "students_update" ON public.students
    AS PERMISSIVE FOR UPDATE TO authenticated
    USING (((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role]))))
    WITH CHECK ((academy_id = get_my_academy_id()));

GRANT USAGE ON SCHEMA public TO PUBLIC, postgres, anon, authenticated, service_role;

-- Sydney grants all PostgreSQL 17 table privileges to these roles on these objects.
GRANT ALL PRIVILEGES ON TABLE
    public.academies,
    public.account_entries,
    public.attendance_records,
    public.batches,
    public.branches,
    public.court_check_ins,
    public.court_membership_people,
    public.court_memberships,
    public.court_payment_entries,
    public.court_plans,
    public.custom_expense_categories,
    public.enquiries,
    public.events,
    public.inventory_items,
    public.message_logs,
    public.sales,
    public.staff_members,
    public.student_membership,
    public.student_payments,
    public.students
TO anon, authenticated, service_role;

RESET search_path;
