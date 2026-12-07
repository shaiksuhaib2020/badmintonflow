import { Package, Zap } from 'lucide-react'
import Card from '@/components/ui/Card'
import type { Operations } from '@/lib/dashboard/operations'
import type { DashboardPeriod } from '@/lib/types/dashboard'
import { formatReportPaise } from '@/lib/reports/period'
import { DetailLink, PaymentBadge, countLabel, shortDate } from './DashboardDetails'
import { accountsHref } from './dashboard-links'

export default function PeriodSales({ sales, period }: { sales: Operations['sales']; period: DashboardPeriod }) {
  const { inventory, quick } = sales.streams
  return <Card title="Pro-Shop & Ancillary Sales" note={formatReportPaise(sales.amount)}>
    <dl className="grid grid-cols-2 gap-3">
      {[
        { label: 'Inventory sales', amount: inventory.amount, count: countLabel(inventory.quantity, 'item') + ' sold' },
        { label: 'Quick sales', amount: quick.amount, count: countLabel(quick.count, 'sale') },
      ].map(stream => <div key={stream.label} className="min-w-0 rounded-lg bg-so-surface/50 p-3">
        <dt className="text-xs font-medium text-so-muted">{stream.label}</dt>
        <dd className="mt-1 font-semibold tabular-nums text-so-text">{formatReportPaise(stream.amount)}</dd>
        <dd className="text-xs text-so-muted">{stream.count}</dd>
      </div>)}
    </dl>
    {sales.count === 0 ? <p className="py-6 text-sm text-so-muted">No sales in this period.</p> :
      <ul aria-label="Recent sales" className="mt-2 divide-y divide-so-border-subtle">
        {sales.recent.map(row => {
          const inventorySale = row.sale_type === 'inventory'
          const Icon = inventorySale ? Package : Zap
          return <li key={row.id} className="flex items-start gap-3 py-3 text-sm">
            <Icon className={`mt-0.5 w-4 h-4 shrink-0 ${inventorySale ? 'text-so-accent' : 'text-so-yellow'}`} strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium text-so-text">{row.item_name}</p>
              <p className="text-xs text-so-muted">{inventorySale
                ? `${row.category} · ×${row.quantity ?? 0} · ${formatReportPaise(row.unit_price)} each` : 'Quick sale'}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-so-muted">
                <time dateTime={row.date}>{shortDate(row.date)}</time>
                <PaymentBadge method={row.payment_method} />
              </div>
            </div>
            <p className="shrink-0 font-semibold tabular-nums text-so-text">{formatReportPaise(row.amount)}</p>
          </li>
        })}
      </ul>}
    <div className="mt-4 border-t border-so-border pt-4">
      <DetailLink href={accountsHref(period, 'income')}>{sales.count ? `View all ${countLabel(sales.count, 'sale')} in Accounts` : 'Open sales in Accounts'}</DetailLink>
    </div>
  </Card>
}
