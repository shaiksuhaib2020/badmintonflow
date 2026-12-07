import { addDays, format, parseISO } from 'date-fns'
import { getPeriod } from '@/lib/period'
import { getReportBuckets } from './period'
import type { ReportBucket as FeesBucket, ReportPeriod as FeesPeriod, ReportRange as FeesRange } from './period'
import type { Database } from '@/lib/supabase/database.types'

export type { ReportBucket as FeesBucket, ReportMode as FeesMode, ReportPeriod as FeesPeriod, ReportRange as FeesRange } from './period'
export { getReportPeriod as getFeesPeriod, getReportWindowRange as getFeesWindowRange,
  coversReportPeriod as coversFeesPeriod, formatReportPaise as formatFeePaise, formatReportRefreshTime as formatFeesRefreshTime } from './period'

type Tables = Database['public']['Tables']
export type FeesReceipt = Pick<Tables['student_payments']['Row'], 'id' | 'student_id' | 'date' | 'amount' | 'remaining_amount' | 'payment_type' | 'payment_method' | 'status'>
export type FeesClearance = Pick<Tables['student_payments']['Row'], 'settles_payment_id' | 'amount' | 'status'>
export type FeesOutstandingReceipt = Pick<FeesReceipt, 'student_id' | 'date' | 'remaining_amount' | 'payment_type' | 'status'>
export type FeesStudent = Pick<Tables['students']['Row'], 'id' | 'batch_id'>
export type FeesActiveStudent = Pick<Tables['students']['Row'], 'id' | 'batch_id' | 'fees'>
export type FeesMembership = { student_id: string | null; receipt_id: string | null; next_due_date: string | null }
export type FeesBatch = Pick<Tables['batches']['Row'], 'id' | 'name' | 'is_active'>

export const ALL_BATCHES = 'all'
export const UNASSIGNED_BATCH = 'unassigned'
export const UNAVAILABLE_BATCH = 'unavailable'
const PALETTE = ['so-accent', 'so-emerald', 'so-purple', 'so-orange', 'so-blue', 'so-yellow', 'so-red', 'so-grey']

export const PAYMENT_MODES = [
  { key: 'cash', label: 'Cash', color: 'so-emerald' },
  { key: 'upi', label: 'UPI', color: 'so-accent' },
  { key: 'card', label: 'Card', color: 'so-purple' },
  { key: 'other', label: 'Other', color: 'so-grey' },
  { key: 'unspecified', label: 'Unspecified', color: 'so-yellow' },
] as const

export const FEES_LIVE_PERIODS = [
  { key: 'thisWeek', label: 'This Week' },
  { key: 'lastWeek', label: 'Last Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
] as const
export type FeesLivePeriod = typeof FEES_LIVE_PERIODS[number]['key']
export type FeesLiveFilters = { duesPeriod: FeesLivePeriod; renewalPeriod: FeesLivePeriod; renewalBatchId: string }
export const DEFAULT_FEES_LIVE_FILTERS: FeesLiveFilters = {
  duesPeriod: 'thisMonth', renewalPeriod: 'thisMonth', renewalBatchId: ALL_BATCHES,
}

export const PENDING_URGENCY = [
  { key: 'expired', label: 'Expired', detail: 'Overdue', color: 'so-red' },
  { key: 'dueSoon', label: 'Due Soon', detail: '0–3 days', color: 'so-yellow' },
  { key: 'upcoming', label: 'Upcoming', detail: '4–13 days', color: 'so-accent' },
] as const
export type PendingUrgencyKey = typeof PENDING_URGENCY[number]['key']

export const FEES_NOTES = {
  collection: 'Money received by payment date, including balance payments.',
  mode: 'Money received in this period, grouped by payment mode.',
  outstanding: 'Current unpaid balances on receipts issued in the selected period, grouped by current batch.',
  pending: 'Active students with a membership due date, valued at their current fee on file.',
}

type Series = { id: string; label: string; color: string; pattern: number }
type BatchSummary = Series & {
  collection: number[]
  modes: Record<typeof PAYMENT_MODES[number]['key'], number>
  duesCreated: number
  duesRecovered: number
}
export type FeesReport = { buckets: FeesBucket[]; batches: BatchSummary[] }
type PaymentModeTotals = BatchSummary['modes']
type DailyTotal = {
  date: string; batchId: string; collection: number; modes: PaymentModeTotals; duesCreated: number; duesRecovered: number
}
export type FeesDailyData = { batches: Series[]; days: DailyTotal[] }

type LiveOutstandingBatch = Series & { amount: number; receiptCount: number; studentCount: number }
type RenewalTotals = { feePaise: number; studentCount: number }
type RenewalBatchTotals = RenewalTotals & { batchId: string }
type LivePendingDay = RenewalBatchTotals & { date: string; zeroFeeCount: number }
type LiveNewBatchCount = { batchId: string; studentCount: number }
export type FeesLiveData = {
  batches: Series[]
  outstanding: Record<FeesLivePeriod, LiveOutstandingBatch[]>
  pendingDays: LivePendingDay[]
  olderOverdue: RenewalBatchTotals[]
  newWithoutReceipt: LiveNewBatchCount[]
}

export type FeesWindow = FeesDailyData & { live: FeesLiveData; range: FeesRange; today: string; refreshedAt: string }
export type FeesWindowResult = { window: FeesWindow } | { error: string; unavailable?: boolean }

export function canReadFeesReport(role: string) {
  return role === 'owner' || role === 'manager'
}

const emptyModes = (): PaymentModeTotals => ({ cash: 0, upi: 0, card: 0, other: 0, unspecified: 0 })

function buildBatchDirectory(batches: FeesBatch[]) {
  const byBatch = new Map<string, Series>()
  const names = new Map([['Unassigned', 1], ['Batch unavailable', 1], ['All Batches', 1]])
  for (const batch of batches) names.set(batch.name, (names.get(batch.name) ?? 0) + 1)
  const orderedBatches = [...batches].sort((a, b) => a.id.localeCompare(b.id))
  for (const [index, batch] of orderedBatches.entries()) {
    const identifier = (names.get(batch.name) ?? 0) > 1 ? ` · ${batch.id.slice(0, 8)}` : ''
    byBatch.set(batch.id, {
      id: batch.id,
      label: batch.name + identifier + (batch.is_active ? '' : ' (Archived)'),
      color: PALETTE[index % PALETTE.length],
      pattern: Math.floor(index / PALETTE.length),
    })
  }
  byBatch.set(UNASSIGNED_BATCH, { id: UNASSIGNED_BATCH, label: 'Unassigned', color: 'so-muted', pattern: 1 })
  return byBatch
}

function resolveBatchSeries(batchIdValue: string | null | undefined, hasStudent: boolean, byBatch: Map<string, Series>): string {
  const candidate = hasStudent && batchIdValue === null ? UNASSIGNED_BATCH : batchIdValue ?? UNAVAILABLE_BATCH
  const resolved = byBatch.has(candidate) ? candidate : UNAVAILABLE_BATCH
  if (!byBatch.has(resolved)) {
    byBatch.set(resolved, { id: resolved, label: 'Batch unavailable', color: 'so-muted', pattern: 2 })
  }
  return resolved
}

function getFeesLivePeriods(today: string): Record<FeesLivePeriod, FeesPeriod> {
  const thisWeek = getPeriod('week', today, today)
  const lastWeek = getPeriod('week', thisWeek.previous, today)
  const thisMonth = getPeriod('month', today, today)
  const lastMonth = getPeriod('month', thisMonth.previous, today)
  return { thisWeek, lastWeek, thisMonth, lastMonth }
}

export function buildFeesDaily(range: FeesRange, receipts: FeesReceipt[], clearances: FeesClearance[], students: FeesStudent[], batches: FeesBatch[]): FeesDailyData {
  const byStudent = new Map(students.map(student => [student.id, student]))
  const byBatch = buildBatchDirectory(batches)
  const byBatchAndDate = new Map<string, DailyTotal>()
  const cleared = new Map<string, number>()

  for (const row of clearances) {
    if (row.status !== 'deleted' && row.settles_payment_id) {
      cleared.set(row.settles_payment_id, (cleared.get(row.settles_payment_id) ?? 0) + row.amount)
    }
  }

  for (const row of receipts) {
    if (row.status === 'deleted' || row.date < range.start || row.date > range.through) continue
    const student = byStudent.get(row.student_id)
    const batchId = resolveBatchSeries(student?.batch_id, Boolean(student), byBatch)
    const key = `${batchId}/${row.date}`
    let day = byBatchAndDate.get(key)
    if (!day) {
      day = { date: row.date, batchId, collection: 0, modes: emptyModes(), duesCreated: 0, duesRecovered: 0 }
      byBatchAndDate.set(key, day)
    }

    day.collection += row.amount
    day.modes[row.payment_method ?? 'unspecified'] += row.amount
    if (row.payment_type === 'due_clearance') {
      day.duesRecovered += row.amount
      continue
    }

    day.duesCreated += row.remaining_amount + (cleared.get(row.id) ?? 0)
  }

  return { batches: [...byBatch.values()].sort((a, b) => a.label.localeCompare(b.label)), days: [...byBatchAndDate.values()] }
}

export function buildFeesLive(
  today: string,
  unpaidReceipts: FeesOutstandingReceipt[],
  activeStudents: FeesActiveStudent[],
  memberships: FeesMembership[],
  students: FeesStudent[],
  batches: FeesBatch[],
): FeesLiveData {
  const byBatch = buildBatchDirectory(batches)
  const byStudent = new Map(students.map(student => [student.id, student]))
  const periods = getFeesLivePeriods(today)
  type OutstandingBatchTotals = { amount: number; receiptCount: number; studentIds: Set<string> }
  const outstandingByPeriod = {
    thisWeek: new Map<string, OutstandingBatchTotals>(),
    lastWeek: new Map<string, OutstandingBatchTotals>(),
    thisMonth: new Map<string, OutstandingBatchTotals>(),
    lastMonth: new Map<string, OutstandingBatchTotals>(),
  }

  for (const row of unpaidReceipts) {
    if (row.status === 'deleted' || row.payment_type === 'due_clearance' || row.remaining_amount <= 0 || row.date > today) continue
    const student = byStudent.get(row.student_id)
    const batchId = resolveBatchSeries(student?.batch_id, Boolean(student), byBatch)
    for (const { key } of FEES_LIVE_PERIODS) {
      const period = periods[key]
      if (row.date < period.start || row.date > period.through) continue
      const entry = outstandingByPeriod[key].get(batchId) ?? { amount: 0, receiptCount: 0, studentIds: new Set<string>() }
      entry.amount += row.remaining_amount
      entry.receiptCount++
      entry.studentIds.add(row.student_id)
      outstandingByPeriod[key].set(batchId, entry)
    }
  }
  const latestDueDate = periods.thisWeek.end > periods.thisMonth.end ? periods.thisWeek.end : periods.thisMonth.end
  const membershipByStudent = new Map<string, FeesMembership>()
  for (const row of memberships) {
    if (row.student_id) membershipByStudent.set(row.student_id, row)
  }

  const pendingDays = new Map<string, LivePendingDay>()
  const olderOverdue = new Map<string, RenewalBatchTotals>()
  const newWithoutReceipt = new Map<string, LiveNewBatchCount>()

  for (const student of activeStudents) {
    const batchId = resolveBatchSeries(student.batch_id, true, byBatch)
    const membership = membershipByStudent.get(student.id)
    const dueDate = membership?.next_due_date ?? null
    if (!membership?.receipt_id) {
      const current = newWithoutReceipt.get(batchId) ?? { batchId, studentCount: 0 }
      current.studentCount++
      newWithoutReceipt.set(batchId, current)
      continue
    }

    if (!dueDate || dueDate > latestDueDate) continue
    const hasFee = student.fees > 0
    if (dueDate < periods.lastMonth.start) {
      if (!hasFee) continue
      const entry = olderOverdue.get(batchId) ?? { batchId, feePaise: 0, studentCount: 0 }
      entry.feePaise += student.fees
      entry.studentCount++
      olderOverdue.set(batchId, entry)
      continue
    }

    const key = `${batchId}/${dueDate}`
    const day = pendingDays.get(key) ?? { date: dueDate, batchId, feePaise: 0, studentCount: 0, zeroFeeCount: 0 }
    if (hasFee) {
      day.feePaise += student.fees
      day.studentCount++
    } else day.zeroFeeCount++
    pendingDays.set(key, day)
  }

  const batchDirectory = [...byBatch.values()].sort((a, b) => a.label.localeCompare(b.label))
  const partialDues = (key: FeesLivePeriod) => batchDirectory.flatMap(batch => {
    const entry = outstandingByPeriod[key].get(batch.id)
    return entry ? [{ ...batch, amount: entry.amount, receiptCount: entry.receiptCount, studentCount: entry.studentIds.size }] : []
  })
  return {
    batches: batchDirectory,
    outstanding: {
      thisWeek: partialDues('thisWeek'), lastWeek: partialDues('lastWeek'),
      thisMonth: partialDues('thisMonth'), lastMonth: partialDues('lastMonth'),
    },
    pendingDays: [...pendingDays.values()].sort((a, b) => a.date.localeCompare(b.date) || a.batchId.localeCompare(b.batchId)),
    olderOverdue: [...olderOverdue.values()],
    newWithoutReceipt: [...newWithoutReceipt.values()],
  }
}

export function mergeFeesBatches(dailyBatches: Series[], liveBatches: Series[]): Series[] {
  const merged = new Map<string, Series>(dailyBatches.map(batch => [batch.id, batch]))
  for (const batch of liveBatches) {
    if (!merged.has(batch.id)) {
      merged.set(batch.id, { id: batch.id, label: batch.label, color: batch.color, pattern: batch.pattern })
    }
  }
  return [...merged.values()].sort((a, b) => a.label.localeCompare(b.label))
}

export function rollUpFeesPeriod(data: FeesDailyData, period: FeesPeriod): FeesReport {
  const buckets = getReportBuckets(period)
  const batches = data.batches.map((batch): BatchSummary => ({
    ...batch, collection: buckets.map(() => 0), modes: emptyModes(), duesCreated: 0, duesRecovered: 0,
  }))
  const byBatch = new Map(batches.map(batch => [batch.id, batch]))
  for (const day of data.days) {
    if (day.date < period.start || day.date > period.through) continue
    const index = buckets.findIndex(bucket => day.date >= bucket.start && day.date <= bucket.end)
    const batch = byBatch.get(day.batchId)
    if (!batch || index === -1) continue
    batch.collection[index] += day.collection
    batch.duesCreated += day.duesCreated
    batch.duesRecovered += day.duesRecovered
    for (const { key } of PAYMENT_MODES) batch.modes[key] += day.modes[key]
  }
  return { buckets, batches }
}

export function selectFeesReport(report: FeesReport, batchId: string) {
  const selected = report.batches.find(batch => batch.id === batchId)
  const batches = selected ? [selected] : report.batches
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const series = batches.map(batch => ({
    id: batch.id, label: batch.label, color: batch.color, pattern: batch.pattern, total: sum(batch.collection),
  })).filter(batch => batch.total > 0 || batch.id === selected?.id)

  return {
    batchId: selected?.id ?? ALL_BATCHES,
    batchLabel: selected?.label ?? 'All Batches',
    collection: {
      total: sum(series.map(batch => batch.total)),
      series,
      buckets: report.buckets.map((bucket, index) => ({
        ...bucket,
        amounts: Object.fromEntries(batches.filter(batch => batch.collection[index] > 0).map(batch => [batch.id, batch.collection[index]])),
      })),
    },
    modes: PAYMENT_MODES.map(slice => ({ ...slice, amount: sum(batches.map(batch => batch.modes[slice.key])) })),
    duesFlow: {
      created: sum(batches.map(batch => batch.duesCreated)),
      recovered: sum(batches.map(batch => batch.duesRecovered)),
    },
  }
}

export type FeesSelection = ReturnType<typeof selectFeesReport>

function addRenewals(total: RenewalTotals, row: RenewalTotals) {
  total.feePaise += row.feePaise
  total.studentCount += row.studentCount
  return total
}

const emptyRenewalTotals = (): RenewalTotals => ({ feePaise: 0, studentCount: 0 })

export function selectFeesLive(live: FeesLiveData, filters: FeesLiveFilters, today: string) {
  const { duesPeriod, renewalPeriod, renewalBatchId } = filters
  const matchesBatch = (id: string) => renewalBatchId === ALL_BATCHES || id === renewalBatchId
  const outstandingRows = live.outstanding[duesPeriod]
  const periods = getFeesLivePeriods(today)
  const period = periods[renewalPeriod]
  const dueSoonCutoff = format(addDays(parseISO(today), 3), 'yyyy-MM-dd')
  const laterStarts = format(addDays(parseISO(today), 14), 'yyyy-MM-dd')
  const groups: Record<PendingUrgencyKey, Map<string, RenewalTotals>> = {
    expired: new Map(), dueSoon: new Map(), upcoming: new Map(),
  }
  const olderOverdue = live.olderOverdue.filter(row => matchesBatch(row.batchId)).reduce(addRenewals, emptyRenewalTotals())
  const earlierOverdue = { ...olderOverdue }
  const later = emptyRenewalTotals()
  let zeroFeeCount = 0

  for (const day of live.pendingDays) {
    if (!matchesBatch(day.batchId)) continue
    if (day.date < period.start) {
      addRenewals(earlierOverdue, day)
      continue
    }
    if (day.date > period.end) continue
    zeroFeeCount += day.zeroFeeCount
    if (!day.studentCount) continue
    if (day.date >= laterStarts) {
      addRenewals(later, day)
      continue
    }
    const key = day.date < today ? 'expired' : day.date <= dueSoonCutoff ? 'dueSoon' : 'upcoming'
    const group = groups[key]
    group.set(day.batchId, addRenewals(group.get(day.batchId) ?? emptyRenewalTotals(), day))
  }

  const batchTotals = new Map<string, RenewalTotals>()
  const statuses = PENDING_URGENCY.map(status => {
    const batches = live.batches.flatMap(batch => {
      const totals = groups[status.key].get(batch.id)
      if (!totals) return []
      batchTotals.set(batch.id, addRenewals(batchTotals.get(batch.id) ?? emptyRenewalTotals(), totals))
      return [{ ...batch, ...totals }]
    })
    return { ...status, ...batches.reduce(addRenewals, emptyRenewalTotals()), batches }
  })
  const total = statuses.reduce(addRenewals, { ...later })
  const newWithoutReceiptCount = live.newWithoutReceipt
    .filter(row => matchesBatch(row.batchId))
    .reduce((sum, row) => sum + row.studentCount, 0)

  return {
    today,
    batchOptions: live.batches,
    outstanding: {
      filterKey: duesPeriod,
      period: periods[duesPeriod],
      totalPaise: outstandingRows.reduce((sum, row) => sum + row.amount, 0),
      receiptCount: outstandingRows.reduce((sum, row) => sum + row.receiptCount, 0),
      studentCount: outstandingRows.reduce((sum, row) => sum + row.studentCount, 0),
      batches: outstandingRows,
    },
    pending: {
      filterKey: renewalPeriod,
      period,
      batchId: renewalBatchId,
      batchLabel: renewalBatchId === ALL_BATCHES ? 'All Batches'
        : live.batches.find(batch => batch.id === renewalBatchId)?.label ?? 'Batch unavailable',
      totalFeePaise: total.feePaise,
      totalStudents: total.studentCount,
      zeroFeeCount,
      earlierOverdue,
      olderOverdue,
      olderOverdueBefore: periods.lastMonth.start,
      newWithoutReceiptCount,
      later,
      statuses,
      batches: live.batches.flatMap(batch => {
        const totals = batchTotals.get(batch.id)
        return totals ? [{ ...batch, ...totals }] : []
      }),
    },
  }
}

export type FeesLiveSelection = ReturnType<typeof selectFeesLive>
