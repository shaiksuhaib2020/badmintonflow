import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cache } from 'react'

export const readAcademyAccess = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { user: null, session: null }

  const { data: staff, error } = await supabase
    .from('staff_members')
    .select('academy_id, role')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle()

  if (error) throw new Error('Could not check academy membership', { cause: error })
  if (!staff) return { user, session: null }

  const session = {
    supabase,
    user,
    academyId: staff.academy_id as string,
    role: staff.role as string,
  }
  return { user, session }
})

export async function readServerSession() {
  return (await readAcademyAccess()).session
}

export async function getServerSession() {
  const { user, session } = await readAcademyAccess()
  if (!user) redirect('/login')
  if (!session) redirect('/academy-access')
  return session
}
