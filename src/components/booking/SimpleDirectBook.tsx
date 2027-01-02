import { useEffect, useState, type FormEvent } from 'react'
import { services } from '../../content/services'
import { api, ApiFailure } from '../../lib/api'
import { Calendar } from './Calendar'
import './simple-direct-book.css'

type Slot = { time: string; available: boolean }

const MEETING_TYPES = ['Video Meet', 'Phone Call', 'Physical / In-Studio Meet'] as const

/** Simple, free consultation call booking for UK clients. Zero payment, zero prices. */
export function SimpleDirectBook({ initialService = '' }: { initialService?: string }) {
  const [serviceSlug, setServiceSlug] = useState(initialService)
  const [meetingType, setMeetingType] = useState<(typeof MEETING_TYPES)[number]>('Video Meet')
  const [dates, setDates] = useState<string[] | null>(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<Slot[] | null>(null)
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState<{ ref: string; serviceName: string; date: string; time: string } | null>(null)

  useEffect(() => {
    api<{ dates: string[] }>('/api/availability')
      .then((r) => setDates(r.dates))
      .catch(() => setDates([]))
  }, [])

  useEffect(() => {
    if (!date) return
    setSlots(null)
    setTime('')
    api<{ slots: Slot[] }>(`/api/availability?date=${date}`)
      .then((r) => setSlots(r.slots))
      .catch(() => setSlots([]))
  }, [date])

  const selectedService = services.find((s) => s.slug === serviceSlug)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!selectedService) return setError('Please select a service first.')
    if (!date || !time) return setError('Please choose a date and time slot.')
    setBusy(true)
    try {
      const r = await api<{ booking: { ref: string; serviceName: string; meetingType?: string; date: string; time: string } }>('/api/direct-bookings', {
        method: 'POST',
        body: { serviceSlug, serviceName: selectedService.name, meetingType, date, time, name, email, phone, company, message },
      })
      setConfirmed(r.booking)
    } catch (err) {
      setError((err as ApiFailure).message || 'Could not confirm your booking. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (confirmed) {
    return (
      <div className="panel" style={{ maxWidth: 680 }}>
        <h2 className="type-content-heading">Your free call is requested</h2>
        <p>
          Reference: <strong>{confirmed.ref}</strong><br />
          Service: <strong>{confirmed.serviceName}</strong><br />
          Date &amp; Time: <strong>{confirmed.date} at {confirmed.time}</strong>
        </p>
        <p>No payment is required for this consultation call. Our studio has been notified and will confirm shortly.</p>
      </div>
    )
  }

  return (
    <form className="panel wde-direct-book" onSubmit={submit}>
      <div>
        <h2 className="type-content-heading" style={{ marginBottom: 10 }}>1. Choose a service</h2>
        <div className="btn-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {services.map((s) => (
            <button
              key={s.slug}
              type="button"
              className={`btn ${serviceSlug === s.slug ? '' : 'btn--ghost'}`}
              onClick={() => setServiceSlug(s.slug)}
            >
              {s.name}{s.slug === 'packaging-design' ? ' (Quote & Booking)' : ''}
            </button>
          ))}
        </div>
        {serviceSlug === 'packaging-design' && (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: '#475569' }}>
            Packaging is priced per project. Book a free consultation or tell us about your project below to receive a tailored quote.
          </p>
        )}
      </div>

      <div>
        <h2 className="type-content-heading" style={{ marginBottom: 10 }}>2. How would you like to meet?</h2>
        <div className="btn-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {MEETING_TYPES.map((mt) => (
            <button
              key={mt}
              type="button"
              className={`btn ${meetingType === mt ? '' : 'btn--ghost'}`}
              onClick={() => setMeetingType(mt)}
            >
              {mt}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="type-content-heading" style={{ marginBottom: 10 }}>3. Pick a date &amp; time <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>(UK · Europe/London)</span></h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, alignItems: 'start' }}>
          <div>
            {dates === null ? (
              <p>Loading available dates…</p>
            ) : dates.length === 0 ? (
              <p>No dates are currently available. Please contact the studio directly.</p>
            ) : (
              <Calendar available={dates} value={date} onChange={setDate} />
            )}
          </div>
          <div>
            {!date ? (
              <p style={{ color: '#64748b', marginTop: 8 }}>Select a date on the calendar to view available time slots.</p>
            ) : slots === null ? (
              <p>Loading times…</p>
            ) : (
              <>
                <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#07152e' }}>Available slots for {date}</p>
                <div className="btn-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                  {slots.map((s) => (
                    <button
                      key={s.time}
                      type="button"
                      disabled={!s.available}
                      className={`btn ${time === s.time ? '' : 'btn--ghost'}`}
                      onClick={() => setTime(s.time)}
                    >
                      {s.time}{!s.available ? ' (Booked)' : ''}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div>
        <h2 className="type-content-heading" style={{ marginBottom: 14 }}>4. Your details &amp; project brief</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <label className="wde-direct-book__label">
            Full name *
            <input required className="wde-direct-book__input" placeholder="e.g. Alex Carter" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="wde-direct-book__label">
            Email address *
            <input required type="email" className="wde-direct-book__input" placeholder="alex@company.co.uk" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="wde-direct-book__label">
            UK phone number *
            <input
              required
              type="tel"
              inputMode="numeric"
              pattern="[\d\s+\-]{7,20}"
              className="wde-direct-book__input"
              placeholder="+44 7700 900123"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s-]/g, ''))}
            />
          </label>
          <label className="wde-direct-book__label">
            Company (optional)
            <input className="wde-direct-book__input" placeholder="Your brand or company" value={company} onChange={(e) => setCompany(e.target.value)} />
          </label>
        </div>
        <label className="wde-direct-book__label" style={{ marginTop: 14 }}>
          About your project (message)
          <textarea
            className="wde-direct-book__textarea"
            placeholder="Tell us about your project, goals, deliverables, or timeline…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
          />
        </label>
      </div>

      {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}

      <div className="wde-direct-book__footer">
        <div style={{ fontSize: 13.5, color: '#334155' }}>
          {selectedService && date && time ? (
            <>Selected: <strong>{selectedService.name}</strong> · <strong>{date}</strong> at <strong>{time}</strong> (Free call)</>
          ) : (
            <span>No payment required for this discovery call.</span>
          )}
        </div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Booking…' : 'Book Free Consultation Call'}
        </button>
      </div>
    </form>
  )
}
