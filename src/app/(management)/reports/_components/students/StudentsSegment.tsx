'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { periodButtonClass } from '@/components/ui/PeriodNavigation'
import { studentReportDate } from '@/lib/reports/students'
import { ReportChartSkeleton } from '../ReportCharts'
import RecentDropouts from './RecentDropouts'
import StudentAgeDistribution from './StudentAgeDistribution'
import StudentEvents from './StudentEvents'
import type { StudentsReportView } from './useStudentsReport'

function ReportError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="flex items-center justify-between gap-4 rounded-xl border border-so-border bg-so-card p-5 shadow-sm">
    <p role="alert" className="text-sm text-so-red">{message}</p>
    <button type="button" onClick={retry}
      className="px-4 py-2 border border-so-border text-so-muted rounded-lg text-sm font-medium hover:border-so-accent hover:text-so-text transition-colors">Try again</button>
  </div>
}

export default function StudentsSegment({ report }: { report: StudentsReportView }) {
  const { period, events, dropoutPeriod, dropouts, snapshot, navigate, navigateDropouts } = report
  return <div className="space-y-8">
    <section aria-labelledby="student-activity" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="student-activity" className="text-sm font-semibold text-so-text">Enrollment activity</h2>
          <p className="text-xs text-so-muted">Records through {studentReportDate(period.through)}</p>
        </div>
        <div role="group" aria-label="Enrollment activity period" aria-busy={events.loading} className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {([3, 6] as const).map(months => <button key={months} type="button" aria-pressed={period.months === months}
              onClick={() => navigate(months, period.anchor)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${period.months === months
                ? 'bg-so-accent text-so-accent-text' : 'border border-so-border text-so-muted hover:border-so-accent'}`}>{months}M</button>)}
          </div>
          <div className="flex min-w-0 max-w-full items-center gap-2">
            <button type="button" aria-label="Previous enrollment period" className={periodButtonClass} onClick={() => navigate(period.months, period.previous)}>
              <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            </button>
            <span aria-live="polite" className="text-sm font-medium text-so-text">{period.label}</span>
            <button type="button" aria-label="Next enrollment period" disabled={period.next === null} className={periodButtonClass}
              onClick={() => period.next && navigate(period.months, period.next)}>
              <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
      {events.error && <ReportError message={events.error} retry={events.refresh} />}
      {events.loading && <ReportChartSkeleton label="Loading enrollment activity" titles={['Net Growth', 'Enrollment Sources']} />}
      {events.result && <StudentEvents events={events.result.data} />}
    </section>
    {snapshot.error && <ReportError message={snapshot.error} retry={snapshot.refresh} />}
    {snapshot.loading && <div role="status" className="bg-so-card border border-so-border rounded-xl shadow-sm p-5 text-sm text-so-muted">Loading age distribution…</div>}
    {snapshot.result && <StudentAgeDistribution snapshot={snapshot.result.data} />}
    <RecentDropouts period={dropoutPeriod} state={dropouts} onNavigate={navigateDropouts} />
  </div>
}
