import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { services } from '../../content/services'
import { api, ApiFailure } from '../../lib/api'
import { Calendar } from './Calendar'
import './simple-direct-book.css'

type Slot = { time: string; available: boolean }
type ApiPrice = { amount_minor: number | null; sale_amount_minor: number | null; currency: string; approved: boolean }
type ApiService = {
  id: string
  slug: string
  name: string
  description: string
  service_type: string
  parent_id: string | null
  unit: string
  prices: ApiPrice[]
}

const MEETING_TYPES = ['Video Meet', 'Phone Call', 'Physical / In-Studio Meet'] as const
const fmtGBP = (minor: number) => `£${(minor / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * Interactive booking & service configurator:
 * - Pick a main service -> loads its sub-services with live GBP prices from /api/services
 * - Add/remove sub-services -> live running total calculates automatically
 * - Packaging stays Quote & Free Consultation only (no fixed prices)
 */
export function SimpleDirectBook({ initialService = '' }: { initialService?: string }) {
  const [serviceSlug, setServiceSlug] = useState(initialService)
  const [meetingType, setMeetingType] = useState<(typeof MEETING_TYPES)[number]>('Video Meet')
  const [allServices, setAllServices] = useState<ApiService[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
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
    api<{ services: ApiService[] }>('/api/services')
      .then((r) => setAllServices(r.services))
      .catch(() => setAllServices([]))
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
  const isPackaging = serviceSlug === 'packaging-design'

  const activeDiscipline = useMemo(
    () => allServices.find((s) => s.service_type === 'discipline' && s.slug === serviceSlug),
    [allServices, serviceSlug],
  )

  const subServices = useMemo(() => {
    if (!activeDiscipline) return []
    return allServices.filter((s) => s.parent_id === activeDiscipline.id)
  }, [allServices, activeDiscipline])

  const effectivePrice = (s: ApiService): number | null => {
    const p = s.prices?.find((pr) => pr.approved && pr.amount_minor !== null)
    if (!p) return null
    return p.sale_amount_minor ?? p.amount_minor ?? null
  }

  const selectedItems = useMemo(
    () => allServices.filter((s) => selectedIds.includes(s.id)),
    [allServices, selectedIds],
  )

  const totalMinor = useMemo(
    () => selectedItems.reduce((sum, item) => sum + (effectivePrice(item) ?? 0), 0),
    [selectedItems],
  )

  const toggleSub = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!selectedService) return setError('Please select a service first.')
    if (!date || !time) return setError('Please choose a date and time slot.')
    setBusy(true)
    const itemsSummary = selectedItems.length
      ? `\nSelected items:\n${selectedItems.map((it) => {
          const pr = effectivePrice(it)
          return `- ${it.name}${pr !== null ? ` (${fmtGBP(pr)})` : ' (Quote)'}`
        }).join('\n')}${totalMinor > 0 ? `\nEstimated Total: ${fmtGBP(totalMinor)}` : ''}`
      : ''
    try {
      const r = await api<{ booking: { ref: string; serviceName: string; meetingType?: string; date: string; time: string } }>('/api/direct-bookings', {
        method: 'POST',
        body: {
          serviceSlug,
          serviceName: selectedService.name,
          meetingType,
          date,
          time,
          name,
          email,
          phone,
          company,
          message: `${message}${itemsSummary}`.trim(),
        },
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
      <div className="panel" style={{ maxWidth: 680, margin: '0 auto', padding: 32, borderRadius: 16 }}>
        <h2 className="type-content-heading">Your booking is requested</h2>
        <p>
          Reference: <strong>{confirmed.ref}</strong><br />
          Service: <strong>{confirmed.serviceName}</strong><br />
          Date &amp; Time: <strong>{confirmed.date} at {confirmed.time}</strong>
          {totalMinor > 0 && <><br />Estimated Total: <strong>{fmtGBP(totalMinor)}</strong></>}
        </p>
        <p>Our studio has been notified and will confirm shortly. No online charge was taken yet.</p>
      </div>
    )
  }

  return (
    <form className="panel wde-direct-book" onSubmit={submit}>
      {/* Step 1: Main Service + Sub-Services with Prices */}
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
              {s.name}{s.slug === 'packaging-design' ? ' (Quote Only)' : ''}
            </button>
          ))}
        </div>

        {isPackaging && (
          <p style={{ margin: '12px 0 0', padding: '10px 14px', borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: 13, color: '#334155' }}>
            Packaging is priced per project (new service — no fixed prices yet). Book a free consultation or describe your project below to get a custom quote.
          </p>
        )}

        {!isPackaging && subServices.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#07152e' }}>
              Select sub-services &amp; packages for <strong>{selectedService?.name}</strong>:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
              {subServices.map((sub) => {
                const pr = effectivePrice(sub)
                const active = selectedIds.includes(sub.id)
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSub(sub.id)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: active ? '2px solid #123fa8' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#f8fafc',
                      color: '#07152e',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 13.5 }}>{sub.name}</strong>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#123fa8', whiteSpace: 'nowrap' }}>
                        {pr !== null ? fmtGBP(pr) : 'Quote'}
                      </span>
                    </div>
                    <span style={{ fontSize: 11.5, color: '#475569', textTransform: 'capitalize' }}>
                      {sub.service_type} · {active ? '✓ Added' : '+ Click to add'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Step 2: Meeting Type */}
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

      {/* Step 3: Date & Time */}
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

      {/* Step 4: Details */}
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

      {/* Live Estimate Summary */}
      {selectedItems.length > 0 && (
        <div style={{ padding: 16, borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: 14, color: '#07152e' }}>Selected Services ({selectedItems.length})</strong>
            <strong style={{ fontSize: 18, color: '#123fa8' }}>{totalMinor > 0 ? fmtGBP(totalMinor) : 'Custom Quote'}</strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {selectedItems.map((it) => (
              <span key={it.id} style={{ fontSize: 12, padding: '3px 8px', borderRadius: 999, background: '#e2e8f0', color: '#0f172a' }}>
                {it.name} {effectivePrice(it) !== null ? `· ${fmtGBP(effectivePrice(it)!)}` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}

      <div className="wde-direct-book__footer">
        <div style={{ fontSize: 13.5, color: '#334155' }}>
          {selectedService && date && time ? (
            <>Selected: <strong>{selectedService.name}</strong> · <strong>{date}</strong> at <strong>{time}</strong>{totalMinor > 0 ? ` · Est. ${fmtGBP(totalMinor)}` : ''}</>
          ) : (
            <span>No upfront charge — pay only after your quote is confirmed.</span>
          )}
        </div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Booking…' : totalMinor > 0 ? `Book & Confirm (${fmtGBP(totalMinor)})` : 'Book Free Consultation Call'}
        </button>
      </div>
    </form>
  )
}
