import { getInventoryItems } from '@/lib/queries/inventory'
import { getCustomCategoryNames } from '@/lib/queries/categories'
import InventoryView from './_components/InventoryView'

export default async function InventoryPage() {
  const [items, customCategories] = await Promise.all([getInventoryItems(), getCustomCategoryNames('inventory')])

  return <InventoryView initialItems={items} customCategories={customCategories} />
}
