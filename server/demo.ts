/**
 * DEMO MODE: lets the studio show the whole booking and payment journey before launch, with clearly labelled test
 * data that never mixes with real records.
 *
 * - A visitor enters demo mode at /demo (cookie wde_demo=1). Every API request with that cookie runs against the
 *   separate DEMO_SCHEMA (db.ts): its own customers, sessions, projects, bookings, quotes and payments.
 * - The demo schema is seeded by scripts/demo-seed.mjs: sample consultation times (the client's prototype booking
 *   window), "demo prices" of €1 per item for all six services (the largest e-commerce scope stays "Custom quote" so the quote
 *   journey can be shown), demo VAT 20%, payments on.
 * - Payments: Stripe TEST mode if it is connected; otherwise a labelled simulation (success, decline, cancel) that
 *   goes through the same server-side amount and status changes and is stored as provider "demo". No money moves.
 * - Never in demo mode: the studio admin (refused), emails (logged as "not sent"), live Stripe keys.
 * - Demo customers are created with one click (rate-limited per connection); demo records older than 7 days are
 *   deleted automatically.
 */
import { randomBytes } from 'node:crypto'
import { sha256, startSession, type User } from './auth.ts'
import { loadProject, ownProject } from './bookings.ts'
import { DEMO_SCHEMA, isDemo, sql, T, withDemo } from './db.ts'
import { clientIp, cookies, HttpError } from './http.ts'
import { demoProjectPayment, demoQuotePayment, type DemoOutcome } from './payments.ts'
import { quoteFromLink, saveDraftQuote, sendQuote } from './quotes.ts'

export const DEMO_COOKIE = 'wde_demo'
export const demoRequested = (req: Request) => cookies(req)[DEMO_COOKIE] === '1'

const requireDemo = () => {
  if (!isDemo()) throw new HttpError(403, 'not_demo', 'This is only available in demo mode.')
}

/** Readable by the page (it shows the demo banner); it carries no secret. 12 hours. */
export function demoCookie(req: Request, on: boolean) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
  return `${DEMO_COOKIE}=${on ? '1' : ''}; Path=/; SameSite=Lax; Max-Age=${on ? 12 * 3600 : 0}${secure}`
}

/** Deletes demo records older than 7 days (demo schema only). */
export async function cleanupDemo() {
  return withDemo(async () => {
    const old = sql()`select id from ${T('projects')} where created_at < now() - interval '7 days'`
    await sql()`delete from ${T('payments')} where project_id in (${old})`
    await sql()`delete from ${T('projects')} where created_at < now() - interval '7 days'`
    await sql()`delete from ${T('customers')} c where c.created_at < now() - interval '7 days' and not exists (select 1 from ${T('projects')} p where p.customer_id = c.id)`
    await sql()`delete from ${T('email_log')} where created_at < now() - interval '7 days'`
    await sql()`delete from ${T('rate_limits')} where expires_at < now()`
  })
}

/** A one-click demo customer (no real personal data) with a demo session. */
export async function demoCustomer(req: Request) {
  requireDemo()
  const [rl] = await sql()<{ hits: number }[]>`
    insert into ${T('rate_limits')} as r (key, hits, expires_at) values (${'demo-customer:' + clientIp(req)}, 1, now() + interval '1 hour')
    on conflict (key) do update set hits = case when r.expires_at < now() then 1 else r.hits + 1 end,
      expires_at = case when r.expires_at < now() then excluded.expires_at else r.expires_at end
    returning hits`
  if (rl.hits > 30) throw new HttpError(429, 'rate_limited', 'Too many demo customers from this connection. Please try again later.')
  const id = randomBytes(4).toString('hex')
  const [row] = await sql()<{ id: string; email: string; name: string; phone: string; company: string; role: 'customer'; created_at: Date }[]>`
    insert into ${T('customers')} (email, name, phone, company, password_hash)
    values (${`demo-${id}@example.com`}, 'Demo customer', '+44 20 7946 0000', 'Demo company (test data)', ${'demo$' + sha256(randomBytes(32).toString('hex'))})
    returning id, email, name, phone, company, role, created_at`
  const user: User = { id: row.id, email: row.email, name: row.name, phone: row.phone, company: row.company, role: 'customer', createdAt: row.created_at.toISOString() }
  return startSession(req, user)
}

const outcome = (v: unknown): DemoOutcome => {
  if (v === 'succeeded' || v === 'failed' || v === 'cancelled') return v
  throw new HttpError(422, 'invalid', 'Choose a demo outcome.')
}

export async function demoPay(user: User, body: Record<string, unknown>, req: Request) {
  requireDemo()
  return demoProjectPayment(user, String(body.ref ?? ''), outcome(body.outcome), req)
}

export async function demoPayQuote(quoteRef: string, body: Record<string, unknown>, req: Request) {
  requireDemo()
  const q = await quoteFromLink(quoteRef, String(body.t ?? ''))
  return demoQuotePayment(quoteRef, q.project.ref, q.customer.email, outcome(body.outcome), req)
}

/**
 * Demo only: plays the studio's part for a custom-quote project. It writes a quote of €1 "demo amount" per service
 * and "sends" it (no email in demo mode), returning the secure link the customer would receive.
 */
export async function demoStudioQuote(user: User, ref: string, req: Request) {
  requireDemo()
  const x = await ownProject(user, ref)
  if (x.project.pricingPath !== 'quote') throw new HttpError(409, 'not_quote', 'This demo project is fixed-price: it is paid directly.')
  if (x.quotes.some((q) => q.status === 'sent' || q.status === 'paid')) throw new HttpError(409, 'already_sent', 'A demo quote has already been sent for this project.')
  await saveDraftQuote(ref, { lines: x.project.items.map((i) => ({ label: `Demo amount: ${i.serviceName}, ${i.title}`, amountMinor: 100 })), notes: 'Demo quote with demo amounts (1.00 per service). Not a real quote or a WDE price.' }, 'demo')
  const sent = await sendQuote(ref, req)
  return { link: sent.link, project: (await loadProject(ref))!.project }
}

export const demoInfo = () => ({ schema: DEMO_SCHEMA })
