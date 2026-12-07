export class ReportReadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export async function readReportJson<T>(report: 'accounts' | 'attendance' | 'students', params: URLSearchParams, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/reports/${report}?${params}`, { cache: 'no-store', signal })
  if (!response.ok) {
    const body: { error?: string } | null = await response.json().catch(() => null)
    throw new ReportReadError(body?.error ?? `Could not load the ${report} report. Try again.`, response.status)
  }
  return response.json()
}
