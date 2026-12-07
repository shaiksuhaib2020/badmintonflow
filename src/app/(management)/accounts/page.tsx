import { getExpenses, getCustomExpenseCategories } from '@/lib/queries/accounts'
import { getSales } from '@/lib/queries/sales'
import { getInventoryItems } from '@/lib/queries/inventory'
import { getPeriod } from '@/lib/period'
import { getTodayIST } from '@/lib/utils'
import AccountsView from './_components/AccountsView'

export default async function AccountsPage({ searchParams }: PageProps<'/accounts'>) {
  const [expenses, customCategories, sales, inventoryItems, { tab, mode, date }] = await Promise.all([
    getExpenses(),
    getCustomExpenseCategories(),
    getSales(),
    getInventoryItems(),
    searchParams,
  ])
  const initialTab = tab === 'income' ? 'income' : 'expense'
  const initialPeriod = mode === 'day' || mode === 'week' || mode === 'month'
    ? getPeriod(mode, typeof date === 'string' ? date : undefined, getTodayIST()) : undefined
  const periodSales = initialTab === 'income' && initialPeriod
    ? sales.filter(sale => sale.date >= initialPeriod.start && sale.date <= initialPeriod.through) : []
  const initialIncomeTab = periodSales.length > 0 && periodSales.every(sale => sale.saleType === 'quick') ? 'quick' : 'inventory'

  return (
    <AccountsView
      key={JSON.stringify([initialTab, initialPeriod?.mode, initialPeriod?.anchor])}
      initialTab={initialTab}
      initialIncomeTab={initialIncomeTab}
      initialPeriod={initialPeriod}
      initialExpenses={expenses}
      initialCustomCategories={customCategories}
      initialSales={sales}
      initialInventoryItems={inventoryItems}
    />
  )
}
