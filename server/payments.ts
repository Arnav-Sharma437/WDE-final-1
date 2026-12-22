/**
 * Payments through Stripe Checkout (hosted by Stripe: card details never touch this website).
 *
 * Rules:
 * - The amount is calculated HERE: a fixed-price project from its services and the approved price book (the full
 *   total, or an approved deposit), a quote from the quote the studio sent. The browser never sends an amount.
 * - One open checkout and one successful payment per project (or per quote), enforced by unique indexes. A retry,
 *   refresh or second tab gets the same open Checkout Session; starting again after a cancel first expires the
 *   old session at Stripe, so it cannot also be paid.
 * - A payment is successful ONLY when Stripe's signed webhook says so (checkout.session.completed with
 *   payment_status "paid", or checkout.session.async_payment_succeeded) and the amount and currency match. The
 *   success page only reads the status; returning to the success URL changes nothing.
 * - Webhook events are recorded by id (stripe_events), so a retried or duplicated event is applied once.
 */
import { formatMoney, quoteCart, depositFor } from '../src/pricing/engine.ts'
import type { Selection } from '../src/pricing/types.ts'
import type { User } from './auth.ts'
import { loadProject, ownProject, paymentsActive } from './bookings.ts'
import { isConflict, isDemo, sql, T, transaction, withDemo } from './db.ts'
import { siteUrl } from './email.ts'
import { HttpError } from './http.ts'
import { paymentProblem, paymentSucceeded } from './notify.ts'
import { getAvailability, getSettings, priceBook } from './settings.ts'
import { stripe, stripeMode, stripeReady, verifyWebhook, type StripeEvent } from './stripe.ts'

type Line = { name: string; description?: string; amount: number }
type CheckoutSession = { id: string; url: string | null; status: 'open' | 'complete' | 'expired'; payment_status: 'paid' | 'unpaid' | 'no_payment_required'; amount_total: number | null; currency: string | null; payment_intent: string | null; customer: string | null; livemode: boolean; metadata?: Record<string, string>; client_reference_id?: string | null; expires_at: number }

const ZERO = '00000000-0000-0000-0000-000000000000'

/** Stripe line items whose sum is exactly `total`; falls back to one line if the parts do not add up. */
function stripeLines(lines: Line[], total: number, currency: string, fallbackName: string) {
  const positive = lines.filter((l) => l.amount > 0)
  const sum = positive.reduce((t, l) => t + l.amount, 0)
  const use = sum === total && positive.length > 0 && positive.length <= 100 ? positive : [{ name: fallbackName, amount: total }]
  return use.map((l) => ({ quantity: 1, price_data: { currency: currency.toLowerCase(), unit_amount: l.amount, product_data: { name: l.name.slice(0, 250), ...(l.description ? { description: l.description.slice(0, 500) } : {}) } } }))
}

/** Expires a Stripe Checkout Session if it is still open (so it can no longer be paid). */
export async function expireSession(sessionId: string) {
  if (sessionId.startsWith('demo_')) return // simulated (demo) payments have no session at Stripe
  const s = await stripe<CheckoutSession>(`/checkout/sessions/${sessionId}`)
  if (s.status === 'open') await stripe(`/checkout/sessions/${sessionId}/expire`, { method: 'POST' })
}

type PayRow = { id: string; status: string; stripe_checkout_session_id: string | null; stripe_checkout_url: string | null; expires_at: Date | null; amount_minor: string }

/** Demo mode uses Stripe only in TEST mode; otherwise its payments are simulated and stored as provider "demo". */
const demoUsesStripe = () => stripeReady() && stripeMode() === 'test'
export type DemoOutcome = 'succeeded' | 'failed' | 'cancelled'

/**
 * Starts (or resumes) a Stripe Checkout for a project's online payment or for a sent quote. Returns the Checkout
 * URL to redirect to, or { paid: true } if it is already paid.
 * Demo mode without Stripe test keys: returns { demo: true } (the page offers a labelled simulation), and with
 * `simulate` records a simulated outcome through the same server-side amount and status changes, never a real payment.
 */
async function startCheckout(args: { projectRef: string; quoteRef?: string; req: Request; email: string; returnPath: string; simulate?: DemoOutcome }) {
  const simulated = isDemo() && !demoUsesStripe()
  if (args.simulate && !simulated) throw new HttpError(403, 'not_demo', 'Payments can only be simulated in demo mode while Stripe is not connected.')
  const settings = await getSettings()
  if (!paymentsActive(settings)) throw new HttpError(409, 'payments_inactive', 'Online payment is not available yet. The studio will contact you about payment.')
  const x = await loadProject(args.projectRef)
  if (!x) throw new HttpError(404, 'not_found', 'Project not found.')
  const p = x.project
  const book = priceBook(settings)
  const currency = settings.currency.code!

  // ── What is being paid, calculated server-side ──
  let purpose: 'project_total' | 'deposit' | 'quote'
  let amount: number
  let subtotal: number | null
  let tax: number | null
  let lines: Line[]
  let quoteId: string | null = null
  let expiresAt: Date
  if (args.quoteRef) {
    const q = x.quotes.find((qq) => qq.ref === args.quoteRef)
    if (!q || (q.status !== 'sent' && q.status !== 'paid')) throw new HttpError(404, 'not_found', 'This quote is not available.')
    if (q.status === 'paid') return { paid: true as const }
    if (q.currency !== currency) throw new HttpError(409, 'currency_changed', 'This quote needs to be reissued. Please contact the studio.')
    const linkEnds = q.expiresAt ? Date.parse(q.expiresAt) : Infinity
    if (linkEnds < Date.now()) throw new HttpError(410, 'link_expired', 'This quote link has expired. Please contact the studio for a new one.')
    purpose = 'quote'
    amount = q.total
    subtotal = q.subtotal
    tax = q.tax?.amount ?? 0
    lines = [...q.lines.map((l) => ({ name: l.label, amount: l.amountMinor })), ...(q.tax && !q.tax.inclusive ? [{ name: `${q.tax.label} (${q.tax.percent}%)`, amount: q.tax.amount }] : [])]
    quoteId = q.id
    // The checkout must not outlive the quote link (Stripe needs at least 30 minutes).
    expiresAt = new Date(Math.max(Date.now() + 31 * 60000, Math.min(Date.now() + 23 * 3600000, linkEnds)))
  } else {
    if (p.pricingPath !== 'fixed') throw new HttpError(409, 'needs_quote', 'This project is priced by quote. The studio will send you a secure payment link.')
    const b = x.booking
    if (!b || b.status === 'expired') throw new HttpError(410, 'hold_expired', 'The time held for this booking has run out. Please choose a new time.')
    if (b.status !== 'held' && b.status !== 'confirmed') throw new HttpError(409, 'not_payable', 'This booking is not waiting for payment.')
    // Recalculate from the stored selections with today's approved prices.
    const [rows] = await Promise.all([sql()<{ service_slug: string; kind: string; item_id: string; scope_id: string | null; quantity: number; months: number }[]>`select service_slug, kind, item_id, scope_id, quantity, months from ${T('project_items')} where project_id = ${p.id} order by position`])
    const sels = rows.map((r) => ({ slug: r.service_slug, kind: r.kind, itemId: r.item_id, ...(r.scope_id ? { scopeId: r.scope_id } : {}), quantity: r.quantity, months: r.months }) as Selection)
    const cq = quoteCart(sels, book)
    if (cq.missing.length || cq.total === null || cq.total <= 0) throw new HttpError(409, 'needs_quote', 'Some services in this project are no longer priced. The studio will contact you with a quote.')
    const deposit = depositFor(cq.total, book)
    purpose = deposit !== null ? 'deposit' : 'project_total'
    amount = deposit ?? cq.total
    subtotal = cq.subtotal
    tax = cq.tax?.amount ?? null
    lines =
      purpose === 'deposit'
        ? [{ name: `Deposit for project ${p.ref}`, amount }]
        : [
            ...p.items.map((it, i) => ({ name: `${it.serviceName}: ${it.title}`, description: it.details.join(' · '), amount: cq.items[i]?.amount ?? 0 })),
            ...(cq.tax && !cq.tax.inclusive ? [{ name: `${cq.tax.label} (${cq.tax.percent}%)`, amount: cq.tax.amount }] : []),
          ]
    // The time stays held for as long as the checkout can be paid (Stripe needs at least 30 minutes).
    const hold = b.holdUntil ? new Date(b.holdUntil) : new Date(Date.now() + (await getAvailability()).holdMinutes * 60000)
    expiresAt = new Date(Math.max(hold.getTime(), Date.now() + 31 * 60000))
    if (b.status === 'held') await sql()`update ${T('bookings')} set hold_until = greatest(hold_until, ${new Date(expiresAt.getTime() + 2 * 60000)}), updated_at = now() where ref = ${b.ref} and status = 'held'`
  }

  // ── One open checkout; one success ──
  const qid = quoteId ?? ZERO
  const [paid] = await sql()<{ id: string }[]>`select id from ${T('payments')} where project_id = ${p.id} and coalesce(quote_id, ${ZERO}::uuid) = ${qid}::uuid and status = 'succeeded'`
  if (paid) return { paid: true as const }
  if (simulated && !args.simulate) return { demo: true as const, amount, currency }
  const [open] = await sql()<PayRow[]>`select id, status, stripe_checkout_session_id, stripe_checkout_url, expires_at, amount_minor from ${T('payments')}
    where project_id = ${p.id} and coalesce(quote_id, ${ZERO}::uuid) = ${qid}::uuid and status in ('created', 'pending')`
  if (open) {
    const fresh = open.stripe_checkout_url && open.expires_at && open.expires_at.getTime() > Date.now() + 120000 && Number(open.amount_minor) === amount
    if (fresh) return { url: open.stripe_checkout_url! }
    if (!open.stripe_checkout_session_id) throw new HttpError(409, 'checkout_in_progress', 'Your checkout is being prepared. Please try again in a moment.')
    await expireSession(open.stripe_checkout_session_id)
    await sql()`update ${T('payments')} set status = 'expired', updated_at = now() where id = ${open.id} and status in ('created', 'pending')`
  }

  let paymentId: string
  try {
    ;[{ id: paymentId }] = await sql()<{ id: string }[]>`
      insert into ${T('payments')} (project_id, quote_id, booking_ref, purpose, amount_minor, currency, subtotal_minor, tax_minor, status, provider, idempotency_key, expires_at)
      values (${p.id}, ${quoteId}, ${x.booking?.ref ?? null}, ${purpose}, ${amount}, ${currency}, ${subtotal}, ${tax}, 'created', ${simulated ? 'demo' : 'stripe'}, ${'wde_' + crypto.randomUUID()}, ${expiresAt})
      returning id`
  } catch (e) {
    if (isConflict(e)) throw new HttpError(409, 'checkout_in_progress', 'Your checkout is being prepared. Please try again in a moment.')
    throw e
  }
  if (simulated) return simulateOutcome(paymentId, amount, currency, args.simulate!, args.req)
  const origin = siteUrl(args.req)
  // env=demo routes Stripe's webhook for a demo test payment back to the demo records.
  const meta = { payment_id: paymentId, project_ref: p.ref, purpose, ...(args.quoteRef ? { quote_ref: args.quoteRef } : {}), ...(isDemo() ? { env: 'demo' } : {}) }
  try {
    const session = await stripe<CheckoutSession>('/checkout/sessions', {
      method: 'POST',
      idempotencyKey: `checkout_${paymentId}`,
      params: {
        mode: 'payment',
        locale: 'en-GB',
        submit_type: 'pay',
        customer_email: args.email,
        customer_creation: 'always',
        client_reference_id: paymentId,
        line_items: stripeLines(lines, amount, currency, purpose === 'quote' ? `Quote ${args.quoteRef} · project ${p.ref}` : `Project ${p.ref}`),
        metadata: meta,
        payment_intent_data: { metadata: meta, description: `${purpose === 'quote' ? 'Quote ' + args.quoteRef : 'Project ' + p.ref} · Studio We Do Effects` },
        success_url: `${origin}${args.returnPath}&checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${args.returnPath}&checkout=cancelled`,
        expires_at: Math.floor(Math.min(expiresAt.getTime(), Date.now() + 23.5 * 3600000) / 1000),
      },
    })
    await sql()`update ${T('payments')} set status = 'pending', stripe_checkout_session_id = ${session.id}, stripe_checkout_url = ${session.url}, livemode = ${session.livemode}, expires_at = ${new Date(session.expires_at * 1000)}, updated_at = now() where id = ${paymentId}`
    return { url: session.url! }
  } catch (e) {
    await sql()`update ${T('payments')} set status = 'failed', failure_message = 'Checkout could not be started.', updated_at = now() where id = ${paymentId}`
    throw e
  }
}

/** Demo only: applies a simulated outcome through the same transitions as Stripe's webhook. No money moves. */
async function simulateOutcome(paymentId: string, amount: number, currency: string, outcome: DemoOutcome, req: Request) {
  if (!isDemo()) throw new HttpError(403, 'not_demo', 'Not available.')
  const session: CheckoutSession = { id: `demo_${paymentId}`, url: null, status: outcome === 'succeeded' ? 'complete' : 'expired', payment_status: outcome === 'succeeded' ? 'paid' : 'unpaid', amount_total: amount, currency: currency.toLowerCase(), payment_intent: null, customer: null, livemode: false, metadata: { payment_id: paymentId }, client_reference_id: paymentId, expires_at: 0 }
  await sql()`update ${T('payments')} set status = 'pending', stripe_checkout_session_id = ${session.id}, updated_at = now() where id = ${paymentId}`
  if (outcome === 'succeeded') await markSucceeded(session)
  else if (outcome === 'failed') await markFailed(session, 'Demo: the card was declined (simulated).', req)
  else await sql()`update ${T('payments')} set status = 'cancelled', failure_message = 'Demo: checkout cancelled (simulated).', updated_at = now() where id = ${paymentId}`
  return { simulated: outcome }
}

/** POST /api/demo/pay: demo mode only, the owner simulates paying a fixed-price project. */
export async function demoProjectPayment(user: User, ref: string, outcome: DemoOutcome, req: Request) {
  await ownProject(user, ref)
  return startCheckout({ projectRef: ref, req, email: user.email, returnPath: `/book/payment?ref=${ref}`, simulate: outcome })
}

/** POST /api/demo/pay-quote: demo mode only, the link holder simulates paying a quote. */
export async function demoQuotePayment(quoteRef: string, projectRef: string, email: string, outcome: DemoOutcome, req: Request) {
  return startCheckout({ projectRef, quoteRef, req, email, returnPath: `/pay/quote?q=${quoteRef}`, simulate: outcome })
}

/** POST /api/payments/checkout: the signed-in owner pays a fixed-price project. */
export async function projectCheckout(user: User, ref: string, req: Request) {
  await ownProject(user, ref)
  return startCheckout({ projectRef: ref, req, email: user.email, returnPath: `/book/payment?ref=${ref}` })
}

/** POST /api/payments/cancel: the customer came back from Checkout without paying; the session is closed. */
export async function cancelCheckout(user: User, ref: string) {
  const x = await ownProject(user, ref)
  const open = x.payments.find((pp) => pp.status === 'pending' || pp.status === 'created')
  if (!open) return { cancelled: false }
  const [row] = await sql()<{ stripe_checkout_session_id: string | null }[]>`select stripe_checkout_session_id from ${T('payments')} where id = ${open.id}`
  if (row?.stripe_checkout_session_id) await expireSession(row.stripe_checkout_session_id)
  await sql()`update ${T('payments')} set status = 'cancelled', updated_at = now() where id = ${open.id} and status in ('created', 'pending')`
  return { cancelled: true }
}

// ── Quotes paid through a secure link ──────────────────────────────────────────────────────────────────
export async function quoteCheckout(quoteRef: string, projectRef: string, email: string, token: string, req: Request) {
  return startCheckout({ projectRef, quoteRef, req, email, returnPath: `/pay/quote?q=${quoteRef}&t=${encodeURIComponent(token)}` })
}

// ── Webhook ────────────────────────────────────────────────────────────────────────────────────────────
export async function stripeWebhook(req: Request) {
  const raw = await req.text()
  const event = verifyWebhook(raw, req.headers.get('stripe-signature'))
  const [fresh] = await sql()<{ id: string }[]>`insert into ${T('stripe_events')} (id, type, livemode) values (${event.id}, ${event.type}, ${event.livemode}) on conflict (id) do nothing returning id`
  if (!fresh) {
    const [seen] = await sql()<{ processed_at: Date | null }[]>`select processed_at from ${T('stripe_events')} where id = ${event.id}`
    if (seen?.processed_at) return { received: true, duplicate: true }
  }
  try {
    // A demo test payment (metadata env=demo) is applied to the demo records, never to real ones.
    const demo = (event.data.object as { metadata?: Record<string, string> })?.metadata?.env === 'demo'
    await (demo ? withDemo(() => handleEvent(event, req)) : handleEvent(event, req))
    await sql()`update ${T('stripe_events')} set processed_at = now(), error = null where id = ${event.id}`
    return { received: true }
  } catch (e) {
    await sql()`update ${T('stripe_events')} set error = ${String((e as Error).message).slice(0, 500)} where id = ${event.id}`
    throw e
  }
}

async function paymentForSession(s: CheckoutSession) {
  const id = s.metadata?.payment_id ?? s.client_reference_id ?? null
  const [row] = await sql()<{ id: string; project_id: string; quote_id: string | null; booking_ref: string | null; amount_minor: string; currency: string; status: string }[]>`
    select id, project_id, quote_id, booking_ref, amount_minor, currency, status from ${T('payments')}
    where stripe_checkout_session_id = ${s.id} or id = ${id && /^[0-9a-f-]{36}$/.test(id) ? id : ZERO}::uuid limit 1`
  return row ?? null
}

async function handleEvent(event: StripeEvent, req: Request) {
  const obj = event.data.object
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const s = obj as unknown as CheckoutSession
      if (s.payment_status === 'paid') return markSucceeded(s)
      const pay = await paymentForSession(s)
      if (pay && pay.status !== 'succeeded') await sql()`update ${T('payments')} set status = 'pending', updated_at = now() where id = ${pay.id}`
      return
    }
    case 'checkout.session.async_payment_failed':
      return markFailed(obj as unknown as CheckoutSession, 'The payment was declined by the bank.', req)
    case 'checkout.session.expired': {
      const s = obj as unknown as CheckoutSession
      const pay = await paymentForSession(s)
      if (!pay) return
      const [changed] = await sql()<{ id: string }[]>`update ${T('payments')} set status = 'expired', updated_at = now() where id = ${pay.id} and status in ('created', 'pending') returning id`
      if (changed) {
        const x = await projectOf(pay.project_id)
        if (x) await paymentProblem(x, 'expired', `Checkout for ${formatMoney(Number(pay.amount_minor), pay.currency)} expired without payment.`, req)
      }
      return
    }
    case 'payment_intent.payment_failed': {
      const pi = obj as { id: string; metadata?: Record<string, string>; last_payment_error?: { message?: string } }
      const id = pi.metadata?.payment_id
      if (!id || !/^[0-9a-f-]{36}$/.test(id)) return
      const message = pi.last_payment_error?.message ?? 'The payment was declined.'
      const [row] = await sql()<{ project_id: string; amount_minor: string; currency: string }[]>`
        update ${T('payments')} set failure_message = ${message.slice(0, 300)}, updated_at = now() where id = ${id}::uuid and status in ('created', 'pending')
        returning project_id, amount_minor, currency`
      if (!row) return
      await sql()`update ${T('projects')} set status = 'payment_failed', updated_at = now() where id = ${row.project_id} and status in ('awaiting_payment', 'quote_sent')`
      const x = await projectOf(row.project_id)
      // One email per payment attempt series (the email idempotency key is per reference).
      if (x) await paymentProblem(x, 'failed', `A payment of ${formatMoney(Number(row.amount_minor), row.currency)} was declined: ${message}`, req)
      return
    }
    default:
      return // other events are recorded and ignored
  }
}

async function projectOf(projectId: string) {
  const [r] = await sql()<{ ref: string }[]>`select ref from ${T('projects')} where id = ${projectId}`
  return r ? loadProject(r.ref) : null
}

async function markFailed(s: CheckoutSession, message: string, req: Request) {
  const pay = await paymentForSession(s)
  if (!pay || pay.status === 'succeeded') return
  await sql()`update ${T('payments')} set status = 'failed', failure_message = ${message}, updated_at = now() where id = ${pay.id} and status <> 'succeeded'`
  await sql()`update ${T('projects')} set status = 'payment_failed', updated_at = now() where id = ${pay.project_id} and status in ('awaiting_payment', 'quote_sent')`
  const x = await projectOf(pay.project_id)
  if (x) await paymentProblem(x, 'failed', message, req)
}

async function markSucceeded(s: CheckoutSession) {
  const pay = await paymentForSession(s)
  if (!pay) throw new Error(`No payment record for Checkout Session ${s.id}`)
  if (pay.status === 'succeeded') return
  let issue: string | null = null
  const result = await transaction(async (tx) => {
    const [row] = await tx<{ status: string }[]>`select status from ${T('payments')} where id = ${pay.id} for update`
    if (row.status === 'succeeded') return 'already'
    if (s.amount_total !== Number(pay.amount_minor) || (s.currency ?? '').toUpperCase() !== pay.currency) {
      await tx`update ${T('payments')} set status = 'failed', failure_message = 'Amount or currency did not match the order.', updated_at = now() where id = ${pay.id}`
      issue = 'Stripe reported a different amount or currency than the order. Check this payment in Stripe.'
      return 'mismatch'
    }
    const set = { pi: s.payment_intent, customer: s.customer, livemode: s.livemode }
    if (pay.quote_id) {
      const [q] = await tx<{ status: string }[]>`select status from ${T('quotes')} where id = ${pay.quote_id} for update`
      if (q?.status === 'void') {
        await tx`update ${T('payments')} set status = 'duplicate', stripe_payment_intent_id = ${set.pi}, paid_at = now(), failure_message = 'Paid after the quote was withdrawn.', updated_at = now() where id = ${pay.id}`
        issue = 'A payment arrived for a quote that had been withdrawn. Refund it in Stripe.'
        return 'duplicate'
      }
    }
    try {
      // A savepoint, so a refusal by the one-success index leaves the transaction usable.
      await tx.savepoint((sp) => sp`update ${T('payments')} set status = 'succeeded', stripe_payment_intent_id = ${set.pi}, stripe_customer_id = ${set.customer}, livemode = ${set.livemode}, paid_at = now(), failure_message = null, updated_at = now() where id = ${pay.id}`)
    } catch (e) {
      if (!isConflict(e)) throw e
      // Another payment for the same project already succeeded: this one is a duplicate to refund.
      await tx`update ${T('payments')} set status = 'duplicate', stripe_payment_intent_id = ${set.pi}, paid_at = now(), updated_at = now() where id = ${pay.id}`
      issue = 'A second payment was received for an already-paid project. Refund it in Stripe.'
      return 'duplicate'
    }
    await tx`update ${T('projects')} set status = 'payment_successful', updated_at = now() where id = ${pay.project_id}`
    if (pay.quote_id) await tx`update ${T('quotes')} set status = 'paid', paid_at = now(), updated_at = now() where id = ${pay.quote_id}`
    if (pay.booking_ref && !pay.quote_id) {
      const [b] = await tx<{ status: string }[]>`select status from ${T('bookings')} where ref = ${pay.booking_ref} for update`
      if (b && (b.status === 'held' || b.status === 'expired')) {
        try {
          await tx.savepoint(async (sp) => {
            await sp`update ${T('bookings')} set status = 'confirmed', hold_until = null, updated_at = now() where ref = ${pay.booking_ref}`
            await sp`insert into ${T('booking_events')} (booking_ref, status, note) values (${pay.booking_ref}, 'confirmed', 'Payment received (verified by Stripe webhook); consultation confirmed.')`
          })
        } catch (e) {
          if (!isConflict(e)) throw e
          issue = 'The payment arrived after the held time had run out and the time was taken. The studio will contact you to arrange a new time.'
          await tx`insert into ${T('booking_events')} (booking_ref, status, note) values (${pay.booking_ref}, 'expired', ${issue})`
        }
      } else if (b) {
        await tx`insert into ${T('booking_events')} (booking_ref, status, note) values (${pay.booking_ref}, ${b.status}, 'Payment received (verified by Stripe webhook).')`
      }
    }
    return 'ok'
  })
  if (result === 'already') return
  // The receipt link lives on the charge.
  let receiptUrl: string | null = null
  if (s.payment_intent && result !== 'mismatch') {
    const pi = await stripe<{ latest_charge?: { receipt_url?: string } | null }>(`/payment_intents/${s.payment_intent}`, { params: { 'expand[]': 'latest_charge' } }).catch(() => null)
    receiptUrl = pi?.latest_charge?.receipt_url ?? null
    if (receiptUrl) await sql()`update ${T('payments')} set receipt_url = ${receiptUrl} where id = ${pay.id}`
  }
  const x = await projectOf(pay.project_id)
  const [q] = pay.quote_id ? await sql()<{ ref: string }[]>`select ref from ${T('quotes')} where id = ${pay.quote_id}` : []
  if (x) await paymentSucceeded(x, { amount: Number(pay.amount_minor), currency: pay.currency, receiptUrl, quoteRef: q?.ref ?? null }, issue)
}
