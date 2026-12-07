import { eachDayOfInterval, format, parseISO } from 'date-fns'
import type { AttendanceRecord } from '@/lib/types/attendance'
import type { DashboardPeriod } from '@/lib/types/dashboard'

type Counts = { present: number; absent: number }
type Batch = { id: string; name: string }
type BatchCounts = Counts & Batch
type DayCounts = Counts & { date: string; batches: BatchCounts[] }

export function summarizeDashboardAttendance(
  records: AttendanceRecord[], batches: Batch[], period: DashboardPeriod,
) {
  const names = new Map(batches.map(batch => [batch.id, batch.name]))
  const byDate = new Map<string, DayCounts>()
  const byBatch = new Map<string, BatchCounts>()
  let present = 0
  let absent = 0
  for (const record of records) {
    if (record.date < period.start || record.date > period.through) continue
    const batch = byBatch.get(record.batchId) ?? {
      id: record.batchId, name: names.get(record.batchId) ?? 'Batch unavailable', present: 0, absent: 0,
    }
    const counts = { id: batch.id, name: batch.name, present: 0, absent: 0 }
    for (const mark of Object.values(record.records)) {
      if (mark === 'present' || mark === 'absent') counts[mark]++
    }
    batch.present += counts.present
    batch.absent += counts.absent
    byBatch.set(batch.id, batch)
    if (counts.present + counts.absent === 0) continue

    const day = byDate.get(record.date) ?? { date: record.date, present: 0, absent: 0, batches: [] }
    day.present += counts.present
    day.absent += counts.absent
    day.batches.push(counts)
    byDate.set(record.date, day)
    present += counts.present
    absent += counts.absent
  }
  const byName = (a: Batch, b: Batch) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  const days = [...byDate.values()].map(day => ({ ...day, batches: day.batches.sort(byName) }))
  return {
    present, marked: present + absent, days,
    batchOptions: [...batches].sort(byName).map(batch => ({ id: batch.id, label: batch.name })),
    batches: [...byBatch.values()].sort(byName).map(batch => ({
      id: batch.id, name: batch.name, present: batch.present, total: batch.present + batch.absent,
    })),
  }
}

export function attendanceWeekSlots(days: DayCounts[], range: { start: string; end: string }, through: string, batchId: string | null = null) {
  const byDate = new Map(days.map(day => [day.date, day]))
  const byWeekday = new Map(eachDayOfInterval({ start: parseISO(range.start), end: parseISO(range.end) })
    .map(date => [format(date, 'EEE'), format(date, 'yyyy-MM-dd')]))

  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(weekday => {
    const date = byWeekday.get(weekday) ?? null
    const upcoming = date !== null && date > through
    const day = date && !upcoming ? byDate.get(date) : undefined
    const batches = day?.batches.filter(batch => batchId === null || batch.id === batchId) ?? []
    const counts = batchId === null ? day : batches[0]
    return {
      weekday, date, upcoming, present: counts?.present ?? 0, absent: counts?.absent ?? 0, batches,
    }
  })
}
