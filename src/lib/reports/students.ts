import { addMonths, differenceInYears, endOfMonth, format, parseISO } from 'date-fns'
import { isCoverageDate } from '@/lib/receipt-coverage'
import { getPeriod } from '@/lib/period'
import type { Period } from '@/lib/period'
import type { Student } from '@/lib/types/students'

export type GrowthMonths = 3 | 6
export const SOURCE_LABELS = {
  'walk-in': 'Walk-in', referral: 'Referral', 'social-media': 'Social Media', other: 'Other', unknown: 'Not recorded',
} as const
export type SourceKey = keyof typeof SOURCE_LABELS
export const canReadStudentsReport = (role: string) => role === 'owner' || role === 'manager'

const AGE_BANDS = [
  { label: 'Under 9', maxAge: 8 },
  { label: '9–12', maxAge: 12 },
  { label: '13–15', maxAge: 15 },
  { label: '16–18', maxAge: 18 },
] as const

const iso = (date: Date) => format(date, 'yyyy-MM-dd')
export const studentReportDate = (date: string | null) => date ? format(parseISO(date), 'dd MMM yyyy') : 'Not recorded'

export function getStudentReportPeriod(months: GrowthMonths, anchor: string | null, today: string) {
  const current = getPeriod('month', today, today).start
  const endMonth = getPeriod('month', anchor ?? undefined, today).start
  const month = parseISO(endMonth)
  const first = addMonths(month, 1 - months)
  const end = iso(endOfMonth(month))
  const next = iso(addMonths(month, months))
  return {
    months, anchor: endMonth, start: iso(first), through: end < today ? end : today,
    label: `${format(first, 'MMM yyyy')} – ${format(month, 'MMM yyyy')}`,
    previous: iso(addMonths(month, -months)), next: endMonth === current ? null : next > current ? current : next,
  }
}

export type StudentReportPeriod = ReturnType<typeof getStudentReportPeriod>
export type Enrollment = { joining_date: string; enrollment_source: Student['enrollmentSource'] | null }
type RecordedDropout = {
  id: string; name: string; phone: number | string | null; dropout_date: string | null; dropout_reason: string | null
}

export function buildStudentEvents(period: StudentReportPeriod, enrollments: Enrollment[], dropouts: Pick<RecordedDropout, 'dropout_date'>[]) {
  const months = Array.from({ length: period.months }, (_, index) => {
    const date = addMonths(parseISO(period.start), index)
    return { key: format(date, 'yyyy-MM'), label: format(date, 'MMM yy'), joined: 0, dropped: 0, net: 0 }
  })
  const byMonth = new Map(months.map(month => [month.key, month]))
  const sources: Record<SourceKey, number> = { 'walk-in': 0, referral: 0, 'social-media': 0, other: 0, unknown: 0 }
  const includes = (date: string) => date >= period.start && date <= period.through && isCoverageDate(date)
  for (const enrollment of enrollments) {
    if (!includes(enrollment.joining_date)) continue
    const month = byMonth.get(enrollment.joining_date.slice(0, 7))
    if (month) month.joined++
    sources[enrollment.enrollment_source ?? 'unknown']++
  }
  for (const { dropout_date: date } of dropouts) {
    if (!date || !includes(date)) continue
    const month = byMonth.get(date.slice(0, 7))
    if (month) month.dropped++
  }
  for (const month of months) month.net = month.joined - month.dropped
  return { period, months, sources }
}

export type StudentReportEvents = ReturnType<typeof buildStudentEvents>

export function buildStudentDropouts(period: Period<'month'>, dropouts: RecordedDropout[]) {
  const rows = dropouts.flatMap(({ id, name, phone, dropout_date: date, dropout_reason: reason }) => {
    if (!date || date < period.start || date > period.through || !isCoverageDate(date)) return []
    return [{ id, name, phone: String(phone ?? '').trim() || null, date, reason: reason?.trim() || null }]
  }).sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  return { period, rows }
}

export type StudentReportDropouts = ReturnType<typeof buildStudentDropouts>

type SnapshotStudent = { status: Student['status']; joining_date: string; date_of_birth: string | null }

export function buildStudentSnapshot(today: string, students: SnapshotStudent[]) {
  const asOf = parseISO(today)
  const bands = AGE_BANDS.map(band => ({ ...band, count: 0 }))
  let activeCount = 0
  let missingBirthDate = 0
  let over18Count = 0
  for (const student of students) {
    if (student.status === 'inactive' || student.status === 'dropout' || student.joining_date > today) continue
    activeCount++
    const birthDate = student.date_of_birth
    if (!birthDate || birthDate > today || !isCoverageDate(birthDate)) {
      missingBirthDate++
      continue
    }
    const age = differenceInYears(asOf, parseISO(birthDate))
    const band = bands.find(band => age <= band.maxAge)
    if (band) band.count++
    else over18Count++
  }

  return { today, activeCount, ages: bands.map(({ label, count }) => ({ label, count })), missingBirthDate, over18Count }
}

export type StudentReportSnapshot = ReturnType<typeof buildStudentSnapshot>
