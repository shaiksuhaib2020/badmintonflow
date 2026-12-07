What changed. Current Membership moved from Details to directly below the KPI cards in Transaction Details. New receipts default to the previous coverage’s next due date. An available voided range can be reused, and +1 Month adds exactly 30 days to the selected due date. Adjust Due Date removes the Reason field and still logs each change in the receipt note.

I used a database overlap check in addition to the suggested start-date limit. This protects against simultaneous submissions and allows an older voided range to be reused when a later receipt still exists.

| Area | File | Change |
|---|---|---|
| Database | 20261122000001_student_receipt_coverage.sql | Added the overlap constraint and replaced the adjustment RPC. |
| Database | database_schema.sql | Updated the schema for fresh installations. |
| Database | verify-fee-migrations.cjs | Added checks for overlaps, reissue, permissions, and stale adjustments. |
| Server actions | students/actions.ts | Added readable overlap errors and updated the adjustment call. |
| Pages and components | StudentProfileView.tsx | Moved Current Membership below the KPI cards. |
| Pages and components | CurrentMembership.tsx | Added the membership block and reason-free adjustment form. |
| Pages and components | FeeReceiptModal.tsx | Added date defaults, voided range selection, and the 30-day shortcut. |
| Pages and components | CoachingTransactions.tsx | Updated the modal to use refreshed student data. |
| Utilities and types | receipt-coverage.ts | Added shared coverage and calendar-day calculations. |
| Utilities and types | database.types.ts | Added types for the revised adjustment RPC. |
| Docs | migrations/README.md | Added rollout instructions and coverage rules. |

CRUD and queries. Existing queries read students, student_payments, and student_membership. Issuing a receipt inserts into student_payments. Adjusting a due date updates next_due_date and appends to note. Voiding sets the receipt status to deleted. Query files were unchanged.

Rules and edge cases. The UI blocks invalid selections and offers only fully available voided ranges for reuse. PostgreSQL rejects overlapping full or partial receipts for the same student and allows adjacent ranges to share a boundary. Inactive receipts retain coverage. Voided receipts, due clearances, and undated legacy receipts reserve no dates. The server action and database restrict due-date adjustments to owners and managers. The database also rejects stale adjustments.

Documentation and rollout. The migration README gained a Student receipt coverage section. No architecture or structure sections were edited for this change. All 23 PostgreSQL checks passed locally. Applying the migration in Supabase remains pending. Migration (/D:/DEVELOPMENT/SOFTWARES/SPORTS/Pro Badminton/src/lib/supabase/migrations/20261122000001_student_receipt_coverage.sql)