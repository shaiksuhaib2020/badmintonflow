Here is the corrected prompt with that section fixed and the objective baked into the output format.

---

## CODEX PROMPT — Badminton Wing: Integration & E2E Testing (Turn 1)

### SCOPE — STRICT

**In scope this turn:**
- Student module and its lifecycle flows
- Coaching fee transactions and fee receipt generation
- Batch management as it relates to students
- Attendance recording and calculations

**Explicitly excluded — do not touch, test, or reference:**
- Court membership — entirely out of scope
- Inventory, Enquiries, Accounts modules — next turn

---

### OBJECTIVE

Test → If issue found → Propose the optimal solution attached to that problem.

Do not plan before testing. Do not batch solutions separately at the end. Every issue reported must carry its solution inline — the finding and the fix travel together. Solutions must be specific, targeted, and minimal — fix the problem, touch nothing else.

---

### TESTING FOCUS 1 — Integration Testing

Verify that modules work correctly together and that data flows accurately across all layers — from user action through server action through database to what the UI renders back.

The core question at every step: **does the data that enters the system match what persists in the database, and does what persists match what the UI shows?**

Probe the connections between:
- Student operations and their downstream effect on related records and computed values
- Fee and receipt actions and their effect on student state, balances, and transaction history
- Database triggers and whether they fire correctly and produce the right side effects
- `revalidatePath` and whether the UI reflects the true post-mutation state

---

### TESTING FOCUS 2 — End-to-End Testing

Walk complete real-world workflows from the first user action to the final persisted and rendered state. Discover these workflows from the codebase itself — read the server actions, modals, and page components to understand what flows actually exist.

For each workflow verify:
- The full sequence completes without error
- Each step's output is the correct input for the next step
- The final database state matches what a real academy would expect
- The UI accurately reflects that final state

---

### WHAT TO SPECIFICALLY VALIDATE

Across both testing focuses, pay close attention to:

- **Data boundary conversions** — any value that changes representation between layers (amounts, dates, enums, status values) — verify the conversion is correct in every direction
- **Computed and derived values** — anything the database computes automatically via triggers — verify the application is not redundantly or incorrectly overriding these
- **State machine correctness** — student status transitions — verify only valid transitions are possible and invalid ones are blocked
- **Idempotency** — operations that should not duplicate data don't, operations that should be re-runnable safely are
- **Authorization boundaries** — data belonging to one academy cannot be read or written by actions scoped to another

---

### EDGE CASES TO DISCOVER AND PROBE

Do not use a fixed list — read the business logic and reason about what inputs or sequences would stress it. Focus on:

- Boundary values in numeric fields (zero amounts, amounts exceeding expected ranges)
- Sequence violations (performing a later step before an earlier one is complete)
- Partial operations (what happens if a multi-step action partially succeeds)
- Status conflicts (actions applied to a student in a state that should not allow them)
- Empty and null states (missing optional data, empty collections, unassigned references)

---

### OUTPUT FORMAT

For each issue found, report it in this exact structure:

**Issue** — what failed, which layer it lives in (trigger / server action / query / component), and what the observable symptom is

**Root cause** — the specific line, condition, or missing logic responsible

**Fix** — the precise, minimal change that resolves it — no rewrites, no refactors beyond the problem

Group passing verifications briefly. Prioritise the issue list by impact on real academy operations.