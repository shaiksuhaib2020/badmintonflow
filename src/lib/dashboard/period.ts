import { getPeriod } from '@/lib/period'

export function getDashboardPeriod(modeValue: string | undefined, dateValue: string | undefined, today: string) {
  return getPeriod(modeValue === 'month' ? 'month' : 'week', dateValue, today)
}

export const DASHBOARD_MODES = ['week', 'month'] as const
export type DashboardOverviewPeriod = ReturnType<typeof getDashboardPeriod>

export function readDashboardPeriods(params: Record<string, string | string[] | undefined>, today: string) {
  const text = (value: string | string[] | undefined) => typeof value === 'string' ? value : undefined
  const legacyDay = params.mode === 'day' ? text(params.date) : undefined
  return {
    day: getPeriod('day', text(params.day) ?? legacyDay, today),
    period: getDashboardPeriod(text(params.mode), params.mode === 'day' ? undefined : text(params.date), today),
  }
}
