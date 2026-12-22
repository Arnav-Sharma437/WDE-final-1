/**
 * /book/payment?ref=…       fixed-price projects: review the project and pay the total with Stripe Checkout
 * /book/confirmation?ref=…  the booking's status: confirmed, awaiting quote, held, expired
 * /pay/quote?q=…&t=…        a custom quote opened from its secure link, paid with Stripe Checkout
 *
 * Amounts always come from the server (the browser never sends one). Paying opens Stripe's own hosted checkout,
 * so card details never touch this site. Coming back from Stripe changes nothing by itself: this page only shows
 * "paid" once the server has received Stripe's signed webhook, and waits for it otherwise.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthPanel } from '../components/account/AuthPanel'
import { EstimateLine } from '../components/pricing/Configurator'
import { PageMeta } from '../components/seo/PageMeta'
import { DemoPaymentPanel } from '../components/site/DemoMode'
import { Stepper } from '../components/site/forms'
import { contact } from '../content/site'
import { api, ApiFailure } from '../lib/api'
import {
  BOOKING_STATUS_TEXT, currentPayment, PAYMENT_STATUS_TEXT, PROJECT_STATUS_TEXT, timeOnly, when,
  type BookingRecord, type PaymentRecord, type ProjectBundle, type ProjectRecord, type QuoteRecord,
} from '../lib/records'
import { formatMoney } from '../pricing/engine'
import { useSite } from '../project/SiteContext'
import { longDate } from './BookPage'

export const JOURNEY = ['Services', 'Project', 'Consultation', 'Payment', 'Confirmation'] as const

/**
 * False on the server and during hydration. These pages are prerendered without their ?ref= / ?q= query, so until
 * hydration ends they render the same neutral "Loading…" the static HTML has (no hydration mismatch).
 */
export function useHydrated() {
  const [h, setH] = useState(false)
  useEffect(() => setH(true), [])
  return h
}

function Hero({ title, lead }: { title: string; lead: string }) {
  return (
    <header className="page-hero">
      <div className="container page-hero__copy">
        <h1 className="type-main-headline">{title}</h1>
        <p className="type-lead">{lead}</p>
      </div>
    </header>
  )
}

/** The services and the server's totals for a project. */
export function ProjectLines({ project }: { project: ProjectRecord }) {
  const cur = project.currency
  return (
    <>
      <ul className="summary-list summary-list--stacked" role="list">
        {project.items.map((i, k) => (
          <li key={k}>
            <strong>
              {i.serviceName}: {i.title}
            </strong>
            <span>
              {[...i.details].join(' · ')}
              {' · '}
              {i.lineAmount === null ? 'Custom quote' : formatMoney(i.lineAmount, cur)}
            </span>
          </li>
        ))}
      </ul>
      {project.pricingPath === 'fixed' && (
        <dl className="est-lines">
          <EstimateLine label="Subtotal" amount={project.subtotal} currency={cur} />
          {project.tax && <EstimateLine label={`${project.tax.label} ${project.tax.percent}%`} amount={project.tax.amount} currency={cur} />}
          <EstimateLine label="Total" amount={project.total} currency={cur} strong />
        </dl>
      )}
    </>
  )
}

function BookingFacts({ b }: { b: BookingRecord }) {
  return (
    <dl className="review">
      {(
        [
          ['Reference', b.ref],
          ['Consultation', `${b.consultation.name}, ${b.consultation.minutes} minutes`],
          ['Meeting', b.meeting.name],
          ['Date', longDate(b.date)],
          ['Time', `${b.time} (UK time)`],
          ['Status', BOOKING_STATUS_TEXT[b.status]],
        ] as const
      ).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function TestModeNote({ payment }: { payment?: { testMode: boolean; provider?: string } | null }) {
  const site = useSite()
  if (site.config?.payments.simulated || payment?.provider === 'demo')
    return <p className="notice notice--draft">Demo mode: the payment step is simulated. No card details are asked for and no money is taken.</p>
  const test = payment ? payment.testMode : site.config?.payments.testMode !== false
  if (!test) return null
  return (
    <p className="notice notice--draft">
      Stripe test mode: this is the website’s test environment and no real money is taken. Testers can pay with Stripe’s test card 4242 4242 4242 4242, any future expiry date and any CVC.
    </p>
  )
}

function SignInFirst({ what }: { what: string }) {
  return <AuthPanel intro={`Sign in with the account you booked with to see ${what}. Only you can see your booking.`} />
}

function useBundle(ref: string) {
  const site = useSite()
  const [data, setData] = useState<ProjectBundle | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    try {
      const r = await api<ProjectBundle>(`/api/bookings/${encodeURIComponent(ref)}`)
      setData(r)
      setError('')
      return r
    } catch (e) {
      setError((e as ApiFailure).message)
      return null
    }
  }, [ref])
  useEffect(() => {
    if (site.status === 'ready' && site.user && ref) void load()
  }, [site.status, site.user, ref, load])
  return { data, error, load, needsSignIn: site.status === 'ready' && !site.user, loading: site.status !== 'ready' && site.status !== 'unavailable' }
}

/** Polls until Stripe's webhook has been recorded (success or failure), up to ~40 seconds. */
function useAwaitWebhook(active: boolean, check: () => Promise<PaymentRecord | null>) {
  const [state, setState] = useState<'idle' | 'waiting' | 'done' | 'timeout'>(active ? 'waiting' : 'idle')
  useEffect(() => {
    if (!active) return
    let stop = false
    setState('waiting')
    ;(async () => {
      for (let i = 0; i < 20 && !stop; i++) {
        const p = await check()
        if (p && (p.status === 'succeeded' || p.status === 'failed' || p.status === 'duplicate')) return setState('done')
        await new Promise((r) => setTimeout(r, 2000))
      }
      if (!stop) setState('timeout')
    })()
    return () => {
      stop = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
  return state
}

// ── /book/payment ─────────────────────────────────────────────────────────────────────────────────────
export function PaymentPage() {
  const hydrated = useHydrated()
  const [params] = useSearchParams()
  const ref = params.get('ref') ?? ''
  const returned = params.get('checkout')
  const { data, error, load, needsSignIn, loading } = useBundle(ref)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [demoPay, setDemoPay] = useState(false)
  const cancelled = useRef(false)

  // Back from Stripe without paying: close that checkout so it cannot also be paid later.
  useEffect(() => {
    if (returned !== 'cancelled' || !data || cancelled.current) return
    cancelled.current = true
    void api('/api/payments/cancel', { method: 'POST', body: { ref } })
      .catch(() => null)
      .then(() => load())
    setMsg('Payment cancelled. No money was taken.')
  }, [returned, data, ref, load])

  const waiting = useAwaitWebhook(returned === 'success' && !!data, async () => currentPayment((await load())?.payments ?? []))

  const pay = async () => {
    setBusy(true)
    setMsg('')
    try {
      const r = await api<{ url?: string; paid?: boolean; demo?: boolean }>('/api/payments/checkout', { method: 'POST', body: { ref } })
      if (r.paid) return void (await load())
      if (r.demo) {
        setDemoPay(true)
        return setBusy(false)
      }
      window.location.assign(r.url!)
    } catch (e) {
      setMsg((e as ApiFailure).message)
      await load()
      setBusy(false)
    }
  }
  /** Demo mode only: records a simulated outcome (no money moves). */
  const simulate = async (outcome: 'succeeded' | 'failed' | 'cancelled') => {
    setBusy(true)
    setMsg('')
    try {
      await api('/api/demo/pay', { method: 'POST', body: { ref, outcome } })
      setDemoPay(false)
      if (outcome === 'cancelled') setMsg('Demo: payment cancelled. No money was taken. Your time is still held.')
      await load()
    } catch (e) {
      setMsg((e as ApiFailure).message)
    } finally {
      setBusy(false)
    }
  }

  const p = data?.project
  const b = data?.booking
  const pay0 = data ? currentPayment(data.payments) : null
  const paid = pay0?.status === 'succeeded'

  return (
    <>
      <PageMeta title="Payment" description="Review your project and pay securely with Stripe." path="/book/payment" noindex />
      <Hero
        title={paid ? 'Payment successful' : 'Review and pay'}
        lead={paid ? (pay0?.provider === 'demo' ? 'Demonstration: the payment was simulated and the demo consultation is booked. Nothing was charged.' : 'Thank you. Your payment is confirmed and your consultation is booked.') : 'Check your project, then pay securely with Stripe to confirm your consultation.'}
      />
      <div className="container">
        <section className="page-section">
          <Stepper steps={JOURNEY} current={paid ? 4 : 3} />
          {!hydrated ? (
            <p>Loading…</p>
          ) : !ref ? (
            <p>No booking reference was given. Find your bookings in <Link to="/account">your account</Link>.</p>
          ) : loading ? (
            <p>Loading…</p>
          ) : needsSignIn ? (
            <SignInFirst what="your payment" />
          ) : error ? (
            <p className="notice notice--error" role="alert">{error}</p>
          ) : !data || !p ? (
            <p>Loading your booking…</p>
          ) : p.pricingPath === 'quote' ? (
            <div className="panel">
              <h2 className="type-content-heading">This project is priced by quote</h2>
              <p>Nothing is payable now. The studio will send you a quote with a secure payment link after reviewing your project.</p>
              <Link to={`/book/confirmation?ref=${p.ref}`} className="btn">View your booking</Link>
            </div>
          ) : returned === 'success' && waiting === 'waiting' && !paid ? (
            <div className="panel" role="status" aria-live="polite">
              <h2 className="type-content-heading">Confirming your payment with Stripe…</h2>
              <p>This usually takes a few seconds. Please keep this page open.</p>
            </div>
          ) : (
            <div className="two-col">
              <div className="form">
                {msg && <p className={`notice${paid ? '' : ' notice--error'}`} role="alert">{msg}</p>}
                {paid ? (
                  <div className="panel">
                    <h2 className="type-content-heading">Booking confirmed</h2>
                    {pay0!.provider === 'demo' ? (
                      <p className="notice notice--draft">
                        Demo payment of {formatMoney(pay0!.amount, pay0!.currency)} simulated on {when(pay0!.paidAt!)}. No money was taken and no email was sent: this is a demonstration, not a real booking.
                      </p>
                    ) : (
                      <p>
                        We received {formatMoney(pay0!.amount, pay0!.currency)} on {when(pay0!.paidAt!)}. A confirmation has been sent to {b?.contact.email}.
                      </p>
                    )}
                    {b && <BookingFacts b={b} />}
                    <div className="btn-row">
                      {pay0!.receiptUrl && (
                        <a href={pay0!.receiptUrl} className="btn btn--ghost" target="_blank" rel="noreferrer">
                          Stripe receipt
                        </a>
                      )}
                      <Link to="/account" className="btn">Your account</Link>
                    </div>
                    <h3 className="type-content-heading">What happens next</h3>
                    <p>The studio prepares for your consultation and contacts you before it. Your project status is in your account.</p>
                  </div>
                ) : returned === 'success' && waiting === 'timeout' ? (
                  <div className="panel" role="status">
                    <h2 className="type-content-heading">Payment received by Stripe, awaiting confirmation</h2>
                    <p>Stripe has not confirmed the payment to us yet. You will receive an email as soon as it does. You do not need to pay again.</p>
                    <button type="button" className="btn btn--ghost" onClick={() => void load()}>Check again</button>
                  </div>
                ) : b?.status === 'expired' ? (
                  <div className="panel">
                    <h2 className="type-content-heading">The held time ran out</h2>
                    <p>Your consultation time was held for payment and has now been released. No money was taken. Your services are still in your project: choose a new time to continue.</p>
                    <Link to="/book" className="btn">Choose a new time</Link>
                  </div>
                ) : (
                  <>
                    {b && <BookingFacts b={b} />}
                    {pay0?.status === 'failed' && <p className="notice notice--error" role="alert">The last payment did not go through{pay0.failureMessage ? `: ${pay0.failureMessage}` : '.'} No money was taken. You can try again.</p>}
                    {b?.holdUntil && <p className="notice">Your time is held until {timeOnly(b.holdUntil)} UK time while you pay. Your consultation is confirmed when the payment succeeds.</p>}
                    <TestModeNote payment={pay0} />
                    {demoPay && <DemoPaymentPanel amount={formatMoney(p.total, p.currency)} busy={busy} onOutcome={(o) => void simulate(o)} />}
                    <div className="form-actions">
                      <Link to="/project" className="text-link">Back to your project</Link>
                      <button type="button" className="btn" disabled={busy} onClick={() => void pay()}>
                        {busy ? 'Opening secure checkout…' : `Pay ${formatMoney(p.total, p.currency)} securely`}
                      </button>
                    </div>
                    <p className="hint">You will be taken to Stripe’s secure checkout. Card details are handled by Stripe and never reach this website.</p>
                  </>
                )}
              </div>
              <aside className="panel summary">
                <h3 className="type-content-heading">Project {p.ref}</h3>
                <p><span className="status">{PROJECT_STATUS_TEXT[p.status]}</span></p>
                <ProjectLines project={p} />
                {pay0 && <p className="hint">Payment: {PAYMENT_STATUS_TEXT[pay0.status]}</p>}
              </aside>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

/** Kept for links from earlier emails: the deposit page is now the payment page. */
export const DepositPage = PaymentPage

// ── /book/confirmation ────────────────────────────────────────────────────────────────────────────────
/** Demo mode only: plays the studio's part (writes and "sends" a 1.00-per-service demo quote) and opens its link. */
function DemoStudioQuote({ refId }: { refId: string }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const go = async () => {
    setBusy(true)
    try {
      const r = await api<{ link: string }>('/api/demo/quote', { method: 'POST', body: { ref: refId } })
      const u = new URL(r.link)
      window.location.assign(u.pathname + u.search)
    } catch (e) {
      setMsg((e as ApiFailure).message)
      setBusy(false)
    }
  }
  return (
    <div className="notice notice--draft">
      <p>Demo: in the live website the studio reviews the project and emails a quote. Here you can play the studio’s part.</p>
      <button type="button" className="btn btn--small" disabled={busy} onClick={() => void go()}>
        {busy ? 'Preparing…' : 'Simulate the studio sending a quote'}
      </button>
      {msg && <p role="alert">{msg}</p>}
    </div>
  )
}

export function ConfirmationPage() {
  const hydrated = useHydrated()
  const site = useSite()
  const [params] = useSearchParams()
  const ref = params.get('ref') ?? ''
  const { data, error, needsSignIn, loading } = useBundle(ref)
  const p = data?.project
  const b = data?.booking
  const pay0 = data ? currentPayment(data.payments) : null
  const quote = data?.quotes.find((q) => q.status === 'sent' || q.status === 'paid')
  const title = !p ? 'Your booking' : p.pricingPath === 'quote' ? 'Consultation requested' : pay0?.status === 'succeeded' ? 'Booking confirmed' : 'Booking held for payment'
  return (
    <>
      <PageMeta title="Booking" description="Your consultation booking with We Do Effects." path="/book/confirmation" noindex />
      <Hero title={title} lead={p?.pricingPath === 'quote' ? 'Your consultation time is reserved. The studio will confirm it and send you a quote.' : 'Your consultation and project at a glance.'} />
      <div className="container">
        <section className="page-section">
          <Stepper steps={JOURNEY} current={p?.pricingPath === 'quote' ? 4 : pay0?.status === 'succeeded' ? 4 : 3} />
          {!hydrated ? (
            <p>Loading…</p>
          ) : !ref ? (
            <p>No booking reference was given. Find your bookings in <Link to="/account">your account</Link>.</p>
          ) : loading ? (
            <p>Loading…</p>
          ) : needsSignIn ? (
            <SignInFirst what="your booking" />
          ) : error ? (
            <p className="notice notice--error" role="alert">{error}</p>
          ) : !p || !b ? (
            <p>Loading your booking…</p>
          ) : (
            <div className="two-col">
              <div className="form">
                <BookingFacts b={b} />
                {p.pricingPath === 'quote' ? (
                  <div className="panel">
                    <h2 className="type-content-heading">What happens next</h2>
                    <ol className="steps-list">
                      <li>The studio confirms your consultation time by email.</li>
                      <li>After reviewing your project, the studio sends you a written quote by email, with a secure link.</li>
                      <li>You review the quote and pay online with Stripe through that link.</li>
                    </ol>
                    <p className="hint">Nothing has been charged. Project status: {PROJECT_STATUS_TEXT[p.status]}.</p>
                    {site.config?.demo && !quote && <DemoStudioQuote refId={p.ref} />}
                  </div>
                ) : pay0?.status === 'succeeded' ? (
                  <p className="notice">Paid {formatMoney(pay0.amount, pay0.currency)} on {when(pay0.paidAt!)}. Your consultation is confirmed.</p>
                ) : (
                  <div className="panel">
                    <h2 className="type-content-heading">Payment needed</h2>
                    <p>Your time is held for payment{b.holdUntil ? ` until ${timeOnly(b.holdUntil)} UK time` : ''}. Complete payment to confirm it.</p>
                    <Link to={`/book/payment?ref=${p.ref}`} className="btn">Continue to payment</Link>
                  </div>
                )}
                {quote && (
                  <p className="notice">
                    Quote {quote.ref}: {formatMoney(quote.total, quote.currency)} · {quote.status === 'paid' ? 'paid' : 'sent to your email'}.
                  </p>
                )}
                <p className="hint">
                  Questions? Email <a href={`mailto:${contact.email}`}>{contact.email}</a> or call <a href={contact.phoneHref}>{contact.phone}</a>, quoting {p.ref}.
                </p>
              </div>
              <aside className="panel summary">
                <h3 className="type-content-heading">Project {p.ref}</h3>
                <p><span className="status">{PROJECT_STATUS_TEXT[p.status]}</span></p>
                <ProjectLines project={p} />
                <Link to="/account" className="text-link">Your account</Link>
              </aside>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

// ── /pay/quote ────────────────────────────────────────────────────────────────────────────────────────
type QuoteLink = { quote: QuoteRecord; project: { ref: string; items: ProjectRecord['items']; status: ProjectRecord['status'] }; customer: { name: string; email: string }; payment: PaymentRecord | null }

export function QuotePayPage() {
  const hydrated = useHydrated()
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const t = params.get('t') ?? ''
  const returned = params.get('checkout')
  const [data, setData] = useState<QuoteLink | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(returned === 'cancelled' ? 'Payment cancelled. No money was taken. You can pay whenever you are ready.' : '')
  const [demoPay, setDemoPay] = useState(false)
  const load = useCallback(async () => {
    try {
      const r = await api<QuoteLink>(`/api/quotes/${encodeURIComponent(q)}?t=${encodeURIComponent(t)}`)
      setData(r)
      return r
    } catch (e) {
      setError((e as ApiFailure).message)
      return null
    }
  }, [q, t])
  useEffect(() => {
    if (q && t) void load()
  }, [q, t, load])
  const waiting = useAwaitWebhook(returned === 'success' && !!data, async () => (await load())?.payment ?? null)
  const pay = async () => {
    setBusy(true)
    setMsg('')
    try {
      const r = await api<{ url?: string; paid?: boolean; demo?: boolean }>(`/api/quotes/${encodeURIComponent(q)}/checkout`, { method: 'POST', body: { t } })
      if (r.paid) return void (await load())
      if (r.demo) {
        setDemoPay(true)
        return setBusy(false)
      }
      window.location.assign(r.url!)
    } catch (e) {
      setMsg((e as ApiFailure).message)
      setBusy(false)
    }
  }
  const simulate = async (outcome: 'succeeded' | 'failed' | 'cancelled') => {
    setBusy(true)
    setMsg('')
    try {
      await api(`/api/demo/quotes/${encodeURIComponent(q)}/pay`, { method: 'POST', body: { t, outcome } })
      setDemoPay(false)
      if (outcome === 'cancelled') setMsg('Demo: payment cancelled. No money was taken.')
      await load()
    } catch (e) {
      setMsg((e as ApiFailure).message)
    } finally {
      setBusy(false)
    }
  }
  const qq = data?.quote
  const paid = qq?.status === 'paid'
  return (
    <>
      <PageMeta title="Your quote" description="Review and pay your quote from Studio We Do Effects." path="/pay/quote" noindex />
      <Hero title={paid ? 'Quote paid' : 'Your quote'} lead={paid ? (data?.payment?.provider === 'demo' ? 'Demonstration: the payment was simulated. Nothing was charged.' : 'Thank you. Your payment is confirmed.') : 'Review the studio’s quote for your project and pay securely with Stripe.'} />
      <div className="container">
        <section className="page-section">
          <Stepper steps={JOURNEY} current={paid ? 4 : 3} />
          {!hydrated ? (
            <p>Loading…</p>
          ) : !q || !t ? (
            <p>This link is incomplete. Please use the link in your email, or contact the studio.</p>
          ) : error ? (
            <p className="notice notice--error" role="alert">{error}</p>
          ) : !data || !qq ? (
            <p>Loading your quote…</p>
          ) : returned === 'success' && waiting === 'waiting' && !paid ? (
            <div className="panel" role="status" aria-live="polite">
              <h2 className="type-content-heading">Confirming your payment with Stripe…</h2>
              <p>This usually takes a few seconds. Please keep this page open.</p>
            </div>
          ) : (
            <div className="two-col">
              <div className="form">
                {msg && <p className="notice notice--error" role="alert">{msg}</p>}
                <dl className="review">
                  {(
                    [
                      ['Quote', qq.ref],
                      ['Project', data.project.ref],
                      ['Prepared for', data.customer.name],
                      ...(qq.expiresAt && !paid ? ([['Valid until', when(qq.expiresAt)]] as const) : []),
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {qq.notes && <p className="cart-item__notes">{qq.notes}</p>}
                {paid ? (
                  <div className="panel">
                    <h2 className="type-content-heading">Payment successful</h2>
                    {data.payment?.provider === 'demo' ? (
                      <p className="notice notice--draft">Demo payment of {formatMoney(qq.total, qq.currency)} simulated. No money was taken and no email was sent: this is a demonstration, not a real quote or payment.</p>
                    ) : (
                      <p>We received {formatMoney(qq.total, qq.currency)}{data.payment?.paidAt ? ` on ${when(data.payment.paidAt)}` : ''}. A confirmation has been sent to {data.customer.email}.</p>
                    )}
                    {data.payment?.receiptUrl && (
                      <a href={data.payment.receiptUrl} className="btn btn--ghost" target="_blank" rel="noreferrer">
                        Stripe receipt
                      </a>
                    )}
                  </div>
                ) : returned === 'success' && waiting === 'timeout' ? (
                  <div className="panel" role="status">
                    <h2 className="type-content-heading">Payment received by Stripe, awaiting confirmation</h2>
                    <p>You will receive an email as soon as Stripe confirms it. You do not need to pay again.</p>
                  </div>
                ) : (
                  <>
                    {data.payment?.status === 'failed' && <p className="notice notice--error">The last payment did not go through{data.payment.failureMessage ? `: ${data.payment.failureMessage}` : '.'} No money was taken.</p>}
                    <TestModeNote payment={data.payment} />
                    {demoPay && <DemoPaymentPanel amount={formatMoney(qq.total, qq.currency)} busy={busy} onOutcome={(o) => void simulate(o)} />}
                    <div className="form-actions">
                      <span />
                      <button type="button" className="btn" disabled={busy} onClick={() => void pay()}>
                        {busy ? 'Opening secure checkout…' : `Pay ${formatMoney(qq.total, qq.currency)} securely`}
                      </button>
                    </div>
                    <p className="hint">You will be taken to Stripe’s secure checkout. Card details never reach this website.</p>
                  </>
                )}
              </div>
              <aside className="panel summary">
                <h3 className="type-content-heading">Quote {qq.ref}</h3>
                <dl className="est-lines">
                  {qq.lines.map((l, i) => (
                    <EstimateLine key={i} label={l.label} amount={l.amountMinor} currency={qq.currency} />
                  ))}
                  {qq.tax && <EstimateLine label={`${qq.tax.label} ${qq.tax.percent}%${qq.tax.inclusive ? ' (included)' : ''}`} amount={qq.tax.amount} currency={qq.currency} />}
                  <EstimateLine label="Total" amount={qq.total} currency={qq.currency} strong />
                </dl>
                <h4 className="eyebrow">Services in the project</h4>
                <ul className="summary-list summary-list--stacked" role="list">
                  {data.project.items.map((i, k) => (
                    <li key={k}>
                      <strong>{i.serviceName}</strong>
                      <span>{i.title}</span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
