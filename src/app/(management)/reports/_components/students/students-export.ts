import { formatReportRefreshTime, formatReportShare } from '@/lib/reports/period'
import { SOURCE_LABELS, studentReportDate } from '@/lib/reports/students'
import type { SourceKey, StudentReportDropouts, StudentReportEvents, StudentReportSnapshot } from '@/lib/reports/students'
import type { ReportExportPayload } from '../../export'

export function buildStudentsExport(events: StudentReportEvents, dropouts: StudentReportDropouts, snapshot: StudentReportSnapshot, refreshedAt: string): ReportExportPayload {
  const joined = events.months.reduce((sum, row) => sum + row.joined, 0)
  const dropped = events.months.reduce((sum, row) => sum + row.dropped, 0)
  return {
    title: 'Students Report',
    dateRange: `Enrollment activity from ${studentReportDate(events.period.start)} to ${studentReportDate(events.period.through)}`,
    dataRefreshed: formatReportRefreshTime(refreshedAt),
    metrics: [
      ['Original enrollments in range', joined],
      ['Recorded dropouts in range', dropped],
      ['Active students as of ' + studentReportDate(snapshot.today), snapshot.activeCount],
    ],
    sections: [
      { title: 'Net Growth', columns: ['Month', 'Joined', 'Recorded dropouts', 'Net'],
        rows: events.months.map(row => [row.label, row.joined, row.dropped, row.net]) },
      { title: 'Enrollment Sources', note: 'Source on file for original enrollments.', columns: ['Source', 'Students', 'Share'],
        rows: (Object.keys(SOURCE_LABELS) as SourceKey[]).map(key => [SOURCE_LABELS[key], events.sources[key], formatReportShare(events.sources[key], joined)]) },
      { title: 'Student Age Distribution', note: `Active students as of ${studentReportDate(snapshot.today)}.`, columns: ['Age band', 'Students'],
        rows: [...snapshot.ages.map(row => [row.label, row.count]), ['Aged 19 or older', snapshot.over18Count], ['Missing valid birth date', snapshot.missingBirthDate]] },
      { title: 'Recent Dropouts', note: `Recorded dropout dates from ${studentReportDate(dropouts.period.start)} to ${studentReportDate(dropouts.period.through)}. Re-enrollment clears the recorded date.`, columns: ['Student', 'Phone Number', 'Dropout Date', 'Reason'],
        rows: dropouts.rows.map(row => [row.name, row.phone ?? 'Not recorded', studentReportDate(row.date), row.reason ?? 'Not recorded']) },
    ],
  }
}
