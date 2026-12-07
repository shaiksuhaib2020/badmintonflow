import { ChevronDown } from 'lucide-react'
import { FEES_LIVE_PERIODS } from '@/lib/reports/fees'
import type { FeesLivePeriod } from '@/lib/reports/fees'

export default function FeesLivePeriodSelect({ label, value, onChange }: {
  label: string
  value: FeesLivePeriod
  onChange: (period: FeesLivePeriod) => void
}) {
  return <div className="relative min-w-0">
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value as FeesLivePeriod)}
      className="max-w-full cursor-pointer appearance-none rounded-lg border border-so-border bg-so-card py-2 pl-3 pr-8 text-sm text-so-text shadow-sm focus:border-so-accent focus:outline-none">
      {FEES_LIVE_PERIODS.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
    </select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" strokeWidth={1.75} />
  </div>
}
