import ReceiptTable from './ReceiptTable'
import ReminderLink from './ReminderLink'
import { getPartialReminder } from './transaction-utils'
import type { PartialTabProps } from './types'

export default function PartialTab({ rows, today, expanded, onSettle }: PartialTabProps) {
  return <ReceiptTable rows={rows} expanded={expanded} emptyMessage="No outstanding partial payments" outstandingAsOf={today}
    actions={row => <div className="flex flex-wrap items-center justify-end gap-2">
      {onSettle && <button type="button" onClick={() => onSettle(row)}
        className="whitespace-nowrap rounded-lg bg-so-accent px-4 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90">
        Collect Remaining
      </button>}
      <ReminderLink phone={row.student.phone} name={row.student.name} message={getPartialReminder(row)} />
    </div>} />
}
