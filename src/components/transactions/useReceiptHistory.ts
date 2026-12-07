'use client'

import { useEffect, useState } from 'react'
import { getPeriod } from '@/lib/period'
import type { Period, PeriodMode } from '@/lib/period'
import { coversReceiptPeriod, initialReceiptPeriod } from '@/lib/receipt-history'
import type { HistoryTab, ReceiptWindow } from '@/lib/receipt-history'
import { getTodayIST } from '@/lib/utils'
import type { TransactionScope } from './types'

const FRESH_FOR_MS = 60_000
const MAX_WINDOWS = 3
type Request = { tab: HistoryTab; period: Period; followToday: boolean; blocking: boolean }
type View = {
  periods: Record<HistoryTab, Period>
  windows: ReceiptWindow[]
  request: Request | null
  error: { request: Request; message: string; retryable: boolean } | null
}

class ReceiptReadError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

async function fetchWindow(scope: string, id: string | undefined, request: Request, signal: AbortSignal): Promise<ReceiptWindow> {
  const params = new URLSearchParams({ scope, mode: request.period.mode })
  if (id) params.set('id', id)
  if (!request.followToday) params.set('date', request.period.anchor)
  const response = await fetch('/api/transactions/coaching?' + params, { cache: 'no-store', signal })
  if (!response.ok) {
    const body: { error?: string } | null = await response.json().catch(() => null)
    throw new ReceiptReadError(body?.error ?? 'Could not load coaching fee receipts. Try again.', response.status)
  }
  return response.json()
}

function selectPeriod(view: View, tab: HistoryTab, period: Period, today: string, refreshIfStale: boolean, force = false): View {
  const covered = view.windows.find(window => coversReceiptPeriod(window, period))
  const stale = covered && (covered.today !== today || Date.now() - Date.parse(covered.refreshedAt) >= FRESH_FOR_MS)
  const request = !covered || force || (refreshIfStale && stale)
    ? { tab, period, followToday: !period.past && period.anchor === today, blocking: !covered }
    : null
  return { ...view, periods: covered ? { ...view.periods, [tab]: period } : view.periods, request, error: null }
}

export function useReceiptHistory(scope: TransactionScope, activeTab: HistoryTab | null, initialDateRange?: { from: string; to: string }) {
  const [view, setView] = useState<View>(() => {
    const today = getTodayIST()
    const period = initialReceiptPeriod(today, initialDateRange)
    return {
      periods: { recent: period, paid: period }, windows: [], error: null,
      request: activeTab ? { tab: activeTab, period, followToday: period.anchor === today, blocking: true } : null,
    }
  })
  const id = scope.kind === 'student' ? scope.studentId : scope.kind === 'batch' ? scope.batchId : undefined
  const kind = scope.kind
  const request = view.request

  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    void fetchWindow(kind, id, request, controller.signal).then(window => {
      if (controller.signal.aborted) return
      const period = getPeriod(request.period.mode, request.followToday ? undefined : request.period.anchor, window.today)
      if (!coversReceiptPeriod(window, period)) throw new Error('The requested period did not finish loading. Try again.')
      setView(previous => {
        if (previous.request !== request) return previous
        const windows = previous.windows.filter(cached => cached.range.start !== window.range.start || cached.range.end !== window.range.end)
        return {
          periods: { ...previous.periods, [request.tab]: period },
          windows: [window, ...windows].slice(0, MAX_WINDOWS), request: null, error: null,
        }
      })
    }).catch(error => {
      if (controller.signal.aborted) return
      const denied = error instanceof ReceiptReadError && (error.status === 401 || error.status === 403)
      setView(previous => previous.request === request ? {
        ...previous, windows: denied ? [] : previous.windows, request: null,
        error: { request, message: error instanceof Error ? error.message : 'Could not load coaching fee receipts.', retryable: !denied },
      } : previous)
    })
    return () => controller.abort()
  }, [id, kind, request])

  useEffect(() => {
    if (!activeTab) return
    const refresh = (force = false) => {
      const today = getTodayIST()
      setView(previous => {
        if (previous.request || previous.error) return previous
        const period = previous.periods[activeTab]
        const target = getPeriod(period.mode, period.past ? period.anchor : undefined, today)
        return selectPeriod(previous, activeTab, target, today, true, force)
      })
    }
    const onFocus = () => refresh()
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) refresh(true) }
    const onVisibility = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', onFocus)
    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [activeTab])

  const open = (tab: HistoryTab | null) => {
    const today = getTodayIST()
    setView(previous => {
      if (!tab) return { ...previous, request: null, error: null }
      const saved = previous.periods[tab]
      const period = getPeriod(saved.mode, saved.past ? saved.anchor : undefined, today)
      return selectPeriod(previous, tab, period, today, true)
    })
  }

  const navigate = (mode: PeriodMode, anchor: string) => {
    const today = getTodayIST()
    if (activeTab) setView(previous => selectPeriod(previous, activeTab, getPeriod(mode, anchor, today), today, false))
  }

  const invalidate = () => {
    const today = getTodayIST()
    setView(previous => {
      const cleared = { ...previous, windows: [], request: null, error: null }
      if (!activeTab) return cleared
      return selectPeriod(cleared, activeTab, previous.periods[activeTab], today, false)
    })
  }

  const period = view.periods[activeTab ?? 'recent']
  const data = activeTab ? view.windows.find(window => coversReceiptPeriod(window, period)) : undefined
  const error = activeTab === view.error?.request.tab ? view.error : null
  const loading = activeTab === request?.tab ? request : null
  const retry = error?.retryable ? () => setView(previous => ({ ...previous, request: { ...error.request }, error: null })) : undefined
  return { period, data, loading, error, retry, navigate, open, invalidate }
}
