'use client'

import { format, parseISO } from 'date-fns'
import { ALL_BATCHES, formatFeesRefreshTime } from '@/lib/reports/fees'
import type { FeesLiveFilters, FeesLiveSelection, FeesReport, FeesSelection } from '@/lib/reports/fees'
import FeeCollectionCard from './FeeCollectionCard'
import FeesFilterBar from './FeesFilterBar'
import type { FeesControls } from './FeesFilterBar'
import { feesGridClass, FeesSkeleton, liveGridClass } from './FeesCharts'
import PartialDuesCard from './PartialDuesCard'
import PaymentModeCard from './PaymentModeCard'
import PendingRenewalsCard from './PendingRenewalsCard'

export default function FeesSegment({
  report, selection, liveSelection, onLiveFilterChange, onRetry, error, pending, loadingLabel, refreshedAt, ...controls
}: FeesControls & {
  report: FeesReport | null
  selection: FeesSelection | null
  liveSelection: FeesLiveSelection | null
  onLiveFilterChange: (filters: Partial<FeesLiveFilters>) => void
  error?: string
  pending: boolean
  loadingLabel?: string
  refreshedAt?: string
  onRetry?: () => void
}) {
  const stacked = selection?.batchId === ALL_BATCHES
  const month = controls.period.mode === 'month'
  return <div className="space-y-8">
    <div className="space-y-6">
      {(report || !error) && <div className="flex flex-wrap items-center justify-between gap-3">
        <FeesFilterBar {...controls} batchId={selection?.batchId ?? ALL_BATCHES} batches={report?.batches ?? []}
          pending={pending || !report} loadingLabel={loadingLabel} />
        {refreshedAt && <p className="text-xs text-so-muted">Data refreshed <time dateTime={refreshedAt}>{formatFeesRefreshTime(refreshedAt)}</time></p>}
      </div>}
      {error && <div className="bg-so-card border border-so-border rounded-xl shadow-sm p-5 flex items-center justify-between gap-4">
        <p role="alert" className="text-sm text-so-red">{error}</p>
        {onRetry && <button type="button" onClick={onRetry} className="flex items-center justify-center gap-2 bg-so-accent text-so-accent-text px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50">Try again</button>}
      </div>}
      {selection ? <div className={feesGridClass}>
        <FeeCollectionCard chart={selection.collection} stacked={stacked} month={month} />
        <PaymentModeCard slices={selection.modes} />
      </div> : !error && <FeesSkeleton />}
    </div>
    {liveSelection && <section aria-labelledby="fees-live-title" className="space-y-4 border-t border-so-border pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="fees-live-title" className="text-base font-semibold text-so-text">Pending Dues</h2>
        <span className="rounded-full bg-so-emerald-subtle px-2 py-1 text-xs font-medium text-so-emerald">
          As of <time dateTime={liveSelection.today}>{format(parseISO(liveSelection.today), 'd MMM yyyy')}</time>
        </span>
      </div>
      <div className={liveGridClass}>
        <PartialDuesCard outstanding={liveSelection.outstanding} onPeriodChange={duesPeriod => onLiveFilterChange({ duesPeriod })} />
        <PendingRenewalsCard pending={liveSelection.pending} batches={liveSelection.batchOptions}
          onPeriodChange={renewalPeriod => onLiveFilterChange({ renewalPeriod })}
          onBatchChange={renewalBatchId => onLiveFilterChange({ renewalBatchId })} />
      </div>
    </section>}
  </div>
}
