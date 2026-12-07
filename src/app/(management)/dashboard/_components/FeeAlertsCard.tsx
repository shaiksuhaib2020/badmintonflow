'use client'

import { useState } from 'react'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import Card from '@/components/ui/Card'
import ReminderLink from '@/components/transactions/ReminderLink'
import type { FeeAlertStatus, LiveDashboard } from '@/lib/dashboard/metrics'
import { formatReportPaise } from '@/lib/reports/period'
import { DetailLink, countLabel } from './DashboardDetails'

const PREVIEW_LIMIT = 5
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'dueSoon', label: 'Due Soon' },
] as const
type Filter = typeof FILTERS[number]['id']
type Alert = LiveDashboard['followUps'][number]['alerts'][number]

const STATUS: Record<FeeAlertStatus, { label: string; color: string }> = {
  overdue: { label: 'Overdue', color: 'bg-so-red-subtle text-so-red' },
  dueSoon: { label: 'Due Soon', color: 'bg-so-yellow-subtle text-so-yellow' },
  dueLater: { label: 'Due Later', color: 'bg-so-surface text-so-muted' },
  noDueDate: { label: 'No due date', color: 'bg-so-surface text-so-muted' },
}

function reminderMessage(name: string, alert: Alert, amount: string, date: string | null) {
  return alert.kind === 'renewal'
    ? `Hello ${name}, your coaching renewal date is ${date}. The renewal fee on file is ${amount}. Please contact the academy to arrange renewal. Thank you.`
    : `Hello ${name}, your coaching fee ${alert.receiptCount === 1 ? 'receipt has' : 'receipts have'} an outstanding balance of ${amount}. Please contact the academy to arrange payment. Thank you.`
}

export default function FeeAlertsCard({ followUps, totalOutstanding, outstandingStudents }:
  Pick<LiveDashboard, 'followUps' | 'totalOutstanding' | 'outstandingStudents'>
) {
  const [filter, setFilter] = useState<Filter>('all')
  const [expanded, setExpanded] = useState(false)
  const selected = filter === 'all' ? followUps : followUps.flatMap(student => {
    const alerts = student.alerts.filter(alert => alert.status === filter)
    return alerts.length ? [{ ...student, alerts }] : []
  })
  const shown = expanded ? selected : selected.slice(0, PREVIEW_LIMIT)
  const more = selected.length - PREVIEW_LIMIT
  const followUpCount = countLabel(followUps.length, 'student')

  return <Card title="Fee Alerts & Due Renewals" note={`${followUpCount} ${followUps.length === 1 ? 'needs' : 'need'} follow-up`}>
    {outstandingStudents > 0 && <p className="mb-3 text-xs text-so-muted">
      <span className="font-semibold text-so-text">{formatReportPaise(totalOutstanding)} unpaid</span> across {countLabel(outstandingStudents, 'student')}
    </p>}
    {followUps.length > 0 && <div role="group" aria-label="Fee alert status" className="mb-2 flex flex-wrap gap-2">
      {FILTERS.map(option => {
        const count = option.id === 'all' ? followUps.length
          : followUps.filter(student => student.alerts.some(alert => alert.status === option.id)).length
        const color = option.id === 'all' ? 'bg-so-accent-subtle text-so-accent' : STATUS[option.id].color
        return <button key={option.id} type="button" aria-pressed={filter === option.id}
          onClick={() => { setFilter(option.id); setExpanded(false) }}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${filter === option.id
            ? 'border-current ' + color : 'border-so-border text-so-muted hover:border-so-accent'}`}>
          {option.label} ({count})
        </button>
      })}
    </div>}
    {shown.length === 0 ? <p className="py-6 text-sm text-so-muted" role="status">
      {filter === 'all' ? 'No unpaid balances or renewals need follow-up.' : filter === 'overdue' ? 'No overdue fees.' : 'No fees due soon.'}
    </p> : <ul className="divide-y divide-so-border-subtle">
      {shown.map(student => <li key={student.studentId} className="py-3">
        <Link href={'/students/' + student.studentId} prefetch={false} className="break-words text-sm font-semibold text-so-text hover:text-so-accent">
          {student.name}
        </Link>
        <p className="text-xs text-so-muted">{student.batch}</p>
        <div className="mt-2 space-y-2">
          {student.alerts.map(alert => {
            const status = STATUS[alert.status]
            const amount = formatReportPaise(alert.amount)
            const dueDate = alert.dueDate ? format(parseISO(alert.dueDate), 'd MMM yyyy') : null
            return <div key={alert.kind + '-' + alert.status} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-so-surface/50 px-3 py-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-semibold tabular-nums text-so-text">{amount}</span>
                  <span className="text-xs text-so-muted">{alert.kind === 'balance' ? 'Unpaid balance' : 'Renewal fee'}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`inline-flex items-center rounded px-2 py-0.5 font-medium ${status.color}`}>{status.label}</span>
                  {alert.dueDate && <span className="text-so-muted">{alert.receiptCount > 1 ? 'Earliest due ' : 'Due '}<time dateTime={alert.dueDate}>{dueDate}</time></span>}
                </div>
              </div>
              <ReminderLink phone={student.phone} name={student.name} message={reminderMessage(student.name, alert, amount, dueDate)} />
            </div>
          })}
        </div>
      </li>)}
    </ul>}
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-so-border pt-4">
      {more > 0 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}
        className="text-sm font-medium text-so-accent hover:underline">{expanded ? 'Show fewer' : `Show ${more} more`}</button>}
      <DetailLink href="/transactions?tab=pending">Open Pending in Fee Transactions</DetailLink>
      {outstandingStudents > 0 && <DetailLink href="/transactions?tab=partial">View Partially Paid</DetailLink>}
    </div>
  </Card>
}
