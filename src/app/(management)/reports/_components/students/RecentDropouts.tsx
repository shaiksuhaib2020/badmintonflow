'use client'

import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { periodButtonClass } from '@/components/ui/PeriodNavigation'
import { studentReportDate } from '@/lib/reports/students'
import type { StudentsReportView } from './useStudentsReport'

export default function RecentDropouts({ period, state, onNavigate }: {
  period: StudentsReportView['dropoutPeriod']
  state: StudentsReportView['dropouts']
  onNavigate: StudentsReportView['navigateDropouts']
}) {
  const rows = state.result?.data.rows ?? []
  return <section aria-labelledby="recent-dropouts-title" className="bg-so-card border border-so-border rounded-xl shadow-sm overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div>
        <h2 id="recent-dropouts-title" className="text-sm font-semibold text-so-text">Recent Dropouts</h2>
        <p className="text-xs text-so-muted">Dropout dates currently on file</p>
      </div>
      <div role="group" aria-label="Dropout month" className="flex items-center gap-2">
        <button type="button" aria-label="Previous dropout month" className={periodButtonClass} onClick={() => onNavigate(period.previous)}>
          <ChevronLeft className="size-4" strokeWidth={1.75} />
        </button>
        <span aria-live="polite" className="min-w-28 text-center text-sm font-medium text-so-text">{period.label}</span>
        <button type="button" aria-label="Next dropout month" disabled={!period.next} className={periodButtonClass}
          onClick={() => period.next && onNavigate(period.next)}>
          <ChevronRight className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
    {state.loading && <p role="status" className="px-5 py-8 text-sm text-so-muted">Loading dropouts…</p>}
    {state.error && <div className="flex items-center justify-between gap-4 px-5 py-4">
      <p role="alert" className="text-sm text-so-red">{state.error}</p>
      <button type="button" onClick={state.refresh}
        className="shrink-0 rounded-lg border border-so-border px-4 py-2 text-sm font-medium text-so-muted hover:border-so-accent hover:text-so-text">Try again</button>
    </div>}
    {state.result && (rows.length === 0 ? <p className="px-5 py-8 text-sm text-so-muted">No dropouts recorded in {period.label}.</p> :
      <div className="overflow-x-auto">
        <table aria-labelledby="recent-dropouts-title" className="w-full text-left text-sm [&_td]:px-5 [&_td]:py-3">
          <thead className="bg-so-surface border-b border-so-border text-xs font-semibold text-so-muted uppercase tracking-wider">
            <tr>
              {['Student', 'Phone Number', 'Dropout Date', 'Reason'].map(label => <th key={label} scope="col" className="whitespace-nowrap px-5 py-3">{label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-so-border">
            {rows.map(row => <tr key={row.id}>
              <td><Link href={`/students/${row.id}`} className="font-medium text-so-accent">{row.name}</Link></td>
              <td className="whitespace-nowrap tabular-nums">{row.phone ?? 'Not recorded'}</td>
              <td className="whitespace-nowrap">{studentReportDate(row.date)}</td>
              <td className="whitespace-pre-line wrap-anywhere">{row.reason ?? 'Not recorded'}</td>
            </tr>)}
          </tbody>
        </table>
      </div>)}
  </section>
}
