'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { adjustDueDate } from '@/app/(management)/students/actions'
import { formatTransactionDate } from '@/components/transactions/transaction-utils'
import { isCoverageDate, shiftCoverageDate } from '@/lib/receipt-coverage'
import type { Student } from '@/lib/types/students'
import { formatCoachingFee } from '@/lib/utils'

type Adjustment = { receiptId: string; expectedDueDate: string; nextDueDate: string }

export default function CurrentMembership({ student, canAdjustDueDate, onIssue }: {
  student: Student
  canAdjustDueDate: boolean
  onIssue: () => void
}) {
  const router = useRouter()
  const dueDateId = useId()
  const [adjustment, setAdjustment] = useState<Adjustment | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const minDueDate = shiftCoverageDate(student.membershipStartDate, 1)
  const stale = adjustment && (adjustment.receiptId !== student.membershipReceiptId || adjustment.expectedDueDate !== student.nextDueDate)
  const canSave = adjustment && !stale && minDueDate && isCoverageDate(adjustment.nextDueDate)
    && adjustment.nextDueDate >= minDueDate && adjustment.nextDueDate !== adjustment.expectedDueDate

  const toggleAdjustment = () => {
    if (isSaving) return
    setError('')
    setAdjustment(adjustment || !student.membershipReceiptId ? null : {
      receiptId: student.membershipReceiptId,
      expectedDueDate: student.nextDueDate,
      nextDueDate: student.nextDueDate,
    })
  }

  const saveAdjustment = async () => {
    if (!adjustment || !canSave || isSaving) return
    setIsSaving(true)
    setError('')
    try {
      const result = await adjustDueDate({ studentId: student.id, ...adjustment })
      if (result.error) {
        setError(result.error)
        if (result.stale) router.refresh()
        return
      }
      setAdjustment(null)
      router.refresh()
    } catch {
      setError('Could not adjust due date. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="mt-4 bg-so-surface border border-so-border rounded-lg p-4 space-y-3" aria-label="Current Membership">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-so-text">Current Membership</h3>
        {student.status !== 'inactive' && student.status !== 'dropout' && (
          <button type="button" onClick={onIssue} className="bg-so-accent text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm">Issue Fee Receipt</button>
        )}
      </div>
      {student.membershipReceiptId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-so-text">
          <div className="space-y-1">
            <p>Coverage starts {formatTransactionDate(student.membershipStartDate)}. Next due {formatTransactionDate(student.nextDueDate)}.</p>
            <p>Outstanding balance {formatCoachingFee(student.pendingAmount)}</p>
          </div>
          {canAdjustDueDate && !adjustment && <button type="button"
            onClick={toggleAdjustment} className="px-4 py-2 border border-so-border text-so-muted rounded-lg text-sm font-medium hover:border-so-accent hover:text-so-text transition-colors">
            Adjust Due Date
          </button>}
        </div>
      ) : (
        <div className="text-sm text-so-muted">
          <p>No active coverage receipt. Coverage begins when a fee receipt is issued.</p>
          {student.pendingAmount > 0 && <p>Historical outstanding balance {formatCoachingFee(student.pendingAmount)}</p>}
        </div>
      )}
      {canAdjustDueDate && adjustment && (
        <div className="space-y-3">
          <div>
            <label htmlFor={dueDateId} className="text-xs font-medium text-so-muted mb-1.5 block">New Due Date</label>
            <input id={dueDateId} type="date" value={adjustment.nextDueDate} min={minDueDate} disabled={isSaving || Boolean(stale)}
              onChange={e => { setAdjustment({ ...adjustment, nextDueDate: e.target.value }); setError('') }}
              className="bg-so-surface text-sm text-so-text px-3 py-2.5 border border-so-border rounded-lg focus:outline-none focus:ring-1 focus:ring-so-accent focus:border-so-accent transition-colors" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={isSaving || !canSave} onClick={saveAdjustment}
              className="bg-so-accent text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50">
              {isSaving ? 'Saving...' : 'Save Adjustment'}
            </button>
            <button type="button" disabled={isSaving} onClick={toggleAdjustment}
              className="px-4 py-2 border border-so-border text-so-muted rounded-lg text-sm font-medium hover:border-so-accent hover:text-so-text">Cancel</button>
          </div>
          {(error || stale) && <p role="alert" className="text-sm text-so-red">
            {error || 'The current receipt or due date changed. Cancel and reopen the adjustment.'}
          </p>}
        </div>
      )}
    </section>
  )
}
