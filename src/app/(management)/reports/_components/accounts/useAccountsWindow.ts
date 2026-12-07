'use client'

import { useReportWindow } from '../useReportWindow'
import { fetchAccountsWindow } from './accounts-client'

export function useAccountsWindow(active: boolean) {
  return useReportWindow(active, fetchAccountsWindow, 'accounts')
}
