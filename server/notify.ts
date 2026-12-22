/**
 * Which emails go out, and what they say. Customer emails use the booking's contact address; studio emails go
 * to STUDIO_NOTIFY_EMAIL (default: the studio's contact address). Amounts are formatted from minor units.
 */
import { formatMoney } from '../src/pricing/engine.ts'
import type { loadProject } from './bookings.ts'
import { sendAll, siteUrl, studioInbox, type Mail } from './email.ts'
import { stripeMode } from './stripe.ts'
import { describeSlot } from './time.ts'

type Loaded = NonNullable<Awaited<ReturnType<typeof loadProject>>>

const testNote = () => (stripeMode() === 'live' ? [] : ['This is a test of the WDE website (prototype): no real payment is taken.'])

function summaryRows(x: Loaded): [string, string][] {
  const p = x.project
  const rows: [string, string][] = [['Reference', p.ref]]
  if (x.booking) rows.push(['Consultation', `${x.booking.consultation.name} (${x.booking.consultation.minutes} min), ${x.booking.meeting.name}`], ['When', describeSlot(x.booking.date, x.booking.time, x.booking.timeZone)])
  rows.push(['Services', p.items.map((i) => `${i.serviceName}: ${i.title}${i.lineAmount !== null ? ` · ${formatMoney(i.lineAmount, p.currency)}` : ' · Custom quote'}`).join('\n')])
  if (p.pricingPath === 'fixed' && p.total !== null) {
    if (p.tax) rows.push(['Subtotal', formatMoney(p.subtotal, p.currency)], [`${p.tax.label} (${p.tax.percent}%)`, formatMoney(p.tax.amount, p.currency)])
    rows.push(['Total', formatMoney(p.total, p.currency)])
  }
  return rows
}

export async function bookingCreated(x: Loaded, req: Request) {
  const fixed = x.project.pricingPath === 'fixed'
  const b = x.booking!
  const link = `${siteUrl(req)}/book/${fixed ? 'payment' : 'confirmation'}?ref=${x.project.ref}`
  const customer: Mail = {
    to: b.contact.email,
    template: 'booking_created',
    ref: x.project.ref,
    subject: fixed ? `Complete your booking ${x.project.ref}` : `Consultation requested: ${x.project.ref}`,
    heading: fixed ? 'Your consultation is held for you' : 'We have your consultation request',
    paragraphs: fixed
      ? [`Thank you, ${b.contact.name}. Your consultation time is held until payment is complete. Your booking is confirmed once the payment succeeds.`, ...testNote()]
      : [`Thank you, ${b.contact.name}. Your consultation time is reserved and the studio will confirm it. Some of your services are priced to your brief, so the studio will send you a quote with a secure payment link after reviewing your project.`],
    rows: summaryRows(x),
    action: { label: fixed ? 'Complete payment' : 'View your booking', href: link },
  }
  const studio: Mail = {
    to: studioInbox(),
    template: 'studio_booking_created',
    ref: x.project.ref,
    subject: `New ${fixed ? 'booking' : 'quote request'}: ${x.project.ref} · ${b.contact.name}`,
    heading: fixed ? 'New consultation booking (fixed price)' : 'New consultation and custom-quote request',
    paragraphs: [fixed ? 'The customer has been asked to pay the project total online.' : 'This project needs a quote. Prepare and send it from the admin area.', `${b.contact.name} · ${b.contact.email} · ${b.contact.phone}${b.contact.company ? ' · ' + b.contact.company : ''}`, b.description],
    rows: summaryRows(x),
    action: { label: 'Open in admin', href: `${siteUrl(req)}/admin?project=${x.project.ref}` },
  }
  return sendAll([customer, studio])
}

export async function paymentSucceeded(x: Loaded, payment: { amount: number; currency: string; receiptUrl: string | null; quoteRef: string | null }, issue: string | null) {
  const b = x.booking
  const amount = formatMoney(payment.amount, payment.currency)
  const rows: [string, string][] = [...summaryRows(x), ['Paid', amount]]
  if (payment.quoteRef) rows.push(['Quote', payment.quoteRef])
  return sendAll([
    {
      to: b?.contact.email ?? x.customer.email,
      template: 'payment_succeeded',
      ref: payment.quoteRef ?? x.project.ref,
      subject: `Payment received: ${x.project.ref}`,
      heading: 'Payment received. Thank you.',
      paragraphs: [`We have received your payment of ${amount}.${b && !issue ? ' Your consultation is confirmed.' : ''}`, ...(issue ? [issue] : []), ...testNote()],
      rows,
      action: payment.receiptUrl ? { label: 'View your Stripe receipt', href: payment.receiptUrl } : undefined,
    },
    {
      to: studioInbox(),
      template: 'studio_payment_succeeded',
      ref: payment.quoteRef ?? x.project.ref,
      subject: `Payment received: ${amount} · ${x.project.ref}`,
      heading: 'Payment received',
      paragraphs: [`${x.customer.name || x.customer.email} paid ${amount}.`, ...(issue ? [`Needs attention: ${issue}`] : []), ...testNote()],
      rows,
    },
  ])
}

export async function paymentProblem(x: Loaded, kind: 'failed' | 'expired', detail: string, req?: Request) {
  const b = x.booking
  const retry = `${siteUrl(req)}/book/payment?ref=${x.project.ref}`
  return sendAll([
    {
      to: b?.contact.email ?? x.customer.email,
      template: `payment_${kind}`,
      ref: x.project.ref,
      subject: kind === 'failed' ? `Payment not completed: ${x.project.ref}` : `Checkout expired: ${x.project.ref}`,
      heading: kind === 'failed' ? 'Your payment did not go through' : 'Your checkout expired',
      paragraphs: [kind === 'failed' ? `${detail} No money was taken.` : 'The payment was not completed in time, so no money was taken.', 'You can try again while your consultation time is still held, or contact the studio.'],
      rows: summaryRows(x),
      action: { label: 'Try again', href: retry },
    },
    {
      to: studioInbox(),
      template: `studio_payment_${kind}`,
      ref: x.project.ref,
      subject: `Payment ${kind === 'failed' ? 'failed' : 'incomplete'}: ${x.project.ref}`,
      heading: kind === 'failed' ? 'A payment failed' : 'A checkout expired without payment',
      paragraphs: [detail, 'The customer may need help completing payment.'],
      rows: summaryRows(x),
    },
  ])
}

export async function quoteSent(x: Loaded, quote: { ref: string; total: number; currency: string; expiresAt: string | null }, link: string) {
  return sendAll([
    {
      to: x.booking?.contact.email ?? x.customer.email,
      template: 'quote_sent',
      ref: quote.ref,
      subject: `Your quote ${quote.ref} from Studio We Do Effects`,
      heading: 'Your quote is ready',
      paragraphs: [`The studio has prepared your quote for project ${x.project.ref}: ${formatMoney(quote.total, quote.currency)}. Review it and pay securely online through the link below.`, ...(quote.expiresAt ? [`The link is valid until ${new Date(quote.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })}.`] : []), ...testNote()],
      rows: [['Project', x.project.ref], ['Quote', quote.ref], ['Total', formatMoney(quote.total, quote.currency)]],
      action: { label: 'Review and pay', href: link },
    },
  ])
}
