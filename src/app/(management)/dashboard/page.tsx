import { getTodayIST } from '@/lib/utils'
import { readDashboardPeriods } from '@/lib/dashboard/period'
import { getDashboard } from '@/lib/queries/dashboard'
import DashboardView from './_components/DashboardView'
export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const today = getTodayIST()
  const { day, period } = readDashboardPeriods(params, today)
  const data = await getDashboard(day, period, today)
  return <DashboardView data={data} day={day} period={period} today={today} />
}
