import type { AttendanceWindow } from '@/lib/reports/attendance'
import type { ReportMode, ReportPeriod } from '@/lib/reports/period'
import { readReportJson } from '../report-client'

function readAttendance(mode: ReportMode, date: string | null, view: 'window' | 'period', signal: AbortSignal) {
  const params = new URLSearchParams({ view, mode })
  if (date !== null) params.set('date', date)
  return readReportJson<{ window: AttendanceWindow; period: ReportPeriod }>('attendance', params, signal)
}

export async function fetchAttendanceWindow(mode: ReportMode, date: string | null, signal: AbortSignal) {
  const { window } = await readAttendance(mode, date, 'window', signal)
  return window
}

export function fetchAttendanceExport(period: ReportPeriod, signal: AbortSignal) {
  return readAttendance(period.mode, period.anchor, 'period', signal)
}
