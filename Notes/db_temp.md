## Table `academies`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `phone` | `text` |  Nullable |
| `address` | `text` |  Nullable |
| `timezone` | `text` |  |
| `logo_url` | `text` |  Nullable |
| `court_membership_enabled` | `bool` |  |
| `multi_branch_enabled` | `bool` |  |
| `fee_reminder_enabled` | `bool` |  |
| `fee_ack_enabled` | `bool` |  |
| `birthday_wish_enabled` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `custom_expense_categories` | `_text` |  |

## Table `branches`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `address` | `text` |  Nullable |
| `is_active` | `bool` |  |
| `is_primary` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `staff_members`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `user_id` | `uuid` |  Nullable |
| `name` | `text` |  |
| `email` | `text` |  |
| `role` | `staff_role` |  |
| `branch_id` | `uuid` |  Nullable |
| `status` | `staff_status` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `batches`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `branch_id` | `uuid` |  Nullable |
| `name` | `text` |  |
| `description` | `text` |  Nullable |
| `days` | `_day_of_week` |  |
| `fees` | `int4` |  Nullable |
| `is_active` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `students`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `phone` | `text` |  |
| `alternate_phone` | `text` |  Nullable |
| `guardian_name` | `text` |  Nullable |
| `batch_id` | `uuid` |  Nullable |
| `fees` | `int4` |  |
| `start_date` | `date` |  |
| `next_due_date` | `date` |  |
| `status` | `student_status` |  |
| `date_of_birth` | `date` |  Nullable |
| `enrollment_source` | `enrollment_source` |  Nullable |
| `dropout_reason` | `text` |  Nullable |
| `dropout_date` | `date` |  Nullable |
| `pending_amount` | `int4` |  |
| `internal_notes` | `text` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `student_payments`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `student_id` | `uuid` |  |
| `academy_id` | `uuid` |  |
| `date` | `date` |  |
| `amount` | `int4` |  |
| `remaining_amount` | `int4` |  |
| `payment_type` | `payment_type` |  |
| `payment_method` | `payment_method` |  |
| `status` | `payment_status` |  |
| `note` | `text` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `covered_from` | `date` |  Nullable |
| `covered_until` | `date` |  Nullable |
| `transaction_id` | `text` |  Nullable |

## Table `attendance_records`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `batch_id` | `uuid` |  |
| `academy_id` | `uuid` |  |
| `date` | `date` |  |
| `records` | `jsonb` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `account_entries`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `date` | `date` |  |
| `entry_type` | `account_entry_type` |  |
| `category` | `text` |  |
| `description` | `text` |  |
| `amount` | `int4` |  |
| `payment_method` | `payment_method` |  Nullable |
| `notes` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `vendor` | `text` |  Nullable |

## Table `inventory_items`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `sku` | `text` |  |
| `name` | `text` |  |
| `category` | `text` |  |
| `description` | `text` |  |
| `unit` | `text` |  |
| `quantity` | `int4` |  |
| `price` | `int4` |  |
| `selling_price` | `int4` |  |
| `icon` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `court_plans`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `plan_type` | `court_plan_type` |  |
| `price` | `int4` |  |
| `duration_months` | `int4` |  Nullable |
| `total_sessions` | `int4` |  Nullable |
| `validity_days` | `int4` |  Nullable |
| `is_active` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `court_memberships`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `contact_name` | `text` |  |
| `contact_phone` | `text` |  |
| `people_count` | `int4` |  |
| `plan_id` | `uuid` |  Nullable |
| `plan_type` | `court_plan_type` |  |
| `total_sessions` | `int4` |  Nullable |
| `remaining_sessions` | `int4` |  Nullable |
| `start_date` | `date` |  |
| `status` | `court_membership_status` |  |
| `amount_paid` | `int4` |  |
| `pending_amount` | `int4` |  |
| `notes` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `end_date` | `date` |  |
| `address` | `text` |  Nullable |
| `email` | `text` |  Nullable |

## Table `court_membership_people`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `membership_id` | `uuid` |  |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `court_payment_entries`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `membership_id` | `uuid` |  |
| `academy_id` | `uuid` |  |
| `date` | `date` |  |
| `amount` | `int4` |  |
| `payment_method` | `payment_method` |  |
| `entry_type` | `court_payment_entry_type` |  |
| `status` | `court_payment_entry_status` |  |
| `sessions_added` | `int4` |  Nullable |
| `note` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `paying_now` | `int4` |  Nullable |
| `partial_due` | `int4` |  Nullable |

## Table `court_check_ins`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `membership_id` | `uuid` |  |
| `academy_id` | `uuid` |  |
| `checked_in_at` | `timestamptz` |  |
| `sessions_after` | `int4` |  Nullable |
| `people_checked_in` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `enquiries`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `phone` | `text` |  |
| `guardian_name` | `text` |  |
| `notes` | `text` |  Nullable |
| `status` | `enquiry_status` |  |
| `trial_date` | `date` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `events`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `event_type` | `event_category` |  |
| `date` | `date` |  |
| `description` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `message_logs`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `template_id` | `text` |  |
| `sent_at` | `timestamptz` |  |
| `recipient_count` | `int4` |  |
| `trigger_type` | `message_trigger_type` |  |
| `created_at` | `timestamptz` |  |
| `recipients` | `jsonb` |  |
| `reason` | `text` |  Nullable |

## Table `custom_expense_categories`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `name` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `sales`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `academy_id` | `uuid` |  |
| `date` | `date` |  |
| `sale_type` | `sale_type` |  |
| `item_name` | `text` |  |
| `category` | `text` |  |
| `inventory_item_id` | `uuid` |  Nullable |
| `quantity` | `int4` |  Nullable |
| `unit_price` | `int4` |  |
| `amount` | `int4` |  |
| `payment_method` | `payment_method` |  |
| `notes` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Custom Types / Enums

### `attendance_status`

`present` | `absent`

### `student_status`

`active` | `due-soon` | `expired` | `inactive` | `dropout`

### `payment_type`

`full` | `partial` | `advance`

### `payment_method`

`cash` | `upi` | `card` | `other`

### `payment_status`

`active` | `inactive` | `deleted`

### `duration_type`

`months` | `days`

### `enrollment_source`

`walk-in` | `referral` | `social-media` | `other`

### `staff_role`

`owner` | `manager` | `coach` | `accountant` | `receptionist`

### `staff_status`

`active` | `invited` | `suspended`

### `account_entry_type`

`expense` | `income`

### `message_log_status`

`sent` | `delivered` | `read` | `failed`

### `message_trigger_type`

`manual` | `auto`

### `day_of_week`

`Monday` | `Tuesday` | `Wednesday` | `Thursday` | `Friday` | `Saturday` | `Sunday`

### `event_category`

`tournament` | `sports-meet` | `maintenance` | `holiday` | `other`

### `enquiry_status`

`not_scheduled` | `scheduled` | `completed`

### `court_membership_status`

`active` | `due_soon` | `expired` | `sessions_low` | `exhausted` | `inactive` | `dropout`

### `court_plan_type`

`monthly` | `sessions`

### `court_payment_entry_type`

`new` | `renewal` | `session_topup`

### `court_payment_entry_status`

`active` | `deleted`

### `sale_type`

`inventory` | `quick`

## RLS Policies

### `academies`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `academies_select` | SELECT | authenticated | PERMISSIVE | `(id = get_my_academy_id())` | — |
| `academies_update` | UPDATE | authenticated | PERMISSIVE | `((id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | `((id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` |

### `branches`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `branches_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `branches_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` |
| `branches_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `branches_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | — |

### `staff_members`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `staff_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `staff_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` |
| `staff_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | `(academy_id = get_my_academy_id())` |
| `staff_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | — |

### `batches`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `batches_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role])))` | — |
| `batches_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` |
| `batches_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `batches_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | — |

### `account_entries`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `account_entries_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role])))` | — |
| `account_entries_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | — |
| `account_entries_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role])))` |
| `account_entries_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'accountant'::staff_role])))` | `(academy_id = get_my_academy_id())` |

### `students`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `students_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `students_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |
| `students_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` | `(academy_id = get_my_academy_id())` |

### `student_payments`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `student_payments_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `student_payments_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` |
| `student_payments_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `student_payments_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `attendance_records`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `attendance_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role])))` | — |
| `attendance_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role])))` |
| `attendance_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'coach'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `attendance_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `enquiries`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `enquiries_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `enquiries_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |
| `enquiries_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `enquiries_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `inventory_items`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `inventory_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | — |
| `inventory_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` |
| `inventory_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `inventory_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `court_plans`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `court_plans_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `court_plans_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` |
| `court_plans_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `court_plans_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = 'owner'::staff_role))` | — |

### `court_memberships`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `court_memberships_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `court_memberships_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |
| `court_memberships_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |

### `court_membership_people`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `court_membership_people_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `court_membership_people_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |
| `court_membership_people_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` | — |

### `court_payment_entries`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `court_payment_entries_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `court_payment_entries_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` |
| `court_payment_entries_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | `(academy_id = get_my_academy_id())` |

### `court_check_ins`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `court_check_ins_select` | SELECT | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` | — |
| `court_check_ins_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |
| `court_check_ins_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` | — |

### `events`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `events_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `events_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` |
| `events_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `events_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `message_logs`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `message_logs_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `message_logs_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'receptionist'::staff_role])))` |

### `custom_expense_categories`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `custom_expense_categories_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `custom_expense_categories_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` |
| `custom_expense_categories_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role])))` | — |

### `sales`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `sales_select` | SELECT | authenticated | PERMISSIVE | `(academy_id = get_my_academy_id())` | — |
| `sales_insert` | INSERT | authenticated | PERMISSIVE | — | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role, 'receptionist'::staff_role])))` |
| `sales_update` | UPDATE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | `(academy_id = get_my_academy_id())` |
| `sales_delete` | DELETE | authenticated | PERMISSIVE | `((academy_id = get_my_academy_id()) AND (get_my_role() = ANY (ARRAY['owner'::staff_role, 'manager'::staff_role, 'accountant'::staff_role])))` | — |

