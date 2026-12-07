'use client'

import { useId } from 'react'
import type { ComponentProps } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { XAxisTickContentProps } from 'recharts'
import { ALL_BATCHES, formatFeePaise } from '@/lib/reports/fees'
import type { FeesLiveSelection } from '@/lib/reports/fees'
import { formatReportShare } from '@/lib/reports/period'
import { BatchPattern, colorToken, EmptyChart, ReportChartSkeleton, ReportDonut } from '../ReportCharts'

export { ReportBarChart as FeesBarChart, reportGridClass as feesGridClass } from '../ReportCharts'

const countLabel = (count: number, noun: string) => count + ' ' + noun + (count === 1 ? '' : 's')
export const liveGridClass = 'grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'

export function FeesDonut(props: ComponentProps<typeof ReportDonut>) {
  return <ReportDonut {...props} emptyDetail="No amount for this period and batch selection." />
}

function ColorSwatch({ id, color, pattern = 0 }: { id: string; color: string; pattern?: number }) {
  return <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0" aria-hidden="true">
    {pattern > 0 && <defs><BatchPattern id={id} color={color} pattern={pattern} /></defs>}
    <rect width="12" height="12" rx="2" fill={pattern ? 'url(#' + id + ')' : colorToken(color)} />
  </svg>
}

export function PartialDuesBreakdown({ outstanding }: { outstanding: FeesLiveSelection['outstanding'] }) {
  const id = useId()
  if (outstanding.totalPaise === 0) {
    return <EmptyChart message="No partial dues" detail="No receipts issued in this period have a remaining balance." />
  }

  let offset = 0
  const segments = []
  for (const batch of outstanding.batches) {
    segments.push({ ...batch, x: offset / outstanding.totalPaise * 100, width: batch.amount / outstanding.totalPaise * 100 })
    offset += batch.amount
  }

  return <>
    <svg viewBox="0 0 100 16" preserveAspectRatio="none" className="h-4 w-full overflow-hidden rounded bg-so-surface" aria-hidden="true">
      <defs>
        {segments.map(batch => batch.pattern > 0 && <BatchPattern key={batch.id} id={id + '-bar-' + batch.id} color={batch.color} pattern={batch.pattern} />)}
      </defs>
      {segments.map(batch => <rect key={batch.id} x={batch.x} width={batch.width} height="16"
        fill={batch.pattern ? 'url(#' + id + '-bar-' + batch.id + ')' : colorToken(batch.color)} />)}
    </svg>
    <ul aria-label="Partial dues by batch" className="mt-4 space-y-2 text-sm">
      {segments.map(batch => <li key={batch.id} className="flex items-start gap-2">
        <span className="mt-1"><ColorSwatch id={id + '-legend-' + batch.id} color={batch.color} pattern={batch.pattern} /></span>
        <span className="min-w-0 flex-1 break-words text-so-text">{batch.label}</span>
        <span className="shrink-0 text-right tabular-nums">
          <strong className="font-semibold text-so-text">{formatFeePaise(batch.amount)}</strong>
          <span className="ml-1 text-xs text-so-muted">({formatReportShare(batch.amount, outstanding.totalPaise)})</span>
        </span>
      </li>)}
    </ul>
  </>
}

export function PendingRenewalsBarChart({ pending }: { pending: FeesLiveSelection['pending'] }) {
  const id = useId()
  const stacked = pending.batchId === ALL_BATCHES
  const data = pending.statuses.map(status => ({
    ...status, amounts: Object.fromEntries(status.batches.map(batch => [batch.id, batch.feePaise])),
  }))
  const patternId = (batchId: string, statusKey: string) => id + '-' + batchId + '-' + statusKey
  const barFill = (status: typeof data[number], batchId: string, index: number) =>
    stacked && index > 0 ? 'url(#' + patternId(batchId, status.key) + ')' : colorToken(status.color)

  return <>
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_10rem] 2xl:items-center">
      <div className="min-w-0">
        {pending.batches.length === 0 ? (
          <EmptyChart message="No renewals in these categories" detail="No positive-fee students match this period and batch." />
        ) : <>
          <p className="text-xs text-so-muted">Projected renewal fees (₹)</p>
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data} margin={{ top: 36, right: 8, bottom: 0, left: 0 }} aria-label="Projected membership renewal fees by urgency">
                <defs>
                  {stacked && pending.batches.slice(1).flatMap((batch, index) => data.map(status =>
                    <BatchPattern key={patternId(batch.id, status.key)} id={patternId(batch.id, status.key)} color={status.color} pattern={index + 1} />))}
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-so-border)" />
                <XAxis dataKey="label" interval={0} height={42} tickLine={false} axisLine={{ stroke: 'var(--color-so-border)' }}
                  tick={({ x, y, payload }: XAxisTickContentProps) => {
                    const status = data.find(item => item.label === payload.value)
                    return <text x={x} y={y} textAnchor="middle" className="fill-so-muted text-[10px] sm:text-xs">
                      <tspan x={x} dy="1em">{status?.label}</tspan>
                      <tspan x={x} dy="1.3em">{status?.detail}</tspan>
                    </text>
                  }} />
                <YAxis allowDecimals={false} domain={[0, 'auto']} width="auto" axisLine={{ stroke: 'var(--color-so-border)' }} tickLine={false}
                  tick={{ fill: colorToken('so-muted'), fontSize: 11 }}
                  tickFormatter={value => formatFeePaise(Number(value))} />
                <Tooltip cursor={false} content={({ active, label }) => {
                  const status = data.find(item => item.label === label)
                  if (!active || !status?.studentCount) return null
                  return <div className="rounded-lg border border-so-border bg-so-card p-3 text-xs text-so-text shadow-lg">
                    <p className="mb-2 font-semibold">{status.label} · {formatFeePaise(status.feePaise)} · {countLabel(status.studentCount, 'student')}</p>
                    {status.batches.map(batch => <p key={batch.id} className="text-so-muted">
                      {batch.label} · {formatFeePaise(batch.feePaise)} · {countLabel(batch.studentCount, 'student')}
                    </p>)}
                  </div>
                }} />
                {pending.batches.map((batch, index) =>
                  <Bar key={batch.id} name={batch.label} dataKey={entry => entry.amounts[batch.id] ?? 0}
                    stackId={stacked ? 'renewals' : undefined} maxBarSize={76} radius={stacked ? 0 : [4, 4, 0, 0]}
                    stroke={stacked ? 'var(--color-so-card)' : undefined} isAnimationActive={false}>
                    {data.map(status => <Cell key={status.key} fill={barFill(status, batch.id, index)} />)}
                    <LabelList position="top" offset={20} className="fill-so-text text-[10px] font-semibold sm:text-xs"
                      valueAccessor={entry => {
                        const status = entry.payload as typeof data[number]
                        return status.batches.at(-1)?.id === batch.id ? formatFeePaise(status.feePaise) : ''
                      }} />
                    <LabelList position="top" offset={7} className="fill-so-muted text-[10px]"
                      valueAccessor={entry => {
                        const status = entry.payload as typeof data[number]
                        return status.batches.at(-1)?.id === batch.id ? countLabel(status.studentCount, 'student') : ''
                      }} />
                  </Bar>)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>}
      </div>
      <ul aria-label="Renewal urgency breakdown" className="grid grid-cols-3 gap-2 text-xs 2xl:grid-cols-1 2xl:border-l 2xl:border-so-border 2xl:pl-4">
        {pending.statuses.map(status => <li key={status.key} className="min-w-0">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-so-text">
            <ColorSwatch id={id + '-status-' + status.key} color={status.color} />{status.label}
          </p>
          <p className="text-so-muted">{formatFeePaise(status.feePaise)} · {countLabel(status.studentCount, 'student')}</p>
        </li>)}
      </ul>
    </div>
    {pending.batches.length > 0 && <ul aria-label="Renewal chart batches"
      className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-so-border pt-3 text-xs text-so-muted">
      {pending.batches.map((batch, index) => <li key={batch.id} className="inline-flex min-w-0 flex-wrap items-center gap-2">
        <ColorSwatch id={id + '-batch-' + batch.id} color="so-muted" pattern={stacked ? index : 0} />
        <span className="font-medium text-so-text">{batch.label}</span>
        <span>{formatFeePaise(batch.feePaise)} · {countLabel(batch.studentCount, 'student')}</span>
      </li>)}
    </ul>}
  </>
}

export function FeesSkeleton() {
  return <div className="space-y-8">
    <ReportChartSkeleton label="Loading fee charts" titles={['Fee Collection', 'Payment Mode']} />
    <div className={liveGridClass} aria-hidden="true">
      {['Partial Dues', 'Pending Membership Renewals'].map(title => (
        <div key={title} className="space-y-4 rounded-xl border border-so-border bg-so-card p-5 shadow-sm animate-pulse">
          <div className="h-5 w-44 rounded-lg bg-so-border" />
          <div className="h-72 w-full rounded-xl bg-so-surface" />
          <div className="h-4 w-32 rounded-lg bg-so-border" />
        </div>
      ))}
    </div>
  </div>
}
