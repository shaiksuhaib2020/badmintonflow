import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { ArrowRight } from 'lucide-react'
import Card from '@/components/ui/Card'
import { formatFeePaise } from '@/lib/reports/fees'
import type { FeesLivePeriod, FeesLiveSelection } from '@/lib/reports/fees'
import ReportBatchSelect from '../ReportBatchSelect'
import { PendingRenewalsBarChart } from './FeesCharts'
import FeesLivePeriodSelect from './FeesLivePeriodSelect'

const countLabel = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export default function PendingRenewalsCard({ pending, batches, onPeriodChange, onBatchChange }: {
  pending: FeesLiveSelection['pending']
  batches: FeesLiveSelection['batchOptions']
  onPeriodChange: (period: FeesLivePeriod) => void
  onBatchChange: (batchId: string) => void
}) {
  const notes = [
    pending.later.studentCount > 0 && `${countLabel(pending.later.studentCount, 'student')} due in 14+ days (${formatFeePaise(pending.later.feePaise)})`,
    pending.earlierOverdue.studentCount > 0 && `${countLabel(pending.earlierOverdue.studentCount, 'student')} overdue before ${format(parseISO(pending.period.start), 'd MMM yyyy')} (${formatFeePaise(pending.earlierOverdue.feePaise)})`,
    pending.olderOverdue.studentCount > 0 && pending.period.start !== pending.olderOverdueBefore
      && `${countLabel(pending.olderOverdue.studentCount, 'student')} due before last month, included in earlier overdue`,
    pending.newWithoutReceiptCount > 0 && `${countLabel(pending.newWithoutReceiptCount, 'new student')} awaiting a first receipt`,
    pending.zeroFeeCount > 0 && `${countLabel(pending.zeroFeeCount, 'student')} with ₹0 fee excluded from this period`,
  ].filter(note => typeof note === 'string')

  return <Card title="Pending Membership Renewals" headerAction={
    <div className="flex flex-wrap items-center gap-2">
      <FeesLivePeriodSelect label="Pending renewals period" value={pending.filterKey} onChange={onPeriodChange} />
      <ReportBatchSelect label="Pending renewals batch" batches={batches} value={pending.batchId} onChange={onBatchChange} disabled={false} />
    </div>
  }>
    <p className="mb-4 inline-flex flex-wrap gap-x-1 rounded-lg bg-so-accent-subtle px-3 py-2 text-sm text-so-text">
      <strong className="tabular-nums">{formatFeePaise(pending.totalFeePaise)}</strong> projected · {countLabel(pending.totalStudents, 'student')}
    </p>
    <PendingRenewalsBarChart pending={pending} />
    {notes.length > 0 && <ul className="mt-4 space-y-1 rounded-lg bg-so-surface px-3 py-2 text-xs text-so-muted">
      {notes.map(note => <li key={note}>{note}</li>)}
    </ul>}
    <div className="mt-4 border-t border-so-border pt-4">
      <Link href="/transactions?tab=pending" prefetch={false} className="inline-flex items-center gap-2 text-sm font-medium text-so-accent hover:underline">
        Open Pending in Fee Transactions<ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </div>
  </Card>
}
