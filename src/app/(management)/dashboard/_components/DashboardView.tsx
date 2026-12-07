import type { DashboardData } from '@/lib/queries/dashboard'
import type { DashboardOverviewPeriod } from '@/lib/dashboard/period'
import type { Period } from '@/lib/period'
import DashboardSections from './DashboardSections'
import DashboardStats from './DashboardStats'
import DailyReport from './DailyReport'
import RecentCollections from './RecentCollections'
import PeriodSales from './PeriodSales'
import PeriodExpenses from './PeriodExpenses'
import AttendanceInsights from './AttendanceInsights'
import FeeAlertsCard from './FeeAlertsCard'
import LowStockCard from './LowStockCard'

export default function DashboardView({ data, day, period, today }: {
  data: DashboardData; day: Period<'day'>; period: DashboardOverviewPeriod; today: string
}) {
  const { daily, dailyBatches, overview, live, permissions } = data
  const { feesVisible, accountsVisible, attendanceVisible } = permissions
  return <div className="max-w-7xl mx-auto space-y-6 pb-12">
    <header>
      <h1 className="text-2xl font-bold text-so-text">Dashboard</h1>
    </header>
    <DashboardSections day={day} period={period} today={today}
      daily={<DailyReport daily={daily} dailyBatches={dailyBatches} permissions={permissions} day={day} />}
      overview={<>
        <DashboardStats overview={overview} permissions={permissions} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {feesVisible && <RecentCollections fees={overview.fees} period={period} />}
          {accountsVisible && <PeriodSales sales={overview.sales} period={period} />}
          {accountsVisible && <PeriodExpenses expenses={overview.expenses} period={period} />}
          {attendanceVisible && <AttendanceInsights attendance={overview.attendance} period={period} />}
        </div>
      </>} />
    {(feesVisible || accountsVisible) && <section aria-labelledby="dashboard-live-title" className="space-y-4">
      <h2 id="dashboard-live-title" className="text-sm font-semibold text-so-text">Needs Attention · As of Today</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {feesVisible && <FeeAlertsCard followUps={live.followUps} totalOutstanding={live.totalOutstanding} outstandingStudents={live.outstandingStudents} />}
        {accountsVisible && <LowStockCard lowStock={live.lowStock} />}
      </div>
    </section>}
  </div>
}
