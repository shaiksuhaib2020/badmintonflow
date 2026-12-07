'use server'

import { revalidatePath } from 'next/cache'
import { toDbEnum } from '@/lib/utils'
import { getServerSession } from '@/lib/supabase/auth-context'
import type { EnquiryStatus } from '@/lib/types/enquiries'
import type { Database } from '@/lib/supabase/database.types'

type TrialStatus = Database['public']['Enums']['enquiry_status']
type EditableTrialStatus = Exclude<EnquiryStatus, 'completed'>
const enquiryEditors = ['owner', 'manager', 'receptionist']

function revalidateEnquiries() {
  revalidatePath('/enquiries')
  revalidatePath('/dashboard')
}

export async function createEnquiry(data: {
  name: string
  phone: string
  guardianName: string
  notes?: string
  trialDate?: string
}) {
  const { supabase, academyId, role } = await getServerSession()
  if (!enquiryEditors.includes(role)) throw new Error('Not authorized to add enquiries')

  // status is either 'not_scheduled' (no trial date) or 'scheduled' (trial date provided)
  const status: TrialStatus = data.trialDate ? 'scheduled' : 'not_scheduled'

  const { data: created, error } = await supabase.from('enquiries').insert({
    academy_id:    academyId,
    name:          data.name,
    phone:         data.phone,
    guardian_name: data.guardianName,
    notes:         data.notes ?? null,
    status,
    trial_date:    data.trialDate ?? null,
  }).select('id').single()

  if (error) throw new Error(error.message)

  revalidateEnquiries()
  return created
}

export async function updateEnquiry(id: string, data: {
  name: string
  phone: string
  guardianName: string
  notes?: string
  trial?: { currentStatus: EditableTrialStatus; date: string | null }
}) {
  const { supabase, academyId, role } = await getServerSession()
  if (!enquiryEditors.includes(role)) throw new Error('Not authorized to edit enquiries')
  const { trial } = data
  if (trial && trial.currentStatus !== 'not-scheduled' && trial.currentStatus !== 'scheduled') {
    throw new Error('Only an upcoming trial can be edited')
  }
  const updates: Database['public']['Tables']['enquiries']['Update'] = {
    name:          data.name,
    phone:         data.phone,
    guardian_name: data.guardianName,
    notes:         data.notes ?? null,
    ...(trial && { status: trial.date ? 'scheduled' : 'not_scheduled', trial_date: trial.date }),
  }
  const query = supabase.from('enquiries').update(updates).eq('id', id).eq('academy_id', academyId).is('enrolled_at', null)
  if (trial) query.eq('status', toDbEnum(trial.currentStatus) as TrialStatus)
  const { data: saved, error } = await query.select('id').maybeSingle()

  if (error) throw new Error(error.message)
  if (!saved) throw new Error('This enquiry has changed. Refresh and try again.')

  revalidateEnquiries()
}

export async function advanceEnquiryStatus(
  id: string,
  currentStatus: EnquiryStatus,
  trialDate?: string
) {
  const { supabase, academyId, role } = await getServerSession()
  if (!enquiryEditors.includes(role)) throw new Error('Not authorized to edit enquiries')

  let updateData: { status: TrialStatus; trial_date?: string | null }
  switch (currentStatus) {
    case 'not-scheduled':
      if (!trialDate) throw new Error('Pick a trial date')
      updateData = { status: 'scheduled', trial_date: trialDate }
      break
    case 'scheduled':
      updateData = { status: 'completed' }
      break
    case 'completed':
      updateData = { status: 'not_scheduled', trial_date: null }
      break
    default:
      throw new Error('Invalid trial status')
  }

  const { data: saved, error } = await supabase
    .from('enquiries')
    .update(updateData)
    .eq('id', id)
    .eq('academy_id', academyId)
    .is('enrolled_at', null)
    .eq('status', toDbEnum(currentStatus) as TrialStatus)
    .select('id')
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!saved) throw new Error('This enquiry has changed. Refresh and try again.')

  revalidateEnquiries()
}

export async function deleteEnquiry(id: string) {
  const { supabase, academyId, role } = await getServerSession()
  if (role !== 'owner' && role !== 'manager') throw new Error('Not authorized to delete enquiries')

  const { error } = await supabase.from('enquiries').delete()
    .eq('id', id).eq('academy_id', academyId).is('enrolled_at', null)

  if (error) throw new Error(error.message)

  revalidateEnquiries()
}
