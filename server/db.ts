/**
 * The database: Supabase Postgres (Vercel Marketplace integration "Supabase"), reached ONLY from the server.
 *
 * - Connection: Supabase's session pooler (see dbUrl below); prepared statements are off, as poolers require.
 *   The URL and password never reach the browser.
 * - DB_SCHEMA selects the schema: "public" in production; local testing uses "wde_local" in the same project,
 *   so tests never touch production records. Every query names its tables through `T`, schema-qualified.
 * - DEMO MODE (server/demo.ts): a request in demo mode runs with DEMO_SCHEMA ("wde_demo" in production) as its
 *   schema, so demo customers, bookings and payments live entirely apart from real records.
 * - Without POSTGRES_URL (e.g. a deployment before the database is connected) every call throws
 *   StorageNotConfigured, and the API answers "not available yet": nothing pretends to be saved.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import postgres from 'postgres'

export class StorageNotConfigured extends Error {}

type Sql = postgres.Sql<Record<string, never>>
let client: Sql | null = null

const schemaName = (s: string) => {
  if (!/^[a-z_][a-z0-9_]{0,40}$/.test(s)) throw new Error('Invalid schema name.')
  return s
}
/**
 * CONCEPT 6 (branch concept-06, its own Vercel project): it shares the Supabase project with the original website and
 * Concepts 02 to 5 but must never read or write their records. Its schemas are "wde_c6" (real) and "wde_c6_demo"
 * (demo); the other sites' schemas are refused outright, so even a stray deployment of this branch with another
 * project's settings cannot touch them.
 */
const OTHER_SITES_SCHEMAS = ['public', 'wde_demo', 'wde_c2', 'wde_c2_demo', 'wde_c3', 'wde_c3_demo', 'wde_c4', 'wde_c4_demo', 'wde_c5', 'wde_c5_demo']
/** Real records. */
export const SCHEMA = schemaName(process.env.DB_SCHEMA ?? 'wde_c6')
/** Demo records (always a separate schema whose name contains "demo"). */
export const DEMO_SCHEMA = schemaName(process.env.DEMO_SCHEMA ?? 'wde_c6_demo')
if (!DEMO_SCHEMA.includes('demo') || DEMO_SCHEMA === SCHEMA) throw new Error('DEMO_SCHEMA must be a separate schema whose name contains "demo".')
/** Set when this build is running with another site's schemas: every database call then refuses. */
export const FOREIGN_SCHEMA = OTHER_SITES_SCHEMAS.includes(SCHEMA) || OTHER_SITES_SCHEMAS.includes(DEMO_SCHEMA)

const ctx = new AsyncLocalStorage<{ schema: string }>()
/** The schema of the current request: DEMO_SCHEMA inside withDemo(), otherwise SCHEMA. */
export const currentSchema = () => ctx.getStore()?.schema ?? SCHEMA
export const isDemo = () => currentSchema() === DEMO_SCHEMA
/** Runs fn with every query in the demo schema. */
export const withDemo = <R>(fn: () => Promise<R>) => ctx.run({ schema: DEMO_SCHEMA }, fn)

// Supabase's SESSION pooler (POSTGRES_URL_NON_POOLING: the pooler host, port 5432, reachable over IPv4 from
// Vercel). Tested 3 Dec 2026: with the transaction pooler (POSTGRES_URL, port 6543) postgres.js hangs from the
// second request on, while the session pooler is fast and correct. Each function instance keeps at most 2
// connections and closes them after 10 idle seconds, which suits a low-traffic site.
const dbUrl = () => process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL

export const dbConfigured = () => !!dbUrl() && !FOREIGN_SCHEMA

export function sql(): Sql {
  if (client) return client
  const raw = dbUrl()
  if (!raw) throw new StorageNotConfigured('The database is not configured.')
  if (FOREIGN_SCHEMA) throw new StorageNotConfigured("Concept 6 refuses the other websites' schemas.")
  // Supabase's URL carries pooler hints as query parameters that are not Postgres settings: TLS is set here.
  client = postgres(raw.split('?')[0], {
    ssl: 'require',
    prepare: false,
    max: 2,
    idle_timeout: 10,
    max_lifetime: 60 * 10,
    connect_timeout: 10,
    onnotice: () => {},
    transform: { undefined: null },
  }) as unknown as Sql
  return client
}

/** A schema-qualified table name, safe to interpolate: sql()`select * from ${T('bookings')}`. */
export const T = (table: string) => sql()(`${currentSchema()}.${table}`)

export type Tx = postgres.TransactionSql<Record<string, never>>

/** Runs fn in one transaction (all or nothing). */
export const transaction = <R>(fn: (tx: Tx) => Promise<R>) => sql().begin(fn as never) as Promise<R>

/** True for a violation of a unique index or an exclusion constraint (a duplicate or a double booking). */
export const isConflict = (e: unknown) => {
  const code = (e as { code?: string })?.code
  return code === '23505' || code === '23P01'
}
