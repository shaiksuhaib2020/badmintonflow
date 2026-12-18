# Inventory and Accounts acceptance audit

**Decision — hold inventory sale editing and reversal before rollout.** Ordinary checkout reconciled down to the paise. Editing and reversing an existing sale can create sellable stock that the academy does not own. Both failures were reproduced using the application's server actions and PostgreSQL. The accountant edit even returned success. The priority is to make each correction atomic before relying on Inventory for purchasing or Accounts for daily close.

## What ran

| Layer | Execution | Evidence boundary |
| --- | --- | --- |
| Database and server actions | Isolated PostgreSQL through PGlite. Loaded the repository's inventory, sales and expense tables, their applicable constraints, triggers, role policies and December sale RPCs. Ran the real inventory and accounts actions and reread through the real queries using a local Supabase-compatible adapter. | Synthetic academy and staff identity. The adapter simulated a 1,000-row API limit. Category availability was supplied by a fixture for these runs. A separate database suite tested real category management. |
| End-to-end | Headless Chromium mounted the actual Add Inventory, Inventory Sale, Quick Sale and Expense forms. Submit callbacks went through the server actions to PostgreSQL. Persisted rows went back through the application queries and summary function. | Local browser harness provided navigation and session plumbing. Hosted Auth, deployed Next.js cache behavior, and network latency were outside this run. |
| UAT | Exercised owner checkout, expense entry, finding a SKU, replacing a product on a sale and accountant corrections. Checked user-visible limits, submit outcomes, retained balances and stock. | These are automated acceptance scenarios. Academy staff have yet to sign off on refund rules, date policy or the role matrix. |
| Repository regression suites | `node scripts/verify-accounts.mjs`, `node scripts/verify-accounts-report.mjs`, and `node supabase/tests/verify-custom-categories.cjs` all passed. The category suite used the isolated PGlite dependency. | Coverage includes tab state, form callbacks, scoped and paginated ledger reads, report/export reconciliation, category archival and retained historical labels. |

No production transactions, schema changes or application fixes were made. Multi-user races below are identified separately from failures demonstrated with sequential calls.

## Workflow 1 — Inventory catalogue → Stock available for sale

Inventory quantity belongs to the SKU within an academy. Purchase and selling prices are integer paise in storage. Inventory sales link to the SKU and retain sale-time name, category and unit price. Quick sales have no inventory link. Manual catalogue edits also write quantity, so a sale and a metadata edit can affect the same counter. [Inventory actions](../src/app/%28management%29/inventory/actions.ts) · [Database constraints](../supabase/migrations/20261130000003_constraints_and_indexes.sql)

| Scenario | Expected | Actual |
| --- | --- | --- |
| Create SKU with 5 units, ₹50 cost and ₹100 selling price in Chromium | Item available for checkout | Passed. The sale form selected the new SKU. |
| Submit duplicate SKU, negative stock, unavailable category | Reject the write | Passed for all three. Category availability was controlled in the action test. |
| Search by SKU, search for a missing term, filter by category, sort ascending stock | Matching row, empty state, category subset, lowest stock first | Passed in Chromium. |
| Delete an unreferenced item | Row disappears | Passed. Deleting an item with a historical inventory sale was rejected. |
| Open a product at quantity 10, sell 2, then save its old edit form with only a new name | New name and 8 remaining | Persisted quantity went back to 10. |
| Enter ₹50.25 as purchase cost in Add Inventory | Accept a valid paise amount | Chromium reported a native step mismatch. |
| Retrieve 1,001 catalogue rows with a 1,000-row response limit | All products remain findable | The inventory query returned exactly 1,000 without warning. |

**High · Stale catalogue edits undo sales.** The edit form initializes quantity from the item when opened. The update action sends that absolute quantity on every save, even a rename, and only filters by academy and item ID. A refresh after save faithfully shows the inflated quantity. **Fix:** make metadata updates omit unchanged stock. For intentional stock corrections, use a delta or compare the expected prior quantity/version in the same write. Retest a rename during checkout and two competing physical counts. [Edit form](../src/app/%28management%29/inventory/_components/EditInventoryModal.tsx) · [Update action](../src/app/%28management%29/inventory/actions.ts)

**Medium · Part of a large catalogue disappears.** Inventory and the Accounts product picker share one unpaged select. Filtering or searching the downloaded array cannot recover omitted SKUs. The cap was simulated; the production configuration was not inspected. **Fix:** use the existing paged-read helper with a stable ID tie-breaker, or server-side paginated search and independently computed counts. Test equal product names across the page boundary. [Inventory query](../src/lib/queries/inventory.ts) · [Accounts page](../src/app/%28management%29/accounts/page.tsx)

**Medium · Valid fractional catalogue prices are blocked.** The Add form's purchase and selling inputs are numbers with minimum zero and no decimal step. Browsers default to whole-number steps. **Fix:** set the monetary step to 0.01, retain whole-unit validation for quantity, and validate money precision at the write boundary. Verify ₹0.01 and ₹50.25 through create, edit and checkout. [Add Inventory](../src/app/%28management%29/inventory/_components/AddInventoryModal.tsx)

**Medium · Discontinuing a sold product has no clean outcome.** Deleting a referenced SKU attempts to set its sales foreign key to null. The inventory-sale shape constraint requires a non-null item, so PostgreSQL refuses deletion. This preserves the historical link, but the user has no archive operation. **Fix:** offer archive for referenced items, exclude archived stock from new checkout, and keep it available in history and reversals. Explain the dependency in the UI. [Delete action](../src/app/%28management%29/inventory/actions.ts) · [Foreign key and sale constraints](../supabase/migrations/20261130000003_constraints_and_indexes.sql)

## Workflow 2 — Inventory checkout → Income → Stock correction or reversal

**Passing checkout.** In the browser, selling two of five units at ₹100 created one ₹200 inventory sale and left three units. Separately, an insufficient-stock sale was rejected. A forced invalid sale amount failed its database constraint after the stock deduction inside the create RPC; rollback preserved the prior stock. A successful owner edit from two units to three reduced stock by one, and a normal delete restored the recorded quantity. Repeating a completed inventory delete returned an error and did not restore stock again. [Sale actions](../src/app/%28management%29/accounts/actions.ts) · [Sale and reversal RPCs](../supabase/migrations/20261205000001_inventory_sale_permissions.sql)

### Critical · A failed edit repeatedly restores stock while the old sale remains

**Reproduction.** Start with 10 units and a recorded sale of 3. Stock is 7. Submit an edit to 12 units. The action returns insufficient stock, the sale still says 3, and stock becomes 10. Submit an edit to 15. The second rejection leaves 13 on hand. Expected after either rejection: 7 on hand and the original sale unchanged.

**Root cause.** The action commits the reversal RPC before checking replacement stock. It then reads stock, writes an absolute quantity and updates the sale in separate requests. The reversal locks the sale only within its own transaction. It leaves no marker that the restoration happened. A failure after the first request cannot roll it back. The absolute write can also overwrite an intervening checkout; this last interleaving was traced rather than load-tested.

**Fix.** Implement one academy-scoped edit RPC. Lock the sale, verify the expected revision, lock affected items in consistent ID order, validate the replacement quantity and apply the net stock movement and sale update in one transaction. Preserve same-item, changed-item and stale-form behavior with regression tests. [Update action](../src/app/%28management%29/accounts/actions.ts) · [Reversal routine](../supabase/migrations/20261205000001_inventory_sale_permissions.sql)

### Critical · An interrupted deletion restores the same units twice

**Reproduction.** Start with 5, sell 2, then interrupt only the delete request after the reversal succeeds. The action reported failure, stock was 5, and the sale still existed. A normal retry removed the sale and left **7** units. Expected final stock: 5. The interruption was injected at the request boundary; the restoration and subsequent delete ran against PostgreSQL.

**Root cause and fix.** `deleteSale` commits stock restoration and sale deletion independently. Replace both calls with one scoped reversal transaction. For an accounting audit trail, retain the original and store a reversal with actor, time and reason. Enforce one reversal per sale and exclude reversed income consistently from summaries and exports. If hard deletion remains the approved policy, still restore and delete atomically and define the outcome of a repeated request. [Delete action](../src/app/%28management%29/accounts/actions.ts)

### Critical · Accountant edits can report success with incorrect inventory

**Reproduction.** Starting from a controlled state of 13 on hand and an existing sale of 3, an accountant changed the sale to 1. The ledger saved 1 and the action returned success. Expected stock was 15. Actual stock was **16**.

**Root cause and fix.** The authorized reversal restores 3. The next direct inventory UPDATE matches zero writable rows for the accountant. The action checks only the error, then successfully updates the sale. Implement the atomic edit RPC above with an explicit financial-role check, scoped item locks and affected-row verification. Retain the accountant's view-only permission for ordinary catalogue management. Retest owner and accountant on identical fresh data. [Inventory and sales policies](../supabase/migrations/20261130000006_policies_and_grants.sql) · [Edit action](../src/app/%28management%29/accounts/actions.ts)

### High · Changing products overstates replacement stock in the form

**Reproduction.** Edit a 2-unit sale of A. Choose B, which has 1 on hand. In Chromium the new quantity field advertised a maximum of **3**. The expected maximum was 1. Combined with the failed-edit defect, acting on this allowance can inflate A's stock.

**Root cause and fix.** The form adds the original quantity to every selected product. Add it back only when the selected ID equals the sale's original inventory item ID. Keep the independent database check under lock. Verify same-SKU increases, a switch to a nearly depleted product and a switch back. [Inventory sale form](../src/app/%28management%29/accounts/_components/income/InventorySaleForm.tsx)

## Workflow 3 — Quick sale and expense → Ledger → Period report

| Scenario | Expected | Actual |
| --- | --- | --- |
| Add a ₹0.49 quick sale alongside ₹200 of inventory sales | ₹200.49 income and no additional movement of stock | Passed. Both streams reconciled from persisted rows. |
| Enter ₹75.25 expense against those sales | Net ₹125.24 | Passed in the summary calculation after browser submission. Display precision is a separate finding below. |
| Update a quick sale to ₹80 and delete it | Only the sales ledger changes | Passed; inventory stayed at its prior quantity. |
| Change an expense from ₹75.25 to ₹70, try an unavailable replacement category, then delete | Edit succeeds, invalid reassignment fails, deletion removes the row | Passed. A zero expense also failed the database amount check. |
| Delete the already deleted expense | Staff can tell there was nothing to delete | Action returned success again. |
| Resubmit the same quick-sale payload twice and the same expense payload twice | Distinguish retry of one operation from two intentional identical entries | Two rows were stored in each ledger. |
| Read old rows, change day/week/month, export a period, simulate an out-of-order refresh | Period, scopes, exports and totals reconcile | Both Accounts regression suites passed, including 1,001-row sales and expense fixtures. |

**High · Duplicate submissions can double-post income or expenses.** The form's saving state limits clicks during an active submission. It cannot distinguish a lost acknowledgement followed by a retry from a new transaction. Sale and expense inserts get a new database ID every time. Inventory sale creation likewise has no request identifier, so an accepted retry can also deduct stock a second time if sufficient remains. Duplicate quick sales and expenses were executed; the inventory retry consequence follows from the RPC. **Fix:** generate one request ID per intended submission, reuse it across retries and enforce academy-scoped uniqueness at the write boundary. Return the original result on a matching replay. Allow two identical legitimate sales with different IDs. [Accounts actions](../src/app/%28management%29/accounts/actions.ts) · [Inventory posting RPC](../supabase/migrations/20261205000001_inventory_sale_permissions.sql)

**High · Unit price and booked income can disagree.** The sale form accepts a unit price with more than two decimals. Three units at ₹1.005 produced a stored unit price of ₹1.00 and a stored total of ₹3.01. The line cannot be reconstructed from quantity × stored unit price. The action rounds the unit price and extended amount independently; the RPC accepts both and does not reconcile them. **Fix:** require up to two decimal places, convert once to integer paise, and compute the line total from stored unit paise × quantity at the database boundary. Check integer range before insertion. Keep negotiated two-decimal unit prices available. Apply the same precision rule to quick sales and expenses so typed values cannot silently change. [Sale form](../src/app/%28management%29/accounts/_components/income/InventorySaleForm.tsx) · [Actions](../src/app/%28management%29/accounts/actions.ts)

**Medium · Accurate ledger values are rounded on screen.** The ₹0.49 quick sale survived the full flow. The currency formatter used by the sales row rendered ₹0. Expense rows and Accounts summary cards also use its zero-decimal default. A cashier can reconcile the underlying data correctly and still quote an incorrect amount from the page. **Fix:** use two decimal places for transaction rows, detail views, confirmations and financial totals. Compare rendered ₹0.01, ₹0.49, ₹1,000.50 and ₹2,000.00 against the exact-period export. [Sales list](../src/app/%28management%29/accounts/_components/income/SalesList.tsx) · [Accounts summary](../src/app/%28management%29/accounts/_components/AccountsSummary.tsx) · [Currency formatter](../src/lib/utils.ts)

**Medium · Success messages do not always confirm a mutation.** Repeating expense deletion returned success on zero affected rows. The action checks only for an error. Unlike expense editing, deletion also omits the expense-type predicate. Quick-sale edits/deletes and inventory-item deletes use the same error-only pattern. **Fix:** scope by academy and expected record type, return the affected ID and distinguish “already removed” or “refresh required” from a completed change. For edits use an expected revision to avoid silently overwriting a colleague's work. Retest stale forms and two users deleting the same expense. [Expense and quick-sale actions](../src/app/%28management%29/accounts/actions.ts) · [Inventory delete](../src/app/%28management%29/inventory/actions.ts)

## UAT decisions and remaining checks

- **Transaction dates.** An inventory sale dated 1 January 2099 was accepted and immediately reduced today's stock by one. Period-based income excludes that future sale today. Decide whether the inventory screen records completed sales only. If yes, cap the business date at today in India in the forms and at the database write boundary. If advance orders are needed, distinguish reserved quantities from completed sales and receipts. Decide separately whether future expenses are forecasts or cash expenses.
- **Staff permissions.** The displayed matrix lists manager Accounts access as view-only and receptionist Accounts access as none. Sales policies and the December posting routine allow a wider set of writers. The receptionist fixture saw zero catalogue rows, consistent with the inventory read policy. Confirm the intended checkout roles and align the displayed matrix, route controls, picker access and database authorization. Use a narrowly scoped sellable-product query if a cashier should see products without purchase costs. [Permission matrix](../src/lib/constants/permissions.ts) · [Policies](../supabase/migrations/20261130000006_policies_and_grants.sql)
- **Stock warnings.** Inventory labels 1–3 units critical and 4–7 low. Dashboard uses ≤2 for critical and ≤6 for its warning list. A SKU at 7 can appear low only in Inventory. This is a source comparison. Decide on the restocking thresholds and verify 0, 2, 3, 6, 7 and 8 on both screens. [Inventory view](../src/app/%28management%29/inventory/_components/InventoryView.tsx) · [Dashboard metrics](../src/lib/dashboard/metrics.ts)
- **Refunds and cost recognition.** A sale correction currently changes or removes the sale row. The tested models do not independently evidence cash refunded, refund method or stock condition on return. Creating inventory at a purchase cost did not create an expense. Confirm whether purchases are entered separately and whether a refund can occur without restocking a damaged item. These are business decisions, not assumed accounting defects.
- **Sign-off boundary.** The two-user failure sequences were deterministic stale-state and interrupted-request tests. Simultaneous independent database sessions, signed-in hosted role navigation, cross-tab freshness, receipt export after an actual refund and academy staff sign-off remain unverified. Rehearse them on staging after the transaction changes.

## Fix order for academy operations

1. **Critical:** make inventory sale edits atomic for both owners and accountants, and make reversal atomic and safe to retry. Before trusting on-hand numbers, reconcile existing stock against physical counts and available sale records. The current sale row alone cannot reconstruct failed edits.
2. **High:** correct replacement-SKU availability, prevent duplicate financial postings on retry, and stop catalogue edits from overwriting stock movements.
3. **High:** enforce one precise unit price and a database-derived line total so sale detail, cash collected and reporting reconcile.
4. **Medium:** display paise accurately, accept valid catalogue prices, verify rows affected, paginate catalogue reads and provide a way to retire products with history.
