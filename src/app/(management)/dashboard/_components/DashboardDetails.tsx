import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'

export const shortDate = (date: string) => format(parseISO(date), 'd MMM')
export const countLabel = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export function DetailLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} prefetch={false} className="inline-flex items-center gap-2 text-sm font-medium text-so-accent hover:underline">
    {children}<ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
  </Link>
}

export function PaymentBadge({ method }: { method: string | null }) {
  return <span className="rounded-full bg-so-surface px-2 py-0.5 text-xs font-medium text-so-muted">
    {method === 'upi' ? 'UPI' : method ? method[0].toUpperCase() + method.slice(1) : 'Unspecified'}
  </span>
}
