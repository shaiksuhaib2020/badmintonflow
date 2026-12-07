import { getStudents } from '@/lib/queries/students'
import { getPeriod } from '@/lib/period'
import { getTodayIST } from '@/lib/utils'
import TransactionsView from './_components/TransactionsView'

export default async function TransactionsPage({ searchParams }: PageProps<'/transactions'>) {
  const [students, { from, to, tab }] = await Promise.all([getStudents(), searchParams])
  const today = getTodayIST()
  const dateRange = typeof from === 'string' && typeof to === 'string' && from <= to &&
    getPeriod('day', from, today).anchor === from && getPeriod('day', to, today).anchor === to ? { from, to } : undefined
  const initialLiveTab = tab === 'pending' || tab === 'partial' ? tab : undefined
  return <TransactionsView key={JSON.stringify([dateRange, initialLiveTab])} students={students} dateRange={dateRange} initialLiveTab={initialLiveTab} />
}
