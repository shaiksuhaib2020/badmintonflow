'use client'

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { studentReportDate } from '@/lib/reports/students'
import type { StudentReportSnapshot } from '@/lib/reports/students'

export default function StudentAgeDistribution({ snapshot }: { snapshot: StudentReportSnapshot }) {
  const { ages, today, activeCount, missingBirthDate, over18Count } = snapshot
  const notes = [
    missingBirthDate > 0 && `${missingBirthDate} without a valid date of birth`,
    over18Count > 0 && `${over18Count} aged 19 or older`,
  ].filter(Boolean)

  return <section aria-labelledby="student-age-title" className="bg-so-card border border-so-border rounded-xl shadow-sm p-5">
    <h2 id="student-age-title" className="text-sm font-semibold text-so-text">Student Age Distribution</h2>
    <p className="text-xs text-so-muted">{activeCount} active students as of today · {studentReportDate(today)}</p>
    <div className="mt-4 h-60 min-w-0 w-full [&_.recharts-cartesian-axis-tick_text]:fill-so-muted [&_.recharts-cartesian-axis-tick_text]:text-xs">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={ages} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--color-so-border)" />
          <XAxis type="number" allowDecimals={false} domain={[0, (maximum: number) => Math.max(1, maximum)]} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="label" interval={0} width="auto" axisLine={false} tickLine={false} tickMargin={8} />
          <Bar dataKey="count" name="Students" fill="var(--color-so-accent)" maxBarSize={28} radius={[0, 5, 5, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" className="fill-so-text text-xs font-semibold" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <ul className="sr-only" aria-label="Students per age band">
      {ages.map(({ label, count }) => <li key={label}>{label} years old, {count} students</li>)}
    </ul>
    {notes.length > 0 && <p className="mt-2 text-xs text-so-muted">Outside the chart · {notes.join(' · ')}</p>}
  </section>
}
