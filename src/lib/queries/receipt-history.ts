import 'server-only'

import type { TransactionScope } from '@/components/transactions/types'
import { compareReceiptRows } from '@/components/transactions/transaction-utils'
import type { ReceiptWindow } from '@/lib/receipt-history'
import type { ReportRange } from '@/lib/reports/period'
import type { readServerSession } from '@/lib/supabase/auth-context'
import type { Database } from '@/lib/supabase/database.types'
import { readAllPages } from './read-all-pages'

type Session = NonNullable<Awaited<ReturnType<typeof readServerSession>>>
type OriginalCoverage = Pick<Database['public']['Tables']['student_payments']['Row'], 'id' | 'student_id' | 'start_date' | 'next_due_date'>

export async function readReceiptWindow(session: Session, scope: TransactionScope, range: ReportRange, today: string, signal: AbortSignal): Promise<ReceiptWindow> {
  const { supabase, academyId } = session
  const receipts = await readAllPages((from, to) => {
    const query = supabase.from('student_payments')
      .select('id,student_id,date,created_at,amount,remaining_amount,payment_type,start_date,next_due_date,settles_payment_id,payment_method,status,transaction_id,note,student:students!inner(id,name,phone)')
      .eq('academy_id', academyId).eq('student.academy_id', academyId).gte('date', range.start).lte('date', range.through)
    if (scope.kind === 'student') query.eq('student_id', scope.studentId)
    if (scope.kind === 'batch') query.eq('student.batch_id', scope.batchId)
    return query.order('id').range(from, to).abortSignal(signal)
  }, signal)

  const originals = new Map<string, OriginalCoverage>(receipts.map(row => [row.id, row]))
  const missing = [...new Set(receipts.flatMap(row =>
    row.payment_type === 'due_clearance' && row.settles_payment_id && !originals.has(row.settles_payment_id)
      ? [row.settles_payment_id] : []))]
  for (let offset = 0; offset < missing.length; offset += 100) {
    const ids = missing.slice(offset, offset + 100)
    const rows = await readAllPages((from, to) => supabase.from('student_payments')
      .select('id,student_id,start_date,next_due_date').eq('academy_id', academyId).in('id', ids)
      .order('id').range(from, to).abortSignal(signal), signal)
    for (const row of rows) originals.set(row.id, row)
  }

  const rows = receipts.map(row => {
    const source = row.payment_type === 'due_clearance' ? originals.get(row.settles_payment_id ?? '') : row
    const coverage = source?.student_id === row.student_id ? source : undefined
    return {
      student: { id: row.student.id, name: row.student.name, phone: String(row.student.phone ?? '') },
      receipt: {
        id: row.id, createdAt: row.created_at, date: row.date, amount: row.amount / 100,
        remainingAmount: row.remaining_amount / 100, paymentMethod: row.payment_method, status: row.status,
        coveredFrom: coverage?.start_date ?? undefined, coveredUntil: coverage?.next_due_date ?? undefined,
        transactionId: row.transaction_id ?? undefined, note: row.note,
      },
    }
  }).sort(compareReceiptRows)
  return { range, today, rows, refreshedAt: new Date().toISOString() }
}
