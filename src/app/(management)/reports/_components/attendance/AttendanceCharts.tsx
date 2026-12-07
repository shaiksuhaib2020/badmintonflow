'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ReactNode } from 'react'
import type { XAxisTickContentProps } from 'recharts'
import Card from '@/components/ui/Card'
import { attendanceRate, ATTENDANCE_TITLES, markCount } from '@/lib/reports/attendance'
import type { AttendanceReport } from '@/lib/reports/attendance'
import { formatReportShare } from '@/lib/reports/period'
import { reportGridClass } from '../ReportCharts'

const batchColors = ['so-accent', 'so-purple', 'so-emerald', 'so-orange', 'so-blue', 'so-yellow', 'so-grey', 'so-red']
const trendSeries = [
  { id: 'present', label: 'Present', color: 'so-emerald' },
  { id: 'absent', label: 'Absent', color: 'so-red' },
]

function AttendanceBars({ report, trend }: { report: AttendanceReport; trend: boolean }) {
  const series = trend ? trendSeries : report.batches.map((batch, index) => ({ ...batch, color: batchColors[index % batchColors.length] }))
  const data = report.buckets.map((bucket, index) => {
    const total = markCount(bucket.counts)
    const present = total ? bucket.counts.present / total * 100 : null
    const rates = trend
      ? { present, absent: present === null ? null : 100 - present }
      : Object.fromEntries(Object.entries(bucket.batches).map(([id, counts]) => [id, counts.present / markCount(counts) * 100]))
    return { ...bucket, index, rates }
  })
  const title = ATTENDANCE_TITLES[trend ? 1 : 0]
  if (!markCount(report.totals)) return <div className="flex h-72 items-center justify-center text-sm text-so-muted">
    No attendance marked for this selection.
  </div>

  return <>
    <div className="overflow-x-auto">
      <div className="h-72 min-w-0 w-full [&_.recharts-cartesian-axis-tick_text]:fill-so-muted [&_.recharts-cartesian-axis-tick_text]:text-[10px] sm:[&_.recharts-cartesian-axis-tick_text]:text-xs">
        <ResponsiveContainer width="100%" height="100%" minWidth={trend ? 0 : 72 + data.length * Math.max(28, series.length * 12)}>
          <BarChart data={data} aria-label={title} margin={{ top: 5, right: 8, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-so-border)" />
            <XAxis dataKey="index" height={50} interval={0} axisLine={false} tickLine={false}
              tick={({ x, y, payload }: XAxisTickContentProps) => {
                const bucket = data[Number(payload.value)]
                return <text x={x} y={y} textAnchor="middle">
                  <tspan x={x} dy="1em">{bucket.label === 'Partial week' ? 'Partial' : bucket.label}</tspan>
                  <tspan x={x} dy="1.3em">{bucket.rangeLabel}</tspan>
                </text>
              }} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} width="auto" axisLine={false} tickLine={false}
              tickFormatter={value => `${value}%`} />
            <Tooltip shared={trend} cursor={false} content={({ active, label, payload }) => {
              if (!active || !payload.length) return null
              const entry = payload[0]
              const bucket = trend ? data[Number(label)] : entry.payload as typeof data[number] | undefined
              const batch = series.find(item => entry.dataKey === 'rates.' + item.id)
              const counts = trend ? bucket?.counts : batch && bucket?.batches[batch.id]
              if (!bucket || !counts || !markCount(counts)) return null
              const total = markCount(counts)
              return <div className="rounded-lg border border-so-border bg-so-card p-3 text-sm text-so-text shadow-lg">
                <p className="font-semibold">{batch && !trend ? `${batch.label} · ${bucket.label}` : bucket.label}</p>
                <p className="mb-2 text-xs text-so-muted">{bucket.rangeLabel}</p>
                <p>{trend ? 'Sessions held' : 'Attendance'} <strong>{trend ? counts.sessions : attendanceRate(counts)}</strong></p>
                <p>Present <strong>{trend ? `${formatReportShare(counts.present, total)} (${counts.present})` : counts.present}</strong></p>
                <p>Absent <strong>{trend ? `${formatReportShare(counts.absent, total)} (${counts.absent})` : counts.absent}</strong></p>
              </div>
            }} />
            {series.map(item => <Bar key={item.id} name={item.label} dataKey={`rates.${item.id}`}
              stackId={trend ? 'attendance' : undefined} fill={`var(--color-${item.color})`}
              minPointSize={trend ? 0 : value => value === 0 ? 2 : 0}
              maxBarSize={40} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
    <ul aria-label="Chart legend" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-so-muted">
      {series.map(item => <li key={item.id} className="inline-flex items-center gap-2">
        <svg width="12" height="12" aria-hidden="true"><rect width="12" height="12" rx="2" fill={`var(--color-${item.color})`} /></svg>
        {item.label}
      </li>)}
    </ul>
  </>
}

export default function AttendanceCharts({ batchReport, trendReport, batchFilter, trendFilter }: {
  batchReport: AttendanceReport; trendReport: AttendanceReport; batchFilter: ReactNode; trendFilter: ReactNode
}) {
  return <div className={reportGridClass}>
    <Card title={ATTENDANCE_TITLES[0]} headerAction={batchFilter}><AttendanceBars report={batchReport} trend={false} /></Card>
    <Card title={ATTENDANCE_TITLES[1]} headerAction={trendFilter}><AttendanceBars report={trendReport} trend /></Card>
  </div>
}
