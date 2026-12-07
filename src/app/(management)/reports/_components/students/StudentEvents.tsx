'use client'

import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SOURCE_LABELS } from '@/lib/reports/students'
import type { SourceKey, StudentReportEvents } from '@/lib/reports/students'
import { ReportDonut, reportGridClass } from '../ReportCharts'

const sourceColors: Record<SourceKey, string> = {
  'walk-in': 'so-accent', referral: 'so-emerald', 'social-media': 'so-purple', other: 'so-orange', unknown: 'so-muted',
}
const count = (value: number) => value.toLocaleString('en-IN')

function NetGrowth({ months }: { months: StudentReportEvents['months'] }) {
  const data = months.map(month => ({ ...month, exits: -month.dropped }))
  const joined = months.reduce((sum, month) => sum + month.joined, 0)
  const dropped = months.reduce((sum, month) => sum + month.dropped, 0)
  return <section className="bg-so-card border border-so-border rounded-xl shadow-sm p-5">
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-so-text">Net Growth</h3>
      <p className="text-xs text-so-muted">Original enrollments minus recorded dropouts</p>
    </div>
    {joined + dropped === 0 ? <p className="py-20 text-center text-sm text-so-muted">No enrollments or recorded dropouts in this period.</p> : <>
      <div className="h-72 w-full min-w-0 [&_.recharts-cartesian-axis-tick_text]:fill-so-muted [&_.recharts-cartesian-axis-tick_text]:text-[10px] sm:[&_.recharts-cartesian-axis-tick_text]:text-xs">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={data} aria-label="Monthly enrollments, dropouts and net growth">
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-so-border)" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} domain={['dataMin', 'dataMax']} width="auto" axisLine={false} tickLine={false} />
            <ReferenceLine y={0} stroke="var(--color-so-muted)" />
            <Tooltip cursor={false} content={({ active, payload }) => {
              const month = payload[0]?.payload as typeof data[number] | undefined
              if (!active || !month) return null
              return <div className="bg-so-card border border-so-border rounded-lg shadow-lg p-3 text-sm">
                <p className="text-xs text-so-muted mb-1">{month.label}</p>
                <p>Joined {month.joined}</p><p>Dropped out {month.dropped}</p><p>Net {month.net}</p>
              </div>
            }} />
            <Bar dataKey="joined" name="Enrollments" fill="var(--color-so-emerald)" maxBarSize={44} isAnimationActive={false} />
            <Bar dataKey="exits" name="Dropouts" fill="var(--color-so-red)" maxBarSize={44} isAnimationActive={false} />
            <Line dataKey="net" name="Net" stroke="var(--color-so-accent)" strokeWidth={2} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
        <span className="text-so-emerald">{count(joined)} joined</span>
        <span className="text-so-red">{count(dropped)} dropped out</span>
        <span className="text-so-accent">{count(joined - dropped)} net</span>
      </div>
    </>}
  </section>
}

export default function StudentEvents({ events }: { events: StudentReportEvents }) {
  const slices = (Object.keys(SOURCE_LABELS) as SourceKey[]).map(key => ({
    label: SOURCE_LABELS[key], amount: events.sources[key], color: sourceColors[key],
  })).filter(slice => slice.amount > 0)
  return <div className={reportGridClass}>
    <NetGrowth months={events.months} />
    <section className="bg-so-card border border-so-border rounded-xl shadow-sm p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-so-text">Enrollment Sources</h3>
        <p className="text-xs text-so-muted">Source on file for students who joined in this period</p>
      </div>
      <ReportDonut title="Enrollment sources" slices={slices} showShare formatValue={count}
        empty="No enrollments in this period" emptyDetail="Sources are counted by original joining date." />
    </section>
  </div>
}
