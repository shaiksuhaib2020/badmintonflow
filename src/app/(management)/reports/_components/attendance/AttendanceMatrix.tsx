import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { attendanceRate, ATTENDANCE_THRESHOLD, ATTENDANCE_TITLES, markCount, MIN_ATTENDANCE_SESSIONS } from '@/lib/reports/attendance'
import type { AttendanceCounts, AttendanceReport } from '@/lib/reports/attendance'
import styles from './matrix.module.css'

function Marks({ counts }: { counts?: AttendanceCounts }) {
  if (!counts) return <span className="text-so-muted" aria-label="Not marked">—</span>
  return <span className="inline-flex items-center justify-center gap-0.5">
    {counts.present > 0 && <span aria-label={`${counts.present} present`} className="rounded bg-so-emerald-subtle px-1 font-semibold text-so-emerald">
      P{counts.present > 1 && counts.present}
    </span>}
    {counts.absent > 0 && <span aria-label={`${counts.absent} absent`} className="rounded bg-so-red-subtle px-1 font-semibold text-so-red">
      A{counts.absent > 1 && counts.absent}
    </span>}
  </span>
}

export default function AttendanceMatrix({ days, rows, search, onSearch, batchFilter }: Pick<AttendanceReport, 'days' | 'rows'> & {
  search: string; onSearch: (search: string) => void; batchFilter: ReactNode
}) {
  const query = search.trim().toLowerCase()
  const visible = rows.filter(row => !query || row.name.toLowerCase().includes(query) || row.phone.includes(query))
  const pinned = (column: string) => [styles[column], styles.pinned].join(' ')
  return <section className={`${styles.matrix} min-w-0 rounded-xl border border-so-border bg-so-card shadow-sm`} aria-label={ATTENDANCE_TITLES[2]}>
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
      <h2 className="text-sm font-semibold text-so-text">{ATTENDANCE_TITLES[2]}</h2>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" strokeWidth={1.75} />
          <input type="search" aria-label="Search students by name or phone" placeholder="Search students…" value={search}
            onChange={event => onSearch(event.target.value)}
            className="w-full rounded-lg border border-so-border bg-so-card py-2 pl-9 pr-3 text-sm text-so-text focus:border-so-accent focus:outline-none" />
        </div>
        {batchFilter}
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-xs text-so-muted">
      <span><strong className="text-so-emerald">P</strong> Present</span>
      <span><strong className="text-so-red">A</strong> Absent</span>
      <span>— Not marked</span>
    </div>
    {visible.length === 0 ? <p className="px-5 py-12 text-center text-sm text-so-muted">
      {query ? 'No students match your search.' : 'No students for this selection.'}
    </p> : <div className="max-h-[32rem] overflow-auto rounded-b-xl border-t border-so-border focus-visible:outline-so-accent"
      role="region" aria-label="Scrollable student attendance table" tabIndex={0}>
      <table className={`${styles.table} text-sm`}>
        <thead className="text-xs font-semibold text-so-muted">
          <tr>
            <th scope="col" className={pinned('number')}>#</th>
            <th scope="col" className={pinned('student')}>Student</th>
            <th scope="col" className={pinned('batch')}>Current batch</th>
            <th scope="col" className={pinned('counts')}>Present / Absent</th>
            {days.map(day => <th key={day.date} scope="col" className={styles.day} aria-label={day.fullLabel}>{day.label}</th>)}
            <th scope="col" className={pinned('rate')}>Rate</th>
          </tr>
        </thead>
        <tbody className="text-so-text">
          {visible.map((row, index) => {
            const total = markCount(row.counts)
            const rateColor = total < MIN_ATTENDANCE_SESSIONS ? 'text-so-muted'
              : row.counts.present * 100 < ATTENDANCE_THRESHOLD * total ? 'text-so-red' : 'text-so-text'
            return <tr key={row.id}>
              <td className={pinned('number')}>{index + 1}</td>
              <th scope="row" className={pinned('student')}>
                <p className="font-medium">{row.name}</p>
                {row.phone && <p className="text-xs font-normal text-so-muted">{row.phone}</p>}
              </th>
              <td className={pinned('batch')}>{row.batch}</td>
              <td className={pinned('counts')}>
                <span className="font-semibold text-so-emerald">{row.counts.present}</span>
                <span className="px-1 text-so-muted">/</span>
                <span className="font-semibold text-so-red">{row.counts.absent}</span>
              </td>
              {days.map(day => <td key={day.date} className={styles.day}><Marks counts={row.days[day.date]} /></td>)}
              <td className={`${pinned('rate')} ${rateColor}`}>{attendanceRate(row.counts)}</td>
            </tr>
          })}
        </tbody>
      </table>
    </div>}
  </section>
}
