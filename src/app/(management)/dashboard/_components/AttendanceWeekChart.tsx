'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { XAxisTickContentProps } from 'recharts'
import { attendanceWeekSlots } from '@/lib/dashboard/attendance'
import type { DashboardOverviewPeriod } from '@/lib/dashboard/period'
import type { Operations } from '@/lib/dashboard/operations'
import { getReportBuckets } from '@/lib/reports/period'
import { shortDate } from './DashboardDetails'

type Slot = ReturnType<typeof attendanceWeekSlots>[number]

function slotStatus(slot: Slot) {
  if (slot.upcoming) return 'Upcoming'
  return slot.present + slot.absent === 0 ? 'No marks' : null
}

function AttendanceTooltip({ slot }: { slot: Slot }) {
  if (!slot.date) return null
  const status = slotStatus(slot)
  return <div className="max-w-xs rounded-lg border border-so-border bg-so-card p-3 text-xs text-so-text shadow-lg">
    <p className="mb-1 font-semibold">{format(parseISO(slot.date), 'EEEE, d MMM yyyy')}</p>
    {status ? <p className="text-so-muted">{status}</p> : <>
      <p><span className="font-semibold text-so-emerald">{slot.present} present</span> · <span className="font-semibold text-so-red">{slot.absent} absent</span> · {slot.present + slot.absent} total</p>
      <ul className="mt-2 space-y-1 border-t border-so-border pt-2">
        {slot.batches.map(batch => <li key={batch.id}>{batch.name} · {batch.present} P / {batch.absent} A</li>)}
      </ul>
    </>}
  </div>
}

export default function AttendanceWeekChart({ days, period, batchId }: {
  days: Operations['attendance']['days']; period: DashboardOverviewPeriod; batchId: string | null
}) {
  const [selectedStart, setSelectedStart] = useState<string | null>(null)
  const weeks = period.mode === 'month' ? getReportBuckets(period) : []
  const selected = weeks.find(week => week.start === selectedStart) ??
    (period.past ? weeks[0] : weeks.find(week => week.start <= period.through && week.end >= period.through))
  const range = selected ?? period
  const slots = attendanceWeekSlots(days, range, period.through, batchId)
  const present = slots.reduce((total, slot) => total + slot.present, 0)
  const absent = slots.reduce((total, slot) => total + slot.absent, 0)
  const rangeLabel = shortDate(range.start) + ' – ' + shortDate(range.end)

  return <>
    {selected && <div role="group" aria-label="Attendance week" className="mb-3 flex flex-wrap gap-2">
      {weeks.map(week => <button key={week.start} type="button" aria-pressed={week.start === selected.start}
        onClick={() => setSelectedStart(week.start)} title={shortDate(week.start) + ' – ' + shortDate(week.end)}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${week.start === selected.start
          ? 'bg-so-accent text-so-accent-text' : 'border border-so-border text-so-muted hover:border-so-accent'}`}>
        {week.label === 'Partial week' ? 'Partial' : week.label}
      </button>)}
    </div>}
    <p aria-live="polite" className="text-xs text-so-muted">{rangeLabel} · Recorded attendance marks</p>
    <div className="mt-2 h-64 w-full min-w-0 [&_.recharts-cartesian-axis-tick_text]:fill-so-muted [&_.recharts-cartesian-axis-tick_text]:text-[10px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={slots} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} aria-label="Present and absent attendance marks by weekday">
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-so-border)" />
          <XAxis dataKey="weekday" height={48} interval={0} axisLine={false} tickLine={false}
            tick={({ x, y, payload }: XAxisTickContentProps) => {
              const slot = slots.find(item => item.weekday === payload.value)
              if (!slot) return <g />
              return <text x={x} y={y} textAnchor="middle">
                <tspan x={x} dy="1em">{slot.weekday}</tspan>
                <tspan x={x} dy="1.2em">{slot.date ? Number(slot.date.slice(-2)) : '—'}</tspan>
                {slot.date && slotStatus(slot) && <tspan x={x} dy="1.2em">{slot.upcoming ? 'Soon' : '—'}</tspan>}
              </text>
            }} />
          <YAxis allowDecimals={false} width="auto" domain={present + absent ? [0, 'auto'] : [0, 1]}
            axisLine={false} tickLine={false} />
          <Tooltip cursor={false} content={({ active, label }) => {
            const slot = active ? slots.find(item => item.weekday === label) : undefined
            return slot && <AttendanceTooltip slot={slot} />
          }} />
          <Bar dataKey="present" name="Present" stackId="attendance" fill="var(--color-so-emerald)" maxBarSize={44} isAnimationActive={false} />
          <Bar dataKey="absent" name="Absent" stackId="attendance" fill="var(--color-so-red)" maxBarSize={44} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <div aria-live="polite" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
      <span className="inline-flex items-center gap-1.5 font-medium text-so-text">
        <span aria-hidden="true" className="size-2.5 rounded-sm bg-so-emerald" />{present} Present
      </span>
      <span className="inline-flex items-center gap-1.5 font-medium text-so-text">
        <span aria-hidden="true" className="size-2.5 rounded-sm bg-so-red" />{absent} Absent
      </span>
      {present + absent === 0 && <span className="text-so-muted">No attendance recorded</span>}
      {present + absent > 0 && slots.some(slot => slot.date && slotStatus(slot) === 'No marks') &&
        <span className="text-so-muted">— No marks</span>}
    </div>
  </>
}
