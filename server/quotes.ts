/**
 * Custom quotes (table quotes). The studio writes a quote for a project (lines with amounts it decides), then
 * sends it: the customer receives a secure link /pay/quote?q=<ref>&t=<token>. The token is 32 random bytes; only
 * its SHA-256 hash is stored, and it expires (30 days). The link shows that quote alone and lets its holder pay
 * it through Stripe Checkout. VAT is added from the approved VAT setting, never invented.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { formatMoney } from '../src/pricing/engine.ts'
import { sha256 } from './auth.ts'
import { loadProject, newQuoteRef } from './bookings.ts'
import { isConflict, sql, T, transaction } from './db.ts'
import { siteUrl } from './email.ts'
import { HttpError, str } from './http.ts'
import { quoteSent } from './notify.ts'
import { expireSession } from './payments.ts'
import { getSettings } from './settings.ts'

const LINK_DAYS = 30

/** Creates or replaces the project's draft quote. Lines: [{ label, amountMinor }] (pence, positive integers). */
export async function saveDraftQuote(projectRef: string, body: Record<string, unknown>, by: string) {
  const x = await loadProject(projectRef)
  if (!x) throw new HttpError(404, 'not_found', 'Project not found.')
  const settings = await getSettings()
  if (!settings.currency.approved || !settings.currency.code) throw new HttpError(409, 'no_currency', 'Approve the currency in Pricing before writing a quote.')
  const raw = Array.isArray(body.lines) ? body.lines : []
  const lines = raw.slice(0, 40).map((l) => ({ label: str((l as Record<string, unknown>)?.label, 160), amountMinor: Number((l as Record<string, unknown>)?.amountMinor) }))
  if (!lines.length || lines.some((l) => !l.label || !Number.isInteger(l.amountMinor) || l.amountMinor <= 0 || l.amountMinor > 1e9))
    throw new HttpError(422, 'invalid', 'Each quote line needs a description and an amount above zero.')
  const subtotal = lines.reduce((t, l) => t + l.amountMinor, 0)
  const vat = settings.tax.enabled && settings.tax.approved && settings.tax.percent !== null ? settings.tax : null
  const taxAmount = vat ? (vat.inclusive ? Math.round(subtotal - subtotal / (1 + vat.percent! / 100)) : Math.round((subtotal * vat.percent!) / 100)) : 0
  const total = vat && !vat.inclusive ? subtotal + taxAmount : subtotal
  const notes = str(body.notes, 2000)
  const existing = x.quotes.find((q) => q.status === 'draft' || q.status === 'sent')
  if (existing?.status === 'sent') throw new HttpError(409, 'already_sent', 'This quote has been sent. Withdraw it before writing a new one.')
  const pid = x.project.id
  const values = { currency: settings.currency.code, lines, subtotal, label: vat?.label ?? null, percent: vat?.percent ?? null, taxAmount, total, notes }
  if (existing) {
    await sql()`update ${T('quotes')} set currency = ${values.currency}, lines = ${sql().json(lines)}, subtotal_minor = ${subtotal}, tax_label = ${values.label}, tax_percent = ${values.percent},
      tax_minor = ${taxAmount}, total_minor = ${total}, notes = ${notes}, updated_at = now() where id = ${existing.id}`
  } else {
    for (let i = 0; i < 3; i++) {
      try {
        await sql()`insert into ${T('quotes')} (ref, project_id, status, currency, lines, subtotal_minor, tax_label, tax_percent, tax_minor, total_minor, notes, created_by)
          values (${newQuoteRef()}, ${pid}, 'draft', ${values.currency}, ${sql().json(lines)}, ${subtotal}, ${values.label}, ${values.percent}, ${taxAmount}, ${total}, ${notes}, ${by})`
        break
      } catch (e) {
        if (!isConflict(e) || i === 2) throw e
      }
    }
  }
  return (await loadProject(projectRef))!
}

/** Sends the draft quote: a fresh secure link, emailed to the customer. Returns the link (shown once to the studio). */
export async function sendQuote(projectRef: string, req: Request) {
  const x = await loadProject(projectRef)
  if (!x) throw new HttpError(404, 'not_found', 'Project not found.')
  const q = x.quotes.find((qq) => qq.status === 'draft')
  if (!q) throw new HttpError(409, 'no_draft', 'Write and save a quote first.')
  const token = randomBytes(32).toString('base64url')
  await transaction(async (tx) => {
    await tx`update ${T('quotes')} set status = 'sent', token_hash = ${sha256(token)}, token_expires_at = now() + make_interval(days => ${LINK_DAYS}), sent_at = now(), updated_at = now() where id = ${q.id}`
    await tx`update ${T('projects')} set status = 'quote_sent', updated_at = now() where id = ${x.project.id}`
  })
  const link = `${siteUrl(req)}/pay/quote?q=${q.ref}&t=${token}`
  const fresh = (await loadProject(projectRef))!
  const sent = fresh.quotes.find((qq) => qq.id === q.id)!
  const [status] = await quoteSent(fresh, { ref: q.ref, total: q.total, currency: q.currency, expiresAt: sent.expiresAt }, link)
  return { link, email: status, project: fresh }
}

/** Withdraws a sent (unpaid) quote: its link stops working; the studio can write a new one. */
export async function voidQuote(projectRef: string) {
  const x = await loadProject(projectRef)
  if (!x) throw new HttpError(404, 'not_found', 'Project not found.')
  const q = x.quotes.find((qq) => qq.status === 'draft' || qq.status === 'sent')
  if (!q) throw new HttpError(409, 'no_quote', 'There is no open quote to withdraw.')
  // Close any open Stripe Checkout for this quote FIRST, so it cannot still be paid (if Stripe fails, nothing changes).
  const open = await sql()<{ stripe_checkout_session_id: string }[]>`
    select stripe_checkout_session_id from ${T('payments')} where quote_id = ${q.id} and status in ('created', 'pending') and stripe_checkout_session_id is not null`
  for (const p of open) await expireSession(p.stripe_checkout_session_id)
  await sql()`update ${T('quotes')} set status = 'void', token_hash = null, updated_at = now() where id = ${q.id}`
  await sql()`update ${T('projects')} set status = 'awaiting_quote', updated_at = now() where id = ${x.project.id} and status in ('quote_sent', 'payment_failed')`
  // An open checkout for that quote can no longer be paid.
  await sql()`update ${T('payments')} set status = 'cancelled', updated_at = now() where quote_id = ${q.id} and status in ('created', 'pending')`
  return (await loadProject(projectRef))!
}

/** Opens a quote from its secure link: the reference and token must match, and the link must not have expired. */
export async function quoteFromLink(quoteRef: string, token: string) {
  if (!/^Q-[A-Z0-9]{6}$/.test(quoteRef) || !/^[A-Za-z0-9_-]{30,60}$/.test(token)) throw new HttpError(404, 'not_found', 'This link is not valid.')
  const [row] = await sql()<{ ref: string; token_hash: string | null; token_expires_at: Date | null; project_ref: string; status: string }[]>`
    select q.ref, q.token_hash, q.token_expires_at, q.status, p.ref as project_ref from ${T('quotes')} q join ${T('projects')} p on p.id = q.project_id where q.ref = ${quoteRef}`
  const hash = Buffer.from(sha256(token))
  const ok = !!row?.token_hash && row.token_hash.length === hash.length && timingSafeEqual(Buffer.from(row.token_hash), hash)
  if (!row || !ok || (row.status !== 'sent' && row.status !== 'paid')) throw new HttpError(404, 'not_found', 'This link is not valid or the quote has been withdrawn.')
  if (row.status === 'sent' && row.token_expires_at && row.token_expires_at.getTime() < Date.now()) throw new HttpError(410, 'link_expired', 'This quote link has expired. Please contact the studio for a new one.')
  const x = (await loadProject(row.project_ref))!
  const quote = x.quotes.find((q) => q.ref === quoteRef)!
  // Only what the link holder needs: no account data beyond the name on the booking.
  return {
    quote,
    project: { ref: x.project.ref, items: x.project.items, status: x.project.status },
    customer: { name: x.booking?.contact.name ?? x.customer.name, email: x.booking?.contact.email ?? x.customer.email },
    payment: x.payments.find((p) => p.quoteRef === quoteRef && p.status !== 'expired') ?? null,
    summary: `${formatMoney(quote.total, quote.currency)} for project ${x.project.ref}`,
  }
}
