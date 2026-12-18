import type { ReactNode } from 'react'
import { formatCoachingFee } from '@/lib/utils'
import { formatOutstandingAge, formatReceiptCoverage, formatTransactionDate } from './transaction-utils'
import type { HistoryReceiptRow } from './types'
import styles from './receipt-table.module.css'

const primaryHeaders = ['Student Name', 'Phone Number', 'Amount Paid', 'Payment Date', 'Next Due Date', 'Mode of Payment', 'Actions']
const detailColumns = [
  { label: 'Payment For (Coverage)', className: styles.coverage, value: formatReceiptCoverage },
  { label: 'Transaction ID', className: styles.reference, value: (receipt: HistoryReceiptRow['receipt']) => receipt.transactionId || '-' },
  { label: 'Notes', className: styles.notes, value: (receipt: HistoryReceiptRow['receipt']) => receipt.note?.trim() ? receipt.note : '-' },
]
const headerClass = 'px-3 py-3 text-xs font-semibold uppercase tracking-wider text-so-muted'

export default function ReceiptTable<Row extends HistoryReceiptRow>({ rows, expanded, emptyMessage, outstandingAsOf, actions }: {
  rows: Row[]
  expanded: boolean
  emptyMessage: string
  outstandingAsOf?: string
  actions: (row: Row) => ReactNode
}) {
  if (rows.length === 0) return <div className="flex flex-col items-center justify-center py-20">
    <p className="font-medium text-so-text">{emptyMessage}</p>
  </div>

  return <div className="min-h-[400px] overflow-hidden rounded-xl border border-so-border bg-so-card shadow-sm">
    {expanded && <p className="border-b border-so-border px-3 py-2 text-xs text-so-muted">Scroll right for receipt details.</p>}
    <div className={`${styles.scroller} overflow-x-auto focus-visible:outline-so-accent`} tabIndex={0} role="region" aria-label="Scrollable fee receipts">
      <table className={`${styles.table} text-sm`} data-expanded={expanded} data-partial={!!outstandingAsOf}>
        <colgroup>
          <col span={6} />
          <col className={styles.actions} />
          {detailColumns.map(column => <col key={column.label} className={`${styles.detailTrack} ${column.className}`} />)}
        </colgroup>
        <thead>
          <tr className="border-b border-so-border bg-so-surface">
            {primaryHeaders.map(label => <th key={label} scope="col" className={headerClass + (label === 'Actions' ? ' text-right' : ' text-left')}>{label}</th>)}
            {detailColumns.map(column => <th key={column.label} scope="col" aria-hidden={!expanded}
              className={`${headerClass} ${styles.detailCell} ${column.className} text-left`}>
              <span>{column.label}</span>
            </th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-so-border">
          {rows.map(row => {
            const { student, receipt } = row
            const voided = receipt.status === 'deleted'
            const outstandingAge = outstandingAsOf && formatOutstandingAge(receipt.date, outstandingAsOf)
            return <tr key={receipt.id} className="transition-colors hover:bg-so-surface/50">
              <td className="px-3 py-3 font-medium text-so-text [overflow-wrap:anywhere]">{student.name}</td>
              <td className="whitespace-nowrap px-3 py-3 text-so-muted">{student.phone || '-'}</td>
              <td className={`whitespace-nowrap px-3 py-3 font-bold ${voided ? 'text-so-muted' : 'text-so-emerald'}`}>
                {voided && <span className="block text-so-red line-through">Voided</span>}
                {voided && 'Original amount: '}
                {formatCoachingFee(receipt.amount)}
                {!voided && receipt.remainingAmount > 0 && <span className="block text-xs font-medium text-so-yellow">Due {formatCoachingFee(receipt.remainingAmount)}</span>}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-so-muted">
                {formatTransactionDate(receipt.date)}
                {outstandingAge && <span className="block text-xs">{outstandingAge}</span>}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-so-muted">{formatTransactionDate(receipt.coveredUntil)}</td>
              <td className="px-3 py-3 capitalize text-so-muted">{receipt.paymentMethod || 'Unspecified'}</td>
              <td className="px-3 py-3 text-right">{actions(row)}</td>
              {detailColumns.map(column => <td key={column.label} aria-hidden={!expanded}
                className={`${styles.detailCell} ${column.className} text-so-muted`}>
                <span>{column.value(receipt)}</span>
              </td>)}
            </tr>
          })}
        </tbody>
      </table>
    </div>
  </div>
}
