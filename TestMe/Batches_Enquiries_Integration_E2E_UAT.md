# Batches and Enquiries acceptance audit

**Release assessment.** The enquiry-to-student conversion has a sound transaction boundary. A failed student insert left the enquiry available, and retrying a successful conversion did not create a second student. The main risks are at the edges of that workflow: an explicit “No batch” selection can become a placement, an archived batch can accept a new student, and saving one coach's attendance draft can erase another coach's correction.

## Test environment and evidence

The isolated PostgreSQL fixture used the repository's batch, branch, student, enquiry and attendance table definitions, relevant constraints, indexes, triggers, row policies and enquiry-enrollment migration. Tests called the actual server actions and read back the resulting rows. A local adapter supplied Supabase query semantics, authenticated test roles, and an emulated 1,000-row API cap. All names and contact details were synthetic. No live database inspection was necessary.

Chromium exercised the actual Batches and Enquiries components and enrollment form, with local transport standing in for Next.js navigation and server-action delivery. The attendance report regression suite also passed, covering tenant scope, permissions, transferred students, unmarked days, period buckets and exports. These are automated acceptance results. Hosted authentication, simultaneous independent database sessions, production latency and academy staff sign-off remain unverified. [Attendance regression suite](../scripts/verify-attendance-report.mjs) · [Conversion migration](../supabase/migrations/20261130000007_enquiry_enrollment.sql)

## Integrated testing — Batch setup, roster and attendance

| Scenario | Expected | Observed |
| --- | --- | --- |
| Create and rename a Monday batch at ₹1,000.49 | Days and fee survive a reread | Passed. The student conversion fixture also stored the submitted fee as 100,049 paise. |
| Submit an empty name, empty schedule, three-decimal fee or existing active name with different casing | Reject the write | All four rejected. |
| Create a batch with ₹0; open Edit and save without changing its fee | Preserve the explicit zero | In Chromium the card showed “Default fee”; saving changed the database value to null. |
| Delete a batch with a student assigned | Reject and retain the active batch | Passed when the roster count succeeded. Failed when a count-read error was injected. |
| Open a known archived batch ID and submit enrollment using a previously selected ID | Preserve history and reject new placements | Detail still resolved. A new active student was persisted against the hidden batch. |
| Two coaches open the same attendance record and correct different students | Preserve both edits or report a conflict | Both saves completed; the second restored the first student's old mark. |
| Add a student after a recorded session | Past session percentage stays stable | The batch insight calculation fell from 100% to 50% with the same saved marks. |
| Coach attempts a management edit | Staff see that the write did not take effect | The action returned success. Rereading the batch confirmed the old name. |
| Load more than 1,000 batches or fail a catalogue read | Show the complete catalogue or a retryable error | At the emulated cap only 1,000 returned; an injected read failure returned an empty list. A detail read error returned the same result as a missing ID. |

### B1 · High · Archival can hide an occupied batch and still allow placement

**Reproduce.** Enroll a student, fail the roster-count request, then confirm deletion. The batch disappeared from the active list. Its ID still resolved, and another student could enroll with that ID. Even a successful count is separate from the archive write, leaving an interval in which a normal enrollment can pass the check.

**Cause.** The delete action rejects only a *successful* count greater than zero. It then writes the archive flag separately. The student action resolves the selected batch by academy and ID/name without requiring an active batch. The archived detail query omits archive status from its returned model. [Batch actions](../src/app/%28management%29/batches/actions.ts) · [Student actions](../src/app/%28management%29/students/actions.ts) · [Batch queries](../src/lib/queries/batches.ts)

**Fix.** Fail closed on count errors. Serialize archival and new assignment against the same batch row and check active status at assignment time. Keep archived detail accessible as visibly read-only where history is required. Exercise both orders of concurrent enrollment and archive, and preserve prior students and attendance.

### B2 · High · Saving attendance silently discards another coach's correction

**Reproduce.** Start with A present and B absent. Coach 1 marks A absent. Coach 2, working from the original snapshot, marks B present. The stored result was A present and B present. Coach 1's change was lost.

**Cause.** The client submits its entire day draft. The server upserts by batch and date and replaces the JSON marks without an expected revision. The client's saving flag prevents a double-click in one tab; it does not coordinate two drafts. [Attendance action](../src/app/%28management%29/batches/%5Bid%5D/actions.ts) · [Attendance controller](../src/app/%28management%29/batches/%5Bid%5D/_components/attendance/useBatchAttendance.ts)

**Fix.** Include the loaded revision and reject stale full-day saves, retaining the unsaved draft for reconciliation. Alternatively, merge only changed student marks and detect conflicts on the same mark. Retest disjoint edits, competing edits on one student, and historical marks for students who transferred.

### B3 · Medium · Historical attendance uses today's roster as its denominator

**Reproduce.** One recorded day had one student present. Adding a later joiner to the current roster changed the calculated average from 100% to 50% without a change to the record.

**Cause.** The detail helper divides present marks by current student count multiplied by recorded dates. Later joiners and unmarked students can therefore dilute prior results; departed students can disappear from the calculation. [Attendance helpers](../src/app/%28management%29/batches/%5Bid%5D/_components/attendance/attendance-utils.ts) · [Roster query](../src/lib/queries/students.ts)

**Fix.** Define whether the metric means “present among marked students” or “present among students expected that day.” For the first, use saved present and absent marks. For the second, capture or reconstruct the eligible roster per session. Show incomplete marking separately and test joins and transfers mid-period.

### B4 · Medium · Management controls can report success on a denied or missing batch

A coach's rename returned success while PostgreSQL retained the original name. The view offers edit/archive controls without a role prop, and the actions check only for a database error. An update filtered to zero rows by row-level security can succeed at the protocol level. The component then applies the requested change locally. Require management permission in the action, explicitly scope the target, verify the returned ID, and show the controls only to authorized staff. Preserve coach attendance access. [Batch controls](../src/app/%28management%29/batches/_components/BatchesView.tsx) · [Role policies](../supabase/migrations/20261130000006_policies_and_grants.sql)

### B5 · Medium · Saving a free batch silently changes its fee

Both the fee display and edit initialization use a truthiness test. Zero therefore renders as the default and initializes an empty input, which saves as null. Use explicit null/undefined checks. Verify zero, unset, and ₹1,000.49 across create, edit, card display and enrollment defaults. [Batch editor](../src/app/%28management%29/batches/_components/BatchesView.tsx)

### B6 · Medium · The catalogue can look empty or complete when the read failed or was truncated

The list query returns an empty array on error and makes one unpaged request. Detail returns null for both query errors and missing rows, leading the page to invoke its not-found path. These results also feed enrollment's batch selector. Propagate errors to a retryable state, paginate in stable name/ID order, and reserve the empty or missing states for successful reads. Verify 0, 1,000 and 1,001 records, and failure on the second page. [Queries](../src/lib/queries/batches.ts) · [Detail page](../src/app/%28management%29/batches/%5Bid%5D/page.tsx)

### B7 · Low · Name checks disagree with the stored uniqueness rule

With “Morning” active, “Morn_ng” was rejected as a duplicate because the underscore is a wildcard in the duplicate lookup. After archiving “First”, creating another “First” also failed: the action checks active names, while the database's unique index still includes archived names. Decide whether an old name should be reusable or restored. Align the database and form around literal normalized equality and the chosen branch/archive rule; show a meaningful conflict message. [Name checks](../src/app/%28management%29/batches/actions.ts) · [Batch indexes](../supabase/migrations/20261130000003_constraints_and_indexes.sql)

## End-to-end testing — Enquiry → Trial → Student → Batch

| Scenario | Expected | Observed |
| --- | --- | --- |
| Add an enquiry without a trial, schedule it, then repeat the original scheduling action | One scheduled trial; reject stale transition | Passed. |
| Complete a scheduled trial, then reset | Completed state retains its trial date; reset clears it | Passed, but a future trial could also be completed immediately. |
| Two staff reschedule the same scheduled trial | Warn the second editor if the date changed | Both saves succeeded. The last date replaced the first. |
| Convert a valid enquiry to a student | One student with the intended batch and fee; remove enquiry from the open list | Passed for an explicitly selected active batch. Original enquiry row retained its conversion timestamp. |
| Fail student insertion on an existing phone, or replay a completed conversion with a different phone | Roll back the failed claim; prevent duplicate conversion | Both passed. The failed enquiry remained open. |
| Edit or delete after another staff member has converted the enquiry | Protect the converted row and tell the second staff member what happened | Edit reported a conflict; delete returned normally despite deleting zero rows. |
| Enter a seven-character non-phone value, then enroll | Catch an unusable contact before follow-up | Enquiry creation accepted it. Creating the student with the same value failed. |
| Read over 1,000 open enquiries and filter by creation day in India | Full results and correct day boundaries | Passed. For 7 December the query included 6 December at 18:30:00 UTC through 7 December at 18:29:59 UTC, excluding the adjacent seconds. |

### E1 · High · Selecting “No batch” does not reliably produce an unassigned student

In Chromium, the enrollment form opened from the enquiry list, and choosing “No batch” caused the selector to return to the first available batch. Submitting then persisted that batch ID on the student and removed the enquiry from the open list. An academy deciding placement after a trial can put a student on the wrong roster. The fee can also diverge from the placement because default fee assignment and batch selection have different conditions.

**Cause and fix.** An effect treats an empty selection as an instruction to initialize the first batch each time the selection changes. Distinguish first load from an explicit choice. Preserve an intentional empty ID through submit, and change the fee only according to an explicit defaulting rule. Test no available batches, a delayed options response, a chosen batch, and choosing “No batch” after selecting a paid batch. [Enrollment form](../src/components/students/AddStudentModal.tsx)

### E2 · Medium · A future trial can already be marked completed

The action accepted a scheduled trial dated 1 January 2099 and persisted “completed” immediately. The action compares the prior status but does not check the scheduled date. If “completed” means the trial took place, enforce that the trial date is today in India or earlier at the write boundary, and explain that limit on the list. Allow a staff member to correct the scheduled date if the trial actually occurred earlier. [Trial actions](../src/app/%28management%29/enquiries/actions.ts) · [List controls](../src/app/%28management%29/enquiries/_components/EnquiryList.tsx)

### E3 · Medium · Reschedules can overwrite a colleague's newer appointment

Two edits from the scheduled state posted different dates. The second succeeded because the first edit had kept the same status. Contact-only updates similarly send multiple fields with no expected revision. Use the loaded revision or original trial date in the update condition, keep the staff member's draft on conflict, and show the latest appointment. Preserve the existing guard against editing a converted enquiry. [Edit action](../src/app/%28management%29/enquiries/actions.ts) · [Edit modal](../src/app/%28management%29/enquiries/_components/EditEnquiryModal.tsx)

### E4 · Medium · Enquiry contact validation is weaker than enrollment requires

The prompt asks for a 10-digit mobile number, the form checks nonempty input, and the database accepts any trimmed string of at least seven characters. Enrollment subsequently requires ten digits. A bad contact can survive until staff try to call or enroll the family. Adopt a common normalization and validation rule across add, edit and enrollment. If international numbers are supported, define how to store them and adjust all three entry points. Allow staff to correct legacy contacts. [Add enquiry](../src/app/%28management%29/enquiries/_components/AddEnquiryModal.tsx) · [Constraints](../supabase/migrations/20261130000003_constraints_and_indexes.sql) · [Student validation](../src/app/%28management%29/students/actions.ts)

### E5 · Low · A stale delete appears to finish normally

After conversion, the delete action resolved normally and the stored enquiry remained intact. The eligibility filter protects the record, but the action never checks the affected ID. Verify one eligible row was removed, refresh on conflict, and distinguish “already converted or removed” from a successful deletion. [Delete action](../src/app/%28management%29/enquiries/actions.ts)

## UAT decisions and release priorities

- Decide whether reception can assign a batch during enquiry conversion. The tested receptionist could not list active batches under the repository policies, while the enrollment action permits receptionists to enroll students. If placement is intended, expose just the eligible batch choices needed at intake. [Policies](../supabase/migrations/20261130000006_policies_and_grants.sql)
- Decide whether the roster count means all assigned non-dropouts or currently attending students. The card and archive guard include inactive students; the attendance roster excludes them. Label the two counts explicitly if both are operationally useful. [Batch card](../src/app/%28management%29/batches/_components/BatchesView.tsx) · [Roster query](../src/lib/queries/students.ts)
- Confirm whether staff need to identify the resulting student from a converted enquiry later. The conversion stores an enrollment timestamp and returns the student ID to the caller; it does not persist that relationship on the enquiry. Names and shared family phones are unreliable substitutes for a durable link. [Conversion RPC](../supabase/migrations/20261130000007_enquiry_enrollment.sql)

**Priority order:** B1 (occupied or archived batch assignment), B2 (lost attendance corrections), E1 (wrong intake placement), B3 (historical attendance accuracy), E3 (lost reschedules), E2 (premature completion), E4 (unusable contacts), B4 (false management success), B5 (free fee lost), B6 (incomplete catalogue), B7 (name conflicts), E5 (stale delete feedback).
