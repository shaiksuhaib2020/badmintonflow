import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { getEnquiries } from '@/lib/queries/enquiries'
import { getPeriod } from '@/lib/period'
import { getTodayIST } from '@/lib/utils'
import EnquiryList from './_components/EnquiryList'

export default async function EnquiriesPage({ searchParams }: PageProps<'/enquiries'>) {
  const { date } = await searchParams
  const day = typeof date === 'string' && getPeriod('day', date, getTodayIST()).anchor === date ? date : undefined
  const enquiries = await getEnquiries(day)

  return <>
    {day && <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-so-muted">
      <span>Created on {format(parseISO(day), 'd MMM yyyy')}</span>
      <Link href="/enquiries" className="font-medium text-so-accent hover:underline">Clear date filter</Link>
    </div>}
    <EnquiryList key={day} enquiries={enquiries} />
  </>
}
