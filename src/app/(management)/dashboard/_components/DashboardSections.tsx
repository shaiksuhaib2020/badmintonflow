'use client'

import { useEffect, useState, useTransition } from 'react'
import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import PeriodNavigation, { periodButtonClass } from '@/components/ui/PeriodNavigation'
import { DASHBOARD_MODES } from '@/lib/dashboard/period'
import type { DashboardOverviewPeriod } from '@/lib/dashboard/period'
import type { Period } from '@/lib/period'
import { getTodayIST } from '@/lib/utils'

export default function DashboardSections({ day, period, today, daily, overview }: {
  day: Period<'day'>
  period: DashboardOverviewPeriod
  today: string
  daily: ReactNode
  overview: ReactNode
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [dailyExpanded, setDailyExpanded] = useState(true)
  useEffect(() => {
    const checkDate = () => { if (getTodayIST() !== today) router.refresh() }
    window.addEventListener('focus', checkDate)
    return () => window.removeEventListener('focus', checkDate)
  }, [router, today])
  const navigate = (date: string, mode: DashboardOverviewPeriod['mode'], anchor: string) => {
    const params = new URLSearchParams({ mode })
    if (date !== today) params.set('day', date)
    if (anchor !== today) params.set('date', anchor)
    startTransition(() => router.replace('/dashboard?' + params.toString(), { scroll: false }))
  }
  const showDay = (date: string) => navigate(date, period.mode, period.anchor)
  const next = day.next
  const dailyPanelClass = `grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 ${dailyExpanded
    ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`

  return <>
    <section aria-labelledby="daily-report-title" aria-busy={pending} className="bg-so-card border border-so-border rounded-xl shadow-sm p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="daily-report-title" className="text-sm font-semibold text-so-text">
          <button type="button" aria-expanded={dailyExpanded} aria-controls="daily-report-date daily-report-content"
            onClick={() => setDailyExpanded(expanded => !expanded)}
            className="inline-flex items-center gap-1.5 rounded-md py-1 pr-2 hover:bg-so-surface focus-visible:outline-2 focus-visible:outline-so-accent">
            <ChevronRight aria-hidden="true" strokeWidth={1.75}
              className={`w-4 h-4 shrink-0 text-so-muted motion-safe:transition-transform ${dailyExpanded ? 'rotate-90' : ''}`} />
            Daily Report
          </button>
        </h2>
        <div id="daily-report-date" inert={!dailyExpanded} aria-hidden={!dailyExpanded} className={dailyPanelClass}>
          <div className="min-h-0 overflow-hidden">
            <div role="group" aria-label="Daily report date" aria-busy={pending} className="flex flex-wrap items-center gap-2 p-0.5">
              <button type="button" aria-label="Previous day" disabled={pending} className={periodButtonClass} onClick={() => showDay(day.previous)}>
                <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              </button>
              <span className="text-sm font-medium text-so-text" aria-live="polite">{day.label}</span>
              <button type="button" aria-label="Next day" disabled={pending || next === null} className={periodButtonClass} onClick={() => { if (next) showDay(next) }}>
                <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              </button>
              {day.anchor === today
                ? <span className="rounded-full bg-so-emerald-subtle px-3 py-1.5 text-xs font-semibold text-so-emerald">Today (Live)</span>
                : <button type="button" disabled={pending} onClick={() => showDay(today)}
                  className="rounded-full border border-so-border px-3 py-1.5 text-xs font-semibold text-so-accent hover:border-so-accent disabled:opacity-50">Jump to Today</button>}
            </div>
          </div>
        </div>
      </div>
      <div id="daily-report-content" inert={!dailyExpanded} aria-hidden={!dailyExpanded} className={dailyPanelClass}>
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">{daily}</div>
        </div>
      </div>
    </section>
    <section aria-labelledby="dashboard-overview-title" aria-busy={pending} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="dashboard-overview-title" className="text-sm font-semibold text-so-text">Period Overview</h2>
        <PeriodNavigation period={period} modes={DASHBOARD_MODES} pending={pending}
          filtersLabel="Overview filters" periodLabel="Overview period"
          onNavigate={(mode, anchor) => navigate(day.anchor, mode, anchor)}>
          <button type="button" disabled={pending} aria-label="Refresh dashboard" className={periodButtonClass}
            onClick={() => startTransition(() => router.refresh())}>
            <RefreshCw className={`w-4 h-4 shrink-0 ${pending ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
        </PeriodNavigation>
      </div>
      {overview}
    </section>
  </>
}
