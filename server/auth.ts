/**
 * Customer accounts: email + password, server-side sessions (table customers, sessions).
 *
 * - Passwords: scrypt (N 2^15, r 8, p 1) with a random 16-byte salt; compared in constant time. Never stored
 *   or logged in clear.
 * - Sessions: a random 32-byte token in an HttpOnly, SameSite=Lax (and Secure over HTTPS) cookie; the database
 *   keeps only its SHA-256 hash, so a leaked table cannot be replayed as sessions. 30 days.
 * - Sign-in attempts are rate-limited per email and per IP address.
 * - Administrators: customers.role = 'admin', granted only server-side (scripts/admin-role.mjs). Registering
 *   with any email never grants admin access (accounts have no email verification). Never in demo mode.
 */
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { isConflict, isDemo, sql, T } from './db.ts'
import { clientIp, cookies, EMAIL, HttpError, PHONE, requireFields, setCookie, str } from './http.ts'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
/** Demo mode uses its own session cookie, so a demo sign-in never replaces (or reads) a real one. */
const sessionCookie = () => (isDemo() ? 'wde_demo_session' : 'wde_session')
const SESSION_DAYS = 30

export type User = { id: string; email: string; name: string; phone: string; company: string; role: 'customer' | 'admin'; createdAt: string }
export type PublicUser = Omit<User, 'role'> & { admin: boolean }

type Row = { id: string; email: string; name: string; phone: string; company: string; role: 'customer' | 'admin'; created_at: Date; password_hash?: string }
const toUser = (r: Row): User => ({ id: r.id, email: r.email, name: r.name, phone: r.phone, company: r.company, role: r.role, createdAt: r.created_at.toISOString() })

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const normEmail = (e: string) => e.trim().toLowerCase()

export const isAdmin = (u: User) => u.role === 'admin'

export const publicUser = (u: User): PublicUser => {
  const { role, ...rest } = u
  return { ...rest, admin: role === 'admin' }
}

async function hashPassword(pw: string) {
  const salt = randomBytes(16)
  const key = await scrypt(pw, salt, 64, SCRYPT)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

async function checkPassword(pw: string, stored: string) {
  const [alg, salt, key] = stored.split('$')
  if (alg !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'base64')
  const actual = await scrypt(pw, Buffer.from(salt, 'base64'), expected.length, SCRYPT)
  return timingSafeEqual(actual, expected)
}

export function profileFields(body: Record<string, unknown>) {
  const p = { name: str(body.name, 120), phone: str(body.phone, 30), company: str(body.company, 160) }
  requireFields({
    name: p.name ? undefined : 'Enter your name.',
    phone: PHONE.test(p.phone) ? undefined : 'Enter a phone number, using digits, spaces and +.',
  })
  return p
}

/** Counts a hit against a key within a window; returns the hits so far. */
export async function hit(key: string, windowSeconds: number) {
  const [r] = await sql()<{ hits: number }[]>`
    insert into ${T('rate_limits')} as r (key, hits, expires_at) values (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    on conflict (key) do update set
      hits = case when r.expires_at < now() then 1 else r.hits + 1 end,
      expires_at = case when r.expires_at < now() then excluded.expires_at else r.expires_at end
    returning hits`
  return r.hits
}

export async function register(req: Request, body: Record<string, unknown>) {
  const email = normEmail(str(body.email, 200))
  const password = typeof body.password === 'string' ? body.password : ''
  requireFields({
    email: EMAIL.test(email) ? undefined : 'Enter an email address, like name@example.com.',
    password: password.length >= 10 ? undefined : 'Use at least 10 characters for your password.',
  })
  const profile = profileFields(body)
  if ((await hit(`register-ip:${clientIp(req)}`, 3600)) > 20) throw new HttpError(429, 'rate_limited', 'Too many new accounts from this connection. Please try again later.')
  let row: Row
  try {
    ;[row] = await sql()<Row[]>`
      insert into ${T('customers')} (email, name, phone, company, password_hash)
      values (${email}, ${profile.name}, ${profile.phone}, ${profile.company}, ${await hashPassword(password)})
      returning id, email, name, phone, company, role, created_at`
  } catch (e) {
    if (isConflict(e)) throw new HttpError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists.' })
    throw e
  }
  return startSession(req, toUser(row))
}

export async function login(req: Request, body: Record<string, unknown>) {
  const email = normEmail(str(body.email, 200))
  const password = typeof body.password === 'string' ? body.password : ''
  const tries = Math.max(await hit(`login:${sha256(email)}`, 900), await hit(`login-ip:${clientIp(req)}`, 900))
  if (tries > 10) throw new HttpError(429, 'rate_limited', 'Too many sign-in attempts. Please wait 15 minutes and try again.')
  const [row] = await sql()<Row[]>`select id, email, name, phone, company, role, created_at, password_hash from ${T('customers')} where email = ${email}`
  // Same message whether the email exists or not.
  if (!row || !(await checkPassword(password, row.password_hash!))) throw new HttpError(401, 'bad_credentials', 'That email and password do not match an account.')
  return startSession(req, toUser(row))
}

export async function startSession(req: Request, user: User) {
  const token = randomBytes(32).toString('base64url')
  await sql()`insert into ${T('sessions')} (token_hash, customer_id, expires_at) values (${sha256(token)}, ${user.id}, now() + make_interval(days => ${SESSION_DAYS}))`
  return { user: publicUser(user), cookie: setCookie(sessionCookie(), token, req, SESSION_DAYS * 86400) }
}

export async function logout(req: Request) {
  const token = cookies(req)[sessionCookie()]
  if (token) await sql()`delete from ${T('sessions')} where token_hash = ${sha256(token)}`
  return setCookie(sessionCookie(), '', req, 0)
}

export async function currentUser(req: Request): Promise<User | null> {
  const token = cookies(req)[sessionCookie()]
  if (!token || token.length > 100) return null
  const [row] = await sql()<Row[]>`
    select c.id, c.email, c.name, c.phone, c.company, c.role, c.created_at
    from ${T('sessions')} s join ${T('customers')} c on c.id = s.customer_id
    where s.token_hash = ${sha256(token)} and s.expires_at > now()`
  return row ? toUser(row) : null
}

export async function updateProfile(user: User, body: Record<string, unknown>) {
  const p = profileFields(body)
  const [row] = await sql()<Row[]>`
    update ${T('customers')} set name = ${p.name}, phone = ${p.phone}, company = ${p.company} where id = ${user.id}
    returning id, email, name, phone, company, role, created_at`
  return toUser(row)
}

export async function requireUser(req: Request) {
  const u = await currentUser(req)
  if (!u) throw new HttpError(401, 'signed_out', 'Please sign in to continue.')
  return u
}

export async function requireAdmin(req: Request) {
  // The studio admin is never reachable in demo mode.
  if (isDemo()) throw new HttpError(403, 'demo_mode', 'The studio admin is not available in demo mode.')
  const u = await requireUser(req)
  if (!isAdmin(u)) throw new HttpError(403, 'not_admin', 'This area is for the studio only.')
  return u
}
