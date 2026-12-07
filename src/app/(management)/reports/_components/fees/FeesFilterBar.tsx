import type { FeesMode, FeesPeriod, FeesReport } from '@/lib/reports/fees'

import ReportBatchSelect from '../ReportBatchSelect'
import ReportPeriodBar from '../ReportPeriodBar'

export type FeesControls = {
  period: FeesPeriod
  batchId: string
  onBatchChange: (batchId: string) => void
  onNavigate: (mode: FeesMode, date: string) => void
}

export default function FeesFilterBar({ period, batchId, batches, onBatchChange, onNavigate, pending, loadingLabel }: FeesControls & {
  batches: FeesReport['batches']; pending: boolean; loadingLabel?: string
}) {
  return <ReportPeriodBar period={period} onNavigate={onNavigate} pending={pending} loadingLabel={loadingLabel}
    filtersLabel="Fees filters" periodLabel="Fee report period">
    <ReportBatchSelect value={batchId} batches={batches} disabled={pending} onChange={onBatchChange} />
  </ReportPeriodBar>
}
