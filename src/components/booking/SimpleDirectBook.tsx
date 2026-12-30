import { useEffect, useState, type FormEvent } from 'react'
import { services } from '../../content/services'
import { api, ApiFailure } from '../../lib/api'
import { Calendar } from './Calendar'

type Slot = { time: string; available: boolean }

/** Simple, free consultation call booking for UK clients. Zero payment, zero prices. */
export function SimpleDirectBook({ initialService = '' }: { initialService?: string }) {
  const [serviceSlug, setServiceSlug] = useState(initialService)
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
      const r = await api<{ booking: { ref: string; serviceName: string; date: string; time: string } }>('/api/direct-bookings', {
        method: 'POST',
        body: { serviceSlug, serviceName: selectedService.name, date, time, name, email, phone, company, message },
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

  const inputStyle = {
    background: '#ffffff',
    color: '#07152e',
    padding: '11px 14px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 14,
    fontWeight: 400,
    outlineColor: '#123fa8',
    boxShadow: 'inset 0 0 0 1000px #ffffff',
  } as const

  return (
    <form
      className="panel"
      onSubmit={submit}
      style={{
        maxWidth: 920,
        margin: '0 auto',
        padding: 'clamp(20px, 4vw, 36px)',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        boxShadow: '0 12px 36px rgba(7, 21, 46, 0.06)',
        background: '#ffffff',
        display: 'grid',
        gap: 28,
      }}
    >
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
              {s.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="type-content-heading" style={{ marginBottom: 10 }}>2. Pick a date &amp; time <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>(UK · Europe/London)</span></h2>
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
        <h2 className="type-content-heading" style={{ marginBottom: 14 }}>3. Your details</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#07152e' }}>
            Full name *
            <input required placeholder="e.g. Alex Carter" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#07152e' }}>
            Email address *
            <input required type="email" placeholder="alex@company.co.uk" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#07152e' }}>
            UK phone number *
            <input
              required
              type="tel"
              inputMode="numeric"
              pattern="[\d\s+\-]{7,20}"
              placeholder="+44 7700 900123"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s-]/g, ''))}
              style={inputStyle}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#07152e' }}>
            Company (optional)
            <input placeholder="Your brand or company" value={company} onChange={(e) => setCompany(e.target.value)} style={inputStyle} />
          </label>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#07152e', marginTop: 14 }}>
          Project brief (optional)
          <textarea
            placeholder="Tell us briefly about your goals or timeline…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            style={{ ...inputStyle, width: '100%', resize: 'vertical' }}
          />
        </label>
      </div>

      {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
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
