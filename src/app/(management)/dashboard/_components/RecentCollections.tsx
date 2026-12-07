import Link from 'next/link'
import Card from '@/components/ui/Card'
import type { Operations } from '@/lib/dashboard/operations'
import type { DashboardPeriod } from '@/lib/types/dashboard'
import { formatReportPaise } from '@/lib/reports/period'
import { DetailLink, PaymentBadge, countLabel, shortDate } from './DashboardDetails'
import { collectionsHref } from './dashboard-links'

export default function RecentCollections({ fees, period }: { fees: Operations['fees']; period: DashboardPeriod }) {
  const more = fees.count - fees.recent.length
  return <Card title="Recent Collections" note={formatReportPaise(fees.amount)}>
    {fees.count === 0 ? <p className="py-6 text-sm text-so-muted">No coaching fee receipts in this period.</p> : <>
      <ul className="divide-y divide-so-border-subtle">
        {fees.recent.map(row => <li key={row.id} className="flex items-start justify-between gap-3 py-3 text-sm">
          <div className="min-w-0">
            <Link href={'/students/' + row.studentId} prefetch={false} className="font-medium text-so-text hover:text-so-accent">{row.name}</Link>
            <p className="text-xs text-so-muted">{row.batch}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-so-muted">
              <time dateTime={row.date}>{shortDate(row.date)}</time>
              <PaymentBadge method={row.method} />
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold tabular-nums text-so-text">{formatReportPaise(row.amount)}</p>
            {row.type === 'partial' && <span className="mt-1 inline-flex items-center rounded bg-so-yellow-subtle px-2 py-0.5 text-xs font-medium text-so-yellow">
              Partial Payment{row.due > 0 ? ' · Due ' + formatReportPaise(row.due) : ''}
            </span>}
            {row.type === 'due_clearance' && <span className="mt-1 inline-flex items-center rounded bg-so-emerald-subtle px-2 py-0.5 text-xs font-medium text-so-emerald">
              Due Clearance
            </span>}
          </div>
        </li>)}
      </ul>
      <p className="mt-2 text-xs text-so-muted">Batch and outstanding balance reflect the current records.</p>
    </>}
    <div className="mt-4 border-t border-so-border pt-4">
      <DetailLink href={collectionsHref(period)}>{more ? `View ${countLabel(more, 'more receipt')} in Transactions` : 'Open fee transactions'}</DetailLink>
    </div>
  </Card>
}
