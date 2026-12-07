'use server'

import { revalidatePath } from 'next/cache'
import { canManageCategories, CATEGORY_CATALOGS, CATEGORY_NAME_LIMIT } from '@/lib/categories'
import type { CategoryKind, CategoryResult } from '@/lib/categories'
import { getServerSession } from '@/lib/supabase/auth-context'

function validateName(kind: CategoryKind, name: string) {
  if (!name) return 'Category name cannot be empty.'
  if (name.length > CATEGORY_NAME_LIMIT) return `Use ${CATEGORY_NAME_LIMIT} characters or fewer.`
  if (CATEGORY_CATALOGS[kind].builtIn.some(category => category.toLowerCase() === name.toLowerCase())) {
    return 'This category is already built in.'
  }
}

function categoryError(error: { code: string; message: string }): CategoryResult {
  return { error: error.code === '23505' ? 'This category already exists. If archived, restore it in Settings.' : error.message }
}

function categorySaved(kind: CategoryKind, name: string): CategoryResult {
  revalidatePath('/settings')
  revalidatePath(CATEGORY_CATALOGS[kind].path)
  return { success: true, name }
}

export async function createManagedCategory(kind: CategoryKind, name: string): Promise<CategoryResult> {
  const { supabase, academyId, role } = await getServerSession()
  if (kind !== 'expense' && kind !== 'inventory') return { error: 'Invalid category type.' }
  if (!canManageCategories(role) && (kind !== 'expense' || role !== 'accountant')) {
    return { error: 'You do not have access to add this category.' }
  }
  const trimmed = name.trim()
  const invalid = validateName(kind, trimmed)
  if (invalid) return { error: invalid }
  const { error } = await supabase.from(CATEGORY_CATALOGS[kind].table).insert({ academy_id: academyId, name: trimmed })
  if (error) return categoryError(error)
  return categorySaved(kind, trimmed)
}

async function updateManagedCategory(kind: CategoryKind, id: string, updates: { name?: string; archived_at?: string | null }): Promise<CategoryResult> {
  const { supabase, academyId, role } = await getServerSession()
  if (kind !== 'expense' && kind !== 'inventory') return { error: 'Invalid category type.' }
  if (!canManageCategories(role)) return { error: 'Only owners and managers can manage categories.' }
  if (updates.name !== undefined) {
    const invalid = validateName(kind, updates.name)
    if (invalid) return { error: invalid }
  }
  const { data, error } = await supabase.from(CATEGORY_CATALOGS[kind].table)
    .update(updates).eq('academy_id', academyId).eq('id', id).select('name').maybeSingle()
  if (error) return categoryError(error)
  if (!data) return { error: 'This category is no longer available.' }
  return categorySaved(kind, data.name)
}

export async function renameManagedCategory(kind: CategoryKind, id: string, name: string): Promise<CategoryResult> {
  return updateManagedCategory(kind, id, { name: name.trim() })
}

export async function setManagedCategoryArchived(kind: CategoryKind, id: string, archived: boolean): Promise<CategoryResult> {
  return updateManagedCategory(kind, id, { archived_at: archived ? new Date().toISOString() : null })
}
