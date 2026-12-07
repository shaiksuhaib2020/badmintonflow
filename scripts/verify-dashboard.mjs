import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

function loader(overrides = {}) {
  const cache = new Map()
  return function load(file) {
    const filename = path.resolve(file)
    if (cache.has(filename)) return cache.get(filename)
    const loadedModule = { exports: {} }
    const native = createRequire(filename)
    const require = id => {
      if (Object.hasOwn(overrides, id)) return overrides[id]
      if (id === 'server-only') return {}
      assert.notEqual(id, '@/lib/mock-data', 'Dashboard imported demo data')
      if (id.startsWith('@/') || id.startsWith('.')) {
        const base = id.startsWith('@/') ? path.resolve('src', id.slice(2)) : path.resolve(path.dirname(filename), id)
        const target = [base, base + '.ts', base + '.tsx'].find(f => fs.existsSync(f) && fs.statSync(f).isFile())
        if (target) return load(target)
      }
      return native(id)
    }
    const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText
    vm.runInThisContext('(function(require,module,exports){' + output + '\n})', { filename })(require, loadedModule, loadedModule.exports)
    cache.set(filename, loadedModule.exports)
    return loadedModule.exports
  }
}
const load = loader()
const { getPeriod } = load('src/lib/period.ts')
const { readDashboardPeriods } = load('src/lib/dashboard/period.ts')
const { summarizeOperations, dailyBatchTurnout } = load('src/lib/dashboard/operations.ts')
const { attendanceWeekSlots } = load('src/lib/dashboard/attendance.ts')
const { summarizeDashboardExpenses } = load('src/lib/dashboard/expenses.ts')
const { buildLiveDashboard } = load('src/lib/dashboard/metrics.ts')
const today = '2026-11-25'
const day = getPeriod('day', '2026-11-24', today)
const { period } = readDashboardPeriods({ mode: 'month', date: '2026-10-31', day: day.anchor }, today)
const month = getPeriod('month', today, today)
assert.equal(readDashboardPeriods({}, today).period.mode, 'week')
assert.equal(readDashboardPeriods({ mode: 'day', date: day.anchor }, today).day.anchor, day.anchor)
assert.equal(readDashboardPeriods({ day: '2026-11-26', date: '2026-02-30' }, today).day.anchor, today)
assert.equal(period.start, '2026-10-01')
assert.equal(period.through, '2026-10-31')
assert.equal(month.next, null)
assert.equal(day.next, today)
assert.equal(getPeriod('day', today, today).next, null)

const student = (id, status = 'active') => ({ id, name: 'Student ' + id, phone: id === 'a' ? '9000000001' : '', status, currentBatchId: 'a', startDate: day.anchor, feesPaise: 250000 })
const receipt = (id, studentId, extra = {}) => ({
  id, studentId, date: '2026-10-30', createdAt: '2026-10-30T08:00:00Z',
  paidPaise: 100050, remainingPaise: 0, paymentType: 'full', status: 'active', paymentMethod: null,
  coveredFrom: '2026-10-31', coveredUntil: '2026-11-25', ...extra,
})
const expense = (id, date, amount, category) => ({ id, date, amount, category, description: id, created_at: date + 'T10:00:00Z' })
const sale = (id, date, amount, sale_type) => ({
  id, date, amount, sale_type, item_name: id, created_at: date + 'T10:00:00Z',
  category: 'Equipment', quantity: sale_type === 'inventory' ? 2 : null, unit_price: amount / 2, payment_method: 'upi',
})
const input = {
  students: [student('a'), student('b'), student('i', 'inactive'), student('d', 'dropout'), student('new')],
  receipts: [
    ...Array.from({ length: 5 }, (_, index) => receipt(String(index), 'a', index === 0 ? { paymentType: 'partial' } : {})),
    receipt('partial', 'i', { date: '2026-10-31', remainingPaise: 50005, status: 'inactive', paymentType: 'partial' }),
    receipt('clear', 'i', { createdAt: '2026-10-30T09:00:00Z', paidPaise: 1000, paymentType: 'due_clearance', coveredFrom: undefined, coveredUntil: undefined }),
    receipt('void', 'a', { paidPaise: 9900000, status: 'deleted' }),
    receipt('today-renewal', 'new', { date: day.anchor, coveredUntil: '2026-11-27', remainingPaise: 0 }),
    receipt('undated', 'd', { date: '2026-09-30', remainingPaise: 11000, coveredUntil: undefined }),
    receipt('future', 'a', { date: '2026-11-26', remainingPaise: 9900000 }),
  ],
  batches: [
    { id: 'a', name: 'Morning', days: ['Wednesday'], branchId: '' },
    { id: 'b', name: 'Evening', days: [], branchId: '' },
    { id: 'c', name: 'Weekend', days: ['Saturday'], branchId: '' },
  ],
  attendance: [
    { id: '1', batchId: 'a', date: '2026-10-07', records: { a: 'absent', b: 'present', i: 'absent' } },
    { id: '2', batchId: 'b', date: '2026-10-08', records: { a: 'absent', b: 'present', i: 'absent' } },
    { id: '3', batchId: 'b', date: '2026-10-09', records: { a: 'present', b: 'absent', i: 'absent', new: 'absent', d: 'unknown' } },
    { id: '4', batchId: 'b', date: day.anchor, records: { a: 'present', b: 'absent' } },
    { id: '5', batchId: 'b', date: today, records: {} },
  ],
  enquiries: [{ createdAt: day.anchor }, { createdAt: today }],
  inventory: [
    { id: 'out', name: 'Out', quantity: 0, unit: 'each', category: 'Rackets' },
    { id: 'one', name: 'One Racket', quantity: 1, unit: 'piece', category: 'Rackets' },
    { id: 'two', name: 'Two Tubes', quantity: 2, unit: 'tube', category: 'Shuttles' },
    { id: 'three', name: 'Three Shoes', quantity: 3, unit: 'pair', category: 'Footwear' },
    { id: 'five', name: 'Five Boxes', quantity: 5, unit: 'box', category: 'Grips' },
    { id: 'six', name: 'Six Rolls', quantity: 6, unit: 'roll', category: 'Grips' },
    { id: 'ok', name: 'Okay', quantity: 7, unit: 'each', category: 'Rackets' },
  ],
  expenses: [expense('Lights', '2026-10-08', 620000, 'Maintenance'), expense('Cleaning', '2026-10-09', 100000, 'Utilities'),
    expense('Board', '2026-10-12', 100000, 'Maintenance'), expense('Other', '2026-10-25', 5000, 'Utilities'),
    expense('Supplies', day.anchor, 9000, 'Equipment')],
  sales: [sale('Inventory', '2026-10-08', 25000, 'inventory'), ...Array.from({ length: 4 }, (_, index) => sale('Quick ' + index, '2026-10-08', 20000, 'quick')),
    sale('Day sale', day.anchor, 5500, 'quick')],
}
const original = JSON.stringify(input)
const overview = summarizeOperations(input, period)
const daily = summarizeOperations(input, day)
const live = buildLiveDashboard(input, today)
assert.equal(JSON.stringify(input), original)
assert.deepEqual([overview.fees.count, overview.fees.amount, overview.fees.recent.length], [7, 601300, 5])
assert.deepEqual([daily.fees.count, daily.sales.amount, daily.expenses.amount, daily.enquiries, daily.joins], [1, 5500, 9000, 1, 5])
assert.deepEqual([overview.sales.amount, overview.sales.count, overview.sales.recent.length], [105000, 5, 4])
assert.deepEqual(overview.sales.streams.inventory, { amount: 25000, count: 1, quantity: 2 })
const expenseChart = overview.expenses.chart
const stackTotal = bucket => Object.values(bucket.amounts).reduce((sum, amount) => sum + amount, 0)
assert.deepEqual(expenseChart.series.map(({ label, total }) => [label, total]), [['Maintenance', 720000], ['Utilities', 105000]])
assert.deepEqual(expenseChart.buckets.map(stackTotal), [0, 820000, 0, 5000, 0])
assert.equal(expenseChart.buckets.reduce((sum, bucket) => sum + stackTotal(bucket), 0), overview.expenses.amount)
assert.equal(expenseChart.series.reduce((sum, series) => sum + series.total, 0), overview.expenses.amount)
const expenseWeek = getPeriod('week', '2026-10-08', today)
const weekChart = summarizeDashboardExpenses(input.expenses, expenseWeek).chart
assert.deepEqual(weekChart.buckets.map(bucket => bucket.label), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
assert.deepEqual(weekChart.buckets.map(stackTotal), [0, 0, 0, 620000, 100000, 0, 0])
const partialExpense = summarizeDashboardExpenses([
  expense('late', '2026-11-29', 10001, ' __proto__ '),
  expense('later', '2026-11-30', 104, ''),
  expense('next', '2026-12-01', 200, 'Other'),
], getPeriod('month', '2026-11-29', '2026-11-29')).chart
assert.deepEqual(partialExpense.buckets.map(stackTotal), [0, 0, 0, 0, 10001])
assert.equal(partialExpense.series[0].label, '__proto__')
assert.equal(summarizeDashboardExpenses([], getPeriod('month', '2026-02-01', today)).chart.buckets.length, 4)
assert.equal(summarizeDashboardExpenses([], getPeriod('month', '2024-02-01', today)).chart.buckets.at(-1).start, '2024-02-29')

assert.deepEqual([overview.attendance.marked, overview.attendance.present], [10, 3])
assert.deepEqual(overview.attendance.batchOptions.map(batch => batch.label), ['Evening', 'Morning', 'Weekend'])
assert.deepEqual(overview.attendance.days.find(item => item.date === '2026-10-09').batches,
  [{ id: 'b', name: 'Evening', present: 1, absent: 3 }])
const weekSlots = attendanceWeekSlots(overview.attendance.days, expenseWeek, expenseWeek.through)
assert.deepEqual(weekSlots.map(slot => [slot.weekday, slot.present, slot.absent]), [
  ['Mon', 0, 0], ['Tue', 0, 0], ['Wed', 1, 2], ['Thu', 1, 2], ['Fri', 1, 3], ['Sat', 0, 0], ['Sun', 0, 0],
])
const justEvening = attendanceWeekSlots(overview.attendance.days, expenseWeek, expenseWeek.through, 'b')
assert.deepEqual(justEvening.slice(2, 5).map(slot => [slot.present, slot.absent]), [[0, 0], [1, 2], [1, 3]])
assert(justEvening.every(slot => slot.batches.every(batch => batch.id === 'b')))
assert(attendanceWeekSlots(overview.attendance.days, expenseWeek, expenseWeek.through, 'c')
  .every(slot => slot.present === 0 && slot.absent === 0))
const monthSlots = attendanceWeekSlots(overview.attendance.days, { start: '2026-10-08', end: '2026-10-14' }, period.through)
assert.deepEqual(monthSlots.map(slot => slot.date), [
  '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11',
])
const partialSlots = attendanceWeekSlots([], { start: '2026-11-29', end: '2026-11-30' }, '2026-11-29')
assert.equal(partialSlots[0].date, '2026-11-30')
assert.equal(partialSlots[0].upcoming, true)
assert.equal(partialSlots[6].date, '2026-11-29')
assert.equal(partialSlots[1].date, null)
assert.deepEqual([daily.attendance.marked, daily.attendance.present], [2, 1])
assert.deepEqual([live.totalOutstanding, live.outstandingStudents], [61005, 2])
assert(live.followUps.find(row => row.studentId === 'i').alerts.every(alert => alert.kind === 'balance'))
assert(live.followUps.find(row => row.studentId === 'd').alerts.some(alert => alert.status === 'noDueDate'))
assert.deepEqual(live.followUps.find(row => row.studentId === 'new').alerts[0], {
  kind: 'renewal', status: 'dueSoon', dueDate: '2026-11-27', amount: 250000, receiptCount: 0,
})
assert.deepEqual(live.lowStock.map(item => [item.id, item.critical]), [
  ['out', true], ['one', true], ['two', true], ['three', false], ['five', false], ['six', false],
])
const renewalBoundary = buildLiveDashboard({
  ...input,
  receipts: [
    receipt('older', 'a', { date: '2026-10-01', coveredFrom: '2026-10-01', coveredUntil: '2026-10-15', remainingPaise: 20100 }),
    receipt('old', 'a', { date: '2026-10-16', coveredFrom: '2026-10-16', coveredUntil: '2026-10-31', remainingPaise: 10000 }),
    receipt('current', 'a', { coveredFrom: '2026-11-01', coveredUntil: '2026-12-02' }),
    receipt('later', 'b', { coveredFrom: '2026-11-01', coveredUntil: '2026-12-03' }),
    receipt('void', 'a', { remainingPaise: 99000, status: 'deleted' }),
    receipt('clearance', 'a', { remainingPaise: 99000, paymentType: 'due_clearance' }),
  ],
}, '2026-11-29')
assert.equal(renewalBoundary.followUps.length, 1)
assert.equal(renewalBoundary.totalOutstanding, 30100)
assert.deepEqual(renewalBoundary.followUps[0].alerts, [
  { kind: 'balance', status: 'overdue', dueDate: '2026-10-15', amount: 30100, receiptCount: 2 },
  { kind: 'renewal', status: 'dueSoon', dueDate: '2026-12-02', amount: 250000, receiptCount: 0 },
])
const schedules = input.batches.map(batch => ({ ...batch, active: true }))
const dailyBatches = dailyBatchTurnout(schedules, daily.attendance, day, today)
assert.deepEqual(dailyBatches.map(batch => batch.id), ['b'])
const todayPeriod = getPeriod('day', today, today)
const todayBatches = dailyBatchTurnout(schedules, summarizeOperations(input, todayPeriod).attendance, todayPeriod, today)
assert.deepEqual(todayBatches.map(batch => [batch.id, batch.total]), [['b', 0], ['a', 0]])

const visited = []
const renderLoad = loader({
  'next/link': ({ children, href, ...props }) => {
    delete props.prefetch
    return React.createElement('a', { ...props, href }, children)
  },
  'next/navigation': { useRouter: () => ({ replace(href) { visited.push(href) }, refresh() {} }) },
})
const View = renderLoad('src/app/(management)/dashboard/_components/DashboardView.tsx').default
const permissions = { accountsVisible: true, feesVisible: true, attendanceVisible: true }
const html = renderToStaticMarkup(React.createElement(View, { day, period, today, data: { daily, dailyBatches, overview, live, permissions } }))
for (const title of ['Daily Report', 'Jump to Today', 'Period Overview', 'Total Inflow', 'Total Expenses', 'Net Cashflow', 'Attendance Rate',
  'Recent Collections', 'Pro-Shop &amp; Ancillary Sales', 'Period Expenses', 'Attendance Insights', 'Fee Alerts', 'Low Stock']) assert(html.includes(title), title)
assert(html.indexOf('Daily Report') < html.indexOf('Period Overview'))
assert(html.indexOf('Period Overview') < html.indexOf('Fee Alerts'))
assert.match(html, /Fee Alerts &amp; Due Renewals/)
assert.match(html, /Low Stock Alerts/)
assert.match(html, /₹2,500<\/span><span[^>]*>Renewal fee/)
assert.match(html, /Unpaid balance/)
assert.match(html, /No due date/)
assert.doesNotMatch(html, /Not yet charged/)
assert.match(html, /All \(4\)/)
assert.match(html, /Due Soon \(3\)/)
assert.match(html, /href="\/transactions\?tab=pending"/)
assert.match(html, /href="\/transactions\?tab=partial"/)
assert.match(html, /href="https:\/\/wa\.me\/919000000001\?text=/)
assert.match(html, /disabled="" title="A valid Indian mobile number is required"/)
assert.match(html, /href="\/inventory"/)
assert.match(html, /Only 1 pc/)
assert.match(html, /3 pairs left/)
assert.match(html, /5 boxes left/)
assert.match(html, /Out of stock/)
assert.match(html, /Footwear/)
assert.match(html, /1 more item/)
assert.doesNotMatch(html, /Six Rolls/)
assert.match(html, /View 2 more receipts in Transactions/)
assert.match(html, /<span[^>]*bg-so-yellow-subtle[^>]*>Partial Payment · Due ₹500\.05<\/span>/)
assert.match(html, /<span[^>]*bg-so-yellow-subtle[^>]*>Partial Payment<\/span>/)
assert.match(html, /<span[^>]*bg-so-emerald-subtle[^>]*>Due Clearance<\/span>/)
assert.doesNotMatch(html, /Full Payment/)
assert.match(html, /-₹1,187/)
assert.match(html, /Month turnout 30%/)
assert.match(html, /<option value="all" selected="">All Batches<\/option>/)
assert.match(html, /<option value="c">Weekend<\/option>/)
assert.match(html, /aria-pressed="true"[^>]*>Week 1<\/button>/)
assert.match(html, /1 Oct – 7 Oct/)
assert.match(html, /Maintenance<\/span><span[^>]*>₹7,200/)
assert.match(html, /\/accounts\?tab=expenses&amp;mode=day&amp;date=2026-11-24/)
assert.match(html, /\/transactions\?from=2026-10-01&amp;to=2026-10-31/)
assert.match(html, /\/reports\?tab=attendance&amp;mode=month&amp;date=2026-10-31/)
assert.match(html, /\/batches\/b\?tab=attendance&amp;mode=marking&amp;date=2026-11-24/)
assert.doesNotMatch(html, /Demo|Paid Students|Batch Revenue|Low Attendance|At Risk/)
const emptyInput = { students: [], receipts: [], batches: [], attendance: [], enquiries: [], inventory: [], expenses: [], sales: [] }
const empty = summarizeOperations(emptyInput, todayPeriod)
const emptyHtml = renderToStaticMarkup(React.createElement(View, { day: todayPeriod, period: month, today, data: {
  daily: empty, dailyBatches: [], overview: empty, live: buildLiveDashboard(emptyInput, today), permissions,
} }))
assert.match(emptyHtml, /Today \(Live\)/)
assert.match(emptyHtml, /aria-label="Next day" disabled=""/)
assert.match(emptyHtml, /No attendance recorded/)
assert.match(emptyHtml, /No coaching fee receipts in this period/)
assert.match(emptyHtml, /aria-pressed="true"[^>]*>Week 4<\/button>/)
assert.match(emptyHtml, /22 Nov – 28 Nov/)
assert.match(emptyHtml, /No expenses in this period/)
assert.match(emptyHtml, /All equipment and retail items are well-stocked/)
let selectedBatch = 'all'
const batchLoad = loader({ react: { ...React, useState: () => [selectedBatch, id => { selectedBatch = id }] } })
const AttendanceInsights = batchLoad('src/app/(management)/dashboard/_components/AttendanceInsights.tsx').default
const insights = () => AttendanceInsights({ attendance: overview.attendance, period })
const onBatchChange = insights().props.children[0].props.children.props.onChange
onBatchChange('b')
assert.equal(insights().props.note, 'Month turnout 28.6%')
assert.equal(insights().props.children[1].props.batchId, 'b')
onBatchChange('c')
assert.equal(insights().props.note, 'Month turnout —')
assert.equal(insights().props.children[1].props.batchId, 'c')
onBatchChange('all')
assert.equal(insights().props.note, 'Month turnout 30%')
assert.equal(insights().props.children[1].props.batchId, null)
console.log('PASS: separate periods, expense reconciliation, attendance batch selection, live dues, capped feeds and dashboard markup.')

let dailyExpanded = true
const navLoad = loader({
  'react': { ...React, useEffect() {}, useTransition: () => [false, run => run()],
    useState: () => [dailyExpanded, update => { dailyExpanded = update(dailyExpanded) }] },
  'next/navigation': { useRouter: () => ({ replace(href) { visited.push(href) }, refresh() {} }) },
})
const Sections = navLoad('src/app/(management)/dashboard/_components/DashboardSections.tsx').default
const layout = Sections({ day, period, today })
const [dailySection, periodSection] = layout.props.children
const [dailyTitle, dailyDatePanel] = dailySection.props.children[0].props.children
const dailyToggle = dailyTitle.props.children
const dailyControls = dailyDatePanel.props.children.props.children
assert.equal(dailyToggle.props['aria-expanded'], true)
assert.equal(dailyDatePanel.props.inert, false)
dailyControls.props.children[0].props.onClick()
assert.equal(visited.pop(), '/dashboard?mode=month&day=2026-11-23&date=2026-10-31')
dailyControls.props.children[3].props.onClick()
assert.equal(visited.pop(), '/dashboard?mode=month&date=2026-10-31')
const navControl = periodSection.props.children[0].props.children[1]
navControl.props.onNavigate('week', period.anchor)
assert.equal(visited.pop(), '/dashboard?mode=week&day=2026-11-24&date=2026-10-31')
dailyToggle.props.onClick()
const [collapsed, visibleOverview] = Sections({ day, period, today }).props.children
const [collapsedTitle, collapsedDatePanel] = collapsed.props.children[0].props.children
const collapsedContent = collapsed.props.children[1]
assert.equal(collapsedTitle.props.children.props['aria-expanded'], false)
assert.equal(collapsedDatePanel.props.inert, true)
assert.equal(collapsedContent.props.inert, true)
assert.match(collapsedContent.props.className, /grid-rows-\[0fr\]/)
assert.equal(visibleOverview.props.children[0].props.children[1].props.period.anchor, period.anchor)
collapsedTitle.props.children.props.onClick()
assert.equal(Sections({ day, period, today }).props.children[0].props.children[1].props.inert, false)

const seed = row => ({ ...row, academy_id: 'tenant' })
const tables = {
  students: Array.from({ length: 1001 }, (_, index) => seed({ id: String(index), name: 'Name', phone: '', status: 'active', batch_id: 'b', joining_date: day.anchor, fees: 150000 })),
  student_payments: [seed({ id: 'receipt', student_id: '1000', date: day.anchor, created_at: day.anchor + 'T00:00:00Z', amount: 150050, remaining_amount: 2050,
    payment_type: 'partial', start_date: '2026-11-01', next_due_date: today, payment_method: null, status: 'active' })],
  batches: [],
  attendance_records: [],
  enquiries: [seed({ id: 'in', created_at: '2026-11-23T18:30:00Z' }), seed({ id: 'out', created_at: '2026-11-24T18:30:00Z' })],
  inventory_items: [],
  account_entries: [
    seed({ ...expense('old', '2026-10-24', 10000, 'Maintenance'), entry_type: 'expense' }),
    seed({ ...expense('current', day.anchor, 5000, 'Maintenance'), entry_type: 'expense' }),
    seed({ ...expense('ignore', day.anchor, 90000, 'Other'), entry_type: 'income' }),
    { ...expense('foreign', day.anchor, 90000, 'Other'), entry_type: 'expense', academy_id: 'other' },
  ],
  sales: [seed(sale('day', day.anchor, 34000, 'quick')), seed(sale('middle', '2026-11-15', 100000, 'inventory'))],
}
const log = []
let fail = false
let role = 'owner'
const compare = (key, value) => key === 'created_at' ? Date.parse(value) : value
const supabase = { from(table) {
  const conditions = []
  let bounds = [0, 999]
  return {
    select() { return this },
    eq(key, value) { conditions.push(row => row[key] === value); log.push([table, key, value]); return this },
    neq(key, value) { conditions.push(row => row[key] !== value); return this },
    gte(key, value) { conditions.push(row => compare(key, row[key]) >= compare(key, value)); log.push([table, key, value]); return this },
    lte(key, value) { conditions.push(row => compare(key, row[key]) <= compare(key, value)); return this },
    lt(key, value) { conditions.push(row => compare(key, row[key]) < compare(key, value)); log.push([table, key, value]); return this },
    order() { return this },
    range(start, end) { bounds = [start, end]; return this },
    then(resolve, reject) {
      const data = tables[table].filter(row => conditions.every(condition => condition(row))).slice(bounds[0], bounds[1] + 1)
      return Promise.resolve({ data, error: fail ? { message: 'Fixture query error' } : null }).then(resolve, reject)
    },
  }
} }
const { getDashboard } = loader({ '@/lib/supabase/auth-context': { getServerSession: async () => ({ supabase, academyId: 'tenant', role }) } })('src/lib/queries/dashboard.ts')
const queried = await getDashboard(day, period, today)
assert.deepEqual([queried.daily.fees.amount, queried.live.totalOutstanding, queried.daily.joins, queried.daily.enquiries], [150050, 2050, 1001, 1])
assert.deepEqual([queried.daily.expenses.amount, queried.overview.expenses.amount, queried.daily.sales.amount, queried.overview.sales.amount], [5000, 10000, 34000, 0])
assert.equal(queried.daily.fees.recent[0].name, 'Name')
for (const table of Object.keys(tables)) assert(log.some(([name, key, value]) => name === table && key === 'academy_id' && value === 'tenant'))
assert.equal(log.filter(([table, key]) => table === 'account_entries' && key === 'academy_id').length, 2)
assert(log.some(([table, key, value]) => table === 'enquiries' && key === 'created_at' && value === '2026-11-25T00:00:00+05:30'))
log.length = 0
assert.deepEqual((await getDashboard(day, month, today)).live, queried.live)
assert.equal(log.filter(([table, key]) => table === 'account_entries' && key === 'academy_id').length, 1)
log.length = 0
role = 'coach'
const coach = await getDashboard(day, period, today)
assert.deepEqual(coach.permissions, { accountsVisible: false, feesVisible: false, attendanceVisible: true })
assert(!log.some(([table]) => ['student_payments', 'account_entries', 'sales', 'inventory_items'].includes(table)))
role = 'owner'
fail = true
await assert.rejects(() => getDashboard(day, month, today), /Fixture query error/)
console.log('PASS: independent navigation, paginated academy-scoped reads, IST enquiry boundaries, read permissions and query failure propagation.')

const unusedView = () => null
const routes = 'src/app/(management)/'
const fixedDate = { ...load('src/lib/utils.ts'), getTodayIST: () => today }
const accountsPage = loader({
  '@/lib/utils': fixedDate,
  '@/lib/queries/accounts': { getExpenses: async () => [], getCustomExpenseCategories: async () => [] },
  '@/lib/queries/sales': { getSales: async () => [{ saleType: 'quick', date: day.anchor }, { saleType: 'inventory', date: '2026-10-31' }] },
  '@/lib/queries/inventory': { getInventoryItems: async () => [] },
  './_components/AccountsView': { __esModule: true, default: unusedView },
})(routes + 'accounts/page.tsx').default
const salesLink = await accountsPage({ searchParams: Promise.resolve({ tab: 'income', mode: 'day', date: day.anchor }) })
assert.equal(salesLink.props.initialTab, 'income')
assert.equal(salesLink.props.initialIncomeTab, 'quick')
assert.equal(salesLink.props.initialPeriod.anchor, day.anchor)
const expensesLink = await accountsPage({ searchParams: Promise.resolve({ tab: 'expenses', mode: 'month', date: period.anchor }) })
assert.equal(expensesLink.props.initialTab, 'expense')
assert.equal(expensesLink.props.initialPeriod.start, period.start)

const transactionsPage = loader({
  '@/lib/utils': fixedDate,
  '@/lib/queries/students': { getStudents: async () => [] },
  './_components/TransactionsView': { __esModule: true, default: unusedView },
})(routes + 'transactions/page.tsx').default
const transactionsLink = (params) => transactionsPage({ searchParams: Promise.resolve(params) })
assert.deepEqual((await transactionsLink({ from: period.start, to: period.through })).props.dateRange, { from: period.start, to: period.through })
assert.equal((await transactionsLink({ from: '2026-11-02', to: '2026-12-01' })).props.dateRange, undefined)
assert.equal((await transactionsLink({ tab: 'pending' })).props.initialLiveTab, 'pending')
assert.equal((await transactionsLink({ tab: 'partial' })).props.initialLiveTab, 'partial')
assert.equal((await transactionsLink({ tab: 'unknown' })).props.initialLiveTab, undefined)

const attendanceReads = []
const reportsPage = loader({
  '@/lib/utils': fixedDate,
  '@/lib/supabase/auth-context': { getServerSession: async () => ({ role, academyId: 'tenant' }) },
  '@/lib/queries/fees-report': { readFeesWindow: async () => ({}) },
  '@/lib/queries/attendance-report': { readAttendanceWindow: async (_session, range) => {
    attendanceReads.push(range)
    return { range, today, batches: [], students: [], records: [], refreshedAt: today + 'T00:00:00Z' }
  } },
  './_components/ReportsView': { __esModule: true, default: unusedView },
})(routes + 'reports/page.tsx').default
const attendanceLink = () => reportsPage({ searchParams: Promise.resolve({ tab: 'attendance', mode: 'month', date: period.anchor }) })
assert.equal((await attendanceLink()).props.initialAttendance.period.anchor, period.anchor)
assert(attendanceReads[0].start <= period.start && attendanceReads[0].through >= period.through)
role = 'receptionist'
assert.equal((await attendanceLink()).props.initialAttendance, undefined)
assert.equal(attendanceReads.length, 1)
console.log('PASS: dashboard drill-downs initialize the selected dates and respect report access.')
