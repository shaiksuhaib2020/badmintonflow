import { getPeriod, PERIOD_MODES } from '@/lib/period'
import type { Period } from '@/lib/period'
import { getReportWindowRange } from '@/lib/reports/period'
import type { ReportRange } from '@/lib/reports/period'
import type { HistoryReceiptRow, TransactionScope } from '@/components/transactions/types'

export type HistoryTab = 'recent' | 'paid'
export type ReceiptWindow = {
  range: ReportRange
  today: string
  refreshedAt: string
  rows: HistoryReceiptRow[]
}

export function initialReceiptPeriod(today: string, link?: { from: string; to: string }) {
  if (!link) return getPeriod('month', undefined, today)
  const periods = PERIOD_MODES.map(mode => getPeriod(mode, link.to, today))
  return periods.find(period => period.start === link.from && period.through === link.to) ?? periods[2]
}

export function receiptWindowRange(period: Period, today: string) {
  // Match Reports' three calendar months and include both boundary weeks.
  return getReportWindowRange(getPeriod('month', period.anchor, today), today)
}

export function coversReceiptPeriod(window: ReceiptWindow, period: Period) {
  return window.range.start <= period.start && window.range.end >= period.end && window.range.through >= period.through
}

export function matchesReceiptSearch(student: { name: string; phone: string }, query: string) {
  return student.name.toLowerCase().includes(query) || student.phone.includes(query)
}

export function selectHistoryRows(window: ReceiptWindow, period: Period, tab: HistoryTab, search: string) {
  const query = search.trim().toLowerCase()
  return window.rows.filter(({ receipt, student }) =>
    receipt.date >= period.start && receipt.date <= period.through && matchesReceiptSearch(student, query) &&
    (tab === 'recent' || (receipt.status !== 'deleted' && receipt.remainingAmount === 0)))
}

export const canReadReceiptHistory = (role: string) =>
  role === 'owner' || role === 'manager' || role === 'accountant' || role === 'receptionist'

export function parseReceiptScope(kind: string | null, id: string | null): TransactionScope | null {
  if (kind === 'academy' && id === null) return { kind }
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null
  if (kind === 'batch') return { kind, batchId: id }
  if (kind === 'student') return { kind, studentId: id }
  return null
}
