/**
 * The booking, project, quote and payment records as the API returns them (server/bookings.ts views), and the
 * words customers and the studio see for each status.
 */
export type ProjectStatus = 'draft' | 'awaiting_consultation' | 'consultation_confirmed' | 'awaiting_quote' | 'quote_sent' | 'awaiting_payment' | 'payment_successful' | 'payment_failed' | 'project_confirmed' | 'cancelled'
export type BookingStatus = 'held' | 'requested' | 'confirmed' | 'declined' | 'cancelled' | 'expired' | 'completed'
export type PaymentStatus = 'created' | 'pending' | 'succeeded' | 'failed' | 'cancelled' | 'expired' | 'duplicate'

export type ProjectItemRecord = { service: string; serviceName: string; title: string; details: string[]; quantity: number; months: number; billing: string; unitAmount: number | null; lineAmount: number | null }
export type ProjectRecord = {
  id: string
  ref: string
  status: ProjectStatus
  pricingPath: 'fixed' | 'quote'
  brief: string
  currency: string | null
  subtotal: number | null
  tax: { label: string; percent: number; amount: number } | null
  total: number | null
  items: ProjectItemRecord[]
  createdAt: string
  updatedAt: string
}
export type BookingRecord = {
  ref: string
  status: BookingStatus
  consultation: { id: string; name: string; minutes: number }
  meeting: { id: string; name: string }
  date: string
  time: string
  timeZone: string
  startsAt: string
  contact: { name: string; email: string; phone: string; company: string }
  description: string
  holdUntil: string | null
  createdAt: string
  history: { status: string; note: string; at: string }[]
}
export type QuoteRecord = {
  id: string
  ref: string
  status: 'draft' | 'sent' | 'paid' | 'void'
  currency: string
  lines: { label: string; amountMinor: number }[]
  subtotal: number
  tax: { label: string; percent: number; amount: number; inclusive: boolean } | null
  total: number
  notes: string
  expiresAt: string | null
  createdAt: string
  sentAt: string | null
  paidAt: string | null
}
export type PaymentRecord = {
  id: string
  purpose: 'project_total' | 'deposit' | 'quote'
  amount: number
  currency: string
  subtotal: number | null
  tax: number | null
  status: PaymentStatus
  /** 'stripe', or 'demo' for a simulated demo payment (no money moved). */
  provider: string
  testMode: boolean
  receiptUrl: string | null
  failureMessage: string | null
  createdAt: string
  paidAt: string | null
  expiresAt: string | null
  bookingRef: string | null
  projectRef: string | null
  quoteRef: string | null
}
export type ProjectBundle = { project: ProjectRecord; booking: BookingRecord | null; quotes: QuoteRecord[]; payments: PaymentRecord[] }

export const PROJECT_STATUS_TEXT: Record<ProjectStatus, string> = {
  draft: 'Draft',
  awaiting_consultation: 'Awaiting consultation',
  consultation_confirmed: 'Consultation confirmed',
  awaiting_quote: 'Awaiting quote',
  quote_sent: 'Quote sent',
  awaiting_payment: 'Awaiting payment',
  payment_successful: 'Payment successful',
  payment_failed: 'Payment failed',
  project_confirmed: 'Project confirmed',
  cancelled: 'Cancelled',
}
export const BOOKING_STATUS_TEXT: Record<BookingStatus, string> = {
  held: 'Held for payment',
  requested: 'Requested: the studio will confirm',
  confirmed: 'Confirmed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  expired: 'Expired: the held time ran out',
  completed: 'Completed',
}
export const PAYMENT_STATUS_TEXT: Record<PaymentStatus, string> = {
  created: 'Not started',
  pending: 'Awaiting payment',
  succeeded: 'Paid',
  failed: 'Failed',
  cancelled: 'Cancelled',
  expired: 'Expired',
  duplicate: 'Duplicate (to refund)',
}

/** The payment that matters now: a success, else the latest attempt. */
export const currentPayment = (payments: PaymentRecord[], quoteRef: string | null = null) => {
  const mine = payments.filter((p) => (p.quoteRef ?? null) === quoteRef)
  return mine.find((p) => p.status === 'succeeded') ?? mine[0] ?? null
}

export const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }).format(new Date(iso))
export const timeOnly = (iso: string) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }).format(new Date(iso))
