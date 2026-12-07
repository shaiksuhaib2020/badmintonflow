import { EXPENSE_CATEGORIES } from '@/lib/constants/accounts'
import { BUILTIN_INVENTORY_CATEGORIES } from '@/lib/constants/inventory'

export const CATEGORY_CATALOGS = {
  expense: { table: 'custom_expense_categories', builtIn: EXPENSE_CATEGORIES, path: '/accounts' },
  inventory: { table: 'custom_inventory_categories', builtIn: BUILTIN_INVENTORY_CATEGORIES, path: '/inventory' },
} as const

export type CategoryKind = keyof typeof CATEGORY_CATALOGS
export type CustomCategory = { id: string; name: string; archivedAt: string | null }
export type CategoryResult = { success: true; name: string } | { error: string }

export const CATEGORY_NAME_LIMIT = 100
export const canManageCategories = (role: string) => role === 'owner' || role === 'manager'
