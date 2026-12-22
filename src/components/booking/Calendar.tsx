/** Month calendar for choosing a meeting date. Only `available` dates (YYYY-MM-DD) can be chosen. */
import { useMemo, useState } from 'react'

const fmt = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function Calendar({ available, value, onChange }: { available: string[]; value: string; onChange: (date: string) => void }) {
  const set = useMemo(() => new Set(available), [available])
  const first = available[0] ?? new Date().toISOString().slice(0, 10)
  const last = available.at(-1) ?? first
  const [month, setMonth] = useState(() => {
    const [y, m] = (value || first).split('-').map(Number)
    return { y, m: m - 1 }
  })
  const start = new Date(Date.UTC(month.y, month.m, 1))
  const days = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate()
  const lead = (start.getUTCDay() + 6) % 7 // Monday first
  const title = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(start)
  const shift = (n: number) => setMonth(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }))
  const canPrev = fmt(month.y, month.m, 1) > first.slice(0, 8) + '01'
  const canNext = fmt(month.y, month.m, days) < last

  return (
    <div className="cal">
      <div className="cal__head">
        <button type="button" className="counter__btn" onClick={() => shift(-1)} disabled={!canPrev} aria-label="Previous month">
          ‹
        </button>
        <p className="cal__title" aria-live="polite">
          {title}
        </p>
        <button type="button" className="counter__btn" onClick={() => shift(1)} disabled={!canNext} aria-label="Next month">
          ›
        </button>
      </div>
      <div className="cal__grid" role="grid" aria-label={title}>
        {WEEKDAYS.map((w) => (
          <span key={w} className="cal__dow" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = fmt(month.y, month.m, i + 1)
          const ok = set.has(d)
          const label = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'))
          return (
            <button key={d} type="button" className={`cal__day${value === d ? ' is-selected' : ''}`} disabled={!ok} aria-pressed={value === d} aria-label={`${label}${ok ? '' : ', unavailable'}`} onClick={() => onChange(d)}>
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
