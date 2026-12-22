/**
 * Availability, projects and consultation bookings (tables projects, project_items, bookings, booking_events).
 *
 * - Dates and times come only from PUBLISHED availability (admin), minus blocked dates and blocked times. A
 *   time is offered only if no active consultation overlaps it.
 * - Double bookings are impossible: the bookings table has an exclusion constraint on the consultation's time
 *   range for active bookings, so the database refuses the second of two simultaneous requests.
 * - Two journeys (decided here, server-side, from approved prices only):
 *     fixed  every selected service has an approved price, the total is above zero and payments are active:
 *            the time is HELD for holdMinutes while the customer pays the project total with Stripe.
 *     quote  anything else: the time is reserved as a REQUEST, the project is "awaiting quote", and the
 *            studio prepares a quote that the customer pays through a secure link.
 * - Every amount is recalculated here from the selections and the approved price book; the browser's numbers
 *   are never used.
 */
import { randomBytes } from 'node:crypto'
import { describeSelection, normaliseSelection, quoteCart } from '../src/pricing/engine.ts'
import { getService } from '../src/content/services.ts'
import type { CartQuote, Selection } from '../src/pricing/types.ts'
import { hit, type User } from './auth.ts'
import { isConflict, isDemo, sql, T, transaction, type Tx } from './db.ts'
import { clientIp, EMAIL, HttpError, PHONE, requireFields, str } from './http.ts'
import { consultationTypes, getAvailability, getSettings, meetingTypes, priceBook, type Availability, type Settings } from './settings.ts'
import { stripeReady } from './stripe.ts'
import { todayIn, ymd, zonedInstant } from './time.ts'

export const PROJECT_STATUSES = ['draft', 'awaiting_consultation', 'consultation_confirmed', 'awaiting_quote', 'quote_sent', 'awaiting_payment', 'payment_successful', 'payment_failed', 'project_confirmed', 'cancelled'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]
export type BookingStatus = 'held' | 'requested' | 'confirmed' | 'declined' | 'cancelled' | 'expired' | 'completed'

// ── Availability ───────────────────────────────────────────────────────────────────────────────────────
/** Bookable dates (YYYY-MM-DD) from the published availability. */
export function bookableDates(a: Availability): string[] {
  if (!a.published) return []
  const start = todayIn(a.timeZone)
  const out: string[] = []
  for (let i = a.minNoticeDays; i <= a.horizonDays; i++) {
    const d = new Date(start.getTime() + i * 86400000)
    if (a.workingDays.includes(d.getUTCDay()) && !a.blackoutDates.includes(ymd(d))) out.push(ymd(d))
  }
  return out
}

/** Bookable dates that still have at least one free time (for the shortest consultation): fully booked days are not offered. */
export async function datesWithFreeTimes(a: Availability) {
  const dates = bookableDates(a)
  if (!dates.length) return dates
  await expireHolds()
  const from = zonedInstant(dates[0], '00:00', a.timeZone) ?? new Date(dates[0] + 'T00:00:00Z')
  const to = new Date((zonedInstant(dates.at(-1)!, '00:00', a.timeZone) ?? new Date(dates.at(-1)! + 'T00:00:00Z')).getTime() + 36 * 3600000)
  const busy = await sql()<{ starts_at: Date; ends_at: Date }[]>`
    select starts_at, ends_at from ${T('bookings')} where status in ('held', 'requested', 'confirmed') and starts_at < ${to} and ends_at > ${from}`
  const minutes = minutesFor(null)
  const now = Date.now()
  return dates.filter((date) =>
    a.slots.some((time) => {
      if (a.blockedSlots.some((s) => s.date === date && s.time === time)) return false
      const start = zonedInstant(date, time, a.timeZone)
      if (!start || start.getTime() <= now) return false
      const end = start.getTime() + minutes * 60000
      return !busy.some((b) => b.starts_at.getTime() < end && b.ends_at.getTime() > start.getTime())
    }),
  )
}

/** Holds that ran out without payment: released, their projects cancelled. Runs before any slot decision. */
export async function expireHolds(q: Tx | ReturnType<typeof sql> = sql()) {
  const rows = await q<{ ref: string; project_id: string }[]>`
    update ${T('bookings')} set status = 'expired', updated_at = now()
    where status = 'held' and hold_until < now() returning ref, project_id`
  if (!rows.length) return rows
  await q`insert into ${T('booking_events')} ${q(rows.map((r) => ({ booking_ref: r.ref, status: 'expired', note: 'The held time ran out before payment was completed.' })), 'booking_ref', 'status', 'note')}`
  await q`update ${T('projects')} set status = 'cancelled', updated_at = now() where id = any(${rows.map((r) => r.project_id)}::uuid[]) and status in ('awaiting_payment', 'payment_failed')`
  // Abandoned checkouts of those projects can no longer be paid for that time.
  await q`update ${T('payments')} set status = 'expired', updated_at = now() where project_id = any(${rows.map((r) => r.project_id)}::uuid[]) and status in ('created', 'pending') and quote_id is null`
  return rows
}

/** The consultation length for a type (default: the shortest). */
const minutesFor = (consultationId: string | null) => consultationTypes.find((c) => c.id === consultationId)?.minutes ?? Math.min(...consultationTypes.map((c) => c.minutes))

/** Times for a date: available, or unavailable (an active consultation overlaps it, it is blocked, or it is past). */
export async function slotsFor(a: Availability, date: string, consultationId: string | null) {
  if (!bookableDates(a).includes(date)) return []
  await expireHolds()
  const minutes = minutesFor(consultationId)
  const dayStart = zonedInstant(date, '00:00', a.timeZone) ?? new Date(date + 'T00:00:00Z')
  const busy = await sql()<{ starts_at: Date; ends_at: Date }[]>`
    select starts_at, ends_at from ${T('bookings')}
    where status in ('held', 'requested', 'confirmed') and starts_at < ${new Date(dayStart.getTime() + 36 * 3600000)} and ends_at > ${new Date(dayStart.getTime() - 12 * 3600000)}`
  const blocked = new Set(a.blockedSlots.filter((s) => s.date === date).map((s) => s.time))
  const now = Date.now()
  return a.slots.map((time) => {
    const start = zonedInstant(date, time, a.timeZone)
    if (!start) return { time, available: false }
    const end = start.getTime() + minutes * 60000
    const overlaps = busy.some((b) => b.starts_at.getTime() < end && b.ends_at.getTime() > start.getTime())
    return { time, available: !overlaps && !blocked.has(time) && start.getTime() > now }
  })
}

// ── Journey ────────────────────────────────────────────────────────────────────────────────────────────
/** Online payment possible at all: switched on in admin, Stripe configured (or demo mode's simulation), currency approved. */
export const paymentsActive = (s: Settings) => s.paymentsEnabled && (stripeReady() || isDemo()) && s.currency.approved && !!s.currency.code

/** fixed = pay online after booking; quote = the studio prices it. */
export const pricingPath = (s: Settings, q: CartQuote): 'fixed' | 'quote' => (paymentsActive(s) && q.missing.length === 0 && (q.total ?? 0) > 0 ? 'fixed' : 'quote')

/** Reads the cart items from a request body: 1 to 20 valid selections. */
export function readItems(raw: unknown, maxMonths: number): Selection[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(422, 'empty_project', 'Your project has no services yet.')
  if (raw.length > 20) throw new HttpError(422, 'too_many', 'A project can hold up to 20 items.')
  const items = raw.map((x) => normaliseSelection(x, maxMonths))
  if (items.some((x) => !x)) throw new HttpError(422, 'invalid_item', 'One of the services in your project is no longer available. Please review your project.')
  return items as Selection[]
}

export async function serverQuote(items: Selection[]) {
  const s = await getSettings()
  const quote = quoteCart(items, priceBook(s))
  return { quote, path: pricingPath(s, quote) }
}

const newRef = (prefix: string) => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return prefix + Array.from(randomBytes(6), (x) => alphabet[x % alphabet.length]).join('')
}
export const newProjectRef = () => newRef('WDE-')
export const newQuoteRef = () => newRef('Q-')

const MAX_OPEN_BOOKINGS = 3

export async function createBooking(user: User, body: Record<string, unknown>, req: Request) {
  const [settings, availability] = await Promise.all([getSettings(), getAvailability()])
  const items = readItems(body.items, settings.maxMonths)
  const consultation = consultationTypes.find((c) => c.id === body.consultation)
  const meeting = meetingTypes.find((m) => m.id === body.meeting)
  const date = str(body.date, 10)
  const time = str(body.time, 5)
  const contact = { name: str(body.name, 120), email: str(body.email, 200).toLowerCase(), phone: str(body.phone, 30), company: str(body.company, 160) }
  const description = str(body.description, 2000)
  const startsAt = /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time) ? zonedInstant(date, time, availability.timeZone) : null
  requireFields({
    consultation: consultation ? undefined : 'Choose a consultation type.',
    meeting: meeting ? undefined : 'Choose how you would like to meet.',
    date: bookableDates(availability).includes(date) ? undefined : 'Choose an available date.',
    time: availability.slots.includes(time) && startsAt && startsAt.getTime() > Date.now() && !availability.blockedSlots.some((s) => s.date === date && s.time === time) ? undefined : 'Choose an available time.',
    name: contact.name ? undefined : 'Enter your name.',
    email: EMAIL.test(contact.email) ? undefined : 'Enter an email address, like name@example.com.',
    phone: PHONE.test(contact.phone) ? undefined : 'Enter a phone number, using digits, spaces and +.',
    description: description.length >= 10 ? undefined : 'Tell us a little about your project (at least a sentence).',
  })

  // Same request sent twice (double click, retry): return the booking already made.
  const idem = str(body.idempotencyKey, 80) || null
  if (idem) {
    const [existing] = await sql()<{ ref: string }[]>`select ref from ${T('bookings')} where customer_id = ${user.id} and idempotency_key = ${idem}`
    if (existing) return { ref: existing.ref, created: false }
  }

  // One visitor must not be able to fill the calendar: a few open requests at a time, and a daily / hourly cap.
  const [{ open }] = await sql()<{ open: number }[]>`
    select count(*)::int as open from ${T('bookings')} where customer_id = ${user.id} and status in ('held', 'requested') and starts_at > now()`
  if (open >= MAX_OPEN_BOOKINGS)
    throw new HttpError(429, 'too_many_bookings', `You already have ${MAX_OPEN_BOOKINGS} consultations waiting for confirmation. Please wait for the studio to confirm them, or contact us, before booking another.`)
  if ((await hit(`booking:${user.id}`, 86400)) > 5 || (await hit(`booking-ip:${clientIp(req)}`, 3600)) > 10)
    throw new HttpError(429, 'rate_limited', 'Too many bookings from this account or connection. Please try again later, or contact the studio.')

  const book = priceBook(settings)
  const quote = quoteCart(items, book)
  const path = pricingPath(settings, quote)
  const endsAt = new Date(startsAt!.getTime() + consultation!.minutes * 60000)
  const holdUntil = path === 'fixed' ? new Date(Date.now() + availability.holdMinutes * 60000) : null

  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = newProjectRef()
    try {
      await transaction(async (tx) => {
        await expireHolds(tx)
        const [p] = await tx<{ id: string }[]>`
          insert into ${T('projects')} (ref, customer_id, status, pricing_path, brief, currency, subtotal_minor, tax_label, tax_percent, tax_minor, total_minor, quote_snapshot)
          values (${ref}, ${user.id}, ${path === 'fixed' ? 'awaiting_payment' : 'awaiting_quote'}, ${path}, ${description}, ${quote.currency},
            ${quote.subtotal}, ${quote.tax?.label ?? null}, ${quote.tax?.percent ?? null}, ${quote.tax?.amount ?? null}, ${quote.total}, ${tx.json(quote as never)})
          returning id`
        await tx`insert into ${T('project_items')} ${tx(
          items.map((sel, i) => {
            const d = describeSelection(sel)
            const line = quote.items[i]?.lines[0]
            return {
              project_id: p.id, position: i, service_slug: sel.slug, kind: sel.kind, item_id: sel.itemId, scope_id: sel.scopeId ?? null,
              quantity: sel.quantity, months: sel.months, billing: line?.billing ?? 'one-off', title: d.title, details: tx.json(d.details),
              unit_amount_minor: line?.unitAmount ?? null, line_amount_minor: quote.items[i]?.amount ?? null,
            }
          }),
          'project_id', 'position', 'service_slug', 'kind', 'item_id', 'scope_id', 'quantity', 'months', 'billing', 'title', 'details', 'unit_amount_minor', 'line_amount_minor',
        )}`
        const status: BookingStatus = path === 'fixed' ? 'held' : 'requested'
        await tx`
          insert into ${T('bookings')} (ref, project_id, customer_id, status, starts_at, ends_at, local_date, local_time, time_zone, consultation_id, consultation_name,
            duration_minutes, meeting_id, meeting_name, contact_name, contact_email, contact_phone, contact_company, description, hold_until, idempotency_key)
          values (${ref}, ${p.id}, ${user.id}, ${status}, ${startsAt}, ${endsAt}, ${date}, ${time}, ${availability.timeZone}, ${consultation!.id}, ${consultation!.name},
            ${consultation!.minutes}, ${meeting!.id}, ${meeting!.name}, ${contact.name}, ${contact.email}, ${contact.phone}, ${contact.company}, ${description}, ${holdUntil}, ${idem})`
        await tx`insert into ${T('booking_events')} (booking_ref, status, note) values (${ref}, ${status},
          ${path === 'fixed' ? `Consultation booked; time held until payment (${availability.holdMinutes} minutes).` : 'Consultation requested; project awaiting a quote.'})`
      })
      return { ref, created: true }
    } catch (e) {
      const c = (e as { constraint_name?: string }).constraint_name ?? ''
      if (c.includes('no_overlap')) throw new HttpError(409, 'slot_taken', 'Sorry, that time has just been taken. Please choose another.', { time: 'This time is no longer available.' })
      if (c.includes('idempotency') || (idem && isConflict(e) && c.includes('customer_id'))) {
        const [existing] = await sql()<{ ref: string }[]>`select ref from ${T('bookings')} where customer_id = ${user.id} and idempotency_key = ${idem}`
        if (existing) return { ref: existing.ref, created: false }
      }
      if (isConflict(e) && c.includes('ref')) continue // reference collision: draw another
      throw e
    }
  }
  throw new HttpError(500, 'server_error', 'Something went wrong on our side. Please try again.')
}

// ── Records as the API shows them ──────────────────────────────────────────────────────────────────────
type BookingRow = {
  ref: string; project_id: string; customer_id: string; status: BookingStatus; starts_at: Date; ends_at: Date; local_date: Date | string; local_time: string; time_zone: string
  consultation_id: string; consultation_name: string; duration_minutes: number; meeting_id: string; meeting_name: string
  contact_name: string; contact_email: string; contact_phone: string; contact_company: string; description: string; hold_until: Date | null; created_at: Date
}
const dateOnly = (d: Date | string) => (typeof d === 'string' ? d.slice(0, 10) : ymd(d))
const money = (v: string | number | null) => (v === null ? null : Number(v))

export function bookingView(b: BookingRow, events: { status: string; note: string; at: Date }[] = []) {
  const expired = b.status === 'held' && !!b.hold_until && b.hold_until.getTime() < Date.now()
  return {
    ref: b.ref,
    status: expired ? ('expired' as const) : b.status,
    consultation: { id: b.consultation_id, name: b.consultation_name, minutes: b.duration_minutes },
    meeting: { id: b.meeting_id, name: b.meeting_name },
    date: dateOnly(b.local_date),
    time: b.local_time,
    timeZone: b.time_zone,
    startsAt: b.starts_at.toISOString(),
    contact: { name: b.contact_name, email: b.contact_email, phone: b.contact_phone, company: b.contact_company },
    description: b.description,
    holdUntil: b.hold_until?.toISOString() ?? null,
    createdAt: b.created_at.toISOString(),
    history: events.map((e) => ({ status: e.status, note: e.note, at: e.at.toISOString() })),
  }
}

type ProjectRow = { id: string; ref: string; customer_id: string; status: ProjectStatus; pricing_path: 'fixed' | 'quote'; brief: string; currency: string | null; subtotal_minor: string | null; tax_label: string | null; tax_percent: string | null; tax_minor: string | null; total_minor: string | null; created_at: Date; updated_at: Date }
type ItemRow = { service_slug: string; kind: string; item_id: string; quantity: number; months: number; billing: string; title: string; details: string[]; unit_amount_minor: string | null; line_amount_minor: string | null }

export function projectView(p: ProjectRow, items: ItemRow[]) {
  return {
    id: p.id,
    ref: p.ref,
    status: p.status,
    pricingPath: p.pricing_path,
    brief: p.brief,
    currency: p.currency,
    subtotal: money(p.subtotal_minor),
    tax: p.tax_label && p.tax_minor !== null ? { label: p.tax_label, percent: Number(p.tax_percent), amount: Number(p.tax_minor) } : null,
    total: money(p.total_minor),
    items: items.map((i) => ({ service: i.service_slug, serviceName: getService(i.service_slug)?.name ?? i.service_slug, title: i.title, details: i.details, quantity: i.quantity, months: i.months, billing: i.billing, unitAmount: money(i.unit_amount_minor), lineAmount: money(i.line_amount_minor) })),
    createdAt: p.created_at.toISOString(),
    updatedAt: p.updated_at.toISOString(),
  }
}

type PaymentRow = { id: string; provider: string; purpose: string; amount_minor: string; currency: string; subtotal_minor: string | null; tax_minor: string | null; status: string; livemode: boolean; receipt_url: string | null; failure_message: string | null; created_at: Date; paid_at: Date | null; booking_ref: string | null; quote_id: string | null; expires_at: Date | null; stripe_checkout_session_id: string | null; stripe_payment_intent_id: string | null }
export function paymentView(p: PaymentRow, extra: { projectRef?: string; quoteRef?: string | null } = {}) {
  return {
    id: p.id,
    purpose: p.purpose,
    amount: Number(p.amount_minor),
    currency: p.currency,
    subtotal: money(p.subtotal_minor),
    tax: money(p.tax_minor),
    status: p.status,
    provider: p.provider,
    testMode: !p.livemode,
    receiptUrl: p.receipt_url,
    failureMessage: p.failure_message,
    createdAt: p.created_at.toISOString(),
    paidAt: p.paid_at?.toISOString() ?? null,
    expiresAt: p.expires_at?.toISOString() ?? null,
    bookingRef: p.booking_ref,
    projectRef: extra.projectRef ?? null,
    quoteRef: extra.quoteRef ?? null,
  }
}

type QuoteRow = { id: string; ref: string; project_id: string; status: string; currency: string; lines: { label: string; amountMinor: number }[]; subtotal_minor: string; tax_label: string | null; tax_percent: string | null; tax_minor: string; total_minor: string; notes: string; token_expires_at: Date | null; created_at: Date; sent_at: Date | null; paid_at: Date | null }
export function quoteView(q: QuoteRow) {
  return {
    id: q.id,
    ref: q.ref,
    status: q.status,
    currency: q.currency,
    lines: q.lines,
    subtotal: Number(q.subtotal_minor),
    tax: q.tax_label ? { label: q.tax_label, percent: Number(q.tax_percent), amount: Number(q.tax_minor), inclusive: q.total_minor === q.subtotal_minor } : null,
    total: Number(q.total_minor),
    notes: q.notes,
    expiresAt: q.token_expires_at?.toISOString() ?? null,
    createdAt: q.created_at.toISOString(),
    sentAt: q.sent_at?.toISOString() ?? null,
    paidAt: q.paid_at?.toISOString() ?? null,
  }
}

/** Everything about one project (by its WDE- reference): project, items, booking, quotes, payments. */
export async function loadProject(ref: string) {
  await expireHolds()
  const [p] = await sql()<(ProjectRow & { customer_email: string; customer_name: string })[]>`
    select p.*, c.email as customer_email, c.name as customer_name from ${T('projects')} p join ${T('customers')} c on c.id = p.customer_id where p.ref = ${ref}`
  if (!p) return null
  const [items, [b], quotes, payments] = await Promise.all([
    sql()<ItemRow[]>`select * from ${T('project_items')} where project_id = ${p.id} order by position`,
    sql()<BookingRow[]>`select * from ${T('bookings')} where project_id = ${p.id}`,
    sql()<QuoteRow[]>`select * from ${T('quotes')} where project_id = ${p.id} order by created_at desc`,
    sql()<PaymentRow[]>`select * from ${T('payments')} where project_id = ${p.id} order by created_at desc`,
  ])
  const events = b ? await sql()<{ status: string; note: string; at: Date }[]>`select status, note, at from ${T('booking_events')} where booking_ref = ${b.ref} order by at, id` : []
  const quoteRef = (id: string | null) => quotes.find((q) => q.id === id)?.ref ?? null
  return {
    customerId: p.customer_id,
    customer: { email: p.customer_email, name: p.customer_name },
    project: projectView(p, items),
    booking: b ? bookingView(b, events) : null,
    quotes: quotes.map(quoteView),
    payments: payments.map((x) => paymentView(x, { projectRef: p.ref, quoteRef: quoteRef(x.quote_id) })),
  }
}

/** A project for its owner (or an admin). Others get "not found", never someone else's record. */
export async function ownProject(user: User, ref: string, admin = false) {
  const r = /^WDE-[A-Z0-9]{6}$/.test(ref) ? await loadProject(ref) : null
  if (!r || (r.customerId !== user.id && !admin)) throw new HttpError(404, 'not_found', 'Booking not found.')
  const { customerId: _c, ...rest } = r
  void _c
  return rest
}

export async function listOwn(user: User) {
  await expireHolds()
  const refs = await sql()<{ ref: string }[]>`select ref from ${T('projects')} where customer_id = ${user.id} order by created_at desc limit 50`
  return (await Promise.all(refs.map((r) => ownProject(user, r.ref)))).filter(Boolean)
}

export async function setBookingStatus(ref: string, status: BookingStatus, note: string) {
  return transaction(async (tx) => {
    const [b] = await tx<{ project_id: string; status: BookingStatus }[]>`select project_id, status from ${T('bookings')} where ref = ${ref} for update`
    if (!b) throw new HttpError(404, 'not_found', 'Booking not found.')
    try {
      await tx`update ${T('bookings')} set status = ${status}, updated_at = now() where ref = ${ref}`
    } catch (e) {
      if (isConflict(e)) throw new HttpError(409, 'slot_taken', 'That time now overlaps another consultation.')
      throw e
    }
    await tx`insert into ${T('booking_events')} (booking_ref, status, note) values (${ref}, ${status}, ${note})`
    if (status === 'confirmed') await tx`update ${T('projects')} set status = 'consultation_confirmed', updated_at = now() where id = ${b.project_id} and status = 'awaiting_consultation'`
    if (status === 'declined' || status === 'cancelled') await tx`update ${T('projects')} set status = 'cancelled', updated_at = now() where id = ${b.project_id} and status not in ('payment_successful', 'project_confirmed')`
  })
}

export async function setProjectStatus(ref: string, status: ProjectStatus, note: string) {
  if (!PROJECT_STATUSES.includes(status)) throw new HttpError(422, 'invalid', 'Unknown status.')
  const [p] = await sql()<{ id: string }[]>`update ${T('projects')} set status = ${status}, updated_at = now() where ref = ${ref} returning id`
  if (!p) throw new HttpError(404, 'not_found', 'Project not found.')
  await sql()`insert into ${T('booking_events')} (booking_ref, status, note) select ref, ${'project:' + status}, ${note} from ${T('bookings')} where project_id = ${p.id}`
}
