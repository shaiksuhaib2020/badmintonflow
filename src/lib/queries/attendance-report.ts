import 'server-only'

import { canReadAttendanceReport } from '@/lib/reports/attendance'
import type { AttendanceWindow } from '@/lib/reports/attendance'
import type { ReportRange } from '@/lib/reports/period'
import type { readServerSession } from '@/lib/supabase/auth-context'
import type { AttendanceRecord } from '@/lib/types/attendance'
import { readAllPages } from './read-all-pages'

type Session = NonNullable<Awaited<ReturnType<typeof readServerSession>>>

export async function readAttendanceWindow(session: Session, range: ReportRange, today: string, signal: AbortSignal): Promise<AttendanceWindow> {
  if (!canReadAttendanceReport(session.role)) throw new Error('Attendance report access denied')
  const { supabase, academyId } = session
  const [batches, students, records] = await Promise.all([
    readAllPages((from, to) => supabase.from('batches').select('id,name').eq('academy_id', academyId)
      .order('name').order('id').range(from, to).abortSignal(signal), signal),
    readAllPages((from, to) => supabase.from('students').select('id,name,phone,batch_id,joining_date,dropout_date,status')
      .eq('academy_id', academyId).lte('joining_date', range.through)
      .order('id').range(from, to).abortSignal(signal), signal),
    readAllPages((from, to) => supabase.from('attendance_records').select('id,batch_id,date,records')
      .eq('academy_id', academyId).gte('date', range.start).lte('date', range.through)
      .order('date').order('id').range(from, to).abortSignal(signal), signal),
  ])
  return {
    range, today, refreshedAt: new Date().toISOString(),
    batches: batches.map(({ id, name }) => ({ id, label: name })),
    students: students.map(row => ({
      id: row.id, name: row.name, phone: String(row.phone ?? ''), batchId: row.batch_id,
      joined: row.joining_date, left: row.dropout_date, status: row.status,
    })),
    records: records.map(row => ({
      id: row.id, batchId: row.batch_id, date: row.date, records: (row.records ?? {}) as AttendanceRecord['records'],
    })),
  }
}
