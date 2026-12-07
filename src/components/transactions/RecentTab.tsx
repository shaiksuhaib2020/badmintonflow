import { Trash2 } from 'lucide-react'
import ReceiptTable from './ReceiptTable'
import type { TransactionTabProps } from './types'

export default function RecentTab({ rows, expanded, onVoid }: TransactionTabProps) {
  return <ReceiptTable rows={rows} expanded={expanded} emptyMessage="No receipts found"
    actions={row => row.receipt.status !== 'deleted' && onVoid && (
      <button type="button" onClick={() => onVoid(row)} title="Void receipt" aria-label={`Void receipt for ${row.student.name}`}
        className="rounded-md p-1.5 text-so-muted transition-colors hover:bg-red-50 hover:text-red-500">
        <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      </button>
    )} />
}
