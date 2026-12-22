/**
 * /admin (studio only: accounts with the admin role, granted server-side). Projects and their consultation
 * bookings, statuses, custom quotes (write, send as a secure Stripe payment link, withdraw) and payments; every
 * price field, the currency, VAT, the payment mode and consultation availability (working days, times, blocked
 * dates and times). Nothing reaches customers until it is approved here. A payment can only be marked successful by
 * Stripe's verified webhook, never by hand.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthPanel } from '../components/account/AuthPanel'
import { PageMeta } from '../components/seo/PageMeta'
import { api, ApiFailure } from '../lib/api'
import {
  BOOKING_STATUS_TEXT, PAYMENT_STATUS_TEXT, PROJECT_STATUS_TEXT, when,
  type PaymentStatus, type ProjectBundle, type ProjectStatus,
} from '../lib/records'
import { formatMoney, priceFields } from '../pricing/engine'
import type { PricingSettings } from '../pricing/types'
import { useSite } from '../project/SiteContext'
import { longDate } from './BookPage'
import { ProjectLines } from './BookingPages'

type Settings = PricingSettings & { paymentsEnabled: boolean; paymentMode: 'full' | 'deposit' }
type Availability = { published: boolean; timeZone: string; workingDays: number[]; slots: string[]; minNoticeDays: number; horizonDays: number; blackoutDates: string[]; blockedSlots: { date: string; time: string }[]; holdMinutes: number; updatedAt: string | null }
type Env = { database: boolean; stripe: 'test' | 'live' | null; stripeReady: boolean; webhookSecret: boolean; email: boolean; emailFrom: string | null }
type Row = { ref: string; status: ProjectStatus; pricingPath: 'fixed' | 'quote'; total: number | null; currency: string | null; createdAt: string; customer: string; bookingStatus: string | null; date: string | null; time: string | null; paymentStatus: PaymentStatus | null; quoteStatus: string | null }
type EmailRow = { to_address: string; template: string; subject: string; related_ref: string | null; status: string; error: string | null; created_at: string }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const CURRENCIES = ['GBP', 'EUR', 'USD']
const TABS = ['Projects', 'Pricing', 'Availability', 'Setup and emails'] as const
const toMajor = (minor: number | null) => (minor === null ? '' : String(minor / 100))
const toMinor = (major: string) => (major.trim() === '' || isNaN(Number(major)) ? null : Math.round(Number(major) * 100))
const FILTERS: [string, (r: Row) => boolean][] = [
  ['All', () => true],
  ['Awaiting quote', (r) => r.status === 'awaiting_quote'],
  ['Quote sent', (r) => r.status === 'quote_sent'],
  ['Awaiting payment', (r) => r.status === 'awaiting_payment' || r.status === 'payment_failed'],
  ['Paid', (r) => r.status === 'payment_successful' || r.status === 'project_confirmed'],
]

export default function AdminPage() {
  const site = useSite()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Projects')
  const [s, setS] = useState<Settings | null>(null)
  const [a, setA] = useState<Availability | null>(null)
  const [env, setEnv] = useState<Env | null>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [emails, setEmails] = useState<EmailRow[]>([])
  const [statuses, setStatuses] = useState<ProjectStatus[]>([])
  const [filter, setFilter] = useState('All')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const open = params.get('project')

  const loadList = useCallback(() => {
    api<{ projects: Row[]; emails: EmailRow[]; statuses: ProjectStatus[] }>('/api/admin/projects')
      .then((r) => {
        setRows(r.projects)
        setEmails(r.emails)
        setStatuses(r.statuses)
      })
      .catch((e) => setError((e as ApiFailure).message))
  }, [])
  useEffect(() => {
    if (!site.user?.admin) return
    api<{ settings: Settings; availability: Availability; env: Env }>('/api/admin/settings')
      .then((r) => {
        setS(r.settings)
        setA(r.availability)
        setEnv(r.env)
      })
      .catch((e) => setError((e as ApiFailure).message))
    loadList()
  }, [site.user?.admin, loadList])

  const saveSettings = async () => {
    setMsg('')
    try {
      const r = await api<{ settings: Settings }>('/api/admin/settings', { method: 'PUT', body: { settings: s } })
      setS(r.settings)
      await site.refresh()
      setMsg('Pricing settings saved.')
    } catch (e) {
      setMsg((e as ApiFailure).message)
    }
  }
  const saveAvailability = async () => {
    setMsg('')
    try {
      const r = await api<{ availability: Availability }>('/api/admin/availability', { method: 'PUT', body: { availability: a } })
      setA(r.availability)
      setMsg('Availability saved.')
    } catch (e) {
      setMsg((e as ApiFailure).message)
    }
  }

  const rate = (id: string) => s?.rates[id] ?? { amount: null, approved: false }
  const setRate = (id: string, patch: Partial<{ amount: number | null; approved: boolean }>) => setS((p) => (p ? { ...p, rates: { ...p.rates, [id]: { ...rate(id), ...patch } } } : p))
  const fields = priceFields()
  const total = fields.reduce((t, g) => t + g.fields.length, 0)
  const approved = fields.reduce((t, g) => t + g.fields.filter((f) => s?.rates[f.id]?.approved).length, 0)
  const shown = (rows ?? []).filter(FILTERS.find(([n]) => n === filter)![1])

  return (
    <>
      <PageMeta title="Studio admin" description="Studio settings." path="/admin" noindex />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">Studio admin</h1>
          <p className="type-lead">Projects, consultations, quotes and payments; prices and availability. Customers see only what is approved here.</p>
        </div>
      </header>
      <div className="container">
        {site.status === 'unavailable' ? (
          <section className="page-section">
            <div className="panel">
              <h2 className="type-content-heading">Setup pending</h2>
              <p>The admin needs the website’s database. The server could not be reached.</p>
            </div>
          </section>
        ) : site.status === 'ready' && !site.user ? (
          <section className="page-section">
            <AuthPanel intro="Sign in with a studio account." />
          </section>
        ) : site.user && !site.user.admin ? (
          <section className="page-section">
            <p>This area is for the studio only.</p>
            <Link to="/account">Back to your account</Link>
          </section>
        ) : error ? (
          <section className="page-section">
            <p>{error}</p>
          </section>
        ) : !s || !a || !env ? (
          <section className="page-section">
            <p>Loading…</p>
          </section>
        ) : (
          <>
            <div className="account-bar">
              <div className="auth__tabs" role="tablist" aria-label="Admin">
                {TABS.map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                    {t}
                  </button>
                ))}
              </div>
              {env.stripe !== 'live' && <span className="status">Stripe test mode</span>}
            </div>
            {msg && (
              <p className="notice admin-msg" role="status">
                {msg}
              </p>
            )}

            {tab === 'Projects' && (
              <section className="page-section" aria-labelledby="proj-h">
                <div className="page-section__head">
                  <h2 id="proj-h" className="type-section-headline">
                    Projects and consultations
                  </h2>
                  <div className="slots" role="group" aria-label="Filter">
                    {FILTERS.map(([n]) => (
                      <label key={n} className="slot">
                        <input type="radio" name="filter" checked={filter === n} onChange={() => setFilter(n)} />
                        <span>
                          {n} ({(rows ?? []).filter(FILTERS.find(([x]) => x === n)![1]).length})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                {open && <ProjectDetail ref_={open} statuses={statuses} onClose={() => setParams({})} onChange={loadList} />}
                {!rows ? (
                  <p>Loading…</p>
                ) : !shown.length ? (
                  <p>No projects here yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th scope="col">Project</th>
                          <th scope="col">Customer</th>
                          <th scope="col">Consultation</th>
                          <th scope="col">Pricing</th>
                          <th scope="col">Payment</th>
                          <th scope="col">Status</th>
                          <th scope="col">
                            <span className="visually-hidden">Open</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {shown.map((r) => (
                          <tr key={r.ref}>
                            <th scope="row">
                              {r.ref}
                              <small>{when(r.createdAt)}</small>
                            </th>
                            <td>{r.customer}</td>
                            <td>
                              {r.date ? `${longDate(r.date)}, ${r.time}` : '–'}
                              <small>{r.bookingStatus ? BOOKING_STATUS_TEXT[r.bookingStatus as keyof typeof BOOKING_STATUS_TEXT] : ''}</small>
                            </td>
                            <td>
                              {r.pricingPath === 'fixed' ? formatMoney(r.total, r.currency) : 'Custom quote'}
                              {r.quoteStatus && <small>Quote: {r.quoteStatus}</small>}
                            </td>
                            <td>{r.paymentStatus ? PAYMENT_STATUS_TEXT[r.paymentStatus] : '–'}</td>
                            <td>{PROJECT_STATUS_TEXT[r.status]}</td>
                            <td>
                              <button type="button" className="btn btn--small btn--ghost" onClick={() => setParams({ project: r.ref })}>
                                Open<span className="visually-hidden"> {r.ref}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {tab === 'Pricing' && (
              <>
                <section className="page-section" aria-labelledby="pay-h">
                  <div className="page-section__head">
                    <h2 id="pay-h" className="type-section-headline">
                      Currency, VAT and online payment
                    </h2>
                    <p>Stripe: {env.stripe ? `${env.stripe} mode` : 'not connected'}{env.stripe && !env.webhookSecret ? ' (webhook secret missing)' : ''}. Online payment is {site.config?.payments.active ? 'active' : 'not active'}.</p>
                  </div>
                  <div className="admin-grid">
                    <fieldset className="panel">
                      <legend className="type-content-heading">Currency</legend>
                      <select value={s.currency.code ?? ''} onChange={(e) => setS({ ...s, currency: { code: e.target.value || null, approved: false } })} aria-label="Currency">
                        <option value="">Not set</option>
                        {CURRENCIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                      <Approve checked={s.currency.approved} disabled={!s.currency.code} onChange={(v) => setS({ ...s, currency: { ...s.currency, approved: v } })} />
                    </fieldset>
                    <fieldset className="panel">
                      <legend className="type-content-heading">VAT</legend>
                      <label className="switch">
                        <input type="checkbox" checked={s.tax.enabled} onChange={(e) => setS({ ...s, tax: { ...s.tax, enabled: e.target.checked, approved: false } })} />
                        <span>Apply VAT</span>
                      </label>
                      <input aria-label="Tax label" value={s.tax.label} onChange={(e) => setS({ ...s, tax: { ...s.tax, label: e.target.value, approved: false } })} />
                      <input aria-label="Tax percent" type="number" min={0} max={50} step="0.01" placeholder="%" value={s.tax.percent ?? ''} onChange={(e) => setS({ ...s, tax: { ...s.tax, percent: e.target.value === '' ? null : Number(e.target.value), approved: false } })} />
                      <label className="switch">
                        <input type="checkbox" checked={s.tax.inclusive} onChange={(e) => setS({ ...s, tax: { ...s.tax, inclusive: e.target.checked, approved: false } })} />
                        <span>Prices include VAT</span>
                      </label>
                      <Approve checked={s.tax.approved} disabled={s.tax.percent === null} onChange={(v) => setS({ ...s, tax: { ...s.tax, approved: v } })} />
                    </fieldset>
                    <fieldset className="panel">
                      <legend className="type-content-heading">Online payment</legend>
                      <label className="switch">
                        <input type="checkbox" checked={s.paymentsEnabled} onChange={(e) => setS({ ...s, paymentsEnabled: e.target.checked })} />
                        <span>Take payments online (Stripe)</span>
                      </label>
                      <label>
                        Fixed-price projects pay
                        <select value={s.paymentMode} onChange={(e) => setS({ ...s, paymentMode: e.target.value as 'full' | 'deposit' })}>
                          <option value="full">The full total</option>
                          <option value="deposit">A deposit (set and approve it below)</option>
                        </select>
                      </label>
                      <p className="hint">Payment also needs an approved currency and Stripe connected. Quotes are always paid in full.</p>
                    </fieldset>
                    <fieldset className="panel">
                      <legend className="type-content-heading">Deposit (only if chosen above)</legend>
                      <select aria-label="Deposit type" value={s.deposit.mode} onChange={(e) => setS({ ...s, deposit: { mode: e.target.value as 'fixed' | 'percent', value: null, approved: false } })}>
                        <option value="percent">Percentage of the project total</option>
                        <option value="fixed">Fixed amount</option>
                      </select>
                      <input
                        aria-label={s.deposit.mode === 'percent' ? 'Deposit percent' : 'Deposit amount'}
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder={s.deposit.mode === 'percent' ? '%' : 'Amount'}
                        value={s.deposit.mode === 'percent' ? (s.deposit.value ?? '') : toMajor(s.deposit.value)}
                        onChange={(e) => setS({ ...s, deposit: { ...s.deposit, value: s.deposit.mode === 'percent' ? (e.target.value === '' ? null : Number(e.target.value)) : toMinor(e.target.value), approved: false } })}
                      />
                      <Approve checked={s.deposit.approved} disabled={s.deposit.value === null} onChange={(v) => setS({ ...s, deposit: { ...s.deposit, approved: v } })} />
                    </fieldset>
                  </div>
                </section>

                <section className="page-section" aria-labelledby="prices-h">
                  <div className="page-section__head">
                    <h2 id="prices-h" className="type-section-headline">
                      Service prices
                    </h2>
                    <p>
                      {approved} of {total} price fields approved. Enter amounts in {s.currency.code ?? 'the chosen currency'} per the unit shown. A field without an approved amount shows to customers as “Custom quote”.
                    </p>
                  </div>
                  {fields.map((g) => (
                    <div key={g.slug} className="table-wrap">
                      <table className="table">
                        <caption>{g.name}</caption>
                        <thead>
                          <tr>
                            <th scope="col">Price field</th>
                            <th scope="col">Billing</th>
                            <th scope="col">Amount</th>
                            <th scope="col">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.fields.map((f) => {
                            const r = rate(f.id)
                            return (
                              <tr key={f.id}>
                                <th scope="row">
                                  {f.label}
                                  <small>
                                    {f.kind === 'addon' ? 'Add-on' : f.kind === 'package' ? 'Package' : 'Offering'}, {f.unit} · {f.id}
                                  </small>
                                </th>
                                <td>{f.billing === 'monthly' ? 'Per month' : 'One-off'}</td>
                                <td>
                                  <input aria-label={`${f.label} amount`} type="number" min={0} step="0.01" value={toMajor(r.amount)} onChange={(e) => setRate(f.id, { amount: toMinor(e.target.value), approved: false })} />
                                </td>
                                <td>
                                  <Approve checked={r.approved} disabled={r.amount === null} onChange={(v) => setRate(f.id, { approved: v })} />
                                  {!r.approved && <span className="pending">Not published</span>}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                  <div className="btn-row">
                    <button type="button" className="btn" onClick={() => void saveSettings()}>
                      Save pricing settings
                    </button>
                  </div>
                </section>
              </>
            )}

            {tab === 'Availability' && (
              <section className="page-section" aria-labelledby="avail-h">
                <div className="page-section__head">
                  <h2 id="avail-h" className="type-section-headline">
                    Consultation availability
                  </h2>
                  <p>Only published availability is offered to customers. Times are in {a.timeZone}; clock changes are handled automatically.</p>
                </div>
                <div className="admin-grid">
                  <fieldset className="panel">
                    <legend className="type-content-heading">Working days and times</legend>
                    <div className="slots">
                      {DAYS.map((dname, i) => (
                        <label key={dname} className="slot">
                          <input type="checkbox" checked={a.workingDays.includes(i)} onChange={(e) => setA({ ...a, workingDays: e.target.checked ? [...a.workingDays, i] : a.workingDays.filter((x) => x !== i) })} />
                          <span>{dname}</span>
                        </label>
                      ))}
                    </div>
                    <label>
                      Consultation start times (HH:MM, comma-separated)
                      <input value={a.slots.join(', ')} onChange={(e) => setA({ ...a, slots: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
                    </label>
                    <p className="hint">Each consultation lasts its type’s length (30, 45 or 60 minutes); overlapping times are never double-booked.</p>
                  </fieldset>
                  <fieldset className="panel">
                    <legend className="type-content-heading">Booking window</legend>
                    <label>
                      Minimum notice (days)
                      <input type="number" min={0} max={30} value={a.minNoticeDays} onChange={(e) => setA({ ...a, minNoticeDays: Number(e.target.value) })} />
                    </label>
                    <label>
                      Bookable ahead (days)
                      <input type="number" min={1} max={365} value={a.horizonDays} onChange={(e) => setA({ ...a, horizonDays: Number(e.target.value) })} />
                    </label>
                    <label>
                      Hold a time while waiting for payment (minutes, 30 or more)
                      <input type="number" min={30} max={1440} value={a.holdMinutes} onChange={(e) => setA({ ...a, holdMinutes: Number(e.target.value) })} />
                    </label>
                  </fieldset>
                  <fieldset className="panel">
                    <legend className="type-content-heading">Unavailable</legend>
                    <label>
                      Closed dates (YYYY-MM-DD, comma-separated)
                      <input value={a.blackoutDates.join(', ')} onChange={(e) => setA({ ...a, blackoutDates: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
                    </label>
                    <label>
                      Blocked times (YYYY-MM-DD HH:MM, comma-separated)
                      <input
                        value={a.blockedSlots.map((x) => `${x.date} ${x.time}`).join(', ')}
                        onChange={(e) =>
                          setA({
                            ...a,
                            blockedSlots: e.target.value
                              .split(',')
                              .map((x) => x.trim().split(/\s+/))
                              .filter((x) => x.length === 2)
                              .map(([date, time]) => ({ date, time })),
                          })
                        }
                      />
                    </label>
                  </fieldset>
                </div>
                <label className="switch">
                  <input type="checkbox" checked={a.published} onChange={(e) => setA({ ...a, published: e.target.checked })} />
                  <span>Publish this availability to customers</span>
                </label>
                <div className="btn-row">
                  <button type="button" className="btn" onClick={() => void saveAvailability()}>
                    Save availability
                  </button>
                </div>
              </section>
            )}

            {tab === 'Setup and emails' && (
              <section className="page-section" aria-labelledby="setup-h">
                <h2 id="setup-h" className="type-section-headline">
                  Setup
                </h2>
                <dl className="review">
                  {(
                    [
                      ['Database', env.database ? 'Connected (Supabase)' : 'Not connected'],
                      ['Stripe', env.stripe ? `${env.stripe === 'test' ? 'Test mode' : 'Live mode'}${env.stripeReady ? ', ready' : ', not ready'}` : 'Not connected'],
                      ['Stripe webhook secret', env.webhookSecret ? 'Set' : 'Missing'],
                      ['Email (Resend)', env.email ? `Connected · sender ${env.emailFrom ?? 'Resend test sender (delivers only to the Resend account owner until the domain is verified)'}` : 'Not connected: emails are logged as skipped'],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3 className="type-content-heading">Recent emails</h3>
                {!emails.length ? (
                  <p>No emails yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th scope="col">When</th>
                          <th scope="col">To</th>
                          <th scope="col">Email</th>
                          <th scope="col">Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {emails.map((e, i) => (
                          <tr key={i}>
                            <td>{when(e.created_at)}</td>
                            <td>{e.to_address}</td>
                            <th scope="row">
                              {e.subject}
                              <small>
                                {e.template}
                                {e.related_ref ? ` · ${e.related_ref}` : ''}
                              </small>
                            </th>
                            <td>
                              {e.status}
                              {e.error && <small>{e.error}</small>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </>
  )
}

/** One project: customer, consultation, services, status, quote and payments. */
function ProjectDetail({ ref_, statuses, onClose, onChange }: { ref_: string; statuses: ProjectStatus[]; onClose: () => void; onChange: () => void }) {
  const [x, setX] = useState<ProjectBundle | null>(null)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<{ label: string; amount: string }[]>([{ label: '', amount: '' }])
  const [notes, setNotes] = useState('')
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const apply = (r: ProjectBundle) => {
    setX(r)
    const draft = r.quotes.find((q) => q.status === 'draft')
    if (draft) {
      setLines(draft.lines.map((l) => ({ label: l.label, amount: String(l.amountMinor / 100) })))
      setNotes(draft.notes)
    }
  }
  useEffect(() => {
    setX(null)
    setLink('')
    api<ProjectBundle>(`/api/admin/projects/${ref_}`)
      .then(apply)
      .catch((e) => setErr((e as ApiFailure).message))
  }, [ref_])
  const act = async (path: string, body: unknown, done?: (r: ProjectBundle & { link?: string; email?: string }) => void) => {
    setBusy(true)
    setErr('')
    try {
      const r = await api<ProjectBundle & { link?: string; email?: string }>(path, { method: 'POST', body })
      apply(r)
      done?.(r)
      onChange()
    } catch (e) {
      setErr((e as ApiFailure).message)
    } finally {
      setBusy(false)
    }
  }
  if (err && !x) return <p className="notice notice--error">{err}</p>
  if (!x) return <p>Loading {ref_}…</p>
  const { project: p, booking: b, quotes, payments } = x
  const openQuote = quotes.find((q) => q.status === 'draft' || q.status === 'sent')
  const canQuote = !payments.some((pp) => pp.status === 'succeeded')
  return (
    <article className="panel admin-detail" aria-labelledby="detail-h">
      <div className="record__head">
        <h3 id="detail-h" className="type-content-heading">
          Project {p.ref} · {PROJECT_STATUS_TEXT[p.status]}
        </h3>
        <button type="button" className="remove" onClick={onClose}>
          Close
        </button>
      </div>
      {err && (
        <p className="notice notice--error" role="alert">
          {err}
        </p>
      )}
      <div className="two-col">
        <div>
          {b && (
            <>
              <dl className="review">
                {(
                  [
                    ['Customer', `${b.contact.name} · ${b.contact.email} · ${b.contact.phone}${b.contact.company ? ' · ' + b.contact.company : ''}`],
                    ['Consultation', `${b.consultation.name} (${b.consultation.minutes} min) · ${b.meeting.name}`],
                    ['When', `${longDate(b.date)}, ${b.time} (UK time)`],
                    ['Booking', BOOKING_STATUS_TEXT[b.status]],
                    ['Brief', b.description],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="btn-row">
                {(b.status === 'requested' || b.status === 'held') && (
                  <button type="button" className="btn btn--small" disabled={busy} onClick={() => void act(`/api/admin/bookings/${p.ref}`, { status: 'confirmed' })}>
                    Confirm consultation
                  </button>
                )}
                {b.status === 'confirmed' && (
                  <button type="button" className="btn btn--small btn--ghost" disabled={busy} onClick={() => void act(`/api/admin/bookings/${p.ref}`, { status: 'completed' })}>
                    Mark consultation held
                  </button>
                )}
                {['requested', 'held', 'confirmed'].includes(b.status) && (
                  <>
                    <button type="button" className="remove" disabled={busy} onClick={() => void act(`/api/admin/bookings/${p.ref}`, { status: 'declined' })}>
                      Decline
                    </button>
                    <button type="button" className="remove" disabled={busy} onClick={() => void act(`/api/admin/bookings/${p.ref}`, { status: 'cancelled' })}>
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </>
          )}
          <h4 className="eyebrow">Project status</h4>
          <div className="btn-row">
            <select aria-label="Project status" defaultValue={p.status} id="status-select">
              {statuses
                .filter((st) => st !== 'payment_successful')
                .map((st) => (
                  <option key={st} value={st}>
                    {PROJECT_STATUS_TEXT[st]}
                  </option>
                ))}
            </select>
            <input aria-label="Note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="button" className="btn btn--small" disabled={busy} onClick={() => void act(`/api/admin/projects/${p.ref}/status`, { status: (document.getElementById('status-select') as HTMLSelectElement).value, note })}>
              Update status
            </button>
          </div>
          <p className="hint">“Payment successful” is set only by Stripe’s verified webhook.</p>

          {p.pricingPath === 'quote' && canQuote && (
            <>
              <h4 className="eyebrow">Quote</h4>
              {openQuote?.status === 'sent' ? (
                <div>
                  <p>
                    Quote {openQuote.ref} sent {openQuote.sentAt ? when(openQuote.sentAt) : ''}: {formatMoney(openQuote.total, openQuote.currency)}. The link is valid until {openQuote.expiresAt ? when(openQuote.expiresAt) : '–'}.
                  </p>
                  {link && (
                    <p className="notice">
                      Secure payment link (shown once; also emailed to the customer): <a href={link}>{link}</a>
                    </p>
                  )}
                  <button type="button" className="remove" disabled={busy} onClick={() => void act(`/api/admin/projects/${p.ref}/quote/void`, {})}>
                    Withdraw quote
                  </button>
                </div>
              ) : (
                <div className="form">
                  {lines.map((l, i) => (
                    <div key={i} className="btn-row">
                      <input aria-label={`Line ${i + 1} description`} placeholder="Description" value={l.label} onChange={(e) => setLines(lines.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
                      <input aria-label={`Line ${i + 1} amount`} type="number" min={0} step="0.01" placeholder="Amount" value={l.amount} onChange={(e) => setLines(lines.map((x, k) => (k === i ? { ...x, amount: e.target.value } : x)))} />
                      {lines.length > 1 && (
                        <button type="button" className="remove" onClick={() => setLines(lines.filter((_, k) => k !== i))}>
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" className="text-link" onClick={() => setLines([...lines, { label: '', amount: '' }])}>
                    Add a line
                  </button>
                  <label>
                    Notes for the customer
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </label>
                  <p className="hint">Amounts before VAT; VAT is added from the approved VAT setting.</p>
                  <div className="btn-row">
                    <button type="button" className="btn btn--small btn--ghost" disabled={busy} onClick={() => void act(`/api/admin/projects/${p.ref}/quote`, { lines: lines.map((l) => ({ label: l.label, amountMinor: toMinor(l.amount) })), notes })}>
                      Save draft
                    </button>
                    {openQuote?.status === 'draft' && (
                      <button type="button" className="btn btn--small" disabled={busy} onClick={() => void act(`/api/admin/projects/${p.ref}/quote/send`, {}, (r) => setLink(r.link ?? ''))}>
                        Send quote ({formatMoney(openQuote.total, openQuote.currency)})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <aside>
          <ProjectLines project={p} />
          <h4 className="eyebrow">Payments</h4>
          {!payments.length ? (
            <p>None.</p>
          ) : (
            <ul className="summary-list summary-list--stacked" role="list">
              {payments.map((pp) => (
                <li key={pp.id}>
                  <strong>
                    {formatMoney(pp.amount, pp.currency)} · {PAYMENT_STATUS_TEXT[pp.status]}
                  </strong>
                  <span>
                    {pp.purpose === 'quote' ? `Quote ${pp.quoteRef}` : pp.purpose === 'deposit' ? 'Deposit' : 'Project total'} · {when(pp.createdAt)}
                    {pp.testMode ? ' · test mode' : ''}
                    {pp.failureMessage ? ` · ${pp.failureMessage}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {b && b.history.length > 0 && (
            <>
              <h4 className="eyebrow">History</h4>
              <ul className="summary-list summary-list--stacked" role="list">
                {b.history.map((h, i) => (
                  <li key={i}>
                    <strong>{when(h.at)}</strong>
                    <span>{h.note}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </article>
  )
}

function Approve({ checked, disabled, onChange }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{checked ? 'Approved' : 'Approve'}</span>
    </label>
  )
}
