# Coaching students and fee transactions · Turn 1

**Deployment assessment.** The ordinary ₹2,000 collection reconciled across receipts, student balance and dashboard. Two exceptions deserve attention before staff rely on those screens. A student who owed ₹500 appeared to owe ₹2,500 on the profile. A clearance dated tomorrow removed ₹500 from today's receivables without adding it to today's collections. The first can lead staff to request too much. The second can make unpaid money disappear from the follow-up queue. All amounts below are synthetic.

## Testing Focus 1 — Integration Testing

**Evidence and boundaries.** The repository's fee-migration suite passed all **23 PostgreSQL integration checks** in an isolated PGlite database. A separate workflow run exercised the working tree's server actions and student query against the coaching tables, receipt constraints, routines, triggers, view and policies extracted from the **30 November deployment baseline**. A local adapter translated the application's Supabase calls into SQL. An authenticated database role and fixture identity stood in for a signed-in owner. The run used the application's transaction selectors, React renderers and dashboard calculations. The database suite also exercised staff-role and academy boundaries. Neither run establishes the state of a hosted project. [Migration suite](../src/lib/supabase/migrations/tests/verify-fee-migrations.cjs) · [Deployment baseline](../supabase/README.md)

### Collect Payment → Update Student Balance → Update Transaction History → Update Dashboard

| Checkout event, in order | Today's collections | Outstanding on the original | Result |
| --- | ---: | ---: | --- |
| Enroll with a default fee of ₹2,000 | ₹0 | ₹0 | Profile created without posting cash or opening a receivable |
| Collect ₹1,500 against ₹2,000 | ₹1,500 | ₹500 | Original stores 150,000 paise paid and 50,000 paise remaining |
| Retry the same coverage | ₹1,500 | ₹500 | Overlap rejected |
| Collect the ₹500 remaining today | ₹2,000 | ₹0 | A linked clearance posts the additional cash and leaves coverage intact |
| Retry the clearance or try to void its original first | ₹2,000 | ₹0 | Both rejected |
| Void the clearance | ₹1,500 | ₹500 | Original balance restored once |
| Record the same clearance with tomorrow as the receipt date | ₹1,500 | **₹0** | Future cash excluded from today, but its deduction takes effect immediately |

#### F1 · High · The profile adds an unbilled renewal to debt

**Issue** — Open the student's profile → Transactions when coverage ends today. With a ₹2,000 default fee and ₹500 outstanding, the rendered **Total Due** was ₹2,500. The dashboard and original receipt both showed ₹500 outstanding. Even a fully settled receipt qualifies for the extra ₹2,000 while renewal is approaching. A staff member quoting this card can ask the family for an extra month's fee before they renew.

**Root cause** — `StudentProfileView` adds `student.fees` to `pendingAmount` when a receipt exists and status is due-soon or expired. Expiry does not create a charge in the ledger. The Pending reminder also describes the default fee as a payment due. [Profile calculation and card](../src/app/%28management%29/students/%5Bid%5D/_components/StudentProfileView.tsx) · [Reminder text](../src/components/transactions/transaction-utils.ts) · [Dashboard balance and renewal rules](../src/lib/dashboard/metrics.ts)

**Fix** — Display the trigger-maintained outstanding amount as the debt. Give the default fee its own renewal label and use renewal wording in its reminder. Retest a fully paid expiring student, a partly paid expiring student and a student with balances on two receipts. The change belongs in the presentation layer and requires no historical balance adjustment.

#### F2 · High · A receipt date can clear debt before the money arrives

**Issue** — Enter tomorrow under **Amount Received On** for the ₹500 clearance above. The database accepted it and immediately reduced outstanding to zero. Today's dashboard still counted only ₹1,500. In a separate run, a clearance dated yesterday against an original issued today also succeeded, putting collection of the balance before the debt existed.

**Root cause** — Both receipt actions validate date syntax. The clearance RPC and trigger validate the outstanding amount and apply it immediately without checking the receipt chronology. The dashboard filters cash by the receipt's date through today in India. [Student payment actions](../src/app/%28management%29/students/actions.ts) · [Clearance RPC and trigger](../supabase/migrations/20261130000004_routines.sql) · [Dashboard query](../src/lib/queries/dashboard.ts)

**Fix** — Limit actual receipt dates to today in India or earlier at both form and write boundaries. Reject a clearance earlier than its original receipt under the same lock used for settlement. Continue accepting future **coverage** on money actually received today. Review existing inconsistent dates before applying historical corrections. Check same-day settlement, legitimate back-entry and the India midnight boundary.

#### F3 · High · Recent history shows a voided receipt as paid and still due

**Issue** — Void a ₹1,500 original with ₹500 outstanding after reversing its clearance. The dashboard and student balance became zero, and Paid excluded the row. Recent retained it for history, but its expanded table still showed ₹1,500 in the paid column and **Due ₹500**. No visible text identified the void. A receptionist using Recent could request payment again or include voided cash in a hand reconciliation.

**Root cause** — The Recent selector deliberately includes deleted rows. The shared table formats the paid and remaining amounts identically for every status. Recent only removes the void action from an already voided receipt. [History selector](../src/lib/receipt-history.ts) · [Receipt table](../src/components/transactions/ReceiptTable.tsx) · [Recent actions](../src/components/transactions/RecentTab.tsx)

**Fix** — Keep the audit row, mark it **Voided** in the collapsed and expanded table, and suppress its collectible-due label. Show the original amount as a historical amount. Exercise voided originals and voided clearances alongside a valid receipt of the same amount.

#### F4 · Medium · Receipt displays round away accepted paise

**Issue** — Issue a full receipt for ₹0.49. The server accepted 49 paise and the student query returned ₹0.49. The transaction table rendered **₹0**. The same formatter is used for payment previews and clearance amounts, so staff can see different amounts from the value they authorize.

**Root cause** — Fee forms and the server accept two decimals, but the shared currency formatter defaults to zero fraction digits. The transaction table uses the default. [Formatter](../src/lib/utils.ts) · [Receipt table](../src/components/transactions/ReceiptTable.tsx) · [Clearance form](../src/components/transactions/DueClearanceModal.tsx)

**Fix** — Use the formatter's existing precision option for receipt amounts, balances, previews and monetary reminders. Retain the current integer-paise storage. Verify ₹0.01, ₹0.49, ₹1,000.50 and a whole-rupee amount across all four displays.

### Student operations → Related records → Computed balances

#### F5 · High · Dropout and receipt archival can commit separately

**Issue** — With an active receipt, mark a student as a dropout and simulate failure of the archive request. The first database write persisted `dropout`; the action returned an error and the receipt remained active. A successful retry archived the receipt and preserved its ₹500 receivable. A related, source-traced race exists when collection reads an active student, dropout finishes, then the collection insert arrives. That interleaving was not load-tested.

**Root cause** — `dropoutStudent` sends two independent database updates and only revalidates after both. `createFeeReceipt` checks the student's status in a separate read before inserting. Neither operation serializes the entire transition against the other. [Student actions](../src/app/%28management%29/students/actions.ts) · [Payment triggers](../supabase/migrations/20261130000005_views_and_triggers.sql)

**Fix** — Make dropout and archival one academy-scoped database transaction. Acquire the student lock before changing status or issuing an original, and recheck eligibility under it. Choose a consistent lock order with clearance processing and keep old balances collectible. Verify rollback on archival failure and exercise collection and dropout from two independent sessions in both orders.

#### F6 · High · A former student's real debt disappears from the academy collection queue

**Issue** — Drop out a student owing ₹500. The dashboard continued reporting ₹500 and the student-scoped Partially Paid tab contained one collectible receipt. Academy → Transactions → Partially Paid returned zero rows for that student. This follows the documented active-only queue policy, but staff working from the central queue can miss an actual receivable.

**Root cause** — `getCoachingTransactionData` filters by active student status only for the academy's partial queue. Balance accounting and the dashboard retain non-voided originals after dropout. [Transaction scopes](../src/components/transactions/transaction-data.ts) · [Dashboard follow-ups](../src/lib/dashboard/metrics.ts) · [Documented scope rules](../docs/BW_Architecture_2.md)

**Fix** — Give staff an academy-wide list of all collectible originals, with active/former filters. If active-only is the desired default, label it and provide a visible former-student total and a route to its receipts. Verify active plus former reconciles to the dashboard and that inactive profiles can settle old debt without issuing new coverage.

### Mutation → Revalidation → Reread

**Passing verifications.** Successful changes requested invalidation of the student detail, Students, Transactions and Dashboard paths. After a mutation, a fresh student query read the persisted balance. The transaction view also clears its local receipt windows and calls `router.refresh()` after recording or voiding a receipt. Route invalidations were captured at the framework boundary. Cross-tab propagation and production Next.js caching remain unmeasured. [Mutation invalidation](../src/app/%28management%29/students/actions.ts) · [Transaction refresh](../src/components/transactions/CoachingTransactions.tsx)

#### F7 · Medium · A long student history can understate lifetime collections

**Issue** — At a Data API response cap of 1,000 rows, consider 1,001 valid ₹100 receipts for one student. The profile can show ₹100,000 collected all time instead of ₹100,100. An old collectible receipt may also disappear from the profile's partial queue even while the student balance includes it. This scenario follows from the query shape; the hosted row cap was not inspected.

**Root cause** — `getStudentById` requests one ordered payment result without pagination. The profile sums the returned array. The academy query pages receipts, so the two views have different completeness guarantees. [Student queries](../src/lib/queries/students.ts) · [Profile total](../src/app/%28management%29/students/%5Bid%5D/_components/StudentProfileView.tsx)

**Fix** — Page the detail query with a deterministic date and ID order, or query the lifetime sum and open balances independently of displayed history. Verify the cap, cap-plus-one, same-day receipts and void exclusions. Keep integer paise for aggregation.

#### F8 · Low · Opening Transactions reads the academy's complete payment history

**Issue** — Opening Transactions with one week of Recent receipts still loads every student's full history before the receipt-window request. For 30,000 receipts, the initial payment load alone takes 30 full 1,000-row pages plus an end check. This is a query-count estimate, not a measured latency.

**Root cause** — The page always awaits `getStudents()` and sends the assembled histories to the client. Recent/Paid separately fetch scoped date windows. [Transactions page](../src/app/%28management%29/transactions/page.tsx) · [Student loader](../src/lib/queries/students.ts) · [History hook](../src/components/transactions/useReceiptHistory.ts)

**Fix** — Load just the student summaries and open balances needed for Pending/Partially Paid. Load coverage details when opening a student's receipt form. Keep Recent/Paid windowed. Verify search, formerly enrolled students and overlap detection before removing the eager history payload.

## Testing Focus 2 — End-to-End Testing

### Enroll → Issue first receipt → Collect remaining due → Reverse

The workflow ran from the enrollment action through PostgreSQL, the student query, receipt selection, dashboard totals and rendered receipt/profile output. An unassigned student with no receipts could enroll. A duplicate phone in the same academy was rejected. Zero, negative, excessive-precision, over-fee, infinite and out-of-range payment inputs were rejected, as was zero-length coverage. Exact settlement preserved the original coverage. Voiding the settlement restored debt. Voiding its original afterwards removed the balance and cash from dashboard totals. See F1–F4 for points where staff see a different financial picture.

**Authorization and retry checks.** The PostgreSQL suite exercised receptionist and accountant settlement of eligible receipts, denial of unauthorized and other-academy RPCs, stale balance rejection, and rollback after a failed clearance insert. The normal UI selects the student and original within academy scope. A signed-in, two-academy browser test against the deployed service remains a separate verification.

### Renew in advance → Check current entitlement → Adjust next due date

#### F9 · High · Future coverage can replace today's membership and adjustment target

**Issue** — Start with paid or partially paid coverage ending tomorrow. Receive money today for another period starting in 15 days and ending in 45 days. The student query immediately returned the future start as the membership start and marked the student active. Trying to extend the first receipt by one day returned a stale-receipt response even though there was room before the advance. During the uncovered gap the same rule can report active access and suppress a renewal follow-up.

**Root cause** — The membership view and adjustment RPC select the eligible receipt with the latest start. Neither checks whether coverage has begun. Student status looks only at the end date. Dashboard renewal selection likewise ranks by start. The form also generally prevents filling a previously unreceipted gap before the latest covered end. [Membership view](../supabase/migrations/20261130000005_views_and_triggers.sql) · [Adjustment RPC](../supabase/migrations/20261130000004_routines.sql) · [Student mapping](../src/lib/queries/students.ts) · [Dashboard](../src/lib/dashboard/metrics.ts) · [Receipt form](../src/components/transactions/FeeReceiptModal.tsx)

**Fix** — Select current entitlement using `start ≤ today in India < end`. Surface scheduled and last-expired coverage separately so a gap remains visible. Use the same rule for dashboard follow-ups. Allow an authorized adjustment on the selected eligible receipt with its expected prior date and overlap guard. Verify future-only coverage, a gap, an adjacent prepaid renewal and a stale edit. Keep today's advance in today's cash totals.

**Passing verifications.** An authorized ordinary adjustment updated the intended receipt. Submitting the old expected due date again returned the stale result. SQL tests also passed adjacent periods, overlapping active/inactive periods, voided-period reuse, preservation of notes and rejection of unauthorized adjustments.

### Drop out → Reactivate or re-enroll → Issue the next receipt

#### F10 · Medium · “Move to Active” leaves the dropout date and reason on the active student

**Issue** — Mark a student as a dropout with reason “Moved”, then use the dropdown's Move to Active action. Rereading the student returned the old dropout reason and date alongside active administrative status. The formal re-enrollment action cleared those fields. The result therefore depends on which return path the receptionist uses.

**Root cause** — The dropout list invokes `activateStudent`, which updates only status. The re-enrollment action clears both dropout fields, and its eligibility read is separate from its final update. [Student list actions](../src/components/students/StudentList.tsx) · [Lifecycle actions](../src/app/%28management%29/students/actions.ts)

**Fix** — Route dropout returns through the same transition that clears current dropout markers. Check the expected prior status in the write and confirm one row changed. Preserve the student's ID, first joining date, receipt history and pending balance. Distinguish a correction of a mistaken dropout from a new enrollment spell if both are needed.

#### F11 · Medium · The first receipt after a long break defaults to expired coverage

**Issue** — Enroll a student 180 days ago, record no receipt, mark them as a dropout and re-enroll today. The rendered form proposed a start 180 days ago and an end 150 days ago. Accepting those editable defaults can take today's payment and give the returning student zero days of current coverage. An old last-receipt end can produce the same result.

**Root cause** — The original joining date is intentionally retained. Re-enrollment supplies no effective return date to the next receipt. The form defaults to the latest occupied end or the first joining date, then adds 30 days. [Enrollment form](../src/components/students/AddStudentModal.tsx) · [Re-enrollment action](../src/app/%28management%29/students/actions.ts) · [Receipt defaults](../src/components/transactions/FeeReceiptModal.tsx)

**Fix** — Offer a confirmed **resume coverage on** date when a student returns, and carry it into the first receipt. For a fully historical proposed period, require an explicit choice between recording arrears and starting new coverage. Retain the original joining date and permit intentional back-entry. Verify a return with no history, with an old balance and with prepaid future coverage.

#### F12 · Medium · Permanent deletion reports success when the student still exists

**Issue** — As the fixture owner, choose permanent deletion for an enrolled student. The action resolved successfully and a fresh query still found the student. The list displays “Student deleted successfully” on that return path. If deletion instead returns an error, the action attempts inactivation and still returns the same success result if that update succeeds.

**Root cause** — The baseline defines student SELECT, INSERT and UPDATE policies. An authenticated DELETE can match zero permitted rows. The action checks only for an error and never verifies the affected ID. Receipt foreign keys also protect financial history. [Policies](../supabase/migrations/20261130000006_policies_and_grants.sql) · [Foreign keys](../supabase/migrations/20261130000003_constraints_and_indexes.sql) · [Delete action](../src/app/%28management%29/students/actions.ts) · [Success message](../src/components/students/StudentList.tsx)

**Fix** — Make archive the explicit operation for financial profiles, verify its returned ID, and accurately report the outcome. If permanent deletion is required for an erroneous empty profile, define eligibility and an owner-only atomic operation that checks dependencies. Keep receipt-bearing students retrievable for reconciliation.

### Business decisions needed

- **Installments.** After a first partial receipt, the form makes the remaining amount read-only and the RPC requires an exact settlement. A second payment of ₹250 against ₹500 was rejected. Does the academy accept three or more installments? If so, allow a positive amount up to the locked remainder and reverse each linked installment independently. [Clearance form](../src/components/transactions/DueClearanceModal.tsx) · [Settlement routine](../supabase/migrations/20261130000004_routines.sql)
- **Length of a month.** The receipt control says “+1 Month” but advances 30 days. From 1 February 2027 that produces 3 March. Decide whether the sale is for 30 days or one calendar month, then align the label, first receipt and renewal defaults with that decision. [Receipt form](../src/components/transactions/FeeReceiptModal.tsx)
- **Till reconciliation.** An original receipt can have no payment mode, while a clearance requires one. Decide whether cash, UPI, card or other must be selected on every new receipt. Keep older unspecified entries recognizable if this becomes mandatory. [Fee action](../src/app/%28management%29/students/actions.ts)
- **Household contacts.** A second student cannot enroll in the same academy with a sibling's primary phone. Decide whether the phone uniquely identifies a student or a family contact before changing duplicate handling. [Enrollment validation](../src/app/%28management%29/students/actions.ts) · [Uniqueness constraint](../supabase/migrations/20261130000003_constraints_and_indexes.sql)

Only coaching student and fee workflows contributed findings. Mock-data screens were skipped.

## Prioritized issues by severity and impact on academy operations

No Critical defect involving irreversible ledger loss or duplicate settlement was demonstrated. The High findings can affect actual collections, access decisions or receivables even when the original ledger entries survive.

| Order | Severity | Issue | Operational impact |
| ---: | --- | --- | --- |
| 1 | High | F2 · Receipt chronology | Debt can disappear before cash is received |
| 2 | High | F1 · Renewal included in Total Due | Staff can overcharge a family by a full fee |
| 3 | High | F5 · Non-atomic dropout | Departure and fee collection can leave conflicting persisted states |
| 4 | High | F9 · Future membership replaces current | Staff can grant uncovered days or lose the ability to correct current coverage |
| 5 | High | F3 · Unmarked void | Reversed money and debt still appear collectible in Recent |
| 6 | High | F6 · Former-student debt missing from academy queue | Staff can miss collectible money during routine follow-up |
| 7 | Medium | F11 · Expired return defaults | A returning student can pay and immediately appear overdue |
| 8 | Medium | F4 · Paise rounded away | Displayed receipts and settlement amounts can differ from actual cash |
| 9 | Medium | F12 · False deletion success | Staff act on an administrative change that never happened |
| 10 | Medium | F10 · Conflicting return paths | An active student retains dropout markers |
| 11 | Medium | F7 · Truncated lifetime history | Established students can have understated lifetime collections |
| 12 | Low | F8 · Full-history page load | Ledger growth slows routine counter work |
