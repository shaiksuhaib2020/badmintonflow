import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { getStudents } from '@/lib/queries/students'
import { getBatches } from '@/lib/queries/batches'
import { getPeriod } from '@/lib/period'
import { getTodayIST } from '@/lib/utils'
import StudentList from '@/components/students/StudentList'

export default async function StudentsPage({ searchParams }: PageProps<'/students'>) {
  const [students, batches, { joined }] = await Promise.all([
    getStudents(),
    getBatches(),
    searchParams,
  ])
  const day = typeof joined === 'string' && getPeriod('day', joined, getTodayIST()).anchor === joined ? joined : undefined

  return <>
    {day && <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-so-muted">
      <span>Joined on {format(parseISO(day), 'd MMM yyyy')}</span>
      <Link href="/students" className="font-medium text-so-accent hover:underline">Clear date filter</Link>
    </div>}
    <StudentList key={day} students={day ? students.filter(student => student.startDate === day) : students} batches={batches} />
  </>
}
