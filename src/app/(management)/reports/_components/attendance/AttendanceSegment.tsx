'use client'

import { ATTENDANCE_TITLES } from '@/lib/reports/attendance'
import type { AttendanceBatch, AttendanceBatchFilters, selectAttendanceReports } from '@/lib/reports/attendance'
import { formatReportRefreshTime } from '@/lib/reports/period'
import type { ReportMode, ReportPeriod } from '@/lib/reports/period'
import ReportBatchSelect from '../ReportBatchSelect'
import { ReportChartSkeleton } from '../ReportCharts'
import ReportPeriodBar from '../ReportPeriodBar'
import AttendanceCharts from './AttendanceCharts'
import AttendanceMatrix from './AttendanceMatrix'

export default function AttendanceSegment({
  period, reports, batches, batchFilters, search, onSearch, onBatchChange, onNavigate, pending, loadingLabel,
  refreshedAt, error, onRetry,
}: {
  period: ReportPeriod; reports: ReturnType<typeof selectAttendanceReports> | null
  batches: AttendanceBatch[]; batchFilters: AttendanceBatchFilters
  search: string; onSearch: (search: string) => void; onBatchChange: (card: keyof AttendanceBatchFilters, batchId: string) => void
  onNavigate: (mode: ReportMode, date: string) => void; pending: boolean; loadingLabel?: string
  refreshedAt?: string; error?: string; onRetry?: () => void
}) {
  const batchSelect = (card: keyof AttendanceBatchFilters, title: string) =>
    <ReportBatchSelect label={`${title} batch`} value={batchFilters[card]} batches={batches} disabled={pending}
      onChange={id => onBatchChange(card, id)} />

  return <div className="space-y-6">
    {(reports || !error) && <div className="flex flex-wrap items-center justify-between gap-3">
      <ReportPeriodBar period={period} onNavigate={onNavigate} pending={pending || !reports} loadingLabel={loadingLabel}
        filtersLabel="Attendance filters" periodLabel="Attendance report period" />
      {refreshedAt && <p className="text-xs text-so-muted">Data refreshed <time dateTime={refreshedAt}>{formatReportRefreshTime(refreshedAt)}</time></p>}
    </div>}
    {error && <div className="flex items-center justify-between gap-4 rounded-xl border border-so-border bg-so-card p-5 shadow-sm">
      <p role="alert" className="text-sm text-so-red">{error}</p>
      {onRetry && <button type="button" onClick={onRetry}
        className="rounded-lg bg-so-accent px-4 py-2 text-sm font-semibold text-so-accent-text shadow-sm hover:opacity-90">Try again</button>}
    </div>}
    {reports ? <>
      <AttendanceCharts batchReport={reports.batchChart} trendReport={reports.trendChart}
        batchFilter={batchSelect('batchChart', ATTENDANCE_TITLES[0])} trendFilter={batchSelect('trendChart', ATTENDANCE_TITLES[1])} />
      <AttendanceMatrix rows={reports.matrix.rows} days={reports.matrix.days} search={search} onSearch={onSearch}
        batchFilter={batchSelect('matrix', ATTENDANCE_TITLES[2])} />
    </> : !error && <>
      <ReportChartSkeleton label="Loading attendance charts" titles={ATTENDANCE_TITLES.slice(0, 2)} />
      <div className="h-52 animate-pulse rounded-xl border border-so-border bg-so-card" aria-hidden="true" />
    </>}
  </div>
}
