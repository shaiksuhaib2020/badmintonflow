import 'server-only'

import type { Period } from '@/lib/period'
import { buildStudentDropouts, buildStudentEvents, buildStudentSnapshot, canReadStudentsReport } from '@/lib/reports/students'
import type { StudentReportPeriod } from '@/lib/reports/students'
import type { readServerSession } from '@/lib/supabase/auth-context'
import { readAllPages } from './read-all-pages'

type Session = NonNullable<Awaited<ReturnType<typeof readServerSession>>>

export async function readStudentReportEvents(session: Session, period: StudentReportPeriod, signal: AbortSignal) {
  if (!canReadStudentsReport(session.role)) throw new Error('Students report access denied')
  const { supabase, academyId } = session
  const [enrollments, dropouts] = await Promise.all([
    readAllPages((from, to) => supabase.from('students').select('joining_date,enrollment_source')
      .eq('academy_id', academyId).gte('joining_date', period.start).lte('joining_date', period.through)
      .order('id').range(from, to).abortSignal(signal), signal),
    readAllPages((from, to) => supabase.from('students').select('dropout_date')
      .eq('academy_id', academyId).gte('dropout_date', period.start).lte('dropout_date', period.through)
      .order('id').range(from, to).abortSignal(signal), signal),
  ])
  return buildStudentEvents(period, enrollments, dropouts)
}

export async function readStudentReportDropouts(session: Session, period: Period<'month'>, signal: AbortSignal) {
  if (!canReadStudentsReport(session.role)) throw new Error('Students report access denied')
  const { supabase, academyId } = session
  const rows = await readAllPages((from, to) => supabase.from('students').select('id,name,phone,dropout_date,dropout_reason')
    .eq('academy_id', academyId).gte('dropout_date', period.start).lte('dropout_date', period.through)
    .order('id').range(from, to).abortSignal(signal), signal)
  return buildStudentDropouts(period, rows)
}

export async function readStudentReportSnapshot(session: Session, today: string, signal: AbortSignal) {
  if (!canReadStudentsReport(session.role)) throw new Error('Students report access denied')
  const { supabase, academyId } = session
  const rows = await readAllPages((from, to) => supabase.from('students').select('status,joining_date,date_of_birth')
    .eq('academy_id', academyId).neq('status', 'dropout').neq('status', 'inactive').lte('joining_date', today)
    .order('id').range(from, to).abortSignal(signal), signal)
  return buildStudentSnapshot(today, rows)
}
