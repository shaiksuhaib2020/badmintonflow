import type { Student } from './students'
import type { PaymentEntry } from './payments'
import type { Batch } from './batches'
import type { AttendanceRecord } from './attendance'
export type DashboardStudent = Pick<Student, 'id' | 'name' | 'phone' | 'status' | 'currentBatchId' | 'startDate'> & { feesPaise: number }
export type DashboardReceipt = Pick<PaymentEntry, 'id' | 'createdAt' | 'date' | 'paymentType' | 'coveredFrom' | 'coveredUntil' | 'paymentMethod' | 'status'> & {
  studentId: string
  paidPaise: number
  remainingPaise: number
}
export type DashboardInput = {
  students: DashboardStudent[]; receipts: DashboardReceipt[]; batches: Batch[]; attendance: AttendanceRecord[]
  enquiries: { createdAt: string }[]
  inventory: { id: string; name: string; category: string; unit: string; quantity: number }[]
}
export type { PeriodMode as DashboardMode, Period as DashboardPeriod } from '@/lib/period'
