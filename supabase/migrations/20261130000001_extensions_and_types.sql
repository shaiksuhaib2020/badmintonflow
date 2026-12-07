-- Application extensions and enumerations. Supabase supplies the managed schemas.
SET search_path = public, extensions;

CREATE EXTENSION IF NOT EXISTS "btree_gist" WITH SCHEMA extensions;

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

CREATE TYPE public.account_entry_type AS ENUM (
    'expense',
    'income'
);

CREATE TYPE public.attendance_status AS ENUM (
    'present',
    'absent'
);

CREATE TYPE public.court_membership_status AS ENUM (
    'active',
    'due_soon',
    'expired',
    'sessions_low',
    'exhausted',
    'inactive',
    'dropout'
);

CREATE TYPE public.court_payment_entry_status AS ENUM (
    'active',
    'deleted'
);

CREATE TYPE public.court_payment_entry_type AS ENUM (
    'new',
    'renewal',
    'session_topup'
);

CREATE TYPE public.court_plan_type AS ENUM (
    'monthly',
    'sessions'
);

CREATE TYPE public.day_of_week AS ENUM (
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
);

CREATE TYPE public.duration_type AS ENUM (
    'months',
    'days'
);

CREATE TYPE public.enquiry_status AS ENUM (
    'not_scheduled',
    'scheduled',
    'completed'
);

CREATE TYPE public.enrollment_source AS ENUM (
    'walk-in',
    'referral',
    'social-media',
    'other'
);

CREATE TYPE public.event_category AS ENUM (
    'tournament',
    'sports-meet',
    'maintenance',
    'holiday',
    'other'
);

CREATE TYPE public.message_log_status AS ENUM (
    'sent',
    'delivered',
    'read',
    'failed'
);

CREATE TYPE public.message_trigger_type AS ENUM (
    'manual',
    'auto'
);

CREATE TYPE public.payment_method AS ENUM (
    'cash',
    'upi',
    'card',
    'other'
);

CREATE TYPE public.payment_status AS ENUM (
    'active',
    'inactive',
    'deleted'
);

CREATE TYPE public.payment_type AS ENUM (
    'full',
    'partial',
    'advance',
    'due_clearance'
);

CREATE TYPE public.sale_type AS ENUM (
    'inventory',
    'quick'
);

CREATE TYPE public.staff_role AS ENUM (
    'owner',
    'manager',
    'coach',
    'accountant',
    'receptionist'
);

CREATE TYPE public.staff_status AS ENUM (
    'active',
    'invited',
    'suspended'
);

CREATE TYPE public.student_status AS ENUM (
    'active',
    'due-soon',
    'expired',
    'inactive',
    'dropout'
);

RESET search_path;
