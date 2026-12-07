import type { PaymentEntry } from '@/lib/types/payments'
import type { Student } from '@/lib/types/students'

export type LiveTransactionTab = 'pending' | 'partial'

export type ReceiptRow = { student: Student; receipt: PaymentEntry }
export type HistoryReceiptRow = {
  student: Pick<Student, 'id' | 'name' | 'phone'>
  receipt: Pick<PaymentEntry, 'id' | 'createdAt' | 'date' | 'amount' | 'remainingAmount' | 'coveredFrom' | 'coveredUntil' | 'paymentMethod' | 'status' | 'transactionId' | 'note'>
}
export type TransactionTabProps = {
  rows: HistoryReceiptRow[]
  expanded: boolean
  onVoid?: (row: HistoryReceiptRow) => void
}

export type PartialTabProps = { today: string; rows: ReceiptRow[]; expanded: boolean; onSettle?: (row: ReceiptRow) => void }

export type TransactionScope =
  | { kind: 'academy' }
  | { kind: 'batch'; batchId: string }
  | { kind: 'student'; studentId: string }
