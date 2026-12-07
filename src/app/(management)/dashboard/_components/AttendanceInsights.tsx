'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import type { Operations } from '@/lib/dashboard/operations'
import type { DashboardOverviewPeriod } from '@/lib/dashboard/period'
import { ALL_ATTENDANCE_BATCHES } from '@/lib/reports/attendance'
import { formatReportShare } from '@/lib/reports/period'
import ReportBatchSelect from '../../reports/_components/ReportBatchSelect'
import AttendanceWeekChart from './AttendanceWeekChart'
import { DetailLink } from './DashboardDetails'
import { attendanceHref } from './dashboard-links'

export default function AttendanceInsights({ attendance, period }: {
  attendance: Operations['attendance']; period: DashboardOverviewPeriod
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(ALL_ATTENDANCE_BATCHES)
  const batchId = attendance.batchOptions.find(batch => batch.id === selectedBatchId)?.id ?? null
  const batch = attendance.batches.find(row => row.id === batchId)
  const present = batchId === null ? attendance.present : batch?.present ?? 0
  const marked = batchId === null ? attendance.marked : batch?.total ?? 0
  const turnout = marked ? formatReportShare(present, marked) : '—'
  const label = period.mode === 'month' ? 'Month turnout' : 'Turnout'
  return <Card title="Attendance Insights" note={label + ' ' + turnout}>
    <div className="mb-3 flex">
      <ReportBatchSelect value={batchId ?? ALL_ATTENDANCE_BATCHES} batches={attendance.batchOptions} disabled={false} onChange={setSelectedBatchId} />
    </div>
    <AttendanceWeekChart key={period.mode + period.start} period={period} days={attendance.days} batchId={batchId} />
    <div className="mt-4 border-t border-so-border pt-4">
      <DetailLink href={attendanceHref(period)}>Open attendance matrix</DetailLink>
    </div>
  </Card>
}
