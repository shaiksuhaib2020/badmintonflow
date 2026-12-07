import type { Student } from '@/lib/types/students'
import { matchesReceiptSearch } from '@/lib/receipt-history'
import { comparePendingStudents, compareReceiptRows } from './transaction-utils'
import type { ReceiptRow, TransactionScope } from './types'

export function getScopedStudents(students: Student[], scope: TransactionScope): Student[] {
  if (scope.kind === 'batch') {
    return students.filter(student => student.currentBatchId === scope.batchId)
  }
  if (scope.kind === 'student') return students.filter(student => student.id === scope.studentId)
  return students
}

/** Scope is applied before filtering, totals, and action targets are constructed. */
export function getCoachingTransactionData(students: Student[], scope: TransactionScope, search: string) {
  const query = search.trim().toLowerCase()
  const visibleStudents = getScopedStudents(students, scope).filter(student => matchesReceiptSearch(student, query))
  const rows: ReceiptRow[] = visibleStudents.flatMap(student =>
    student.paymentHistory.map(receipt => ({ student, receipt }))).sort(compareReceiptRows)
  const isActive = (student: Student) => student.status !== 'inactive' && student.status !== 'dropout'
  const pendingStudents = visibleStudents.filter(student => isActive(student) && (
    student.membershipReceiptId
      ? student.status === 'due-soon' || student.status === 'expired'
      : scope.kind !== 'student'
  )).sort(comparePendingStudents)
  // Batch and individual histories retain collectible balances after deactivation/dropout.
  // The academy-wide partial work queue keeps its existing active-profile policy.
  const partialRows = rows.filter(row => (scope.kind !== 'academy' || isActive(row.student)) &&
    row.receipt.status !== 'deleted' && row.receipt.paymentType !== 'due_clearance' && row.receipt.remainingAmount > 0)
  return { pendingStudents, partialRows }
}
