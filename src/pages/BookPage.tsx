/**
 * /book: schedule a consultation for the visitor's project.
 *   1 Meeting  consultation type and how to meet (video, phone or in studio)
 *   2 Date     a date from the studio's PUBLISHED availability (calendar)
 *   3 Time     an available time; times already taken show as unavailable
 *   4 Details  account (sign in or create one), contact details and a short project description
 *   5 Review   meeting, services (carried from the project) and totals; then confirm the booking
 * The server re-checks the time (the database refuses overlapping bookings), recalculates every amount and decides
 * the journey: a fixed-price project goes on to pay its total with Stripe (the time is held meanwhile); a project
 * with custom-quote services is reserved as a request and the studio sends a quote. Nothing is invented: without
 * published availability no dates are offered.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AuthPanel } from '../components/account/AuthPanel'
import { Calendar } from '../components/booking/Calendar'
import { EstimateLine } from '../components/pricing/Configurator'
import { PageMeta } from '../components/seo/PageMeta'
import { describe, EMAIL, Field, PHONE, Stepper, type Errors } from '../components/site/forms'
import { pricingCopy } from '../content/pricing'
import { getService, services } from '../content/services'
import { contact } from '../content/site'
import { api, ApiFailure } from '../lib/api'
import { describeSelection } from '../pricing/engine'
import { useProject } from '../project/ProjectContext'
import { useSite } from '../project/SiteContext'
import { useProjectQuote } from './ProjectPage'

const STEPS = ['Consultation', 'Date', 'Time', 'Details', 'Review'] as const
export const longDate = (d: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T00:00:00Z'))

type Slot = { time: string; available: boolean }

export default function BookPage() {
  const site = useSite()
  const project = useProject()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { quote, path } = useProjectQuote()
  const [selectedServiceSlug, setSelectedServiceSlug] = useState(searchParams.get('service') ?? '')
  const cfg = site.config
  const [step, setStep] = useState(0)
  const [consultation, setConsultation] = useState('discovery')
  const [meeting, setMeeting] = useState('video')
  const [dates, setDates] = useState<string[] | null>(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<Slot[] | null>(null)
  const [time, setTime] = useState('')
  const [d, setD] = useState({ name: '', email: '', phone: '', company: '', description: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const idem = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()))
  const head = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    api<{ dates: string[] }>('/api/availability')
      .then((r) => setDates(r.dates))
      .catch(() => setDates([]))
  }, [])
  const loadSlots = (day: string) => {
    setSlots(null)
    api<{ slots: Slot[] }>(`/api/availability?date=${day}&consultation=${encodeURIComponent(consultation)}`)
      .then((r) => setSlots(r.slots))
      .catch(() => setSlots([]))
  }
  // Prefill details from the signed-in account.
  useEffect(() => {
    const u = site.user
    if (u) setD((p) => ({ ...p, name: p.name || u.name, email: p.email || u.email, phone: p.phone || u.phone, company: p.company || u.company }))
  }, [site.user])

  const go = (n: number) => {
    setMessage('')
    setStep(n)
    requestAnimationFrame(() => head.current?.focus())
  }
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((p) => ({ ...p, [k]: e.target.value }))
  const c = cfg?.consultations.find((x) => x.id === consultation)
  const m = cfg?.meetings.find((x) => x.id === meeting)

  const toReview = (e: FormEvent) => {
    e.preventDefault()
    const errs: Errors = {
      name: d.name.trim() ? undefined : 'Enter your name.',
      email: EMAIL.test(d.email.trim()) ? undefined : 'Enter an email address, like name@example.com.',
      phone: PHONE.test(d.phone.trim()) ? undefined : 'Enter a phone number, using digits, spaces and +.',
      description: d.description.trim().length >= 10 ? undefined : 'Tell us a little about your project (at least a sentence).',
    }
    setErrors(errs)
    const first = Object.keys(errs).find((k) => errs[k])
    if (first) return document.getElementById(first)?.focus()
    go(4)
  }

  const submit = async () => {
    setSending(true)
    setMessage('')
    try {
      const r = await api<{ project: { ref: string; pricingPath: 'fixed' | 'quote' } }>('/api/bookings', {
        method: 'POST',
        body: { items: project.items.map((i) => i.selection), consultation, meeting, date, time, ...d, idempotencyKey: idem.current },
      })
      project.clear()
      navigate(`/book/${r.project.pricingPath === 'fixed' ? 'payment' : 'confirmation'}?ref=${r.project.ref}`)
    } catch (err) {
      const a = err as ApiFailure
      if (a.code === 'slot_taken') {
        setTime('')
        loadSlots(date)
        go(2)
        setMessage(a.message)
      } else {
        setErrors(a.fields ?? {})
        setMessage(a.message)
      }
    } finally {
      setSending(false)
    }
  }

  const title = ['Choose your consultation', 'Choose a date', 'Choose a time', 'Your details', 'Review your booking'][step]
  const unpublished = dates !== null && dates.length === 0
  const noItems = project.ready && project.items.length === 0 && !selectedServiceSlug

  return (
    <>
      <PageMeta title="Book a consultation" description="Book a consultation with We Do Effects for your project: choose a date and time, review your project and secure your booking." path="/book" />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">Book a consultation</h1>
          <p className="type-lead">Choose a time to talk through your project with the studio. Your selected services come with you.</p>
        </div>
      </header>

      <div className="container">
        <section className="page-section">
          {noItems ? (
            <div className="panel">
              <h2 className="type-content-heading">Select a service to book your slot</h2>
              <p>Choose any main service below to open the live calendar and pick your preferred date and time.</p>
              <div className="btn-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                {services.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setSelectedServiceSlug(s.slug)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ) : unpublished ? (
            <div className="panel">
              <h2 className="type-content-heading">Online scheduling opens soon</h2>
              <p>The studio has not published its meeting times yet, so no dates can be booked online. Your project is saved in this browser. To arrange a consultation now, contact the studio directly.</p>
              <div className="btn-row">
                <a href={`mailto:${contact.email}`} className="btn">
                  Email {contact.email}
                </a>
                <a href={contact.phoneHref} className="btn btn--ghost">
                  Call {contact.phone}
                </a>
              </div>
            </div>
          ) : (
            <>
              <Stepper steps={STEPS} current={step} />
              <h2 ref={head} tabIndex={-1} className="type-section-headline">
                {title}
              </h2>
              {message && (
                <p className="notice" role="alert">
                  {message}
                </p>
              )}

              {step === 0 && (
                <div className="form">
                  <fieldset className="field">
                    <legend>Consultation type</legend>
                    <div className="options options--3">
                      {cfg?.consultations.map((x) => (
                        <label key={x.id} className="option">
                          <input type="radio" name="consultation" checked={consultation === x.id} onChange={() => setConsultation(x.id)} />
                          <strong>{x.name}</strong>
                          <span>{x.minutes} minutes</span>
                          <span>{x.description}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="field">
                    <legend>Meeting type</legend>
                    <div className="options options--3">
                      {cfg?.meetings.map((x) => (
                        <label key={x.id} className="option">
                          <input type="radio" name="meeting" checked={meeting === x.id} onChange={() => setMeeting(x.id)} />
                          <strong>{x.id === 'studio' ? 'In person' : 'Online'}: {x.name}</strong>
                          <span>{x.detail}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="form-actions">
                    <Link to="/project" className="text-link">
                      Back to your project
                    </Link>
                    <button type="button" className="btn" disabled={!cfg || dates === null} onClick={() => go(1)}>
                      Continue to date
                    </button>
                  </div>
                </div>
              )}

              {step === 1 && dates && (
                <div className="form">
                  <p className="hint">
                    Available dates, in UK time ({cfg?.availability.timeZone}). Only dates with free consultation times are shown.
                  </p>
                  <Calendar
                    available={dates}
                    value={date}
                    onChange={(x) => {
                      setDate(x)
                      setTime('')
                      loadSlots(x)
                    }}
                  />
                  <div className="form-actions">
                    <button type="button" className="btn btn--ghost" onClick={() => go(0)}>
                      Back
                    </button>
                    <button type="button" className="btn" disabled={!date} onClick={() => go(2)}>
                      Continue to time
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="form">
                  <fieldset className="field">
                    <legend>Times on {longDate(date)}</legend>
                    <p className="hint">UK time ({cfg?.availability.timeZone}). Greyed-out times are already booked or unavailable.</p>
                    {slots === null ? (
                      <p>Loading times…</p>
                    ) : slots.length === 0 ? (
                      <p>No times are available on this date. Please choose another date.</p>
                    ) : (
                      <div className="slots">
                        {slots.map((s) => (
                          <label key={s.time} className={`slot${s.available ? '' : ' is-taken'}`}>
                            <input type="radio" name="time" value={s.time} checked={time === s.time} disabled={!s.available} onChange={() => setTime(s.time)} />
                            <span>
                              {s.time}
                              {!s.available && <small> Booked</small>}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </fieldset>
                  <div className="form-actions">
                    <button type="button" className="btn btn--ghost" onClick={() => go(1)}>
                      Back
                    </button>
                    <button type="button" className="btn" disabled={!time} onClick={() => go(3)}>
                      Continue to your details
                    </button>
                  </div>
                </div>
              )}

              {step === 3 &&
                (!site.user ? (
                  <AuthPanel intro="Sign in or create an account to book. Your account keeps your project, booking and any deposit together, and only you can see them." />
                ) : (
                  <form className="form" noValidate onSubmit={toReview}>
                    <p className="hint">
                      Signed in as {site.user.email}. <Link to="/account">Your account</Link>
                    </p>
                    <div className="form-grid">
                      <Field id="name" label="Name" error={errors.name}>
                        <input {...describe('name', errors)} autoComplete="name" value={d.name} onChange={set('name')} required />
                      </Field>
                      <Field id="email" label="Email" error={errors.email}>
                        <input {...describe('email', errors)} type="email" autoComplete="email" value={d.email} onChange={set('email')} required />
                      </Field>
                      <Field id="phone" label="Phone" error={errors.phone}>
                        <input {...describe('phone', errors)} type="tel" autoComplete="tel" value={d.phone} onChange={set('phone')} required />
                      </Field>
                      <Field id="company" label="Company or brand" optional>
                        <input {...describe('company', errors)} autoComplete="organization" value={d.company} onChange={set('company')} />
                      </Field>
                      <Field id="description" label="About your project" hint="What do you need, who is it for and what should it achieve?" error={errors.description} wide>
                        <textarea {...describe('description', errors, true)} value={d.description} onChange={set('description')} required />
                      </Field>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn btn--ghost" onClick={() => go(2)}>
                        Back
                      </button>
                      <button type="submit" className="btn">
                        Review your booking
                      </button>
                    </div>
                  </form>
                ))}

              {step === 4 && (
                <div className="two-col">
                  <div className="form">
                    <dl className="review">
                      {(
                        [
                          ['Consultation', c ? `${c.name}, ${c.minutes} minutes` : '', 0],
                          ['Meeting type', m?.name ?? '', 0],
                          ['Date', longDate(date), 1],
                          ['Time', `${time} (${cfg?.availability.timeZone})`, 2],
                          ['Name', d.name, 3],
                          ['Email', d.email, 3],
                          ['Phone', d.phone, 3],
                          ['Company or brand', d.company || '–', 3],
                          ['About your project', d.description, 3],
                        ] as const
                      ).map(([k, v, s]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>
                            {v}{' '}
                            <button type="button" className="remove" onClick={() => go(s)}>
                              Edit<span className="visually-hidden"> {k}</span>
                            </button>
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <div className="notice">
                      <p>
                        {path === 'fixed'
                          ? `Next, you pay the project total securely with Stripe. Your time is held for ${cfg?.availability.holdMinutes ?? 45} minutes while you pay, and your consultation is confirmed when the payment succeeds.`
                          : 'This reserves your consultation time as a request: the studio confirms it by email, then sends you a quote with a secure payment link. Nothing is charged now.'}
                      </p>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn btn--ghost" onClick={() => go(3)}>
                        Back
                      </button>
                      <button type="button" className="btn" disabled={sending} onClick={submit}>
                        {sending ? 'Confirming…' : path === 'fixed' ? 'Confirm booking and continue to payment' : 'Confirm booking request'}
                      </button>
                    </div>
                  </div>
                  <aside className="panel summary">
                    <h3 className="type-content-heading">Your project</h3>
                    <ul className="summary-list summary-list--stacked" role="list">
                      {project.items.map((i) => {
                        const svc = getService(i.selection.slug)!
                        const x = describeSelection(i.selection)
                        return (
                          <li key={i.id}>
                            <strong>{svc.name}</strong>
                            <span>{[x.title, ...x.details].join(" · ")}</span>
                          </li>
                        )
                      })}
                    </ul>
                    <dl className="est-lines">
                      <EstimateLine label="Subtotal" amount={quote.subtotal} currency={quote.currency} />
                      {quote.tax && <EstimateLine label={`${quote.tax.label} ${quote.tax.percent}%${quote.tax.inclusive ? ' (included)' : ''}`} amount={quote.tax.amount} currency={quote.currency} />}
                      <EstimateLine label={path === 'fixed' ? 'Total to pay' : 'Total'} amount={quote.total} currency={quote.currency} strong />
                      {quote.deposit !== null && path === 'fixed' && <EstimateLine label="Deposit payable now" amount={quote.deposit} currency={quote.currency} />}
                    </dl>
                    {quote.missing.length > 0 && <p className="estimate__note">{pricingCopy.pending}</p>}
                    <Link to="/project" className="text-link">
                      Edit your project
                    </Link>
                  </aside>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}
