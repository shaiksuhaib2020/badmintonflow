import { format, parseISO } from 'date-fns'
import type { Database } from '@/lib/supabase/database.types'
import type { DashboardInput, DashboardPeriod } from '@/lib/types/dashboard'
import { summarizeDashboardAttendance } from './attendance'
import { summarizeDashboardExpenses } from './expenses'

type Tables = Database['public']['Tables']
export type DashboardSale = Pick<Tables['sales']['Row'], 'id' | 'date' | 'created_at' | 'item_name' | 'category' | 'amount' | 'quantity' | 'unit_price' | 'payment_method' | 'sale_type'>
type DashboardExpense = Pick<Tables['account_entries']['Row'], 'date' | 'category' | 'amount'>
type OperationsInput = Omit<DashboardInput, 'inventory'> & {
  expenses: DashboardExpense[]
  sales: DashboardSale[]
}

const newestFirst = (first: { date: string; created_at: string; id: string }, second: typeof first) =>
  second.date.localeCompare(first.date) || second.created_at.localeCompare(first.created_at) || first.id.localeCompare(second.id)

export function summarizeOperations(input: OperationsInput, period: DashboardPeriod) {
  const inPeriod = (date: string) => date >= period.start && date <= period.through
  const batchesById = new Map(input.batches.map(batch => [batch.id, batch.name]))
  const studentsById = new Map(input.students.map(student => [student.id, student]))
  const receipts = input.receipts.filter(row => row.status !== 'deleted' && inPeriod(row.date))
    .map(row => ({ ...row, created_at: row.createdAt ?? '' })).sort(newestFirst)
  const sales = input.sales.filter(row => inPeriod(row.date)).sort(newestFirst)
  const saleStreams = {
    inventory: { amount: 0, count: 0, quantity: 0 },
    quick: { amount: 0, count: 0, quantity: 0 },
  }
  for (const row of sales) {
    const stream = saleStreams[row.sale_type]
    stream.amount += row.amount
    stream.count++
    stream.quantity += row.quantity ?? 0
  }

  return {
    fees: {
      amount: receipts.reduce((sum, row) => sum + row.paidPaise, 0),
      count: receipts.length,
      recent: receipts.slice(0, 5).map(row => {
        const student = studentsById.get(row.studentId)
        return {
          id: row.id, studentId: row.studentId, name: student?.name ?? 'Student unavailable',
          batch: student?.currentBatchId ? batchesById.get(student.currentBatchId) ?? 'Batch unavailable' : 'Unassigned',
          amount: row.paidPaise, due: row.remainingPaise,
          type: row.paymentType, method: row.paymentMethod, date: row.date,
        }
      }),
    },
    sales: {
      amount: saleStreams.inventory.amount + saleStreams.quick.amount, count: sales.length,
      streams: saleStreams, recent: sales.slice(0, 4),
    },
    expenses: summarizeDashboardExpenses(input.expenses, period),
    attendance: summarizeDashboardAttendance(input.attendance, input.batches, period),
    enquiries: input.enquiries.filter(row => inPeriod(row.createdAt)).length,
    joins: input.students.filter(row => inPeriod(row.startDate)).length,
  }
}

export type Operations = ReturnType<typeof summarizeOperations>

export function dailyBatchTurnout(
  batches: (DashboardInput['batches'][number] & { active: boolean })[],
  attendance: Operations['attendance'],
  day: DashboardPeriod,
  today: string,
) {
  const rows = new Map(attendance.batches.map(batch => [batch.id, batch]))
  if (day.anchor === today) {
    const weekday = format(parseISO(today), 'EEEE')
    for (const batch of batches) {
      if (batch.active && batch.days.includes(weekday) && !rows.has(batch.id)) {
        rows.set(batch.id, { id: batch.id, name: batch.name, total: 0, present: 0 })
      }
    }
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}
