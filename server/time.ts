/**
 * Dates and times in the studio's time zone (Europe/London), with daylight saving handled by the platform's
 * time-zone database (Intl), never by a fixed offset. A consultation is entered as a local date and time and
 * stored as the exact instant (timestamptz).
 */

/** The UTC offset (minutes) of a time zone at an instant. */
function offsetMinutes(timeZone: string, at: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(at)
  const n = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  const asUtc = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'))
  return Math.round((asUtc - at.getTime()) / 60000)
}

/**
 * The instant of a local date and time in a time zone. Times that do not exist (the hour skipped when the
 * clocks go forward) return null, so they are never offered; repeated times (clocks going back) take the first.
 */
export function zonedInstant(date: string, time: string, timeZone: string): Date | null {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const naive = Date.UTC(y, m - 1, d, hh, mm)
  // Two passes converge for every real offset change.
  let guess = naive - offsetMinutes(timeZone, new Date(naive)) * 60000
  guess = naive - offsetMinutes(timeZone, new Date(guess)) * 60000
  const back = localParts(new Date(guess), timeZone)
  if (back.date !== date || back.time !== time) return null
  // Clocks going back: prefer the earlier of two matching instants.
  const earlier = guess - 3600000
  const e = localParts(new Date(earlier), timeZone)
  return e.date === date && e.time === time ? new Date(earlier) : new Date(guess)
}

/** The local date (YYYY-MM-DD) and time (HH:MM) of an instant in a time zone. */
export function localParts(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at)
  const v = (t: string) => parts.find((p) => p.type === t)!.value
  return { date: `${v('year')}-${v('month')}-${v('day')}`, time: `${v('hour')}:${v('minute')}` }
}

/** Today's date in a time zone, as a UTC-midnight Date (for calendar arithmetic). */
export function todayIn(timeZone: string) {
  const { date } = localParts(new Date(), timeZone)
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export const ymd = (d: Date) => d.toISOString().slice(0, 10)

/** "Monday 7 December 2026 at 10:30 (London time)" for emails. */
export function describeSlot(date: string, time: string, timeZone: string) {
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date + 'T00:00:00Z'))
  const zone = timeZone === 'Europe/London' ? 'UK time' : timeZone
  return `${day} at ${time} (${zone})`
}
