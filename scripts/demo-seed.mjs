// Creates and seeds the DEMO schema (server/demo.ts). Refuses any schema whose name does not contain "demo", so it
// can never touch real records. Safe to run again.
//   node --env-file=<env file> scripts/demo-seed.mjs [schema]      (default: wde_demo)
//
// Demo data (clearly test data, not WDE decisions):
// - consultation times: the client's prototype booking window (src/content/booking.ts), Mon–Fri, published
// - "demo prices" in EUR for all six services: €1 per base item (offering), €0.50 per optional extra, €3 per
//   ready-made package; scope options step up €1, €2, … and the largest e-commerce scope ("Over 100 products") stays
//   "Custom quote", so the quote journey can still be demonstrated
// - demo VAT 20% (labelled "Demo VAT"), full payment, payments on (simulated, or Stripe TEST mode if connected)
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import postgres from 'postgres'
import { bookingWindow } from '../src/content/booking.ts'
import { catalog } from '../src/pricing/catalog.ts'

const schema = process.argv[2] ?? 'wde_demo'
if (!/^[a-z_][a-z0-9_]{0,40}$/.test(schema) || !schema.includes('demo')) throw new Error('The demo schema name must contain "demo".')
const url = (process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? '').split('?')[0]
if (!url) throw new Error('POSTGRES_URL_NON_POOLING (or POSTGRES_URL) is not set.')
const sql = postgres(url, { ssl: 'require', max: 1, onnotice: () => {} })
const T = (t) => sql(`${schema}.${t}`)
try {
  const ddl = readFileSync(join(resolve(import.meta.dirname, '..'), 'server/schema.sql'), 'utf8').replaceAll('{{schema}}', schema)
  await sql.begin(async (tx) => {
    await tx.unsafe(ddl)
    await tx`update ${T('pricing_settings')} set currency = 'EUR', currency_approved = true, vat_enabled = true, vat_label = 'Demo VAT', vat_percent = 20,
      vat_inclusive = false, vat_approved = true, payment_mode = 'full', payments_enabled = true, updated_at = now(), updated_by = 'demo-seed' where id`
    const amounts = new Map()
    for (const c of Object.values(catalog)) {
      for (const o of [...c.offerings, ...c.addons]) {
        const base = c.addons.includes(o) ? 50 : 100
        if (o.control === 'scope') o.scopes.forEach((x, i) => !x.id.endsWith('-over-100-products') && amounts.set(x.id, base * (i + 1)))
        else amounts.set(o.id, base)
      }
      for (const p of c.packages) amounts.set(p.id, 300)
    }
    const rows = [...amounts].map(([field_id, amount_minor]) => ({ field_id, amount_minor, approved: true, updated_by: 'demo-seed' }))
    await tx`delete from ${T('service_prices')}`
    await tx`insert into ${T('service_prices')} ${tx(rows, 'field_id', 'amount_minor', 'approved', 'updated_by')}`
    await tx`update ${T('availability_settings')} set published = true, time_zone = ${bookingWindow.timeZone}, working_days = ${[...bookingWindow.workingDays]}::smallint[],
      slot_times = ${[...bookingWindow.slots]}::text[], min_notice_days = ${bookingWindow.minNoticeDays}, horizon_days = 30, hold_minutes = 45, updated_at = now() where id`
    console.log(`schema "${schema}": demo amounts for ${rows.length} price fields; ${bookingWindow.slots.length} times a day, Mon–Fri; published`)
  })
} finally {
  await sql.end()
}
