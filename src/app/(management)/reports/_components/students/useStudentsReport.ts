'use client'

import { useCallback, useEffect, useState } from 'react'
import { getPeriod } from '@/lib/period'
import { getStudentReportPeriod } from '@/lib/reports/students'
import type { GrowthMonths, StudentReportDropouts, StudentReportEvents, StudentReportSnapshot } from '@/lib/reports/students'
import { getTodayIST } from '@/lib/utils'
import { readReportJson, ReportReadError } from '../report-client'

type ReportData<T> = { data: T; refreshedAt: string }
type Response<T> = { key: string; result: ReportData<T> | null; error: string | null }

function useStudentReportData<T>(active: boolean, params: string) {
  const [revision, setRevision] = useState(0)
  const [response, setResponse] = useState<Response<T> | null>(null)
  const key = `${params}|${revision}`
  const refresh = useCallback(() => setRevision(value => value + 1), [])
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    readReportJson<ReportData<T>>('students', new URLSearchParams(params), controller.signal).then(result => {
      if (!controller.signal.aborted) setResponse({ key, result, error: null })
    }).catch(error => {
      if (controller.signal.aborted) return
      setResponse({ key, result: null, error: error instanceof ReportReadError ? error.message : 'Could not load the students report. Try again.' })
    })
    return () => controller.abort()
  }, [active, params, key])

  const current = response?.key === key ? response : null
  return { result: current?.result ?? null, error: current?.error ?? null, loading: active && !current, refresh }
}

export function useStudentsReport(active: boolean) {
  const [selection, setSelection] = useState<{ months: GrowthMonths; date: string | null }>({ months: 6, date: null })
  const [dropoutMonth, setDropoutMonth] = useState<string | null>(null)
  const [anchorToday, setAnchorToday] = useState(getTodayIST)
  const period = getStudentReportPeriod(selection.months, selection.date, anchorToday)
  const dropoutPeriod = getPeriod('month', dropoutMonth ?? undefined, anchorToday)
  const params = new URLSearchParams({ view: 'events', months: String(selection.months) })
  if (selection.date) params.set('date', period.anchor)
  const events = useStudentReportData<StudentReportEvents>(active, params.toString())
  const dropoutParams = new URLSearchParams({ view: 'dropouts' })
  if (dropoutMonth) dropoutParams.set('date', dropoutPeriod.start)
  const dropouts = useStudentReportData<StudentReportDropouts>(active, dropoutParams.toString())
  const snapshot = useStudentReportData<StudentReportSnapshot>(active, 'view=snapshot')
  const refreshEvents = events.refresh
  const refreshDropouts = dropouts.refresh
  const refreshSnapshot = snapshot.refresh

  const refresh = useCallback(() => {
    setAnchorToday(getTodayIST())
    refreshEvents()
    refreshDropouts()
    refreshSnapshot()
  }, [refreshEvents, refreshDropouts, refreshSnapshot])

  useEffect(() => {
    if (!active) return
    const onFocus = () => {
      if (getTodayIST() !== anchorToday) refresh()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [active, anchorToday, refresh])

  const navigate = (months: GrowthMonths, date: string) => {
    const currentMonth = getStudentReportPeriod(months, null, anchorToday).anchor
    setSelection({ months, date: date === currentMonth ? null : date })
  }
  const navigateDropouts = (date: string) => {
    const currentMonth = getPeriod('month', undefined, anchorToday).start
    setDropoutMonth(date === currentMonth ? null : date)
  }
  return {
    period: events.result?.data.period ?? period, events, snapshot, navigate, refresh,
    dropoutPeriod: dropouts.result?.data.period ?? dropoutPeriod, dropouts, navigateDropouts,
  }
}

export type StudentsReportView = ReturnType<typeof useStudentsReport>
