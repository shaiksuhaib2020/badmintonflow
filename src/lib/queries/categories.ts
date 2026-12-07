import 'server-only'

import { CATEGORY_CATALOGS } from '@/lib/categories'
import type { CategoryKind, CustomCategory } from '@/lib/categories'
import { getServerSession } from '@/lib/supabase/auth-context'
import { readAllPages } from './read-all-pages'

type Session = Awaited<ReturnType<typeof getServerSession>>

export async function readCustomCategories(session: Session, kind: CategoryKind, includeArchived = false): Promise<CustomCategory[]> {
  const { supabase, academyId } = session
  const rows = await readAllPages((from, to) => {
    const query = supabase.from(CATEGORY_CATALOGS[kind].table)
      .select('id,name,archived_at').eq('academy_id', academyId)
    if (!includeArchived) query.is('archived_at', null)
    return query.order('name').order('id').range(from, to)
  })
  return rows.map(row => ({ id: row.id, name: row.name, archivedAt: row.archived_at }))
}

export async function getCustomCategoryNames(kind: CategoryKind): Promise<string[]> {
  return (await readCustomCategories(await getServerSession(), kind)).map(category => category.name)
}

export async function isCategoryAvailable(session: Session, kind: CategoryKind, name: string): Promise<boolean> {
  const { builtIn, table } = CATEGORY_CATALOGS[kind]
  if (builtIn.some(category => category === name)) return true
  const { data, error } = await session.supabase.from(table)
    .select('id').eq('academy_id', session.academyId).eq('name', name).is('archived_at', null).maybeSingle()
  if (error) throw new Error(error.message)
  return data !== null
}
