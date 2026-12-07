import Card from '@/components/ui/Card'
import type { Operations } from '@/lib/dashboard/operations'
import type { DashboardOverviewPeriod } from '@/lib/dashboard/period'
import { formatReportPaise } from '@/lib/reports/period'
import { ReportBarChart } from '../../reports/_components/ReportCharts'
import { DetailLink } from './DashboardDetails'
import { accountsHref } from './dashboard-links'

export default function PeriodExpenses({ expenses, period }: { expenses: Operations['expenses']; period: DashboardOverviewPeriod }) {
  return <Card title="Period Expenses" note={formatReportPaise(expenses.amount)}>
    <ReportBarChart chart={expenses.chart} stacked showStackTotals month={period.mode === 'month'}
      title="Expenses by category in rupees" empty="No expenses in this period." />
    <div className="mt-4 border-t border-so-border pt-4">
      <DetailLink href={accountsHref(period, 'expenses')}>{expenses.count ? `View all ${expenses.count} ${expenses.count === 1 ? 'entry' : 'entries'} in Accounts` : 'Open expenses in Accounts'}</DetailLink>
    </div>
  </Card>
}
