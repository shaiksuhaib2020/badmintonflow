-- Tables, column defaults, row security and column documentation.
SET search_path = public, extensions;

CREATE TABLE public.academies (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "name" text NOT NULL,
    "phone" text,
    "address" text,
    "timezone" text DEFAULT 'Asia/Kolkata'::text NOT NULL,
    "logo_url" text,
    "court_membership_enabled" boolean DEFAULT false NOT NULL,
    "multi_branch_enabled" boolean DEFAULT false NOT NULL,
    "fee_reminder_enabled" boolean DEFAULT true NOT NULL,
    "fee_ack_enabled" boolean DEFAULT true NOT NULL,
    "birthday_wish_enabled" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "custom_expense_categories" text[] DEFAULT '{}'::text[] NOT NULL
);
ALTER TABLE public.academies ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.account_entries (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "date" date NOT NULL,
    "entry_type" account_entry_type NOT NULL,
    "category" text NOT NULL,
    "description" text NOT NULL,
    "amount" integer NOT NULL,
    "payment_method" payment_method,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "vendor" text
);
ALTER TABLE public.account_entries ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.attendance_records (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "batch_id" uuid NOT NULL,
    "academy_id" uuid NOT NULL,
    "date" date NOT NULL,
    "records" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.batches (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "branch_id" uuid,
    "name" text NOT NULL,
    "description" text,
    "days" day_of_week[] DEFAULT '{}'::day_of_week[] NOT NULL,
    "fees" integer,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.branches (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "address" text,
    "is_active" boolean DEFAULT true NOT NULL,
    "is_primary" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.court_check_ins (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "membership_id" uuid NOT NULL,
    "academy_id" uuid NOT NULL,
    "checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
    "sessions_after" integer,
    "people_checked_in" integer DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.court_check_ins ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.court_membership_people (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "membership_id" uuid NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.court_membership_people ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.court_memberships (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "contact_name" text NOT NULL,
    "contact_phone" text NOT NULL,
    "people_count" integer DEFAULT 1 NOT NULL,
    "plan_id" uuid,
    "plan_type" court_plan_type NOT NULL,
    "total_sessions" integer,
    "remaining_sessions" integer,
    "start_date" date NOT NULL,
    "status" court_membership_status DEFAULT 'active'::court_membership_status NOT NULL,
    "amount_paid" integer DEFAULT 0 NOT NULL,
    "pending_amount" integer DEFAULT 0 NOT NULL,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "end_date" date NOT NULL,
    "address" text,
    "email" text
);
ALTER TABLE public.court_memberships ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.court_payment_entries (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "membership_id" uuid NOT NULL,
    "academy_id" uuid NOT NULL,
    "date" date NOT NULL,
    "amount" integer NOT NULL,
    "payment_method" payment_method DEFAULT 'cash'::payment_method NOT NULL,
    "entry_type" court_payment_entry_type NOT NULL,
    "status" court_payment_entry_status DEFAULT 'active'::court_payment_entry_status NOT NULL,
    "sessions_added" integer,
    "note" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "paying_now" integer,
    "partial_due" integer
);
ALTER TABLE public.court_payment_entries ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.court_plans (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "plan_type" court_plan_type NOT NULL,
    "price" integer NOT NULL,
    "duration_months" integer,
    "total_sessions" integer,
    "validity_days" integer,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.court_plans ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.custom_expense_categories (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.custom_expense_categories ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.enquiries (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "phone" text NOT NULL,
    "guardian_name" text NOT NULL,
    "notes" text,
    "status" enquiry_status DEFAULT 'not_scheduled'::enquiry_status NOT NULL,
    "trial_date" date,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.events (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "event_type" event_category DEFAULT 'other'::event_category NOT NULL,
    "date" date NOT NULL,
    "description" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.inventory_items (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "sku" text NOT NULL,
    "name" text NOT NULL,
    "category" text NOT NULL,
    "description" text DEFAULT ''::text NOT NULL,
    "unit" text NOT NULL,
    "quantity" integer DEFAULT 0 NOT NULL,
    "price" integer NOT NULL,
    "selling_price" integer NOT NULL,
    "icon" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.message_logs (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "template_id" text NOT NULL,
    "sent_at" timestamp with time zone DEFAULT now() NOT NULL,
    "recipient_count" integer DEFAULT 0 NOT NULL,
    "trigger_type" message_trigger_type DEFAULT 'manual'::message_trigger_type NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "reason" text
);
ALTER TABLE public.message_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sales (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "date" date NOT NULL,
    "sale_type" sale_type NOT NULL,
    "item_name" text NOT NULL,
    "category" text NOT NULL,
    "inventory_item_id" uuid,
    "quantity" integer,
    "unit_price" integer NOT NULL,
    "amount" integer NOT NULL,
    "payment_method" payment_method NOT NULL,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.staff_members (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "user_id" uuid,
    "name" text NOT NULL,
    "email" text NOT NULL,
    "role" staff_role DEFAULT 'receptionist'::staff_role NOT NULL,
    "branch_id" uuid,
    "status" staff_status DEFAULT 'invited'::staff_status NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.student_payments (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "student_id" uuid NOT NULL,
    "academy_id" uuid NOT NULL,
    "date" date NOT NULL,
    "amount" integer NOT NULL,
    "remaining_amount" integer DEFAULT 0 NOT NULL,
    "payment_type" payment_type NOT NULL,
    "payment_method" payment_method,
    "status" payment_status DEFAULT 'active'::payment_status NOT NULL,
    "note" text DEFAULT ''::text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "start_date" date,
    "next_due_date" date,
    "transaction_id" text,
    "settles_payment_id" uuid
);
ALTER TABLE public.student_payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.students (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "academy_id" uuid NOT NULL,
    "name" text NOT NULL,
    "phone" numeric,
    "alternate_phone" text,
    "guardian_name" text,
    "batch_id" uuid,
    "fees" integer DEFAULT 0 NOT NULL,
    "joining_date" date NOT NULL,
    "status" student_status DEFAULT 'active'::student_status NOT NULL,
    "date_of_birth" date,
    "enrollment_source" enrollment_source,
    "dropout_reason" text,
    "dropout_date" date,
    "pending_amount" integer DEFAULT 0 NOT NULL,
    "internal_notes" text DEFAULT ''::text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "address" text,
    "email" text,
    "enroll_days" day_of_week[] DEFAULT '{}'::day_of_week[] NOT NULL
);
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

COMMENT ON COLUMN public.batches.fees IS 'Optional default coaching fee in INR paise.';

COMMENT ON COLUMN public.student_payments.amount IS 'INR paise actually received on this receipt.';

COMMENT ON COLUMN public.student_payments.remaining_amount IS 'INR paise outstanding on the original receipt; changed by clearance accounting.';

COMMENT ON COLUMN public.student_payments.settles_payment_id IS 'Original receipt settled by a clearance. Development repair 20261112000004/v2 complete.';

COMMENT ON COLUMN public.students.fees IS 'INR paise. Fee unit cutover 20261112000003/v2 complete.';

COMMENT ON COLUMN public.students.pending_amount IS 'INR paise; maintained by the student payment balance trigger.';

RESET search_path;
