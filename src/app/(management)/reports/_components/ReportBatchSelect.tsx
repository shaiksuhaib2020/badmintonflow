import { ChevronDown, Layers } from 'lucide-react'

export default function ReportBatchSelect({ value, batches, disabled, onChange, label = 'Batch' }: {
  value: string; batches: { id: string; label: string }[]; disabled: boolean; onChange: (id: string) => void; label?: string
}) {
  return <div className="relative min-w-0">
    <Layers className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" strokeWidth={1.75} />
    <select aria-label={label} value={value} disabled={disabled || batches.length === 0} onChange={event => onChange(event.target.value)}
      className="max-w-full cursor-pointer appearance-none rounded-lg border border-so-border bg-so-card py-2 pl-9 pr-8 text-sm text-so-text shadow-sm focus:border-so-accent focus:outline-none disabled:opacity-50">
      <option value="all">All Batches</option>
      {value !== 'all' && !batches.some(batch => batch.id === value) && <option value={value}>Batch unavailable</option>}
      {batches.map(batch => <option key={batch.id} value={batch.id}>{batch.label}</option>)}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" strokeWidth={1.75} />
  </div>
}
