import Link from 'next/link'
import { ArrowUpRight, Banknote, ShoppingBag, TrendingDown, UsersRound, UserRoundPlus } from 'lucide-react'
import { formatReportPaise, formatReportShare } from '@/lib/reports/period'
import type { DashboardData } from '@/lib/queries/dashboard'
import type { Period } from '@/lib/period'
import { accountsHref, collectionsHref } from './dashboard-links'
import { countLabel } from './DashboardDetails'

type Props = Pick<DashboardData, 'daily' | 'dailyBatches' | 'permissions'> & { day: Period<'day'> }

export default function DailyReport({ daily, dailyBatches, permissions, day }: Props) {
  const { feesVisible, accountsVisible, attendanceVisible } = permissions
  const { fees, sales, expenses, attendance, enquiries, joins } = daily
  const turnout = attendance.marked
    ? `${attendance.present}/${attendance.marked} · ${formatReportShare(attendance.present, attendance.marked)}` : '—'
  const tiles = [
    { title: 'Fees Paid', icon: Banknote, value: formatReportPaise(fees.amount), visible: feesVisible,
      note: fees.count ? countLabel(fees.count, 'receipt') : 'No collections', href: collectionsHref(day) },
    { title: 'Pro-Shop Sales', icon: ShoppingBag, value: formatReportPaise(sales.amount), visible: accountsVisible,
      note: sales.count ? countLabel(sales.count, 'sale') : 'No sales', href: accountsHref(day, 'income') },
    { title: 'Expenses', icon: TrendingDown, value: formatReportPaise(expenses.amount), visible: accountsVisible,
      note: expenses.count ? (expenses.count === 1 ? '1 entry' : `${expenses.count} entries`) : 'No expenses', href: accountsHref(day, 'expenses') },
    { title: 'Turnout', icon: UsersRound, value: turnout, visible: attendanceVisible,
      note: dailyBatches.length ? (dailyBatches.length === 1 ? '1 batch' : `${dailyBatches.length} batches`)
        : day.past ? 'No attendance recorded' : 'No batches scheduled',
      href: dailyBatches.length === 1 ? batchHref(dailyBatches[0].id, day.anchor) : dailyBatches.length ? '#daily-batches' : undefined },
  ]
  const tileClass = 'min-w-0 rounded-xl border border-so-border bg-so-surface/50 p-4 xl:p-3'

  return <>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {tiles.map(({ title, icon: Icon, value, note, href, visible }) => {
        const content = <>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-so-muted">
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{title}
            {visible && href && <ArrowUpRight className="ml-auto w-4 h-4 shrink-0 text-so-accent" strokeWidth={1.75} aria-hidden="true" />}
          </div>
          <p className="text-xl font-bold tabular-nums text-so-text">{visible ? value : '—'}</p>
          <p className="mt-1 text-xs text-so-muted">{visible ? note : 'Access restricted'}</p>
        </>
        return visible && href
          ? <Link key={title} href={href} prefetch={false} className={tileClass + ' hover:border-so-accent/50 transition-colors'}>{content}</Link>
          : <div key={title} className={tileClass}>{content}</div>
      })}
      <div className={tileClass}>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-so-muted">
          <UserRoundPlus className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />Enquiries &amp; Joins
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-semibold text-so-accent">
          <Link href={'/enquiries?date=' + day.anchor} prefetch={false} className="hover:underline">
            {enquiries === 1 ? '1 enquiry' : `${enquiries} enquiries`}
          </Link>
          <Link href={'/students?joined=' + day.anchor} prefetch={false} className="hover:underline">{countLabel(joins, 'join')}</Link>
        </div>
      </div>
    </div>
    {attendanceVisible && dailyBatches.length > 0 && <ul id="daily-batches" aria-label="Daily batch turnout"
      className="mt-4 flex flex-wrap gap-2 text-xs scroll-mt-6">
      {dailyBatches.map(batch => <li key={batch.id}>
        <Link href={batchHref(batch.id, day.anchor)} prefetch={false}
          className="inline-flex items-center gap-2 rounded-full border border-so-border px-3 py-1.5 hover:border-so-accent">
          <span className="font-semibold text-so-text">{batch.name}</span>
          <span className="text-so-muted">{batch.total ? `${batch.present}/${batch.total} present` : 'Unmarked'}</span>
          <ArrowUpRight className="w-4 h-4 shrink-0 text-so-accent" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </li>)}
    </ul>}
  </>
}

function batchHref(id: string, date: string) {
  return `/batches/${id}?tab=attendance&mode=marking&date=${date}`
}
