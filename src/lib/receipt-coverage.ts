import { addDays, format, isValid, parseISO } from 'date-fns'
import type { PaymentEntry } from './types/payments'

type Coverage = { start: string; end: string }

export function isCoverageDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = parseISO(value)
  return isValid(date) && format(date, 'yyyy-MM-dd') === value
}

export function shiftCoverageDate(value: string, days: number): string | undefined {
  if (!isCoverageDate(value)) return undefined
  const shifted = format(addDays(parseISO(value), days), 'yyyy-MM-dd')
  return isCoverageDate(shifted) ? shifted : undefined
}

export function findCoverageConflict(occupied: readonly Coverage[], start: string, end: string) {
  // A due date is also the first day available for the next receipt.
  return occupied.find(coverage => start < coverage.end && end > coverage.start)
}

export function getReceiptCoverage(history: readonly PaymentEntry[]) {
  const occupied: Coverage[] = []
  const voided = new Map<string, Coverage>()
  let latest: Coverage | undefined

  for (const receipt of history) {
    const { coveredFrom: start, coveredUntil: end } = receipt
    if (receipt.paymentType === 'due_clearance' || !start || !end ||
        !isCoverageDate(start) || !isCoverageDate(end) || end <= start) continue

    if (receipt.status === 'deleted') {
      voided.set(`${start}/${end}`, { start, end })
    } else {
      occupied.push({ start, end })
      if (!latest || end > latest.end) latest = { start, end }
    }
  }

  occupied.sort((a, b) => a.start.localeCompare(b.start))
  const reusable = Array.from(voided, ([key, coverage]) => ({ key, ...coverage }))
    .filter(({ start, end }) => !findCoverageConflict(occupied, start, end))
    .sort((a, b) => b.start.localeCompare(a.start) || b.end.localeCompare(a.end))
    .map(coverage => ({ ...coverage, nextCoveredStart: occupied.find(other => other.start >= coverage.end)?.start }))

  return { occupied, latest, reusable }
}
