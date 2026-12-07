import 'server-only'
import { addDays, format, parseISO } from 'date-fns'
import { getServerSession } from '@/lib/supabase/auth-context'
import type { Period } from '@/lib/period'
import type { DashboardInput, DashboardPeriod } from '@/lib/types/dashboard'
import { buildLiveDashboard, DASHBOARD_LOW_STOCK_MAX } from '@/lib/dashboard/metrics'
import { dailyBatchTurnout, summarizeOperations } from '@/lib/dashboard/operations'
import { canReadAccountsReport } from '@/lib/reports/accounts'
import { canReadAttendanceReport } from '@/lib/reports/attendance'
import { readAllPages as collect } from './read-all-pages'

export async function getDashboard(day: Period<'day'>, period: DashboardPeriod, today: string) {
  const { supabase, academyId, role } = await getServerSession()
  const accountsVisible = canReadAccountsReport(role)
  const attendanceVisible = canReadAttendanceReport(role)
  const feesVisible = accountsVisible || role === 'receptionist'
  const ranges = day.anchor >= period.start && day.anchor <= period.through ? [period] : [period, day]
  const readRanges = async <Row>(read: (range: DashboardPeriod) => Promise<Row[]>) =>
    (await Promise.all(ranges.map(read))).flat()
  const [students, receipts, batches, attendance, enquiries, inventory, expenses, sales] = await Promise.all([
    collect((from, to) => supabase.from('students').select('id,name,phone,status,batch_id,joining_date,fees').eq('academy_id', academyId).order('id').range(from, to)),
    feesVisible ? collect((from, to) => supabase.from('student_payments').select('id,student_id,created_at,date,amount,remaining_amount,payment_type,start_date,next_due_date,payment_method,status').eq('academy_id', academyId).neq('status', 'deleted').lte('date', today).order('id').range(from, to)) : [],
    collect((from, to) => supabase.from('batches').select('id,name,days,branch_id,is_active').eq('academy_id', academyId).order('id').range(from, to)),
    attendanceVisible ? readRanges(range => collect((from, to) => supabase.from('attendance_records')
      .select('id,batch_id,date,records').eq('academy_id', academyId).gte('date', range.start).lte('date', range.through)
      .order('id').range(from, to))) : [],
    collect((from, to) => supabase.from('enquiries').select('created_at,id').eq('academy_id', academyId)
      .gte('created_at', day.start + 'T00:00:00+05:30').lt('created_at', format(addDays(parseISO(day.start), 1), 'yyyy-MM-dd') + 'T00:00:00+05:30')
      .order('id').range(from, to)),
    accountsVisible ? collect((from, to) => supabase.from('inventory_items').select('id,name,category,unit,quantity').eq('academy_id', academyId).lte('quantity', DASHBOARD_LOW_STOCK_MAX).order('id').range(from, to)) : [],
    accountsVisible ? readRanges(range => collect((from, to) => supabase.from('account_entries')
      .select('date,category,amount').eq('academy_id', academyId).eq('entry_type', 'expense')
      .gte('date', range.start).lte('date', range.through).order('id').range(from, to))) : [],
    accountsVisible ? readRanges(range => collect((from, to) => supabase.from('sales')
      .select('id,date,created_at,item_name,category,amount,quantity,unit_price,payment_method,sale_type').eq('academy_id', academyId)
      .gte('date', range.start).lte('date', range.through).order('id').range(from, to))) : [],
  ])
  const input: DashboardInput = {
    students: students.map(s => ({ id: s.id, name: s.name, phone: String(s.phone ?? ''), status: s.status,
      currentBatchId: s.batch_id ?? undefined, startDate: s.joining_date, feesPaise: s.fees })),
    receipts: receipts.map(r => ({ id: r.id, studentId: r.student_id, createdAt: r.created_at, date: r.date,
      paidPaise: r.amount, remainingPaise: r.remaining_amount, paymentType: r.payment_type,
      coveredFrom: r.start_date ?? undefined, coveredUntil: r.next_due_date ?? undefined, paymentMethod: r.payment_method, status: r.status })),
    batches: batches.map(b => ({ id: b.id, name: b.name, days: b.days ?? [], branchId: b.branch_id ?? '' })),
    attendance: attendance.map(a => ({ id: a.id, batchId: a.batch_id, date: a.date, records: (a.records ?? {}) as Record<string, 'present' | 'absent'> })),
    enquiries: enquiries.map(e => ({ createdAt: new Date(e.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) })), inventory,
  }
  const completed = { ...input, expenses, sales }
  const daily = summarizeOperations(completed, day)
  const activeBatchIds = new Set(batches.filter(batch => batch.is_active).map(batch => batch.id))
  const dailyBatches = dailyBatchTurnout(input.batches.map(batch => ({ ...batch, active: activeBatchIds.has(batch.id) })), daily.attendance, day, today)
  const overview = summarizeOperations(completed, period)
  const live = buildLiveDashboard(input, today)
  return { daily, dailyBatches, overview, live, permissions: { feesVisible, accountsVisible, attendanceVisible } }
}

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>
