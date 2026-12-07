import { getPeriod } from '@/lib/period'
import { readReceiptWindow } from '@/lib/queries/receipt-history'
import { canReadReceiptHistory, parseReceiptScope, receiptWindowRange } from '@/lib/receipt-history'
import { readServerSession } from '@/lib/supabase/auth-context'
import { getTodayIST } from '@/lib/utils'

const headers = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { headers, status })

export async function GET(request: Request) {
  const session = await readServerSession()
  if (!session) return json({ error: 'Your session has ended. Sign in to see coaching fee receipts.' }, 401)
  if (!canReadReceiptHistory(session.role)) return json({ error: 'Your role does not have access to coaching fee receipts.' }, 403)

  const params = new URL(request.url).searchParams
  const scope = parseReceiptScope(params.get('scope'), params.get('id'))
  const mode = params.get('mode')
  if (!scope || (mode !== 'day' && mode !== 'week' && mode !== 'month')) {
    return json({ error: 'Choose a valid receipt scope and period.' }, 400)
  }
  const today = getTodayIST()
  const date = params.get('date')
  const period = getPeriod(mode, date ?? undefined, today)
  if (date !== null && date !== period.anchor) return json({ error: 'Choose a valid receipt date.' }, 400)

  try {
    return json(await readReceiptWindow(session, scope, receiptWindowRange(period, today), today, request.signal))
  } catch (error) {
    if (!request.signal.aborted) console.error('Could not load coaching fee receipts', error)
    return json({ error: 'Could not load coaching fee receipts. Try again.' }, 503)
  }
}
