import Card from '@/components/ui/Card'
import type { DashboardData } from '@/lib/queries/dashboard'
import { formatReportPaise, formatReportShare } from '@/lib/reports/period'

export default function DashboardStats({ overview, permissions }: Pick<DashboardData, 'overview' | 'permissions'>) {
  const { fees, sales, expenses, attendance } = overview
  const inflow = fees.amount + sales.amount
  const net = inflow - expenses.amount
  const canSeeCashflow = permissions.feesVisible && permissions.accountsVisible
  const rows = [
    { title: 'Total Inflow', value: formatReportPaise(inflow), available: canSeeCashflow, note: 'Coaching fees + sales' },
    { title: 'Total Expenses', value: formatReportPaise(expenses.amount), available: permissions.accountsVisible, note: 'Recorded outflows' },
    { title: 'Net Cashflow', value: (net > 0 ? '+' : '') + formatReportPaise(net), available: canSeeCashflow,
      note: 'Inflow minus expenses', color: net < 0 ? 'text-so-red' : net > 0 ? 'text-so-emerald' : undefined },
    { title: 'Attendance Rate', value: attendance.marked ? formatReportShare(attendance.present, attendance.marked) : '—',
      available: permissions.attendanceVisible,
      note: attendance.marked ? `${attendance.present}/${attendance.marked} marked present` : 'No attendance recorded' },
  ]

  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {rows.map(row => <Card key={row.title} title={row.title}>
      <div className={`text-2xl font-bold tabular-nums ${row.available && row.color ? row.color : 'text-so-text'}`}>{row.available ? row.value : '—'}</div>
      <p className="text-xs text-so-muted mt-2">{row.available ? row.note : 'Access restricted'}</p>
    </Card>)}
  </div>
}
