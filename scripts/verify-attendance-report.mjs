import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import vm from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const modules = new Map()
const overrides = new Map()
function load(file) {
  const filename = path.resolve(file)
  if (modules.has(filename)) return modules.get(filename).exports
  const compiled = { exports: {} }
  const native = createRequire(filename)
  const require = id => {
    if (overrides.has(id)) return overrides.get(id)
    if (id === 'server-only') return {}
    if (id.startsWith('@/') || id.startsWith('.')) {
      const base = id.startsWith('@/') ? path.resolve('src', id.slice(2)) : path.resolve(path.dirname(filename), id)
      const target = [base + '.ts', base + '.tsx'].find(candidate => existsSync(candidate))
      if (target) return load(target)
    }
    return native(id)
  }
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), { fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  })
  modules.set(filename, compiled)
  vm.runInThisContext(`(function(require, module, exports) {${outputText}\n})`, { filename })(require, compiled, compiled.exports)
  return compiled.exports
}

const today = '2026-11-20'
const { getReportPeriod } = load('src/lib/reports/period.ts')
const { buildAttendanceReport, attendanceRate, selectAttendanceReports } = load('src/lib/reports/attendance.ts')
const month = getReportPeriod('month', today, today)
const week = getReportPeriod('week', today, today)
const student = (id, name, batch_id, extra = {}) => ({
  id, name, batch_id, academy_id: 'one', phone: '9000000002', joining_date: '2026-10-10', status: 'active', dropout_date: null, ...extra,
})
const record = (id, batch_id, date, records, academy_id = 'one') => ({ id, batch_id, date, records, academy_id })
const data = {
  batches: [{ id: 'am', name: 'Morning', academy_id: 'one' }, { id: 'pm', name: 'Evening', academy_id: 'one' }],
  students: [
    student('move', 'Asha Transfer', 'pm', { phone: '9000000001' }), student('blank', 'Unmarked Student', 'am'),
    student('one', 'One Mark', 'am'), student('former', 'Former Student', null, { status: 'inactive' }),
    student('future', 'Future Student', 'am', { joining_date: '2026-11-21' }),
    student('foreign', 'Other Academy', 'am', { academy_id: 'two' }),
  ],
  attendance_records: [
    record('1', 'am', '2026-11-02', { move: 'present', one: 'absent' }),
    record('2', 'am', '2026-11-03', { move: 'absent' }),
    record('3', 'pm', '2026-11-03', { move: 'present', former: 'absent' }),
    record('4', 'pm', '2026-11-17', { move: 'absent' }),
    record('5', 'am', today, {}),
    record('6', 'am', '2026-11-22', { blank: 'absent' }),
    record('7', 'am', '2026-11-02', { foreign: 'absent' }, 'two'),
  ],
}
const supabase = { from(table) {
  let rows = data[table]
  return {
    select() { return this }, order() { return this },
    eq(key, value) { rows = rows.filter(row => row[key] === value); return this },
    gte(key, value) { rows = rows.filter(row => row[key] >= value); return this },
    lte(key, value) { rows = rows.filter(row => row[key] <= value); return this },
    range(from, to) { rows = rows.slice(from, to + 1); return this },
    abortSignal(signal) { assert(!signal.aborted); return Promise.resolve({ data: rows, error: null }) },
  }
} }
let session = null
overrides.set('@/lib/supabase/auth-context', { readServerSession: async () => session })
overrides.set('@/lib/utils', { ...load('src/lib/utils.ts'), getTodayIST: () => today })
const { GET } = load('src/app/api/reports/attendance/route.ts')
const read = query => GET(new Request('http://localhost/api/reports/attendance?' + query))
assert.equal((await read('view=window&mode=month')).status, 401)
session = { academyId: 'one', role: 'accountant', supabase }
assert.equal((await read('view=window&mode=month')).status, 403)
session.role = 'coach'
assert.equal((await read('view=window&mode=day')).status, 400)
const response = await read('view=window&mode=month')
assert.equal(response.headers.get('cache-control'), 'private, no-store')
const { window: snapshot } = await response.json()
assert.equal(snapshot.students.length, 4)
assert.equal(snapshot.records.length, 5)
const report = buildAttendanceReport(snapshot, month, 'all')
assert.deepEqual(report.totals, { present: 2, absent: 4, sessions: 4 })
assert.deepEqual(report.buckets[0].counts, { present: 2, absent: 3, sessions: 3 })
assert.equal(report.buckets[4].rangeLabel, '29–30 Nov')
assert.equal(report.buckets[4].future, true)
const transfer = report.rows.find(row => row.id === 'move')
assert.equal(transfer.batch, 'Evening')
assert.deepEqual(transfer.days['2026-11-03'], { present: 1, absent: 1 })
assert.equal(attendanceRate(report.rows.find(row => row.id === 'blank').counts), '—')
const morning = buildAttendanceReport(snapshot, month, 'am')
assert.deepEqual(morning.totals, { present: 1, absent: 2, sessions: 2 })
assert.equal(morning.rows.find(row => row.id === 'move').batch, 'Evening')
assert.deepEqual(morning.rows.find(row => row.id === 'move').days['2026-11-03'], { present: 0, absent: 1 })
const allBatches = { batchChart: 'all', trendChart: 'all', matrix: 'all' }
const independentBatches = { batchChart: 'am', trendChart: 'pm', matrix: 'am' }
const selections = selectAttendanceReports(snapshot, month, independentBatches)
assert.deepEqual(selections.batchChart.totals, { present: 1, absent: 2, sessions: 2 })
assert.deepEqual(selections.trendChart.totals, { present: 1, absent: 2, sessions: 2 })
assert.deepEqual(selections.trendChart.records.map(row => row.batchId), ['pm', 'pm'])
assert.equal(selections.matrix.rows.some(row => row.id === 'former'), false)
assert.equal(buildAttendanceReport(snapshot, month, 'missing').records.length, 0)
const weekly = buildAttendanceReport(snapshot, week, 'all')
assert.deepEqual(weekly.days.map(day => day.label), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
assert.deepEqual(weekly.totals, { present: 0, absent: 1, sessions: 1 })
assert.equal(weekly.rows.find(row => row.id === 'blank').days[today], undefined)
for (const [date, count] of [['2026-02-01', 28], ['2024-02-01', 29], ['2026-01-01', 31]]) {
  assert.equal(buildAttendanceReport(snapshot, getReportPeriod('month', date, today), 'all').days.length, count)
}

overrides.set('./matrix.module.css', { rate: 'rate', table: 'table', day: 'day', pinned: 'pinned' })
const base = 'src/app/(management)/reports/_components/attendance/'
const Segment = load(base + 'AttendanceSegment.tsx').default
const render = (period, search = '', batchFilters = allBatches) => renderToStaticMarkup(React.createElement(Segment, {
  period, reports: selectAttendanceReports(snapshot, period, batchFilters), search,
  batchFilters, batches: snapshot.batches, pending: false,
  onBatchChange() {}, onSearch() {}, onNavigate() {},
}))
const html = render(month)
for (const text of ['Attendance filters', 'All Batches', 'Batch-wise Attendance', 'Present vs. Absent', 'Student Attendance Matrix', 'Not marked']) {
  assert(html.includes(text))
}
assert.equal((html.match(/scope="col"/g) ?? []).length, 35)
assert.equal((render(week).match(/scope="col"/g) ?? []).length, 12)
assert.match(html, /text-so-red">50%/)
assert.match(html, /text-so-muted">0%/)
assert.match(render(month, '9000000001'), /Asha Transfer/)
assert.doesNotMatch(render(month, '9000000001'), /Unmarked Student/)
const filteredHtml = render(month, '', independentBatches)
assert.equal((filteredHtml.match(/<select /g) ?? []).length, 3)
for (const [title, id] of [['Batch-wise Attendance', 'am'], ['Present vs. Absent', 'pm'], ['Student Attendance Matrix', 'am']]) {
  const select = [...filteredHtml.matchAll(/<select\b[^>]*\baria-label="([^"]*)"[^>]*>.*?<\/select>/g)].find(match => match[1] === title + ' batch')
  assert(select, title)
  assert(select[0].includes(`value="${id}" selected=""`))
}
assert.doesNotMatch(filteredHtml, /Former Student/)

data.attendance_records[0].records.move = 'absent'
const exact = await (await read('view=period&mode=month&date=2026-11-01')).json()
const { buildAttendanceExport } = load(base + 'attendance-export.ts')
const output = buildAttendanceExport(exact.period, exact.window, { batchChart: 'am', trendChart: 'am', matrix: 'am' })
assert.equal(output.batch, 'Morning')
assert.deepEqual(output.metrics.slice(0, 2), [['Present marks', 0], ['Absent marks', 3]])
assert.equal(output.sections.at(-1).rows.length, 3)
const mixed = buildAttendanceExport(exact.period, exact.window, independentBatches)
assert.equal(mixed.batch, 'All Batches')
assert.deepEqual(mixed.sections.map(section => section.note), ['Morning', 'Evening', 'Morning', 'Morning'])
assert(mixed.sections.at(-1).rows.every(row => row[2] === 'Morning'))
assert.equal(morning.totals.present, 1)
console.log('PASS: attendance permissions, tenant scope, Week/Month buckets, transferred students, unmarked days, matrix, thresholds and fresh exports.')
