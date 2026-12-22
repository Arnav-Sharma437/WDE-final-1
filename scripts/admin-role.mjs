// Grants or removes the studio admin role for an existing account (server-side only; registering never grants it).
//   node --env-file=<env file> scripts/admin-role.mjs grant|revoke <email> [schema]
import postgres from 'postgres'

const [action, email, schema = 'public'] = process.argv.slice(2)
if (!['grant', 'revoke'].includes(action) || !email) throw new Error('Usage: admin-role.mjs grant|revoke <email> [schema]')
if (!/^[a-z_][a-z0-9_]{0,40}$/.test(schema)) throw new Error('Invalid schema name.')
const url = (process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? '').split('?')[0]
if (!url) throw new Error('POSTGRES_URL_NON_POOLING (or POSTGRES_URL) is not set.')
const sql = postgres(url, { ssl: 'require', max: 1 })
try {
  const rows = await sql`update ${sql(schema + '.customers')} set role = ${action === 'grant' ? 'admin' : 'customer'} where email = ${email.trim().toLowerCase()} returning email, role`
  console.log(rows.length ? `${rows[0].email}: ${rows[0].role}` : `No account with that email in "${schema}". The person must first create an account on the website.`)
} finally {
  await sql.end()
}
