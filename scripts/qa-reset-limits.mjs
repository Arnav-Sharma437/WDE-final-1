// Local QA helper for the wde_local TEST schema only (never production, never demo):
//   node --env-file=.env.local scripts/qa-reset-limits.mjs          clears sign-in rate-limit counters
//   node --env-file=.env.local scripts/qa-reset-limits.mjs --records also deletes test projects, bookings, quotes, payments and test prices
import postgres from 'postgres'
if (process.env.DB_SCHEMA !== 'wde_local') throw new Error('Only for the wde_local test schema.')
const sql = postgres((process.env.POSTGRES_URL_NON_POOLING ?? '').split('?')[0], { ssl: 'require', max: 1 })
await sql`delete from wde_local.rate_limits`
if (process.argv.includes('--records')) {
  await sql`delete from wde_local.payments`
  await sql`delete from wde_local.projects`
  await sql`delete from wde_local.email_log`
  await sql`delete from wde_local.service_prices`
}
await sql.end()
console.log(`reset (wde_local)${process.argv.includes('--records') ? ': rate limits and test records' : ': rate limits'}`)
