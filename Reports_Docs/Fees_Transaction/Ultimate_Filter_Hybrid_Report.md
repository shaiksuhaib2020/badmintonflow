# Coaching Fee Transactions — Ultimate Filter

The main Coaching Transactions page, batch Transactions tab, and student Transaction Details tab use the same Day / Week / Month navigator for **Recent** and **Paid**. Each tab keeps its own date selection and starts on the current month in IST by default. Dashboard `from` and `to` links select the matching period. Pending and Partially Paid continue to use the live student and receipt data supplied by their parent page.

## Implementation

1. The shared component uses `PeriodNavigation` and calls `GET /api/transactions/coaching` with the academy, batch, or student scope. The server checks the session and role, then paginates academy-scoped Supabase reads. Batch history follows the student's current batch assignment. [Shared component](../../src/components/transactions/CoachingTransactions.tsx) · [API route](../../src/app/api/transactions/coaching/route.ts) · [Server query](../../src/lib/queries/receipt-history.ts)
2. Both tabs share up to three receipt windows in memory per mounted view. Each window spans three calendar months plus boundary weeks, with receipt data through today. Search, tab switches, and date changes inside a covered window filter locally. On a cache miss, the previous date and rows stay visible until the new window loads. Transient failures offer Retry, and superseded requests are cancelled and ignored. Reopening or refocusing checks the 60-second freshness limit and IST date rollover. [Cache hook](../../src/components/transactions/useReceiptHistory.ts) · [Date and selection rules](../../src/lib/receipt-history.ts)
3. Recent includes partial and voided receipts. Paid includes non-voided receipts whose current remaining balance is zero. The filter uses the receipt's payment date, while sorting uses issue time. A clearance row displays coverage from its linked original receipt, even if the original falls outside the loaded window. Successful voids, collections, and clearances invalidate the cache. [Server query](../../src/lib/queries/receipt-history.ts) · [Selection rules](../../src/lib/receipt-history.ts) · [Mutation callbacks](../../src/components/transactions/CoachingTransactions.tsx)

## Troubleshooting

- **Missing or incorrect rows.** Inspect the request's scope, ID, mode, and date, then compare the returned range and receipt rows with the selected period. For batch receipts, check the student's current batch. A `401` indicates a missing session, `403` indicates insufficient role access, and `503` points to a failed server read. [API route](../../src/app/api/transactions/coaching/route.ts)
- **Stale rows after a fee action.** Check that the success callback calls `history.invalidate()`. For Paid, inspect the response's `status` and `remainingAmount`. If a clearance has blank coverage, check its `settles_payment_id` and confirm the original belongs to the same student. [Cache invalidation](../../src/components/transactions/CoachingTransactions.tsx) · [Coverage lookup](../../src/lib/queries/receipt-history.ts)
- **Slow or unexpected fetches.** Check the Network tab. Covered date changes should make zero requests. A date outside the cache or a stale view can trigger a read. For slow initial page loads, measure the parent page load separately from the receipt endpoint. [Cache hook](../../src/components/transactions/useReceiptHistory.ts)

## Verification

`npm.cmd run build`, changed-file lint, `node scripts/verify-dashboard.mjs`, and `node scripts/verify-fees-report.mjs` passed. Ad hoc fixtures also checked pagination, permissions, clearance coverage, cache hits, independent tab dates, retries, cancellation, and rollover. Signed-in browser behavior and timing remain unverified.
