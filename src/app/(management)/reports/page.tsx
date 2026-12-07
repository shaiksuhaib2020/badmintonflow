import ReportsView from './_components/ReportsView'
import { readFeesWindow } from '@/lib/queries/fees-report'
import { canReadFeesReport, getFeesPeriod } from '@/lib/reports/fees'
import type { FeesWindowResult } from '@/lib/reports/fees'
import { getServerSession } from '@/lib/supabase/auth-context'
import { getTodayIST } from '@/lib/utils'
import { canReadAccountsReport } from '@/lib/reports/accounts'
import { canReadAttendanceReport } from '@/lib/reports/attendance'
import { readAttendanceWindow } from '@/lib/queries/attendance-report'
import { getReportPeriod, getReportWindowRange } from '@/lib/reports/period'
import { canReadStudentsReport } from '@/lib/reports/students'

export default async function ReportsPage({ searchParams }: PageProps<'/reports'>) {
  const { tab, mode, date } = await searchParams
  const session = await getServerSession()
  const today = getTodayIST()
  const period = getFeesPeriod(mode, date, today)
  const data: Promise<FeesWindowResult> = canReadFeesReport(session.role)
    ? readFeesWindow(session, period, today).then(window => ({ window })).catch(error => {
      console.error('Could not read fees report', error)
      return { error: 'Could not load the fees report. Try again.' }
    })
    : Promise.resolve({ error: 'Fees reports are available to owners and managers.', unavailable: true })
  const attendanceAllowed = canReadAttendanceReport(session.role)
  const attendancePeriod = tab === 'attendance' && attendanceAllowed ? getReportPeriod(mode, date, today) : undefined
  const initialAttendance = attendancePeriod
    ? await readAttendanceWindow(session, getReportWindowRange(attendancePeriod, today), today, new AbortController().signal)
      .then(attendanceData => ({ period: attendancePeriod, data: attendanceData }))
      .catch(error => {
        console.error('Could not read attendance report', error)
        return { period: attendancePeriod, error: 'Could not load the attendance report. Try again.' }
      })
    : undefined
  return <ReportsView key={attendancePeriod ? attendancePeriod.mode + attendancePeriod.anchor : undefined}
    period={period} data={data} accountsAllowed={canReadAccountsReport(session.role)}
    attendanceAllowed={attendanceAllowed} studentsAllowed={canReadStudentsReport(session.role)} initialAttendance={initialAttendance} />
}
