import { getReportBuckets } from '@/lib/reports/period'
import type { DashboardPeriod } from '@/lib/types/dashboard'

const CATEGORY_COLORS = ['so-accent', 'so-blue', 'so-purple', 'so-emerald', 'so-orange', 'so-yellow', 'so-red', 'so-grey']

export function summarizeDashboardExpenses(rows: { date: string; category: string; amount: number }[], period: DashboardPeriod) {
  const { mode } = period
  const buckets = mode === 'day' ? [] : getReportBuckets({ ...period, mode })
  const byBucket = buckets.map(() => new Map<string, number>())
  const byCategory = new Map<string, number>()
  let amount = 0
  let count = 0
  for (const row of rows) {
    if (row.date < period.start || row.date > period.through) continue
    amount += row.amount
    count++
    const category = row.category.trim() || 'Uncategorized'
    byCategory.set(category, (byCategory.get(category) ?? 0) + row.amount)
    const index = buckets.findIndex(bucket => row.date >= bucket.start && row.date <= bucket.end)
    if (index < 0) continue
    const totals = byBucket[index]
    totals.set(category, (totals.get(category) ?? 0) + row.amount)
  }
  const series = [...byCategory.entries()].sort(([a, amountA], [b, amountB]) => amountB - amountA || a.localeCompare(b))
    .map(([label, total], index) => ({
      id: 'category-' + index, label, total,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length], pattern: Math.floor(index / CATEGORY_COLORS.length),
    }))
  return {
    amount, count,
    chart: {
      total: amount,
      series,
      buckets: buckets.map((bucket, index) => ({
        ...bucket,
        amounts: Object.fromEntries(series.map(({ id, label }) => [id, byBucket[index].get(label) ?? 0])),
      })),
    },
  }
}
