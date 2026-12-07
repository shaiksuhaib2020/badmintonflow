import type { DashboardPeriod } from '@/lib/types/dashboard'

export const collectionsHref = (period: DashboardPeriod) =>
  '/transactions?' + new URLSearchParams({ from: period.start, to: period.through })

export const accountsHref = (period: DashboardPeriod, tab: 'expenses' | 'income') =>
  '/accounts?' + new URLSearchParams({ tab, mode: period.mode, date: period.anchor })

export const attendanceHref = (period: DashboardPeriod) =>
  '/reports?' + new URLSearchParams({ tab: 'attendance', mode: period.mode, date: period.anchor })
