/**
 * /account: sign in or create an account; then the customer's own Profile, Projects, Bookings and Payments.
 * /account/receipt?ref=…: a printable payment confirmation (with Stripe's receipt link).
 * Every record is read from the server, which only returns the signed-in customer's own records.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthPanel } from '../components/account/AuthPanel'
import { PageMeta } from '../components/seo/PageMeta'
import { describe, Field, type Errors } from '../components/site/forms'
import { contact, site as studio } from '../content/site'
import { api, ApiFailure } from '../lib/api'
import { formatMoney } from '../pricing/engine'
import { useSite, type SiteUser } from '../project/SiteContext'
import { longDate } from './BookPage'
import { ProjectLines, useHydrated } from './BookingPages'
import { BOOKING_STATUS_TEXT, currentPayment, PAYMENT_STATUS_TEXT, PROJECT_STATUS_TEXT, when, type ProjectBundle } from '../lib/records'

const TABS = ['Projects', 'Profile'] as const

function Profile({ user }: { user: SiteUser }) {
  const site = useSite()
  const [f, setF] = useState({ name: user.name, phone: user.phone, company: user.company })
  const [errors, setErrors] = useState<Errors>({})
  const [msg, setMsg] = useState('')
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg('')
    try {
      const r = await api<{ user: SiteUser }>('/api/me', { method: 'PATCH', body: f })
      site.setUser(r.user)
      setErrors({})
      setMsg('Profile saved.')
    } catch (err) {
      setErrors((err as ApiFailure).fields ?? {})
      setMsg((err as ApiFailure).message)
    }
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }))
  return (
    <form className="form" noValidate onSubmit={save}>
      <div className="form-grid">
        <Field id="name" label="Name" error={errors.name}>
          <input {...describe('name', errors)} value={f.name} onChange={set('name')} autoComplete="name" />
        </Field>
        <Field id="email" label="Email" hint="Your sign-in email. To change it, contact the studio.">
          <input id="email" value={user.email} readOnly aria-describedby="email-hint" />
        </Field>
        <Field id="phone" label="Phone" error={errors.phone}>
          <input {...describe('phone', errors)} type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" />
        </Field>
        <Field id="company" label="Company or brand" optional>
          <input {...describe('company', errors)} value={f.company} onChange={set('company')} autoComplete="organization" />
        </Field>
      </div>
      {msg && <p role="status">{msg}</p>}
      <button type="submit" className="btn">
        Save profile
      </button>
    </form>
  )
}

function Projects() {
  const [rows, setRows] = useState<ProjectBundle[] | null>(null)
  useEffect(() => {
    api<{ projects: ProjectBundle[] }>('/api/account/projects')
      .then((r) => setRows(r.projects))
      .catch(() => setRows([]))
  }, [])
  if (!rows) return <p>Loading…</p>
  if (!rows.length)
    return (
      <p>
        No projects yet. <Link to="/services">Configure a service</Link> and book a consultation to start one.
      </p>
    )
  return (
    <ol className="records" role="list">
      {rows.map(({ project: p, booking: b, quotes, payments }) => {
        const pay = currentPayment(payments)
        const quote = quotes.find((q) => q.status === 'sent' || q.status === 'paid')
        return (
          <li key={p.id} className="panel">
            <div className="record__head">
              <h3 className="type-content-heading">Project {p.ref}</h3>
              <span className="status">{PROJECT_STATUS_TEXT[p.status]}</span>
            </div>
            {b && (
              <p>
                {b.consultation.name} · {longDate(b.date)} at {b.time} (UK time) · {BOOKING_STATUS_TEXT[b.status]}
              </p>
            )}
            <ProjectLines project={p} />
            {quote && (
              <p className="notice">
                Quote {quote.ref}: {formatMoney(quote.total, quote.currency)} · {quote.status === 'paid' ? 'paid' : 'sent to your email (use the secure link in it to pay)'}
              </p>
            )}
            {pay && (
              <p className="hint">
                Payment: {PAYMENT_STATUS_TEXT[pay.status]} · {formatMoney(pay.amount, pay.currency)}
                {pay.paidAt ? ` · ${when(pay.paidAt)}` : ''}
                {pay.testMode ? ' · test mode' : ''}
              </p>
            )}
            <div className="btn-row">
              {p.pricingPath === 'fixed' && pay?.status !== 'succeeded' && b?.status === 'held' && (
                <Link to={`/book/payment?ref=${p.ref}`} className="btn btn--small">
                  Complete payment
                </Link>
              )}
              <Link to={`/book/confirmation?ref=${p.ref}`} className="btn btn--ghost btn--small">
                View booking
              </Link>
              {pay?.status === 'succeeded' && (
                <Link to={`/account/receipt?ref=${p.ref}`} className="text-link">
                  Payment confirmation
                </Link>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default function AccountPage() {
  const site = useSite()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Projects')
  const user = site.user
  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST', body: {} }).catch(() => null)
    site.setUser(null)
  }
  return (
    <>
      <PageMeta title="Your account" description="Your We Do Effects account: profile, projects, bookings and payments." path="/account" noindex />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">{user ? `Hello, ${user.name.split(' ')[0]}` : 'Your account'}</h1>
          <p className="type-lead">{user ? 'Your projects, bookings and payments with the studio.' : 'Sign in to see your projects, bookings and payments, or create an account.'}</p>
        </div>
      </header>
      <div className="container">
        <section className="page-section">
          {site.status !== 'ready' && site.status !== 'unavailable' ? (
            <p>Loading…</p>
          ) : site.status === 'unavailable' ? (
            <div className="panel">
              <h2 className="type-content-heading">Accounts open soon</h2>
              <p>
                Customer accounts are not open yet: the studio is completing the website’s setup. To start a project now, email <a href={`mailto:${contact.email}`}>{contact.email}</a> or call{' '}
                <a href={contact.phoneHref}>{contact.phone}</a>. Your project selections are kept in this browser.
              </p>
            </div>
          ) : !user ? (
            <AuthPanel />
          ) : (
            <>
              <div className="account-bar">
                <div className="auth__tabs" role="tablist" aria-label="Your account">
                  {TABS.map((t) => (
                    <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <div className="btn-row">
                  {user.admin && (
                    <Link to="/admin" className="btn btn--ghost btn--small">
                      Studio admin
                    </Link>
                  )}
                  <button type="button" className="remove" onClick={() => void logout()}>
                    Sign out
                  </button>
                </div>
              </div>
              <div role="tabpanel" aria-label={tab}>
                {tab === 'Profile' && <Profile user={user} />}
                {tab === 'Projects' && <Projects />}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  )
}

export function ReceiptPage() {
  const hydrated = useHydrated()
  const site = useSite()
  const [params] = useSearchParams()
  const ref = params.get('ref') ?? ''
  const [data, setData] = useState<ProjectBundle | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (site.status !== 'ready' || !site.user || !ref) return
    api<ProjectBundle>(`/api/bookings/${encodeURIComponent(ref)}`)
      .then(setData)
      .catch((e) => setError((e as ApiFailure).message))
  }, [ref, site.status, site.user])
  const pay = data ? currentPayment(data.payments.filter((p) => p.status === 'succeeded')) : null
  return (
    <>
      <PageMeta title="Payment confirmation" description="Payment confirmation." path="/account/receipt" noindex />
      <div className="container page-section">
        <h1 className="type-section-headline">Payment confirmation</h1>
        {!hydrated ? (
          <p>Loading…</p>
        ) : site.status === 'ready' && !site.user ? (
          <AuthPanel intro="Sign in to see your payment confirmation." />
        ) : error ? (
          <p>{error}</p>
        ) : !ref ? (
          <p>No reference was given.</p>
        ) : !data ? (
          <p>Loading…</p>
        ) : !pay ? (
          <p>This project has no completed payment, so there is no confirmation.</p>
        ) : (
          <article className="receipt">
            <header>
              <p>
                {studio.name}
                <br />
                {contact.address.join(', ')}
                <br />
                {contact.email}
              </p>
            </header>
            <dl className="review">
              {(
                [
                  ['Project', data.project.ref],
                  ['Date', pay.paidAt ? when(pay.paidAt) : ''],
                  ['Received from', data.booking?.contact.name ?? ''],
                  ['For', pay.purpose === 'quote' ? `Quote ${pay.quoteRef}` : pay.purpose === 'deposit' ? 'Project deposit' : 'Project total'],
                  ...(pay.tax ? ([['Of which VAT', formatMoney(pay.tax, pay.currency)]] as const) : []),
                  ['Amount received', formatMoney(pay.amount, pay.currency)],
                  ['Paid with', pay.testMode ? 'Stripe (test mode: no real payment)' : 'Stripe'],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="hint">This confirms a payment received. It is not a tax invoice; the studio issues invoices as agreed.</p>
            <div className="btn-row no-print">
              {pay.receiptUrl && (
                <a href={pay.receiptUrl} className="btn btn--ghost" target="_blank" rel="noreferrer">
                  Stripe receipt
                </a>
              )}
              <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
                Print or save as PDF
              </button>
            </div>
          </article>
        )}
      </div>
    </>
  )
}
