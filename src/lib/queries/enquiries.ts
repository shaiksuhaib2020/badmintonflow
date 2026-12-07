import 'server-only'

import { addDays, format, parseISO } from 'date-fns'
import { getServerSession } from '@/lib/supabase/auth-context'
import { toAppEnum } from '@/lib/utils'
import type { Enquiry } from '@/lib/types/enquiries'
import { readAllPages } from './read-all-pages'

export async function getEnquiries(day?: string): Promise<Enquiry[]> {
  const { supabase, academyId } = await getServerSession()
  const end = day && format(addDays(parseISO(day), 1), 'yyyy-MM-dd')
  const rows = await readAllPages((from, to) => {
    const query = supabase.from('enquiries')
      .select('id, name, phone, guardian_name, notes, status, trial_date, created_at, updated_at').eq('academy_id', academyId)
      .is('enrolled_at', null)
    if (day && end) query.gte('created_at', day + 'T00:00:00+05:30').lt('created_at', end + 'T00:00:00+05:30')
    return query.order('created_at', { ascending: false }).order('id').range(from, to)
  })
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    guardianName: row.guardian_name,
    notes: row.notes ?? undefined,
    status: toAppEnum(row.status) as Enquiry['status'],
    trialDate: row.trial_date ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}
