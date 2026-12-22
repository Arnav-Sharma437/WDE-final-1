/**
 * Studio settings, stored in the database and edited in /admin: tables pricing_settings (currency, VAT, payment
 * mode, deposit, payments switch), service_prices (one row per price field), availability_settings,
 * blocked_dates and blocked_slots. Everything starts EMPTY and UNAPPROVED: no price, VAT rate, deposit or
 * availability is published until the studio enters it and marks it approved. Customers only ever receive
 * approved values.
 */
import { consultations, meetingOptions } from '../src/content/booking.ts'
import type { PriceBook, PricingSettings } from '../src/pricing/types.ts'
import { sql, T, type Tx } from './db.ts'

export type Settings = PricingSettings & {
  /** Master switch for online payments (also needs Stripe keys and an approved currency). */
  paymentsEnabled: boolean
  /** What a fixed-price project pays online: the full total (client decision, 3 Dec 2026) or an approved deposit. */
  paymentMode: 'full' | 'deposit'
}

export type Availability = {
  /** Only published availability is offered to customers. */
  published: boolean
  timeZone: string
  /** 0 = Sunday … 6 = Saturday. */
  workingDays: number[]
  /** Consultation start times, HH:MM in timeZone. */
  slots: string[]
  minNoticeDays: number
  horizonDays: number
  /** YYYY-MM-DD dates with no consultations (holidays, studio days). */
  blackoutDates: string[]
  /** Single times taken out of the calendar: { date: YYYY-MM-DD, time: HH:MM }. */
  blockedSlots: { date: string; time: string }[]
  /** Minutes a time is held while a fixed-price booking waits for payment (30 or more: Stripe Checkout's minimum). */
  holdMinutes: number
  updatedAt: string | null
}

type PricingRow = {
  currency: string | null
  currency_approved: boolean
  vat_enabled: boolean
  vat_label: string
  vat_percent: string | null
  vat_inclusive: boolean
  vat_approved: boolean
  payment_mode: 'full' | 'deposit'
  deposit_mode: 'percent' | 'fixed'
  deposit_value: string | null
  deposit_approved: boolean
  payments_enabled: boolean
  max_months: number
  updated_at: Date | null
  updated_by: string | null
}
const num = (v: string | null) => (v === null ? null : Number(v))

export async function getSettings(q: Tx | ReturnType<typeof sql> = sql()): Promise<Settings> {
  const [[p], prices] = await Promise.all([
    q<PricingRow[]>`select * from ${T('pricing_settings')} where id`,
    q<{ field_id: string; amount_minor: string | null; approved: boolean }[]>`select field_id, amount_minor, approved from ${T('service_prices')}`,
  ])
  const rates: Settings['rates'] = {}
  for (const r of prices) rates[r.field_id] = { amount: r.amount_minor === null ? null : Number(r.amount_minor), approved: r.approved }
  return {
    currency: { code: p.currency, approved: p.currency_approved },
    rates,
    tax: { enabled: p.vat_enabled, label: p.vat_label, percent: num(p.vat_percent), inclusive: p.vat_inclusive, approved: p.vat_approved },
    deposit: { mode: p.deposit_mode, value: p.deposit_mode === 'fixed' && p.deposit_value !== null ? Math.round(Number(p.deposit_value)) : num(p.deposit_value), approved: p.deposit_approved },
    maxMonths: p.max_months,
    paymentsEnabled: p.payments_enabled,
    paymentMode: p.payment_mode,
    updatedAt: p.updated_at?.toISOString() ?? null,
    updatedBy: p.updated_by,
  }
}

export async function saveSettings(s: Settings, by: string) {
  await sql().begin(async (tx) => {
    await tx`
      update ${T('pricing_settings')} set
        currency = ${s.currency.code}, currency_approved = ${s.currency.approved},
        vat_enabled = ${s.tax.enabled}, vat_label = ${s.tax.label}, vat_percent = ${s.tax.percent}, vat_inclusive = ${s.tax.inclusive}, vat_approved = ${s.tax.approved},
        payment_mode = ${s.paymentMode}, deposit_mode = ${s.deposit.mode}, deposit_value = ${s.deposit.value}, deposit_approved = ${s.deposit.approved},
        payments_enabled = ${s.paymentsEnabled}, max_months = ${s.maxMonths}, updated_at = now(), updated_by = ${by}
      where id`
    const rows = Object.entries(s.rates).map(([field_id, r]) => ({ field_id, amount_minor: r.amount, approved: r.approved, updated_by: by }))
    // Fields cleared in the admin are removed (back to "Custom quote").
    await tx`delete from ${T('service_prices')} where field_id <> all(${rows.map((r) => r.field_id)}::text[])`
    if (rows.length)
      await tx`
        insert into ${T('service_prices')} ${tx(rows, 'field_id', 'amount_minor', 'approved', 'updated_by')}
        on conflict (field_id) do update set amount_minor = excluded.amount_minor, approved = excluded.approved, updated_by = excluded.updated_by, updated_at = now()`
  })
  return getSettings()
}

type AvailabilityRow = { published: boolean; time_zone: string; working_days: number[]; slot_times: string[]; min_notice_days: number; horizon_days: number; hold_minutes: number; updated_at: Date | null }

export async function getAvailability(q: Tx | ReturnType<typeof sql> = sql()): Promise<Availability> {
  const [[a], dates, slots] = await Promise.all([
    q<AvailabilityRow[]>`select * from ${T('availability_settings')} where id`,
    q<{ day: string }[]>`select to_char(day, 'YYYY-MM-DD') as day from ${T('blocked_dates')} order by day`,
    q<{ day: string; slot_time: string }[]>`select to_char(day, 'YYYY-MM-DD') as day, slot_time from ${T('blocked_slots')} order by day, slot_time`,
  ])
  return {
    published: a.published,
    timeZone: a.time_zone,
    workingDays: a.working_days.map(Number),
    slots: a.slot_times,
    minNoticeDays: a.min_notice_days,
    horizonDays: a.horizon_days,
    blackoutDates: dates.map((d) => d.day),
    blockedSlots: slots.map((s) => ({ date: s.day, time: s.slot_time })),
    holdMinutes: a.hold_minutes,
    updatedAt: a.updated_at?.toISOString() ?? null,
  }
}

export async function saveAvailability(a: Availability) {
  await sql().begin(async (tx) => {
    await tx`
      update ${T('availability_settings')} set published = ${a.published}, time_zone = ${a.timeZone}, working_days = ${a.workingDays}::smallint[],
        slot_times = ${a.slots}::text[], min_notice_days = ${a.minNoticeDays}, horizon_days = ${a.horizonDays}, hold_minutes = ${a.holdMinutes}, updated_at = now()
      where id`
    await tx`delete from ${T('blocked_dates')}`
    if (a.blackoutDates.length) await tx`insert into ${T('blocked_dates')} ${tx(a.blackoutDates.map((day) => ({ day })), 'day')}`
    await tx`delete from ${T('blocked_slots')}`
    if (a.blockedSlots.length) await tx`insert into ${T('blocked_slots')} ${tx(a.blockedSlots.map((s) => ({ day: s.date, slot_time: s.time })), 'day', 'slot_time')}`
  })
  return getAvailability()
}

/** The price book a calculation may use: approved values only, or (admin preview) drafts too. */
export function priceBook(s: Settings, includeDrafts = false): PriceBook {
  const ok = (approved: boolean) => approved || includeDrafts
  const rates: Record<string, number> = {}
  for (const [id, r] of Object.entries(s.rates)) if (r.amount !== null && Number.isInteger(r.amount) && r.amount >= 0 && ok(r.approved)) rates[id] = r.amount
  const currency = s.currency.code && ok(s.currency.approved) ? s.currency.code : null
  // A deposit only applies when the studio chose deposit payments and approved its amount.
  const deposit = s.paymentMode === 'deposit' && s.deposit.value !== null && ok(s.deposit.approved) ? { mode: s.deposit.mode, value: s.deposit.value } : null
  return {
    currency,
    // Without a currency no amount can be shown or charged.
    rates: currency ? rates : {},
    tax: s.tax.enabled && s.tax.percent !== null && ok(s.tax.approved) ? { label: s.tax.label, percent: s.tax.percent, inclusive: s.tax.inclusive } : null,
    deposit,
    maxMonths: s.maxMonths,
    draft: includeDrafts,
  }
}

export const meetingTypes = meetingOptions
export const consultationTypes = consultations
