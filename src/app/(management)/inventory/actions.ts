'use server'

import { revalidatePath } from 'next/cache'
import { getServerSession } from '@/lib/supabase/auth-context'
import { isCategoryAvailable } from '@/lib/queries/categories'
import type { InventoryItem } from '@/lib/types/inventory'

export type ActionResult<T = undefined> =
  | { success: true; data?: T }
  | { error: string }

export async function createInventoryItem(
  data: Omit<InventoryItem, 'id'>
): Promise<{ success: true } | { error: string }> {
  try {
    const session = await getServerSession()
    const { supabase, academyId } = session
    if (!await isCategoryAvailable(session, 'inventory', data.category)) return { error: 'Choose an active inventory category.' }

    const { error } = await supabase.from('inventory_items').insert({
      academy_id: academyId,
      sku: data.sku.trim(),
      name: data.name.trim(),
      category: data.category,
      description: data.description?.trim() || '',
      unit: data.unit,
      quantity: data.quantity,
      icon: data.icon?.trim() || null,
      price: Math.round(data.price * 100),
      selling_price: Math.round(data.sellingPrice * 100),
    })

    if (error) {
      if (error.code === '23505') {
        return { error: 'An item with this SKU already exists' }
      }
      return { error: error.message }
    }

    revalidatePath('/inventory')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to create inventory item' }
  }
}

export async function updateInventoryItem(
  id: string,
  data: Omit<InventoryItem, 'id'>
): Promise<{ success: true } | { error: string }> {
  try {
    const session = await getServerSession()
    const { supabase, academyId } = session
    const canAssignCategory = await isCategoryAvailable(session, 'inventory', data.category)

    const query = supabase
      .from('inventory_items')
      .update({
        sku: data.sku.trim(),
        name: data.name.trim(),
        ...(canAssignCategory && { category: data.category }),
        description: data.description?.trim() || '',
        unit: data.unit,
        quantity: data.quantity,
        icon: data.icon?.trim() || null,
        price: Math.round(data.price * 100),
        selling_price: Math.round(data.sellingPrice * 100),
      })
      .eq('id', id)
      .eq('academy_id', academyId)

    // Existing labels remain editable in place after a rename or archive.
    if (!canAssignCategory) query.eq('category', data.category)
    const { data: saved, error } = await query.select('id').maybeSingle()
    if (error) {
      if (error.code === '23505') {
        return { error: 'An item with this SKU already exists' }
      }
      return { error: error.message }
    }
    if (!saved) return { error: 'The item or category is no longer available. Refresh and try again.' }

    revalidatePath('/inventory')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update inventory item' }
  }
}

export async function deleteInventoryItem(
  id: string
): Promise<{ success: true } | { error: string }> {
  try {
    const { supabase, academyId } = await getServerSession()

    const { error } = await supabase
      .from('inventory_items')
      .delete()
      .eq('id', id)
      .eq('academy_id', academyId)

    if (error) {
      return { error: error.message }
    }

    revalidatePath('/inventory')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: any) {
    return { error: err.message || 'Failed to delete inventory item' }
  }
}
