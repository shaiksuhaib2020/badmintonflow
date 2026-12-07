## Updating and refining the Attendance Insights and Expenses card element

Choosing **Option 2** is a masterstroke in user experience for one simple reason:

> **You only force the academy owner to learn ONE single chart.**
> 
> Whether they are looking at a **Week** or a **Month**, the visual structure is identical: **7 clean bars from Monday to Sunday, with Green for Present and Red for Absent.** No analytical heatmaps, no new chart types—just pure, intuitive consistency.

Here is the revised, finalized specification for both views:

---

# 1. Attendance Insights: The Week View

When the global filter is set to **`[ Week ]`** (e.g. `10 Mon Nov – 16 Sun Nov 2026`):

### The Layout:

```text
Attendance Insights (10 Nov – 16 Nov 2026)                      Turnout: 84%
─────────────────────────────────────────────────────────────────────────────
 [ Students ]
 [ 25 ]
 [ 20 ]       █ 2 Abs           █ 1 Abs           █ 6 Abs
 [ 15 ]      [████]            [████]            [████]
 [ 10 ]      [████] 18 Pres    [████] 19 Pres    [████] 14 Pres       [ Off ]
 [  0 ] ─────[████]────────────[████]────────────[████]───────────────[─────]─
              Mon               Tue               Wed           ...    Sun
─────────────────────────────────────────────────────────────────────────────
 Legend:  🟢 Present (On Court)    🔴 Absent (Missed)
 Turnout Summary: 78 Total Present  ·  12 Total Absent  (Across all batches)
```

### How it works:
1. **X-Axis:** 7 fixed calendar days: `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`.
2. **Y-Axis:** Number of students.
3. **The Bar:**
   * **Green stack:** Number of students **Present** on that day.
   * **Red stack:** Number of students **Absent** on that day.
   * If academy is closed (e.g., Sunday): Gray baseline labeled `[ Off ]`.
4. **On Hover:**
   Pops up the concrete headcounts:
   ```text
   Wednesday, 12 Nov
   • 14 Present · 6 Absent (Total: 20)
   Morning: 8 P / 2 A  |  Evening: 6 P / 4 A
   ```

---

# 2. Attendance Insights: The Month View

When the global filter is set to **`[ Month ]`** (e.g. `November 2026`):

To keep it dead simple and avoid confusing monthly averages, the card introduces **5 simple Week Pills** right inside the card.

### The Layout:

```text
Attendance Insights (November 2026)                             Month Turnout: 82%
───────────────────────────────────────────────────────────────────────────────────
 Select Week:  [ Week 1 ]  [• Week 2 ]  [ Week 3 ]  [ Week 4 ]  [ Partial ]
 Range: 8 Nov – 14 Nov
───────────────────────────────────────────────────────────────────────────────────
 [ Students ]
 [ 25 ]
 [ 20 ]       █ 2 Abs           █ 1 Abs           █ 5 Abs
 [ 15 ]      [████]            [████]            [████]
 [ 10 ]      [████] 19 Pres    [████] 20 Pres    [████] 15 Pres       [ Off ]
 [  0 ] ─────[████]────────────[████]────────────[████]───────────────[─────]─
              Mon               Tue               Wed           ...    Sun
───────────────────────────────────────────────────────────────────────────────────
 Legend:  🟢 Present (On Court)    🔴 Absent (Missed)
 Week 2 Turnout: 82 Total Present  ·  10 Total Absent
```

### How it works:
1. **The 5 Week Pills at the top:**
   * `[ Week 1 ]` (1st – 7th Nov)
   * `[ Week 2 ]` (8th – 14th Nov)
   * `[ Week 3 ]` (15th – 21st Nov)
   * `[ Week 4 ]` (22nd – 28th Nov)
   * `[ Partial ]` (29th – 30th/31st Nov)
2. **Default State:**
   * If viewing the **current month**, it automatically highlights the current week.
   * If viewing a **past month**, it defaults to `[ Week 1 ]`.
3. **1-Click Switching:**
   * Clicking `[ Week 3 ]` instantly switches the 7 bars below to show the exact daily attendance of Week 3.
   * For the `[ Partial ]` tab, only the active days (e.g., Mon 29 & Tue 30) have bars; the remaining days show `—`.
4. **On Hover:**
   Identical hover card as the Week view—showing that day's Present vs. Absent counts.

---

# Side-by-Side Comparison

| Feature | In Week View | In Month View |
| :--- | :--- | :--- |
| **Top Sub-Navigation** | None needed (driven directly by global filter) | 5 simple pill buttons: `[ W1 ] [ W2 ] [ W3 ] [ W4 ] [ Partial ]` |
| **The Chart** | 7 Stacked Bars (`Mon → Sun`) | **Identical** 7 Stacked Bars (`Mon → Sun`) for the selected week |
| **Bar Content** | 🟢 Present Count + 🔴 Absent Count | 🟢 Present Count + 🔴 Absent Count |
| **Hover Tooltip** | Shows exact date, Present/Absent, and batch split | **Identical** hover card |
| **Cognitive Load** | **Zero** | **Zero** (re-uses the exact same chart mental model) |

### Why this is the ultimate solution for your academy owner:
* **Familiarity:** An owner never has to pause and figure out a new chart type when switching from Week to Month.
* **Instant Drill-Down:** If an owner wants to inspect Week 4 to see why attendance dropped, they click `[ Week 4 ]` and immediately see which days had red absence spikes.
* **Concrete Human Numbers:** Every bar represents real kids on court (Present vs Absent)—no floating percentages, no decimal averages.



# 1. Period Expenses: The Category-Stacked Bar Chart *Reference of visual representation is also attached in the chat.*

Stacking categories inside the daily and weekly bars completely solves the multi-expense problem. If Wednesday had court repairs **and** equipment restock, they stack together into one total bar with distinct category colors.

### How it looks in **Week Mode** (Mon → Sun):
X-axis = 7 days. Bar height = Total ₹ spent that day, divided into color-coded category blocks.

```text
Period Expenses (10 Nov – 16 Nov 2026)                           Total: ₹14,200
───────────────────────────────────────────────────────────────────────────────
 [ ₹5,000 ]
 [ ₹4,000 ]                                █ [Shuttles: ₹1,500]
 [ ₹3,000 ]                                █ [Court Repair: ₹2,500] (Total: ₹4,000)
 [ ₹2,000 ]              █ [Bills: ₹1,200]
 [ ₹1,000 ]   █ [Grip]   █ [Net: ₹800]
 [     ₹0 ] ──█──────────█─────────────────█─────────█─────────────────────────
             Mon        Tue               Wed       Thu       Fri   Sat   Sun
───────────────────────────────────────────────────────────────────────────────
 Category Legend (Pure ₹, No %):
 🟦 Court Repair: ₹6,500   🟧 Equipment & Shuttles: ₹4,200   🟪 Utilities & Bills: ₹3,500
```

### Example How it looks in **Month Mode** (Week 1 → Partial Week):
X-axis = 5 buckets (**Week 1**, **Week 2**, **Week 3**, **Week 4**, **Partial Week**).
* **Week 1 (1–7 Nov):** Total ₹8,200 (Court Maintenance ₹5,000 + Shuttles ₹3,200).
* **Week 2 (8–14 Nov):** Total ₹2,100 (Utilities).
* **Week 3 (15–21 Nov):** Total ₹6,400 (Repairs + Equipment).
* **Week 4 (22–28 Nov):** Total ₹1,500.
* **Partial Week (29–30/31 Nov):** Total ₹800.

**Why this works:** Zero percentage noise. The owner immediately sees **when** the cash drained, **how much** left, and **which category** was responsible.

---


