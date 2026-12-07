import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Card from '@/components/ui/Card'
import { formatFeePaise } from '@/lib/reports/fees'
import type { FeesLivePeriod, FeesLiveSelection } from '@/lib/reports/fees'
import { PartialDuesBreakdown } from './FeesCharts'
import FeesLivePeriodSelect from './FeesLivePeriodSelect'

const countLabel = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export default function PartialDuesCard({ outstanding, onPeriodChange }: {
  outstanding: FeesLiveSelection['outstanding']
  onPeriodChange: (period: FeesLivePeriod) => void
}) {
  return <Card title="Partial Dues" headerAction={<FeesLivePeriodSelect label="Partial dues period"
    value={outstanding.filterKey} onChange={onPeriodChange} />}>
    <p className="mb-3 text-xs text-so-muted">Unpaid balances on receipts issued in this period</p>
    <p className="text-2xl font-bold tabular-nums text-so-text">{formatFeePaise(outstanding.totalPaise)}</p>
    <p className="mb-4 mt-1 text-sm text-so-muted">
      {countLabel(outstanding.receiptCount, 'receipt')} · {countLabel(outstanding.studentCount, 'student')}
    </p>
    <PartialDuesBreakdown outstanding={outstanding} />
    <div className="mt-4 border-t border-so-border pt-4">
      <Link href="/transactions?tab=partial" prefetch={false} className="inline-flex items-center gap-2 text-sm font-medium text-so-accent hover:underline">
        Open Partially Paid receipts<ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </div>
  </Card>
}
