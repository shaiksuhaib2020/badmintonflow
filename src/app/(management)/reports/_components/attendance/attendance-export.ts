import { format, parseISO } from 'date-fns'
import { ALL_ATTENDANCE_BATCHES, attendanceRate, ATTENDANCE_TITLES, buildAttendanceReport, selectAttendanceReports } from '@/lib/reports/attendance'
import type { AttendanceBatchFilters, AttendanceWindow } from '@/lib/reports/attendance'
import { formatReportRefreshTime } from '@/lib/reports/period'
import type { ReportPeriod } from '@/lib/reports/period'
import type { ReportExportPayload } from '../../export'

export function buildAttendanceExport(period: ReportPeriod, window: AttendanceWindow, filters: AttendanceBatchFilters): ReportExportPayload {
  const display = (date: string) => format(parseISO(date), 'dd MMM yyyy')
  const through = period.through < period.end ? ` (marks through ${display(period.through)})` : ''
  const { batchChart, trendChart, matrix } = selectAttendanceReports(window, period, filters)
  const sameBatch = filters.batchChart === filters.trendChart && filters.batchChart === filters.matrix
  const summary = sameBatch ? batchChart : buildAttendanceReport(window, period, ALL_ATTENDANCE_BATCHES)
  const students = new Map(matrix.rows.map(row => [row.id, row.name]))
  const batches = new Map(window.batches.map(batch => [batch.id, batch.label]))
  return {
    title: 'Attendance Report', batch: summary.batch,
    dateRange: `${display(period.start)} to ${display(period.end)} IST${through}`,
    dataRefreshed: formatReportRefreshTime(window.refreshedAt),
    metrics: [
      ['Present marks', summary.totals.present],
      ['Absent marks', summary.totals.absent],
      ['Attendance rate', attendanceRate(summary.totals)],
      ['Sessions held', summary.totals.sessions],
    ],
    sections: [
      {
        title: ATTENDANCE_TITLES[0],
        note: sameBatch ? undefined : batchChart.batch,
        columns: ['Period', 'Dates', 'Batch', 'Present', 'Absent', 'Rate'],
        rows: batchChart.buckets.flatMap(bucket => Object.entries(bucket.batches).map(([id, counts]) =>
          [bucket.label, bucket.rangeLabel, batches.get(id) ?? 'Batch unavailable', counts.present, counts.absent, attendanceRate(counts)])),
      },
      {
        title: ATTENDANCE_TITLES[1],
        note: sameBatch ? undefined : trendChart.batch,
        columns: ['Period', 'Dates', 'Sessions held', 'Present', 'Absent', 'Rate'],
        rows: trendChart.buckets.filter(bucket => !bucket.future).map(bucket =>
          [bucket.label, bucket.rangeLabel, bucket.counts.sessions, bucket.counts.present, bucket.counts.absent, attendanceRate(bucket.counts)]),
      },
      {
        title: ATTENDANCE_TITLES[2],
        note: sameBatch ? undefined : matrix.batch,
        columns: ['Student', 'Current batch', 'Present', 'Absent', 'Rate'],
        rows: matrix.rows.map(row => [row.name, row.batch, row.counts.present, row.counts.absent, attendanceRate(row.counts)]),
      },
      {
        title: 'Attendance Records',
        note: sameBatch ? undefined : matrix.batch,
        columns: ['Date', 'Student', 'Session batch', 'Status'],
        rows: matrix.records.flatMap(record => Object.entries(record.records).filter(([, mark]) => mark === 'present' || mark === 'absent')
          .map(([id, mark]) => [record.date, students.get(id) ?? 'Unknown student', batches.get(record.batchId) ?? 'Batch unavailable', mark])),
      },
    ],
  }
}
