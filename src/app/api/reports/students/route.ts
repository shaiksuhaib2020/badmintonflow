import { getPeriod } from '@/lib/period'
import { readStudentReportDropouts, readStudentReportEvents, readStudentReportSnapshot } from '@/lib/queries/students-report'
import { canReadStudentsReport, getStudentReportPeriod } from '@/lib/reports/students'
import { readServerSession } from '@/lib/supabase/auth-context'
import { getTodayIST } from '@/lib/utils'

const headers = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { headers, status })
const reportJson = (data: unknown) => json({ data, refreshedAt: new Date().toISOString() })

export async function GET(request: Request) {
  const session = await readServerSession()
  if (!session) return json({ error: 'Your session has ended. Sign in to see the students report.' }, 401)
  if (!canReadStudentsReport(session.role)) return json({ error: 'Students reports are available to owners and managers.' }, 403)

  const params = new URL(request.url).searchParams
  const today = getTodayIST()
  const view = params.get('view')
  const date = params.get('date')

  try {
    if (view === 'snapshot') return reportJson(await readStudentReportSnapshot(session, today, request.signal))
    if (view === 'dropouts') {
      const period = getPeriod('month', date ?? undefined, today)
      if (date !== null && date !== period.start) return json({ error: 'Choose a valid dropout month.' }, 400)
      return reportJson(await readStudentReportDropouts(session, period, request.signal))
    }
    const months = params.get('months')
    if (view !== 'events' || (months !== '3' && months !== '6')) {
      return json({ error: 'Choose a valid three- or six-month period.' }, 400)
    }
    const period = getStudentReportPeriod(months === '3' ? 3 : 6, date, today)
    if (date !== null && date !== period.anchor) return json({ error: 'Choose a valid three- or six-month period.' }, 400)
    return reportJson(await readStudentReportEvents(session, period, request.signal))
  } catch (error) {
    if (!request.signal.aborted) console.error('Could not read students report', error)
    return json({ error: 'Could not load the students report. Try again.' }, 503)
  }
}
