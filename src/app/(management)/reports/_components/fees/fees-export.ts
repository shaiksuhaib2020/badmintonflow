import { format, parseISO } from 'date-fns'
import { FEES_LIVE_PERIODS, FEES_NOTES, formatFeePaise, formatFeesRefreshTime } from '@/lib/reports/fees'
import type { FeesLivePeriod, FeesLiveSelection, FeesPeriod, FeesSelection } from '@/lib/reports/fees'
import type { ExportSection, ReportExportPayload } from '../../export'

function barSection(title: string, note: string, chart: FeesSelection['collection']): ExportSection {
  return {
    title,
    note,
    columns: ['Bucket', 'From', 'To', 'Batch', 'Amount (INR)'],
    rows: chart.buckets.filter(bucket => !bucket.future).flatMap(bucket => chart.series.map(batch =>
      [bucket.label, bucket.start, bucket.end, batch.label, (bucket.amounts[batch.id] ?? 0) / 100])),
  }
}

export function buildFeesExport(period: FeesPeriod, selection: FeesSelection, live: FeesLiveSelection, refreshedAt: string): ReportExportPayload {
  const shownDate = (date: string) => format(parseISO(date), 'dd MMM yyyy')
  const livePeriodLabel = (key: FeesLivePeriod) => FEES_LIVE_PERIODS.find(option => option.key === key)?.label ?? key
  const through = period.through < period.end ? ` (activity through ${shownDate(period.through)})` : ''
  const duesLabel = livePeriodLabel(live.outstanding.filterKey)
  const pendingFilterLabel = livePeriodLabel(live.pending.filterKey)
  const pendingNotes = [
    FEES_NOTES.pending,
    `${live.pending.period.label} · ${live.pending.batchLabel}.`,
    live.pending.earlierOverdue.studentCount > 0 && `${live.pending.earlierOverdue.studentCount} students overdue before ${shownDate(live.pending.period.start)} (${formatFeePaise(live.pending.earlierOverdue.feePaise)}).`,
    live.pending.olderOverdue.studentCount > 0 && `${live.pending.olderOverdue.studentCount} of those students were due before last month.`,
    live.pending.newWithoutReceiptCount > 0 && `${live.pending.newWithoutReceiptCount} new students awaiting a first receipt.`,
    live.pending.zeroFeeCount > 0 && `${live.pending.zeroFeeCount} students with ₹0 fee excluded from this period.`,
  ].filter(Boolean).join(' ')
  const renewalRows = live.pending.statuses.flatMap(status => status.batches.map(batch =>
    [status.label, batch.label, batch.studentCount, batch.feePaise / 100]))
  if (live.pending.later.studentCount > 0) {
    renewalRows.push(['Due in 14+ days', live.pending.batchLabel, live.pending.later.studentCount, live.pending.later.feePaise / 100])
  }

  return {
    title: 'Fees Report',
    dateRange: `${shownDate(period.start)} to ${shownDate(period.end)} IST${through}`,
    batch: selection.batchLabel,
    dataRefreshed: formatFeesRefreshTime(refreshedAt),
    metrics: [
      ['Fee Collection (Period)', formatFeePaise(selection.collection.total)],
      ['Period Dues Flow', `+${formatFeePaise(selection.duesFlow.created)} created · ${formatFeePaise(selection.duesFlow.recovered)} recovered`],
      [`Partial Dues (${duesLabel})`, `${formatFeePaise(live.outstanding.totalPaise)} · ${live.outstanding.receiptCount} receipts · ${live.outstanding.studentCount} students`],
      ['Pending Renewals (' + pendingFilterLabel + ')', `${formatFeePaise(live.pending.totalFeePaise)} (${live.pending.totalStudents} students)`],
    ],
    sections: [
      barSection('Fee Collection', FEES_NOTES.collection, selection.collection),
      {
        title: 'Payment Mode',
        note: FEES_NOTES.mode,
        columns: ['Payment mode', 'Amount (INR)'],
        rows: selection.modes.map(slice => [slice.label, slice.amount / 100]),
      },
      {
        title: `Partial Dues (${duesLabel})`,
        note: `${FEES_NOTES.outstanding} ${live.outstanding.period.label} · All Batches · As of ${shownDate(live.today)}.`,
        columns: ['Batch', 'Receipts', 'Students', 'Amount (INR)'],
        rows: live.outstanding.batches.map(batch => [batch.label, batch.receiptCount, batch.studentCount, batch.amount / 100]),
      },
      {
        title: `Pending Membership Renewals (${pendingFilterLabel})`,
        note: pendingNotes,
        columns: ['Urgency', 'Batch', 'Students', 'Projected Fee (INR)'],
        rows: renewalRows,
      },
    ],
  }
}
