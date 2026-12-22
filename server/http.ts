/** HTTP helpers for the API: JSON responses, errors, cookies, body parsing and the same-origin check. */

export class HttpError extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } })

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return json({ error: { code: e.code, message: e.message, fields: e.fields } }, e.status)
  console.error(e)
  return json({ error: { code: 'server_error', message: 'Something went wrong on our side. Please try again.' } }, 500)
}

export async function readJson(req: Request, maxBytes = 64_000): Promise<Record<string, unknown>> {
  const text = await req.text()
  if (text.length > maxBytes) throw new HttpError(413, 'too_large', 'The request is too large.')
  if (!text) return {}
  try {
    const v = JSON.parse(text)
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error()
    return v as Record<string, unknown>
  } catch {
    throw new HttpError(400, 'bad_json', 'The request could not be read.')
  }
}

export function cookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of (req.headers.get('cookie') ?? '').split(';')) {
    const i = part.indexOf('=')
    if (i <= 0) continue
    const raw = part.slice(i + 1).trim()
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(raw)
    } catch {
      // A malformed cookie from another script on the domain (e.g. "a=50%off") must not break every request.
    }
  }
  return out
}

export function setCookie(name: string, value: string, req: Request, maxAgeSeconds: number) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
}

/**
 * Cross-site request protection for state-changing requests: the browser must send our custom header (which
 * cross-site forms cannot) and, when present, an Origin matching this site. Session cookies are also SameSite=Lax.
 */
export function assertSameOrigin(req: Request) {
  if (req.method === 'GET' || req.method === 'HEAD') return
  if (req.headers.get('x-wde') !== '1') throw new HttpError(403, 'forbidden', 'This request was not sent by the website.')
  const origin = req.headers.get('origin')
  if (origin) {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host
    if (new URL(origin).host !== host) throw new HttpError(403, 'forbidden', 'This request came from another site.')
  }
}

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? req.headers.get('x-real-ip') ?? 'local'

// ── Field validation ──────────────────────────────────────────────────────────────────────────────────
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const PHONE = /^[+()\d\s-]{7,20}$/

export const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function requireFields(fields: Record<string, string | undefined>) {
  const bad = Object.fromEntries(Object.entries(fields).filter(([, v]) => v)) as Record<string, string>
  if (Object.keys(bad).length) throw new HttpError(422, 'invalid', 'Some details need attention.', bad)
}
