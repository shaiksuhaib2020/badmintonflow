import {
  ALL_BATCHES, canReadFeesReport, FEES_LIVE_PERIODS, getFeesPeriod, rollUpFeesPeriod, selectFeesLive,
  selectFeesReport, UNAVAILABLE_BATCH,
} from '@/lib/reports/fees'
import type { FeesLivePeriod } from '@/lib/reports/fees'
import { readFeesRange, readFeesWindow } from '@/lib/queries/fees-report'
import { readServerSession } from '@/lib/supabase/auth-context'
import { getTodayIST } from '@/lib/utils'

const headers = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { headers, status })

function parseLivePeriod(value: string | null): FeesLivePeriod | null {
  if (value === null) return 'thisMonth'
  return FEES_LIVE_PERIODS.find(option => option.key === value)?.key ?? null
}

export async function GET(request: Request) {
  const session = await readServerSession()
  if (!session) return json({ error: 'Your session has ended. Sign in to see the fees report.' }, 401)
  if (!canReadFeesReport(session.role)) return json({ error: 'Fees reports are available to owners and managers.' }, 403)

  const params = new URL(request.url).searchParams
  const mode = params.get('mode')
  const date = params.get('date')
  const view = params.get('view')
  const today = getTodayIST()
  const period = getFeesPeriod(mode, date, today)
  if ((mode !== 'week' && mode !== 'month') || (view !== 'window' && view !== 'period')
    || (date !== null && date !== period.anchor) || (view === 'period' && date === null)) {
    return json({ error: 'Choose a valid week or month.' }, 400)
  }

  try {
    if (view === 'window') return json({ window: await readFeesWindow(session, period, today, request.signal) })
    const renewalPeriod = parseLivePeriod(params.get('pending'))
    const duesPeriod = parseLivePeriod(params.get('dues'))
    if (!renewalPeriod || !duesPeriod) return json({ error: 'Choose valid date filters.' }, 400)

    const batchId = params.get('batch') ?? ALL_BATCHES
    const renewalBatchId = params.get('renewalBatch') ?? ALL_BATCHES
    const snapshot = await readFeesRange(session, period, today, request.signal)
    const report = rollUpFeesPeriod(snapshot, period)
    const unavailableHistoryBatch = batchId !== ALL_BATCHES && !report.batches.some(batch => batch.id === batchId)
    if (unavailableHistoryBatch && batchId !== UNAVAILABLE_BATCH) return json({ error: 'The selected historical batch is no longer available.' }, 404)
    if (renewalBatchId !== ALL_BATCHES && renewalBatchId !== UNAVAILABLE_BATCH && !snapshot.live.batches.some(batch => batch.id === renewalBatchId)) {
      return json({ error: 'The selected renewal batch is no longer available.' }, 404)
    }
    return json({
      period,
      refreshedAt: snapshot.refreshedAt,
      selection: unavailableHistoryBatch
        ? { ...selectFeesReport({ ...report, batches: [] }, ALL_BATCHES), batchId, batchLabel: 'Batch unavailable' }
        : selectFeesReport(report, batchId),
      live: selectFeesLive(snapshot.live, { duesPeriod, renewalPeriod, renewalBatchId }, today),
    })
  } catch (error) {
    if (!request.signal.aborted) console.error('Could not read fees report', error)
    return json({ error: 'Could not load the fees report. Try again.' }, 503)
  }
}
