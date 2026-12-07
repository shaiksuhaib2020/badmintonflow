import { CheckCircle2 } from 'lucide-react'
import type { LiveDashboard } from '@/lib/dashboard/metrics'
import Card from '@/components/ui/Card'
import { DetailLink, countLabel } from './DashboardDetails'

const PREVIEW_LIMIT = 5
const UNITS = new Map([
  ['piece', ['pc', 'pcs']], ['tube', ['tube', 'tubes']], ['pair', ['pair', 'pairs']],
  ['roll', ['roll', 'rolls']], ['box', ['box', 'boxes']], ['set', ['set', 'sets']],
])

function remainingLabel(quantity: number, unit: string, critical: boolean) {
  if (quantity <= 0) return 'Out of stock'
  const name = unit.trim() || 'piece'
  const key = /^(?:each|pc|pcs|pieces)$/i.test(name) ? 'piece' : name.toLowerCase()
  const label = UNITS.get(key)?.[quantity === 1 ? 0 : 1] ?? name
  return critical ? `Only ${quantity} ${label}` : `${quantity} ${label} left`
}

export default function LowStockCard({ lowStock }: Pick<LiveDashboard, 'lowStock'>) {
  const critical = lowStock.filter(item => item.critical).length
  const low = lowStock.length - critical
  const extra = lowStock.length - PREVIEW_LIMIT

  return <Card title="Low Stock Alerts" note={lowStock.length ? countLabel(lowStock.length, 'item') + ' running out' : undefined}>
    {lowStock.length === 0 ? <p className="flex items-center gap-2 py-6 text-sm text-so-muted">
      <CheckCircle2 className="w-5 h-5 shrink-0 text-so-emerald" strokeWidth={1.75} aria-hidden="true" />
      All equipment and retail items are well-stocked.
    </p> : <>
      <div className="mb-2 flex flex-wrap gap-2">
        <span className="inline-flex items-center rounded-full bg-so-red-subtle px-2.5 py-1 text-xs font-semibold text-so-red">{critical} Critical</span>
        <span className="inline-flex items-center rounded-full bg-so-yellow-subtle px-2.5 py-1 text-xs font-semibold text-so-yellow">{low} Low</span>
      </div>
      <ul className="divide-y divide-so-border-subtle">
        {lowStock.slice(0, PREVIEW_LIMIT).map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-so-text">{item.name}</p>
            <span className="mt-1 inline-flex rounded-md border border-so-border bg-so-surface px-2 py-0.5 text-xs font-medium text-so-muted">
              {item.category.trim() || 'Uncategorized'}
            </span>
          </div>
          <div className="text-right">
            <p className={`text-sm font-semibold tabular-nums ${item.quantity <= 0 ? 'text-so-red' : 'text-so-text'}`}>
              {remainingLabel(item.quantity, item.unit, item.critical)}
            </p>
            {item.quantity > 0 && <span className={`text-xs font-medium ${item.critical ? 'text-so-red' : 'text-so-yellow'}`}>{item.critical ? 'Critical' : 'Low'}</span>}
          </div>
        </li>)}
      </ul>
    </>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-so-border pt-4">
      <DetailLink href="/inventory">Manage Inventory &amp; Restock</DetailLink>
      {extra > 0 && <span className="text-xs text-so-muted">{countLabel(extra, 'more item')}</span>}
    </div>
  </Card>
}
