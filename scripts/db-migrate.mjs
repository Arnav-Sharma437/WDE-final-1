// Applies server/schema.sql and server/migrations/*.sql to PostgreSQL (idempotent).
// Server-side only; uses the direct (non-pooled) connection for DDL.
//   node --env-file=<env file> scripts/db-migrate.mjs [schema]     (default schema: wde_c6)
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import postgres from 'postgres'

const schema = process.argv[2] ?? process.env.DB_SCHEMA ?? 'wde_c6'
if (!/^[a-z_][a-z0-9_]{0,40}$/.test(schema)) throw new Error('Invalid schema name.')
const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL
if (!raw) throw new Error('POSTGRES_URL_NON_POOLING (or POSTGRES_URL / DATABASE_URL) is not set.')
const url = raw.split('?')[0]
const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : 'require'
const sql = postgres(url, { ssl, max: 1, onnotice: () => {} })
const root = resolve(import.meta.dirname, '..')
const migrationFiles = [join(root, 'server/schema.sql')]
const migrationsDir = join(root, 'server/migrations')
if (existsSync(migrationsDir)) {
  for (const f of readdirSync(migrationsDir).filter((n) => n.endsWith('.sql')).sort()) {
    migrationFiles.push(join(migrationsDir, f))
  }
}
try {
  for (const file of migrationFiles) {
    const ddl = readFileSync(file, 'utf8').replaceAll('{{schema}}', schema)
    await sql.begin(async (tx) => {
      await tx.unsafe(ddl)
    })
    console.log(`applied: ${file.slice(root.length + 1)}`)
  }
  const tables = await sql`select table_name from information_schema.tables where table_schema = ${schema} order by 1`
  const rls = await sql`select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = ${schema} and c.relkind = 'r' order by 1`
  console.log(`schema "${schema}": ${tables.length} tables; row level security on ${rls.filter((r) => r.relrowsecurity).length}/${rls.length}`)
} finally {
  await sql.end()
}
