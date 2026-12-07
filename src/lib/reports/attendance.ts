import { eachDayOfInterval, format, parseISO } from 'date-fns'
import type { AttendanceRecord } from '@/lib/types/attendance'
import { formatReportShare, getReportBuckets } from './period'
import type { ReportPeriod, ReportRange } from './period'

export const ALL_ATTENDANCE_BATCHES = 'all'
export const ATTENDANCE_THRESHOLD = 60
export const MIN_ATTENDANCE_SESSIONS = 3
export const ATTENDANCE_TITLES = ['Batch-wise Attendance', 'Present vs. Absent', 'Student Attendance Matrix'] as const

export type AttendanceBatch = { id: string; label: string }
export type AttendanceBatchFilters = { batchChart: string; trendChart: string; matrix: string }
export type AttendanceStudent = {
  id: string; name: string; phone: string; batchId: string | null
  joined: string; left: string | null; status: string
}
export type AttendanceWindow = {
  range: ReportRange; today: string; refreshedAt: string
  batches: AttendanceBatch[]; students: AttendanceStudent[]; records: AttendanceRecord[]
}
export type AttendanceCounts = { present: number; absent: number }
type SessionCounts = AttendanceCounts & { sessions: number }
export type AttendanceMatrixRow = {
  id: string; name: string; phone: string; batch: string
  counts: AttendanceCounts; days: Record<string, AttendanceCounts>
}

export const markCount = (counts: AttendanceCounts) => counts.present + counts.absent
export const attendanceRate = (counts: AttendanceCounts) => markCount(counts) ? formatReportShare(counts.present, markCount(counts)) : '—'
const emptyCounts = (): AttendanceCounts => ({ present: 0, absent: 0 })
const emptySessionCounts = (): SessionCounts => ({ ...emptyCounts(), sessions: 0 })

export function canReadAttendanceReport(role: string) {
  return role === 'owner' || role === 'manager' || role === 'coach'
}

export function buildAttendanceReport(data: AttendanceWindow, period: ReportPeriod, batchId: string) {
  const allBatches = batchId === ALL_ATTENDANCE_BATCHES
  const batchNames = new Map(data.batches.map(batch => [batch.id, batch.label]))
  const students = new Map(data.students.map(student => [student.id, student]))
  const rows = new Map<string, AttendanceMatrixRow>()
  const addRow = (id: string) => {
    const student = students.get(id)
    const row: AttendanceMatrixRow = {
      id, name: student?.name ?? 'Unknown student', phone: student?.phone ?? '',
      batch: student?.batchId ? batchNames.get(student.batchId) ?? 'Batch unavailable' : 'Unassigned',
      counts: emptyCounts(), days: {},
    }
    rows.set(id, row)
    return row
  }
  for (const student of data.students) {
    const enrolled = student.status !== 'inactive' && student.status !== 'dropout'
    const enrolledDuringPeriod = enrolled || (student.status === 'dropout' && student.left !== null && student.left >= period.start)
    if (student.joined <= period.through && enrolledDuringPeriod && (allBatches || student.batchId === batchId)) addRow(student.id)
  }

  const buckets = getReportBuckets(period).map(bucket => ({
    ...bucket,
    rangeLabel: period.mode === 'week' ? format(parseISO(bucket.start), 'd MMM') : `${bucket.rangeLabel} ${format(parseISO(bucket.start), 'MMM')}`,
    counts: emptySessionCounts(),
    batches: {} as Record<string, SessionCounts>,
  }))
  const totals = emptySessionCounts()
  const records: AttendanceRecord[] = []
  const batchIds = new Set<string>()
  for (const record of data.records) {
    if (record.date < period.start || record.date > period.through || (!allBatches && record.batchId !== batchId)) continue
    const bucket = buckets.find(item => item.start <= record.date && item.end >= record.date)
    if (!bucket) continue
    const marks = Object.entries(record.records).filter(([, status]) => status === 'present' || status === 'absent')
    if (!marks.length) continue
    records.push(record)
    batchIds.add(record.batchId)
    const batch = bucket.batches[record.batchId] ??= emptySessionCounts()
    batch.sessions++
    bucket.counts.sessions++
    totals.sessions++
    for (const [studentId, status] of marks) {
      const row = rows.get(studentId) ?? addRow(studentId)
      const day = row.days[record.date] ??= emptyCounts()
      day[status]++
      row.counts[status]++
      batch[status]++
      bucket.counts[status]++
      totals[status]++
    }
  }

  const days = eachDayOfInterval({ start: parseISO(period.start), end: parseISO(period.end) }).map(date => ({
    date: format(date, 'yyyy-MM-dd'),
    label: format(date, period.mode === 'week' ? 'EEE' : 'd EEE'),
    fullLabel: format(date, 'EEEE, d MMMM yyyy'),
  }))
  const batches = data.batches.filter(batch => batchIds.has(batch.id))
  for (const id of batchIds) if (!batchNames.has(id)) batches.push({ id, label: 'Batch unavailable' })

  return {
    batch: allBatches ? 'All Batches' : batchNames.get(batchId) ?? 'Batch unavailable', batches, buckets, days, totals, records,
    rows: [...rows.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
  }
}

export type AttendanceReport = ReturnType<typeof buildAttendanceReport>

export function selectAttendanceReports(data: AttendanceWindow, period: ReportPeriod, filters: AttendanceBatchFilters) {
  const reports = new Map<string, AttendanceReport>()
  const select = (batchId: string) => {
    const cached = reports.get(batchId)
    if (cached) return cached
    const report = buildAttendanceReport(data, period, batchId)
    reports.set(batchId, report)
    return report
  }
  return {
    batchChart: select(filters.batchChart),
    trendChart: select(filters.trendChart),
    matrix: select(filters.matrix),
  }
}
