-- Install candidate keys and standalone indexes before foreign keys.
SET search_path = public, extensions;

ALTER TABLE public.academies
    ADD CONSTRAINT academies_pkey PRIMARY KEY (id);

ALTER TABLE public.account_entries
    ADD CONSTRAINT account_entries_amount_check CHECK ((amount > 0));

ALTER TABLE public.account_entries
    ADD CONSTRAINT account_entries_pkey PRIMARY KEY (id);

ALTER TABLE public.attendance_records
    ADD CONSTRAINT attendance_records_batch_date_unique UNIQUE (batch_id, date);

ALTER TABLE public.attendance_records
    ADD CONSTRAINT attendance_records_pkey PRIMARY KEY (id);

ALTER TABLE public.batches
    ADD CONSTRAINT batches_fees_check CHECK (((fees IS NULL) OR (fees >= 0)));

ALTER TABLE public.batches
    ADD CONSTRAINT batches_pkey PRIMARY KEY (id);

ALTER TABLE public.branches
    ADD CONSTRAINT branches_name_per_academy UNIQUE (academy_id, name);

ALTER TABLE public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);

ALTER TABLE public.court_check_ins
    ADD CONSTRAINT court_check_ins_people_checked_in_check CHECK (((people_checked_in >= 1) AND (people_checked_in <= 8)));

ALTER TABLE public.court_check_ins
    ADD CONSTRAINT court_check_ins_pkey PRIMARY KEY (id);

ALTER TABLE public.court_check_ins
    ADD CONSTRAINT court_check_ins_sessions_after_check CHECK ((sessions_after >= 0));

ALTER TABLE public.court_membership_people
    ADD CONSTRAINT court_membership_people_name_check CHECK ((length(TRIM(BOTH FROM name)) > 0));

ALTER TABLE public.court_membership_people
    ADD CONSTRAINT court_membership_people_pkey PRIMARY KEY (id);

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_amount_paid_check CHECK ((amount_paid >= 0));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_contact_name_check CHECK ((length(TRIM(BOTH FROM contact_name)) > 0));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_contact_phone_check CHECK ((length(TRIM(BOTH FROM contact_phone)) >= 7));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_monthly_fields CHECK (((plan_type <> 'monthly'::court_plan_type) OR (start_date IS NOT NULL)));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_pending_amount_check CHECK ((pending_amount >= 0));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_people_count_check CHECK (((people_count >= 1) AND (people_count <= 8)));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_pkey PRIMARY KEY (id);

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_remaining_sessions_check CHECK ((remaining_sessions >= 0));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_sessions_fields CHECK (((plan_type <> 'sessions'::court_plan_type) OR ((total_sessions IS NOT NULL) AND (remaining_sessions IS NOT NULL))));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_sessions_remaining CHECK (((remaining_sessions IS NULL) OR (remaining_sessions <= total_sessions)));

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_total_sessions_check CHECK ((total_sessions > 0));

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_entries_amount_check CHECK ((amount >= 0));

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_entries_pkey PRIMARY KEY (id);

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_entries_sessions_added_check CHECK (((sessions_added IS NULL) OR (sessions_added > 0)));

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_sessions_topup_requires_count CHECK (((entry_type <> 'session_topup'::court_payment_entry_type) OR (sessions_added IS NOT NULL)));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_duration_months_check CHECK ((duration_months > 0));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_monthly_requires_duration CHECK (((plan_type <> 'monthly'::court_plan_type) OR (duration_months IS NOT NULL)));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_name_check CHECK ((length(TRIM(BOTH FROM name)) > 0));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_name_per_academy UNIQUE (academy_id, name);

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_pkey PRIMARY KEY (id);

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_price_check CHECK ((price >= 0));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_sessions_requires_count CHECK (((plan_type <> 'sessions'::court_plan_type) OR (total_sessions IS NOT NULL)));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_total_sessions_check CHECK ((total_sessions > 0));

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_validity_days_check CHECK ((validity_days > 0));

ALTER TABLE public.custom_expense_categories
    ADD CONSTRAINT custom_expense_categories_name_check CHECK ((length(TRIM(BOTH FROM name)) > 0));

ALTER TABLE public.custom_expense_categories
    ADD CONSTRAINT custom_expense_categories_name_per_academy UNIQUE (academy_id, name);

ALTER TABLE public.custom_expense_categories
    ADD CONSTRAINT custom_expense_categories_pkey PRIMARY KEY (id);

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_guardian_name_check CHECK ((length(TRIM(BOTH FROM guardian_name)) > 0));

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_name_check CHECK ((length(TRIM(BOTH FROM name)) > 0));

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_phone_check CHECK ((length(TRIM(BOTH FROM phone)) >= 7));

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_pkey PRIMARY KEY (id);

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_trial_date_consistency CHECK ((((status = 'not_scheduled'::enquiry_status) AND (trial_date IS NULL)) OR ((status = ANY (ARRAY['scheduled'::enquiry_status, 'completed'::enquiry_status])) AND (trial_date IS NOT NULL))));

ALTER TABLE public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_pkey PRIMARY KEY (id);

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_price_check CHECK ((price >= 0));

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_quantity_check CHECK ((quantity >= 0));

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_selling_price_check CHECK ((selling_price >= 0));

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_sku_per_academy UNIQUE (academy_id, sku);

ALTER TABLE public.message_logs
    ADD CONSTRAINT message_logs_pkey PRIMARY KEY (id);

ALTER TABLE public.message_logs
    ADD CONSTRAINT message_logs_recipient_count_check CHECK ((recipient_count >= 0));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_amount_check CHECK ((amount > 0));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_inventory_requires_fields CHECK (((sale_type <> 'inventory'::sale_type) OR ((inventory_item_id IS NOT NULL) AND (quantity IS NOT NULL))));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_item_name_check CHECK ((length(TRIM(BOTH FROM item_name)) > 0));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_pkey PRIMARY KEY (id);

ALTER TABLE public.sales
    ADD CONSTRAINT sales_quantity_check CHECK (((quantity IS NULL) OR (quantity > 0)));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_quick_no_inventory CHECK (((sale_type <> 'quick'::sale_type) OR (inventory_item_id IS NULL)));

ALTER TABLE public.sales
    ADD CONSTRAINT sales_unit_price_check CHECK ((unit_price >= 0));

ALTER TABLE public.staff_members
    ADD CONSTRAINT staff_members_email_per_academy UNIQUE (academy_id, email);

ALTER TABLE public.staff_members
    ADD CONSTRAINT staff_members_pkey PRIMARY KEY (id);

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_amount_check CHECK ((amount >= 0));

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_coverage_window CHECK (((start_date IS NULL) OR (next_due_date IS NULL) OR (start_date <= next_due_date)));

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_no_overlapping_coverage EXCLUDE USING gist (academy_id WITH =, student_id WITH =, daterange(start_date, next_due_date, '[)'::text) WITH &&) WHERE (((status <> 'deleted'::payment_status) AND (payment_type <> 'due_clearance'::payment_type) AND (start_date IS NOT NULL) AND (next_due_date IS NOT NULL) AND (next_due_date > start_date)));

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_pkey PRIMARY KEY (id);

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_receipt_shape CHECK (((status = 'deleted'::payment_status) OR ((payment_type = 'due_clearance'::payment_type) AND (settles_payment_id IS NOT NULL) AND (start_date IS NULL) AND (next_due_date IS NULL) AND (remaining_amount = 0)) OR ((payment_type <> 'due_clearance'::payment_type) AND (settles_payment_id IS NULL) AND (((start_date IS NULL) AND (next_due_date IS NULL)) OR ((start_date IS NOT NULL) AND (next_due_date IS NOT NULL) AND (next_due_date > start_date)))))) NOT VALID;

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_remaining_amount_check CHECK ((remaining_amount >= 0));

ALTER TABLE public.students
    ADD CONSTRAINT students_dropout_date_required CHECK (((status <> 'dropout'::student_status) OR (dropout_date IS NOT NULL)));

ALTER TABLE public.students
    ADD CONSTRAINT students_enroll_days_no_nulls CHECK ((array_position(enroll_days, NULL::day_of_week) IS NULL));

ALTER TABLE public.students
    ADD CONSTRAINT students_fees_check CHECK ((fees >= 0));

ALTER TABLE public.students
    ADD CONSTRAINT students_pending_amount_check CHECK ((pending_amount >= 0));

ALTER TABLE public.students
    ADD CONSTRAINT students_phone_check CHECK ((phone >= (10)::numeric));

ALTER TABLE public.students
    ADD CONSTRAINT students_phone_per_academy UNIQUE (academy_id, phone);

ALTER TABLE public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);

CREATE INDEX idx_account_entries_academy_type_date ON public.account_entries USING btree (academy_id, entry_type, date);

CREATE INDEX idx_account_entries_date ON public.account_entries USING btree (date);

CREATE INDEX idx_account_entries_description ON public.account_entries USING btree (academy_id, description);

CREATE INDEX idx_account_entries_entry_type ON public.account_entries USING btree (entry_type);

CREATE INDEX idx_account_entries_vendor ON public.account_entries USING btree (academy_id, vendor) WHERE (vendor IS NOT NULL);

CREATE INDEX idx_attendance_batch_date ON public.attendance_records USING btree (batch_id, date DESC);

CREATE INDEX idx_attendance_date ON public.attendance_records USING btree (date);

CREATE INDEX idx_attendance_records_gin ON public.attendance_records USING gin (records);

CREATE INDEX idx_batches_branch_id ON public.batches USING btree (branch_id);

CREATE UNIQUE INDEX idx_batches_name_no_branch ON public.batches USING btree (academy_id, name) WHERE (branch_id IS NULL);

CREATE UNIQUE INDEX idx_batches_name_per_branch ON public.batches USING btree (academy_id, branch_id, name) WHERE (branch_id IS NOT NULL);

CREATE UNIQUE INDEX idx_branches_one_primary ON public.branches USING btree (academy_id) WHERE (is_primary = true);

CREATE INDEX idx_court_check_ins_academy_id ON public.court_check_ins USING btree (academy_id, checked_in_at DESC);

CREATE INDEX idx_court_check_ins_membership_id ON public.court_check_ins USING btree (membership_id, checked_in_at DESC);

CREATE INDEX idx_court_membership_people_academy_id ON public.court_membership_people USING btree (academy_id);

CREATE INDEX idx_court_membership_people_membership_id ON public.court_membership_people USING btree (membership_id);

CREATE INDEX idx_court_memberships_academy_status ON public.court_memberships USING btree (academy_id, status);

CREATE INDEX idx_court_memberships_created_at ON public.court_memberships USING btree (academy_id, created_at DESC);

CREATE INDEX idx_court_memberships_end_date ON public.court_memberships USING btree (academy_id, end_date) WHERE (end_date IS NOT NULL);

CREATE INDEX idx_court_memberships_plan_id ON public.court_memberships USING btree (plan_id);

CREATE INDEX idx_court_memberships_sessions ON public.court_memberships USING btree (academy_id, remaining_sessions) WHERE (remaining_sessions IS NOT NULL);

CREATE INDEX idx_court_payment_entries_academy_id ON public.court_payment_entries USING btree (academy_id, date DESC);

CREATE INDEX idx_court_payment_entries_active ON public.court_payment_entries USING btree (membership_id) WHERE (status = 'active'::court_payment_entry_status);

CREATE INDEX idx_court_payment_entries_membership_id ON public.court_payment_entries USING btree (membership_id, date DESC);

CREATE INDEX idx_court_plans_academy_active ON public.court_plans USING btree (academy_id, is_active);

CREATE INDEX idx_custom_expense_categories_academy ON public.custom_expense_categories USING btree (academy_id);

CREATE INDEX idx_enquiries_academy_created_at ON public.enquiries USING btree (academy_id, created_at DESC);

CREATE INDEX idx_enquiries_academy_status ON public.enquiries USING btree (academy_id, status);

CREATE INDEX idx_enquiries_trial_date ON public.enquiries USING btree (academy_id, trial_date) WHERE (trial_date IS NOT NULL);

CREATE INDEX idx_events_date ON public.events USING btree (academy_id, date);

CREATE INDEX idx_inventory_low_stock ON public.inventory_items USING btree (academy_id, quantity) WHERE (quantity <= 7);

CREATE INDEX idx_inventory_quantity ON public.inventory_items USING btree (quantity);

CREATE INDEX idx_message_logs_sent_at ON public.message_logs USING btree (academy_id, sent_at DESC);

CREATE INDEX idx_sales_academy_date ON public.sales USING btree (academy_id, date DESC);

CREATE INDEX idx_sales_inventory_item ON public.sales USING btree (inventory_item_id) WHERE (inventory_item_id IS NOT NULL);

CREATE INDEX idx_sales_sale_type ON public.sales USING btree (academy_id, sale_type);

CREATE INDEX idx_staff_members_academy_id ON public.staff_members USING btree (academy_id);

CREATE UNIQUE INDEX idx_staff_members_one_active_per_user ON public.staff_members USING btree (user_id) WHERE ((user_id IS NOT NULL) AND (status = 'active'::staff_status));

CREATE INDEX idx_staff_members_user_id ON public.staff_members USING btree (user_id);

CREATE INDEX idx_student_payments_academy_date ON public.student_payments USING btree (academy_id, date) WHERE (status <> 'deleted'::payment_status);

CREATE INDEX idx_student_payments_academy_id ON public.student_payments USING btree (academy_id);

CREATE INDEX idx_student_payments_coverage ON public.student_payments USING btree (academy_id, start_date, next_due_date) WHERE (start_date IS NOT NULL);

CREATE INDEX idx_student_payments_date ON public.student_payments USING btree (date);

CREATE INDEX idx_student_payments_latest_receipt ON public.student_payments USING btree (student_id, start_date DESC) WHERE ((status = 'active'::payment_status) AND (payment_type <> 'due_clearance'::payment_type));

CREATE UNIQUE INDEX idx_student_payments_one_receipt_per_period ON public.student_payments USING btree (student_id, start_date) WHERE ((status = 'active'::payment_status) AND (payment_type <> 'due_clearance'::payment_type));

CREATE INDEX idx_student_payments_settles ON public.student_payments USING btree (settles_payment_id) WHERE (settles_payment_id IS NOT NULL);

CREATE INDEX idx_student_payments_status ON public.student_payments USING btree (status);

CREATE INDEX idx_student_payments_student_date ON public.student_payments USING btree (student_id, date DESC);

CREATE INDEX idx_student_payments_transaction_id ON public.student_payments USING btree (academy_id, transaction_id) WHERE (transaction_id IS NOT NULL);

CREATE INDEX idx_students_academy_status ON public.students USING btree (academy_id, status);

CREATE INDEX idx_students_batch_id ON public.students USING btree (batch_id);

CREATE INDEX idx_students_status ON public.students USING btree (status);

ALTER TABLE public.account_entries
    ADD CONSTRAINT account_entries_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.attendance_records
    ADD CONSTRAINT attendance_records_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.attendance_records
    ADD CONSTRAINT attendance_records_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE;

ALTER TABLE public.batches
    ADD CONSTRAINT batches_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.batches
    ADD CONSTRAINT batches_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

ALTER TABLE public.branches
    ADD CONSTRAINT branches_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.court_check_ins
    ADD CONSTRAINT court_check_ins_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.court_check_ins
    ADD CONSTRAINT court_check_ins_membership_id_fkey FOREIGN KEY (membership_id) REFERENCES court_memberships(id) ON DELETE RESTRICT;

ALTER TABLE public.court_membership_people
    ADD CONSTRAINT court_membership_people_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.court_membership_people
    ADD CONSTRAINT court_membership_people_membership_id_fkey FOREIGN KEY (membership_id) REFERENCES court_memberships(id) ON DELETE RESTRICT;

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.court_memberships
    ADD CONSTRAINT court_memberships_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES court_plans(id) ON DELETE SET NULL;

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_entries_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.court_payment_entries
    ADD CONSTRAINT court_payment_entries_membership_id_fkey FOREIGN KEY (membership_id) REFERENCES court_memberships(id) ON DELETE RESTRICT;

ALTER TABLE public.court_plans
    ADD CONSTRAINT court_plans_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.custom_expense_categories
    ADD CONSTRAINT custom_expense_categories_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.enquiries
    ADD CONSTRAINT enquiries_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.events
    ADD CONSTRAINT events_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.inventory_items
    ADD CONSTRAINT inventory_items_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.message_logs
    ADD CONSTRAINT message_logs_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.sales
    ADD CONSTRAINT sales_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.sales
    ADD CONSTRAINT sales_inventory_item_id_fkey FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL;

ALTER TABLE public.staff_members
    ADD CONSTRAINT staff_members_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.staff_members
    ADD CONSTRAINT staff_members_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

ALTER TABLE public.staff_members
    ADD CONSTRAINT staff_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_settles_payment_id_fkey FOREIGN KEY (settles_payment_id) REFERENCES student_payments(id) ON DELETE RESTRICT;

ALTER TABLE public.student_payments
    ADD CONSTRAINT student_payments_student_id_fkey FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT;

ALTER TABLE public.students
    ADD CONSTRAINT students_academy_id_fkey FOREIGN KEY (academy_id) REFERENCES academies(id) ON DELETE CASCADE;

ALTER TABLE public.students
    ADD CONSTRAINT students_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL;

RESET search_path;
