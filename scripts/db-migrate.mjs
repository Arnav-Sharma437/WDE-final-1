// Applies server/schema.sql to the Supabase database (idempotent). Server-side only; uses the direct
// (non-pooled) connection for DDL.
//   node --env-file=<env file> scripts/db-migrate.mjs [schema]     (default schema: public)
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import postgres from 'postgres'

const schema = process.argv[2] ?? 'public'
if (!/^[a-z_][a-z0-9_]{0,40}$/.test(schema)) throw new Error('Invalid schema name.')
const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL
if (!raw) throw new Error('POSTGRES_URL_NON_POOLING (or POSTGRES_URL) is not set.')
const url = raw.split('?')[0]
const sql = postgres(url, { ssl: 'require', max: 1, onnotice: () => {} })
const ddl = readFileSync(join(resolve(import.meta.dirname, '..'), 'server/schema.sql'), 'utf8').replaceAll('{{schema}}', schema)
try {
  await sql.begin(async (tx) => {
    await tx.unsafe(ddl)
  })
  const tables = await sql`select table_name from information_schema.tables where table_schema = ${schema} order by 1`
  const rls = await sql`select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = ${schema} and c.relkind = 'r' order by 1`
  console.log(`schema "${schema}": ${tables.length} tables; row level security on ${rls.filter((r) => r.relrowsecurity).length}/${rls.length}`)
} finally {
  await sql.end()
}
