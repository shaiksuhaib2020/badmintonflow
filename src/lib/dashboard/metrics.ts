import { addDays, format, parseISO } from 'date-fns'
import type { DashboardInput, DashboardReceipt } from '@/lib/types/dashboard'

export const DASHBOARD_LOW_STOCK_MAX = 6
const CRITICAL_STOCK_MAX = 2

export type FeeAlertStatus = 'overdue' | 'dueSoon' | 'dueLater' | 'noDueDate'
type FeeAlert = {
  kind: 'balance' | 'renewal'
  status: FeeAlertStatus
  dueDate: string | null
  amount: number
  receiptCount: number
}

const statusOrder: Record<FeeAlertStatus, number> = { overdue: 0, dueSoon: 1, dueLater: 2, noDueDate: 3 }
const compareAlerts = (a: FeeAlert, b: FeeAlert) =>
  statusOrder[a.status] - statusOrder[b.status] ||
  (a.dueDate ?? '').localeCompare(b.dueDate ?? '') ||
  a.kind.localeCompare(b.kind)

export function buildLiveDashboard(
  { students, receipts, batches, inventory }: Pick<DashboardInput, 'students' | 'receipts' | 'batches' | 'inventory'>,
  today: string,
) {
  const byStudent = new Map(students.map(student => [student.id, student]))
  const batchNames = new Map(batches.map(batch => [batch.id, batch.name]))
  const originals = receipts.filter(row => row.status !== 'deleted' && row.paymentType !== 'due_clearance' && row.date <= today)
  const outstanding = originals.filter(row => row.remainingPaise > 0)
  const dueSoon = format(addDays(parseISO(today), 3), 'yyyy-MM-dd')
  const statusFor = (dueDate: string | null): FeeAlertStatus =>
    !dueDate ? 'noDueDate' : dueDate < today ? 'overdue' : dueDate <= dueSoon ? 'dueSoon' : 'dueLater'

  const currentCoverage = new Map<string, DashboardReceipt>()
  for (const row of [...originals].sort((a, b) =>
    (b.coveredFrom ?? '').localeCompare(a.coveredFrom ?? '') || (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.id.localeCompare(b.id))) {
    if (row.status === 'active' && row.coveredFrom && row.coveredUntil && !currentCoverage.has(row.studentId)) {
      currentCoverage.set(row.studentId, row)
    }
  }

  const byProfile = new Map<string, FeeAlert[]>()
  for (const row of outstanding) {
    const dueDate = row.coveredUntil ?? null
    const status = statusFor(dueDate)
    const alerts = byProfile.get(row.studentId) ?? []
    const existing = alerts.find(alert => alert.status === status)
    if (existing) {
      existing.amount += row.remainingPaise
      existing.receiptCount++
      if (dueDate && (!existing.dueDate || dueDate < existing.dueDate)) existing.dueDate = dueDate
    } else {
      alerts.push({ kind: 'balance', status, dueDate, amount: row.remainingPaise, receiptCount: 1 })
    }
    byProfile.set(row.studentId, alerts)
  }
  for (const student of students) {
    if (student.status === 'inactive' || student.status === 'dropout' || student.startDate > today) continue
    const coverage = currentCoverage.get(student.id)
    const dueDate = coverage?.coveredUntil
    // An unpaid current receipt already has a follow-up for this coverage date.
    if (!coverage || !dueDate || dueDate > dueSoon || coverage.remainingPaise > 0) continue
    const alerts = byProfile.get(student.id) ?? []
    alerts.push({ kind: 'renewal', status: statusFor(dueDate), dueDate, amount: student.feesPaise, receiptCount: 0 })
    byProfile.set(student.id, alerts)
  }

  const followUps = [...byProfile.entries()].map(([studentId, alerts]) => {
    const student = byStudent.get(studentId)
    return {
      studentId, alerts: alerts.sort(compareAlerts),
      name: student?.name ?? 'Unavailable student',
      phone: student?.phone ?? '',
      batch: student?.currentBatchId ? batchNames.get(student.currentBatchId) ?? 'Batch unavailable' : 'Unassigned',
    }
  }).sort((a, b) => compareAlerts(a.alerts[0], b.alerts[0]) || a.name.localeCompare(b.name) || a.studentId.localeCompare(b.studentId))

  return {
    followUps,
    totalOutstanding: outstanding.reduce((sum, row) => sum + row.remainingPaise, 0),
    outstandingStudents: new Set(outstanding.map(row => row.studentId)).size,
    lowStock: inventory.filter(item => item.quantity <= DASHBOARD_LOW_STOCK_MAX)
      .sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
      .map(item => ({ ...item, critical: item.quantity <= CRITICAL_STOCK_MAX })),
  }
}

export type LiveDashboard = ReturnType<typeof buildLiveDashboard>
