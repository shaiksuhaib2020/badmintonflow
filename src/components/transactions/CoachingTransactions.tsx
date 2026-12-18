'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FoldHorizontal, Search, UnfoldHorizontal } from 'lucide-react'
import PeriodNavigation from '@/components/ui/PeriodNavigation'
import { PERIOD_MODES } from '@/lib/period'
import { selectHistoryRows } from '@/lib/receipt-history'
import { formatReportRefreshTime } from '@/lib/reports/period'
import type { Student } from '@/lib/types/students'
import { formatCoachingFee, getTodayIST } from '@/lib/utils'
import { voidPayment } from '@/app/(management)/students/actions'
import FeeReceiptModal from '@/components/transactions/FeeReceiptModal'
import DueClearanceModal from '@/components/transactions/DueClearanceModal'
import RecentTab from './RecentTab'
import PaidTab from './PaidTab'
import PendingTab from './PendingTab'
import PartialTab from './PartialTab'
import type { HistoryReceiptRow, LiveTransactionTab, ReceiptRow, TransactionScope } from './types'
import { getCoachingTransactionData } from './transaction-data'
import { useReceiptHistory } from './useReceiptHistory'

type Tab = 'recent' | 'paid' | LiveTransactionTab

const historyTabFor = (tab: Tab) => tab === 'recent' || tab === 'paid' ? tab : null

export default function CoachingTransactions({ students, scope, initialDateRange, initialLiveTab }: {
  students: Student[]; scope: TransactionScope; initialDateRange?: { from: string; to: string }; initialLiveTab?: LiveTransactionTab
}) {
  const router = useRouter()
  const tableId = useId()
  const [tab, setTab] = useState<Tab>(initialLiveTab ?? 'recent')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [feeTargetId, setFeeTargetId] = useState<string | null>(null)
  const [clearanceTarget, setClearanceTarget] = useState<ReceiptRow | null>(null)
  const [voidTarget, setVoidTarget] = useState<HistoryReceiptRow | null>(null)
  const [voiding, setVoiding] = useState(false)
  const [error, setError] = useState('')

  const today = getTodayIST()
  const feeTarget = students.find(student => student.id === feeTargetId)
  const historyTab = historyTabFor(tab)
  const history = useReceiptHistory(scope, historyTab, initialDateRange)
  const historyRows = historyTab && history.data ? selectHistoryRows(history.data, history.period, historyTab, search) : null
  const live = historyTab ? null : getCoachingTransactionData(students, scope, search)
  const selectTab = (next: Tab) => {
    if (tab === next) return
    history.open(historyTabFor(next))
    setExpanded(false)
    setTab(next)
  }

  const confirmVoid = async () => {
    if (!voidTarget || voiding) return
    setVoiding(true)
    setError('')
    try {
      await voidPayment(voidTarget.receipt.id, voidTarget.student.id)
      setVoidTarget(null)
      history.invalidate()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not void receipt')
    } finally {
      setVoiding(false)
    }
  }

  const refresh = () => {
    setFeeTargetId(null)
    setClearanceTarget(null)
    history.invalidate()
    router.refresh()
  }
  const tabLabels: Record<Tab, string> = { recent: 'Recent', paid: 'Paid', pending: 'Pending', partial: 'Partially Paid' }

  return <div className="min-w-0">
      <div className="flex items-center gap-2 border-b border-so-border mb-6">{(['recent', 'paid', 'pending', 'partial'] as Tab[]).map(value => <button type="button" key={value} onClick={() => selectTab(value)} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize ${tab === value ? 'border-so-accent text-so-accent' : 'border-transparent text-so-muted hover:text-so-text'}`}>{tabLabels[value]}</button>)}</div>
      <div className="flex flex-col md:flex-row md:flex-wrap md:items-center gap-3 mb-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-so-muted" strokeWidth={1.75} /><input aria-label="Search fee transactions" type="text" placeholder="Search by name or phone..." value={search} onChange={e => setSearch(e.target.value)} className="w-full bg-white border border-so-border rounded-lg pl-9 pr-4 py-2 text-sm text-so-text placeholder:text-so-muted focus:outline-none focus:border-so-accent" /></div>
          {tab !== 'pending' && <button type="button" aria-expanded={expanded} aria-controls={tableId}
            onClick={() => setExpanded(value => !value)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-so-border bg-so-card px-2.5 py-2 text-sm font-medium text-so-muted transition-colors hover:border-so-accent hover:text-so-accent focus-visible:outline-so-accent">
            {expanded ? <FoldHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.75} /> : <UnfoldHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.75} />}
            {expanded ? 'Collapse' : 'Expand'}
          </button>}
        </div>
        {historyTab && <PeriodNavigation period={history.period} modes={PERIOD_MODES} onNavigate={history.navigate}
          filtersLabel={tabLabels[historyTab] + ' receipt dates'} pending={history.loading?.blocking}
          loadingLabel={history.loading ? (history.loading.blocking ? `Loading ${history.loading.period.label}…` : 'Refreshing receipts…') : undefined} />}
      </div>
      {history.data && <p className="mb-3 text-xs text-so-muted">Data refreshed <time dateTime={history.data.refreshedAt}>{formatReportRefreshTime(history.data.refreshedAt)}</time></p>}
      {history.error && <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-so-border bg-so-card p-4">
        <p role="alert" className="text-sm text-so-red">{history.error.message}</p>
        {history.retry && <button type="button" onClick={history.retry} className="rounded-lg border border-so-border px-4 py-2 text-sm font-medium text-so-accent hover:border-so-accent">Try again</button>}
      </div>}
      {tab === 'pending' && live && <PendingTab today={today} students={live.pendingStudents} onCollect={student => setFeeTargetId(student.id)} />}
      {tab !== 'pending' && <div id={tableId}>
        {tab === 'recent' && historyRows && <RecentTab rows={historyRows} expanded={expanded} onVoid={setVoidTarget} />}
        {tab === 'paid' && historyRows && <PaidTab rows={historyRows} expanded={expanded} onVoid={setVoidTarget} />}
        {tab === 'partial' && live && <PartialTab today={today} rows={live.partialRows} expanded={expanded} onSettle={setClearanceTarget} />}
      </div>}
      {tab === 'partial' && live && <p className="text-xs text-so-muted mt-4">Outstanding across visible receipts: {formatCoachingFee(live.partialRows.reduce((sum, row) => sum + row.receipt.remainingAmount, 0))}</p>}
      {error && <p role="alert" className="text-sm text-so-red mt-4">{error}</p>}
      {feeTarget && <FeeReceiptModal student={feeTarget} onClose={() => setFeeTargetId(null)} onSuccess={refresh} />}
      {clearanceTarget && <DueClearanceModal student={clearanceTarget.student} receipt={clearanceTarget.receipt} onClose={() => setClearanceTarget(null)} onSuccess={refresh} />}
      {voidTarget && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"><div className="relative bg-so-card border border-so-border rounded-2xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl"><div className="px-6 py-5 space-y-5"><h2 className="text-lg font-bold text-so-text">Void receipt?</h2><p className="text-sm text-so-muted">This will void {formatCoachingFee(voidTarget.receipt.amount)} received from {voidTarget.student.name}. If it is a due clearance, the balance returns to the original receipt.</p>{error && <p role="alert" className="text-sm text-so-red">{error}</p>}</div><div className="px-6 py-4 border-t border-so-border flex justify-end gap-3"><button onClick={() => {setVoidTarget(null); setError('')}} className="px-4 py-2.5 border border-so-border text-so-muted rounded-lg text-sm font-medium hover:border-so-accent hover:text-so-text transition-colors">Cancel</button><button disabled={voiding} onClick={confirmVoid} className="px-5 py-2.5 bg-so-accent text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">{voiding ? 'Voiding...' : 'Void Receipt'}</button></div></div></div>}
  </div>
}
