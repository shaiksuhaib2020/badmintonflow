import type { AccountsReport, AccountsWindow } from '@/lib/reports/accounts'
import type { ReportMode, ReportPeriod } from '@/lib/reports/period'
import { readReportJson } from '../report-client'

export async function fetchAccountsWindow(mode: ReportMode, date: string | null, signal: AbortSignal) {
  const params = new URLSearchParams({ view: 'window', mode })
  if (date !== null) params.set('date', date)
  const { window } = await readReportJson<{ window: AccountsWindow }>('accounts', params, signal)
  return window
}

export function fetchAccountsExport(period: ReportPeriod, signal: AbortSignal) {
  const params = new URLSearchParams({ view: 'period', mode: period.mode, date: period.anchor })
  return readReportJson<{ period: ReportPeriod; refreshedAt: string; report: AccountsReport }>('accounts', params, signal)
}
