Here is a critical design-engineering evaluation of the **Completed Events** layer of your dashboard.

---

## 1. Critical Evaluation: Removing the "Day" Filter Globally

Your proposal is to reduce the global dashboard filter to `[ Week ] [ Month ]`, and introduce an independent daily stepper on the Daily Report card.

Let’s critically analyze the operational and cognitive consequences of this decision:

### The Problem with Independent Competing Navigators
If you remove "Day" from the global filter and place an independent day navigator on the Daily Report card, you introduce **Temporal Dissonance** (two conflicting date controllers on one screen):
* Global Header says: `< 10 Mon Nov – 16 Sun Nov 2026 >` (Week view).
* Daily Report card inside says: `< 23 Mon · November 2026 >` (Different week!).
* **Usability issue:** The user glances at the dashboard and cannot immediately tell which date context applies to which data. In standard BI and executive dashboard engineering (Stripe, Linear, Shopify), having competing date pickers on the same view is considered an anti-pattern.

### Why the "Day" View Feels Weak on the Current Dashboard
The reason "Day" currently feels awkward is **card design, not the filter itself**:
* If an academy has a slow Monday with ₹0 expenses and ₹0 equipment sales, a day filter makes 3 cards show "No data recorded," creating a barren UI.
* However, **"Today" is the single most important operational time horizon for an academy owner**. Every morning and evening, the owner opens the dashboard to check: *"Who paid today? Who didn't show up today? What was spent today?"*

### The Verdict & Recommendation: The Pinned "Today" Model

Rather than having an independent historical day stepper that competes with the global filter, use this clean separation:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ☀️ TODAY'S OPERATIONAL PULSE (Always pinned to TODAY — with historical stepper < >)    │
│ [ Fees Today: ₹4,500 ]  [ Sales: ₹750 ]  [ Expenses: ₹200 ]  [ Attendance: 26/30 ]     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 📅 Overview (Controlled by Global Filter: [ Week ] [ Month ])                │
│ [ Week ] [ Month ]                  < 10 Mon Nov – 16 Sun Nov 2026 >                   │
│                                                                                        │
│ [ 4 Period KPIs: Revenue | Expenses | Net Cashflow | Attendance Turnout ]              │
│ [ Grid: Collections | Sales | Expenses | Attendance Insights ]                         │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> **Why this works:**
> 1. The daily operational pulse is anchored strictly to **Today** (live operations). You don't need a historical `< >` day stepper on the dashboard because historical deep-dives belong in the filtered period.
> 2. The global filter controls all period cards (`[ Week ] [ Month ]`) with **zero date ambiguity**.
> 3. If an owner wants to review yesterday or last Thursday, they select **[ Week ]**, where all cards display that week's aggregated operations.

---

## 2. Daily Report Card: Metrics & Navigation Evaluation

Evaluating your proposed metrics for the Daily Report:

| Proposed Metric | Suitable for Daily Report? | Evaluation & Recommendation |
| :--- | :---: | :--- |
| **Coaching Fees Collected** | ✅ **Yes** | Crucial daily cash-inflow metric. |
| **Sales / Income Received** | ✅ **Yes** | Ancillary revenue from pro-shop and guest passes. |
| **Expenses Spent** | ✅ **Yes** | Daily petty cash / facility outlays. |
| **New Enquiries** | ✅ **Yes** | Measures marketing lead velocity for the day. |
| **Newly Joined Students** | ✅ **Yes** | Conversion milestone. |
| **Attendance Turnout (Missing!)** | 🌟 **Must Add** | **The #1 daily metric coaches care about.** (e.g., `28/32 Present · 87%`). |

### Layout & Click-to-Redirect Design

Display as a sleek horizontal summary strip with 5 clickable metric pills:

```text
Today's Report — 25 Nov 2026 (IST)                                              Live
┌──────────────┬──────────────┬──────────────┬──────────────┬───────────────────────┐
│ Fees Paid    │ Shop Sales   │ Expenses     │ Turnout      │ Enquiries / Joins     │
│ ₹4,500       │ ₹750         │ ₹350         │ 28/32 (87%)  │ 2 leads · 1 join      │
│ 2 receipts → │ 3 sales →    │ 1 entry →    │ 2 batches →  │ View pipeline →       │
└──────────────┴──────────────┴──────────────┴──────────────┴───────────────────────┘
```
* **Click-through behavior:** Clicking any block navigates directly to that section pre-filtered for Today (`/accounts?tab=expenses`, `/reports?tab=attendance`, etc.).
You are completely right. In real-world academy operations, checking yesterday’s or last weekend’s numbers is an everyday habit—e.g., an owner opening the app on Tuesday morning to ask: *"What were our closing numbers yesterday? Did the evening batch have high attendance?"*

Adding a daily stepper directly to the **Daily Report card** solves this cleanly, **provided we design it with the right UX guardrails** so it never clashes with the global period filter below it.

---

### 1. The Card Header: Stepper + "Jump to Today" Pill

Here is how the Daily Report card header should look:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  Daily Report                             <  24 Tue · November 2026  >   [ Today ↺ ]   │
├──────────────┬──────────────┬──────────────┬──────────────┬────────────────────────────┤
│ Fees Paid    │ Pro-Shop     │ Expenses     │ Turnout      │ Enquiries / Joins          │
│ ₹3,200       │ ₹600         │ ₹0           │ 24/28 (86%)  │ 1 enquiry · 0 joins        │
│ 1 receipt →  │ 2 sales →    │ No outlay    │ 2 batches →  │ View pipeline →            │
└──────────────┴──────────────┴──────────────┴──────────────┴────────────────────────────┘
```

#### Essential Navigation Rules:
1. **Left Arrow (`<`):** Steps back one day at a time (`25 Wed` $\rightarrow$ `24 Tue` $\rightarrow$ `23 Mon`).
2. **Right Arrow (`>`):** Steps forward. **Disabled when on Today** (cannot step into future dates).
3. **`[ Today ↺ ]` Shortcut Pill:**
   * When viewing *Today*: Displays a subtle live badge: `● Today (Live)`.
   * When viewing *any past day*: Changes into a clickable button: `Jump to Today ↺`. This ensures the user is never stranded on a past date.
4. **Label Format:** Matches your exact design standard: `D DayName · Month YYYY` (e.g. `24 Tue · November 2026`).

---

### 2. How the 5 Metric Blocks React to the Stepper

When the user steps back to a past day (e.g., Sunday or a quiet weekday):

| Metric Block | Normal Active Day (e.g. Tuesday) | Quiet / Off-Day (e.g. Sunday) |
| :--- | :--- | :--- |
| **Fees Paid** | Total ₹ collected that day (`₹3,200 · 1 receipt →`) | `₹0 · No collections` |
| **Pro-Shop** | Inventory + Quick sales (`₹600 · 2 sales →`) | `₹0 · No sales` |
| **Expenses** | Outflows logged that day (`₹450 · 1 entry →`) | `₹0 · No expenses` |
| **Turnout** | Daily attendance rate (`24/28 (86%) · 2 batches →`) | `No sessions scheduled` |
| **Leads** | Inflow of enquiries & joins (`1 lead · 0 joins →`) | `0 new leads` |

*Every block remains a 1-click shortcut to that section pre-filtered for that specific date.*

---

### 3. Preventing Clash with the Global Filter (Clear Visual Hierarchy)

To ensure the user's brain never confuses the **Daily Stepper** with the **Global Period Filter**, we establish two clearly labeled zones:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 📅 ZONE 1: DAILY OPERATIONAL REPORT                                                    │
│ Daily Report                             <  24 Tue · November 2026  >   [ Today ↺ ]    │
│ [ 5 Horizontal Metric Blocks for that specific date ]                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│ 📈 ZONE 2: PERIOD PERFORMANCE OVERVIEW                                                 │
│ [ Week ] [ Month ]                                   < 10 Mon Nov – 16 Sun Nov 2026 >  │
│                                                                                        │
│ [ 4 Period KPIs: Inflow | Expenses | Net Cashflow | Attendance Rate ]                  │
│ [ 4 Period Cards: Collections | Sales | Expenses | Attendance Insights ]               │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Why this combination is rock-solid:
* **The Daily Report** owns micro, day-by-day inspection with instant backward stepping and a 1-click return to today.
* **The Global Filter (`[ Week ] [ Month ]`)** owns macro financial and operational trends across all 4 main cards.
* There is **zero date ambiguity**, because the daily stepper is completely contained within its own card container.

---

## 3. Top KPI Cards & The Outstanding Dues Dilemma

You proposed:
1. *Total Revenue*
2. *Total Coaching Fees Collection*
3. *Total Expenses*
4. *Attendance Turnout (Optional)*
5. *Candidate: Outstanding Partial Dues*

### Evaluation 1: Total Revenue vs. Total Coaching Fees
* In sports academies, Coaching Fees typically make up **85–90% of total revenue**.
* Showing **Total Revenue** (e.g. ₹1,18,000) side-by-side with **Total Coaching Fees** (e.g. ₹1,05,000) creates **data redundancy**. It wastes a valuable KPI slot to show a minor delta.

### Evaluation 2: The Outstanding Dues Dilemma
* Your suspicion was correct: **Outstanding Partial Dues is a Live State, NOT a Completed Event.**
* If the user selects *October 2026*, what does "Outstanding Dues" mean? Is it dues that originated in October that are still unpaid today, or what was unpaid on Oct 31st? Point-in-time historical balance calculations are complex, slow, and operationally confusing.
* **Verdict:** **Exclude Outstanding Dues from this period row.** Dues belong in the **Live State Action Center** (e.g., *"Current Uncollected Dues: ₹18,400 from 9 students"*).

### The Ideal 4-KPI Row (3 Financial + 1 Operational)

```text
┌──────────────────┬──────────────────┬──────────────────┬──────────────────┐
│ Total Inflow     │ Total Expenses   │ Net Cashflow     │ Attendance Rate  │
│ ₹1,18,500        │ ₹34,200          │ +₹84,300         │ 83.6%            │
│ Fees + Sales     │ Operating Costs  │ Inflow - Outflow │ Across sessions  │
└──────────────────┴──────────────────┴──────────────────┴──────────────────┘
```

* **Why this is balanced:**
  1. **Total Inflow:** Full top-line income (Coaching Fees + Retail/Walk-in Sales).
  2. **Total Expenses:** All operational expenditure.
  3. **Net Cashflow:** The true bottom-line health (Green `+` or Red `-`).
  4. **Attendance Rate:** Service delivery and student engagement health.

---

## 4. Card 1 — Recent Collections (Fee Receipts Feed)

Your proposed layout for partial vs. full payments is visually clean and eliminates the need for a bloated 6-column database table.

### Refined Component Spec

```text
Recent Collections (Selected Period)                             Total: ₹28,500
───────────────────────────────────────────────────────────────────────────────
 Kabir Singh                    ₹2,500                       23 Nov · [UPI]
 Morning Batch                  Full Payment

 Aryan Das                      ₹1,500                       22 Nov · [Cash]
 Evening Batch                  [Due: ₹1,000]

 Rahul Verma                    ₹3,000                       21 Nov · [UPI]
 Weekend Batch                  Full Payment
───────────────────────────────────────────────────────────────────────────────
 View 14 More Receipts in Transactions →
```

* **Design Elements:**
  * **Bold Paid Amount** on the right with payment mode badge (`UPI`, `Cash`, `Card`).
  * **Partial Payment Pill:** Amber badge `Due: ₹1,000` right below the paid amount. Full payments receive subtle muted text `Full Payment`.
  * **Cap:** Maximum **5 items**.
  * **Footer Action:** `View X More Receipts in Transactions →` redirects to `/accounts?tab=income`.

---

## 5. Card 2 — Attendance Insights: Approach A vs. Approach B

* **Approach A:** Dedicated card responding to Week/Month.
* **Approach B:** Embedded strictly within the Daily Report.

### Critical Evaluation of "Listing Absent Students"
* In a **Day** view, an absent student list is useful (coaches can call parents).
* In a **Week** or **Month** view, **listing individual absent students is unworkable**. Across a month with 150 students and 20 sessions, there will be 300+ absence marks. Listing them in a card creates unusable clutter.

### The Recommendation: The Dual-Altitude Pattern
1. **At the Daily Level (Inside the Daily Pulse strip):** Show today’s active batch turnout (`Morning Batch: 14/16`, `Evening Batch: 18/20`) with 1-click attendance marking.
2. **At the Period Level (Card 2 — Dedicated Attendance Insights):**
   * Do not display a raw list of names.
   * Display **Batch Attendance Health** (horizontal mini progress bars per batch) + **At-Risk Student Summary**:

```text
Attendance Insights (Selected Period)                            Avg: 83.6%
───────────────────────────────────────────────────────────────────────────────
 Batch Turnout Rates
 Morning Batch (Elite)          ████████████████░░░░  82% (112/136)
 Evening Batch (Beginners)      ██████████████████░░  89% (144/162)
 Weekend Batch                  ██████████████░░░░░░  71% (68/96)

 ⚠️ Retention Risk Flag
 3 students attended < 60% of sessions in this period.
───────────────────────────────────────────────────────────────────────────────
 Open Full Attendance Matrix & Student Logs →
```

* **Why this wins:** The owner gets batch-level operational health and an at-risk warning without duplicating the deep student-by-student matrix in Reports & Analytics.

---

## 6. Card 3 — Period Expenses (Split Insight Card)

To avoid dumping a raw transaction table, a dashboard expense card must answer two questions simultaneously:
1. *Where is our money going?* (Categories)
2. *What were the most recent outflows?* (Recent entries)

### Refined Layout Spec

```text
Period Expenses                                                  Total: ₹34,200
───────────────────────────────────────────────────────────────────────────────
 Top Spending Categories
 Court Maintenance & Repairs    ₹18,200 (53%)  █████████████░░░░░░░░
 Equipment & Shuttles           ₹10,500 (31%)  ████████░░░░░░░░░░░░░
 Utilities & Cleaning            ₹5,500 (16%)  ████░░░░░░░░░░░░░░░░░

 Recent Outflows
 • Court 3 LED Lighting Fix     ₹1,800        23 Nov · Maintenance
 • Yonex Aerosensa Restock      ₹4,200        21 Nov · Equipment
 • Water Dispenser Service        ₹650        19 Nov · Utilities
───────────────────────────────────────────────────────────────────────────────
 View all 12 entries in Accounts →
```

* **Why this works:** The top shows high-level category allocation (answering *why* expenses were high), while the bottom shows the latest 3 micro-transactions for immediate verification.

---

## 7. Card 4 — Combined Sales Overview (Inventory + Quick Sales)

Inventory Sales (shuttles, grips, rackets) and Quick Sales (court walk-ins, guest passes) are both **Non-Fee Direct Revenue**. Unifying them into one card gives a complete pro-shop and facility income picture.

### How to Visually Distinguish Them
Use distinct iconography and metadata tags:
* 📦 **Inventory Sale:** Shows item name, quantity badge (`×2`), unit price, and category.
* ⚡ **Quick Sale:** Shows description, walk-in tag, and payment mode.

### Refined Layout Spec

```text
Pro-Shop & Ancillary Sales                                       Total: ₹14,850
───────────────────────────────────────────────────────────────────────────────
 Stream Split
 📦 Inventory Products: ₹10,450 (18 items sold)
 ⚡ Quick Sales & Walk-ins: ₹4,400 (7 walk-ins)

 Recent Sales Activity
 • 📦 Yonex Mavis 350 (×2 tubes)      ₹1,100     23 Nov · [UPI]
 • ⚡ Court Walk-in (1 Hour - Ct 2)     ₹600     22 Nov · [Cash]
 • 📦 Li-Ning Super Grip (×3)           ₹450     22 Nov · [UPI]
 • ⚡ Non-Member Guest Fee              ₹300     21 Nov · [UPI]
───────────────────────────────────────────────────────────────────────────────
 View all 25 sales in Accounts →
```

---

## 8. Overall Dashboard Layout & Visual Grid

Here is how all completed-event components align into a balanced, 2-column executive command center:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ☀️ TODAY'S OPERATIONAL PULSE (Sticky Strip — Anchored to Today)                        │
│ [ Fees: ₹4,500 ]   [ Sales: ₹750 ]   [ Expenses: ₹350 ]   [ Turnout: 28/32 ]           │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 📅 GLOBAL PERIOD CONTROLLER                                                            │
│ [ Week ] [ Month ]                                   < 10 Mon Nov – 16 Sun Nov 2026 >  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 📊 Overview KPIS                                                                       │
│ ┌──────────────────┬──────────────────┬──────────────────┬──────────────────┐          │
│ │ Total Inflow     │ Total Expenses   │ Net Cashflow     │ Attendance Rate  │          │
│ │ ₹1,18,500        │ ₹34,200          │ +₹84,300         │ 83.6%            │          │
│ └──────────────────┴──────────────────┴──────────────────┴──────────────────┘          │
├───────────────────────────────────────────┬────────────────────────────────────────────┤
│ 💳 CARD 1: RECENT COLLECTIONS             │ 🛍️ CARD 4: PRO-SHOP & QUICK SALES          │
│ • Max 5 coaching fee receipts             │ • Inventory vs. Quick sales breakdown      │
│ • Full vs. Partial (Due pill)             │ • Recent 4 sales with 📦 / ⚡ tags         │
│ • Redirect to Transactions tab            │ • Redirect to Accounts Sales               │
├───────────────────────────────────────────┼────────────────────────────────────────────┤
│ 💸 CARD 3: PERIOD EXPENSES                │ 🏸 CARD 2: ATTENDANCE INSIGHTS             │
│ • Category distribution progress bars     │ • Batch turnout comparison                 │
│ • Recent 3 outflow transactions           │ • Low-attendance retention risk flag       │
│ • Redirect to Accounts Expenses           │ • Redirect to Attendance Report            │
└───────────────────────────────────────────┴────────────────────────────────────────────┘
```

### Why this design solves your original problems:
1. **Zero Table Clutter:** Replaces four raw tables with purpose-built micro-feeds and progress bars.
2. **Clear Temporal Boundaries:** Daily operations are anchored strictly to **Today**, while all period cards synchronize with **`[ Week ] [ Month ]`**.
3. **True Income Symmetrical Pairing:** Row 1 pairs your two income streams side-by-side (**Fees** vs. **Sales**). Row 2 pairs your two operational pillars (**Expenses** vs. **Attendance Delivery**).
4. **Distinct from Reports & Analytics:** Deep trend lines, multi-week charts, and full CSV exports stay in Reports & Analytics. The dashboard remains an agile, high-signal monitoring cockpit.

Let's discuss how this architectural layout aligns with your vision before we move on to evaluating the live-state elements.