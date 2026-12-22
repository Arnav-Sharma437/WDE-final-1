/**
 * Stripe over its HTTPS API (no SDK), server-side only.
 *
 *   STRIPE_SECRET_KEY      sk_test_… (from the Vercel Marketplace Stripe sandbox). Never sent to the browser.
 *   STRIPE_WEBHOOK_SECRET  whsec_… of the webhook endpoint /api/payments/webhook/stripe
 *   STRIPE_LIVE_PAYMENTS   must be "enabled" before a LIVE key (sk_live_…) is accepted. The website is a prototype
 *                          for internal testing (client instruction, 3 Dec 2026): live keys are refused until then.
 *
 * Webhook signatures are verified exactly as Stripe specifies: HMAC-SHA256 of "<timestamp>.<raw body>" with the
 * endpoint secret, compared in constant time, and the timestamp must be within 5 minutes.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpError } from './http.ts'

const API = 'https://api.stripe.com/v1'

export type StripeMode = 'test' | 'live'
export function stripeMode(): StripeMode | null {
  const key = process.env.STRIPE_SECRET_KEY ?? ''
  if (/^(sk|rk)_live_/.test(key)) return 'live'
  if (/^(sk|rk)_test_/.test(key)) return 'test'
  return null
}

/** Ready to take payments: a key, the webhook secret, and (for live keys) live payments explicitly enabled. */
export function stripeReady() {
  const mode = stripeMode()
  if (!mode || !process.env.STRIPE_WEBHOOK_SECRET) return false
  return mode === 'test' || process.env.STRIPE_LIVE_PAYMENTS === 'enabled'
}

/** Form-encodes nested params the way Stripe expects: a[b][0][c]=v. */
function encode(params: Record<string, unknown>, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (Array.isArray(v)) v.forEach((x, i) => (typeof x === 'object' ? encode(x as Record<string, unknown>, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(x))))
    else if (typeof v === 'object') encode(v as Record<string, unknown>, key, out)
    else out.append(key, String(v))
  }
  return out
}

export async function stripe<T>(path: string, init: { method?: 'GET' | 'POST'; params?: Record<string, unknown>; idempotencyKey?: string } = {}): Promise<T> {
  if (!stripeReady()) throw new HttpError(503, 'payments_unavailable', 'Online payments are not available yet. The studio will contact you.')
  const method = init.method ?? 'GET'
  const qs = method === 'GET' && init.params ? '?' + encode(init.params).toString() : ''
  const res = await fetch(API + path + qs, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Stripe-Version': '2024-06-20',
      ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...(init.idempotencyKey ? { 'Idempotency-Key': init.idempotencyKey } : {}),
    },
    body: method === 'POST' ? encode(init.params ?? {}).toString() : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; type?: string; code?: string } }
  if (!res.ok) {
    console.error('stripe', path, res.status, body.error?.type, body.error?.code, body.error?.message)
    throw new HttpError(502, 'provider_error', 'The payment provider could not be reached. Please try again.')
  }
  return body
}

export type StripeEvent = { id: string; type: string; livemode: boolean; created: number; data: { object: Record<string, unknown> } }

/** Verifies a webhook's Stripe-Signature header against the raw body; returns the parsed event. */
export function verifyWebhook(raw: string, header: string | null, secret = process.env.STRIPE_WEBHOOK_SECRET, toleranceSeconds = 300): StripeEvent {
  if (!secret) throw new HttpError(503, 'webhook_unconfigured', 'Webhook secret not configured.')
  if (!header) throw new HttpError(400, 'bad_signature', 'Missing signature.')
  const parts = header.split(',').map((p) => p.split('='))
  const t = parts.find(([k]) => k === 't')?.[1]
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v)
  if (!t || !/^\d+$/.test(t) || sigs.length === 0) throw new HttpError(400, 'bad_signature', 'Malformed signature.')
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSeconds) throw new HttpError(400, 'bad_signature', 'Signature timestamp outside the tolerance.')
  const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex'))
  const ok = sigs.some((s) => s.length === expected.length && timingSafeEqual(Buffer.from(s), expected))
  if (!ok) throw new HttpError(400, 'bad_signature', 'Signature does not match.')
  return JSON.parse(raw) as StripeEvent
}

/** Builds a Stripe-Signature header (used only by the local test relay and tests, never by the site). */
export function signForTest(raw: string, secret: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}`
}
