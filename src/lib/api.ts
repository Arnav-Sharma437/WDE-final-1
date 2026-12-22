/** Browser client for the website's API (server/app.ts). Same-origin, JSON, with the anti-forgery header. */
export type ApiError = { status: number; code: string; message: string; fields?: Record<string, string> }

export class ApiFailure extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  constructor(e: ApiError) {
    super(e.message)
    this.status = e.status
    this.code = e.code
    this.fields = e.fields
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method: init?.method ?? 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}), 'X-WDE': '1' },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiFailure({ status: 0, code: 'offline', message: 'We could not reach the studio’s server. Check your connection and try again.' })
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: Omit<ApiError, 'status'> }) | null
  if (!res.ok || !data) {
    const e = data?.error
    throw new ApiFailure({ status: res.status, code: e?.code ?? 'error', message: e?.message ?? 'Something went wrong. Please try again.', fields: e?.fields })
  }
  return data
}
