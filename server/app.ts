/**
 * The website's API: one handler, `handle(Request) → Response`, used by the Vercel Function (api/index.ts)
 * and, locally, by the Vite dev and preview servers (vite.config.ts). Every route validates its input and
 * recalculates prices server-side; customers can only read their own records. Data: Supabase Postgres (db.ts).
 *
 *   GET  /api/config                     public settings (approved prices, availability, payments state, you)
 *   POST /api/quote                      server-side estimate for cart items (+ which journey applies)
 *   GET  /api/availability[?date=&consultation=]   bookable dates, or the times of one date
 *   POST /api/auth/register | login | logout     GET/PATCH /api/me
 *   POST /api/bookings                   book a consultation for the cart (creates the project)
 *   GET  /api/bookings/:ref              your project, booking, quotes and payments
 *   POST /api/payments/checkout          start (or resume) Stripe Checkout for a fixed-price project
 *   POST /api/payments/cancel            close an unfinished checkout (customer returned without paying)
 *   GET  /api/quotes/:ref?t=…            a quote from its secure link
 *   POST /api/quotes/:ref/checkout       pay a quote (secure link)
 *   POST /api/payments/webhook/stripe    Stripe webhook (signature verified)
 *   GET  /api/account/projects           your projects
 *   GET/PUT /api/admin/settings | availability;  GET /api/admin/projects;  GET /api/admin/projects/:ref
 *   POST /api/admin/projects/:ref/status | quote | quote/send | quote/void;  POST /api/admin/bookings/:ref
 */
import { currentUser, login, logout, publicUser, register, requireAdmin, requireUser, isAdmin, updateProfile } from './auth.ts'
import {
  createBooking, datesWithFreeTimes, expireHolds, listOwn, loadProject, ownProject, paymentsActive, readItems, serverQuote, setBookingStatus, setProjectStatus, slotsFor,
  PROJECT_STATUSES, type BookingStatus, type ProjectStatus,
} from './bookings.ts'
import { dbConfigured, isDemo, sql, StorageNotConfigured, T, withDemo } from './db.ts'
import { cleanupDemo, demoCookie, demoCustomer, demoPay, demoPayQuote, demoRequested, demoStudioQuote } from './demo.ts'
import { assertSameOrigin, errorResponse, HttpError, json, readJson, str } from './http.ts'
import { bookingCreated } from './notify.ts'
import { cancelCheckout, projectCheckout, quoteCheckout, stripeWebhook } from './payments.ts'
import { quoteFromLink, saveDraftQuote, sendQuote, voidQuote } from './quotes.ts'
import { consultationTypes, getAvailability, getSettings, meetingTypes, priceBook, saveAvailability, saveSettings, type Availability, type Settings } from './settings.ts'
import { stripeMode, stripeReady } from './stripe.ts'
import {
  addServiceImage, archiveService, createCategory, createEnquiry, createSectionImage, createService,
  deleteCategory, deleteSectionImage, getAdminDashboard, getCustomerDetails, getServiceByIdOrSlug,
  getStoreSettings, listCategories, listCmsContent, listCustomers, listEnquiries, listPayments,
  listSectionImages, listServices, removeServiceImage, updateCategory, updateEnquiryStatus,
  updateSectionImage, updateService, updateStoreSettings, upsertCmsContent, upsertServicePrice,
} from './cms.ts'
import {
  addCartItem, clearCart, createOrderFromCart, getCart, getOrderByRef,
  listAllOrders, listCustomerOrders, removeCartItem, updateOrderStatus,
} from './ecommerce.ts'

type Handler = (ctx: { req: Request; url: URL; params: string[] }) => Promise<Response>
const routes: [string, RegExp, Handler][] = []
const route = (method: string, path: RegExp, h: Handler) => routes.push([method, path, h])
const REF = '(WDE-[A-Z0-9]{6})'

// ── Public ─────────────────────────────────────────────────────────────────────────────────────────────
route('GET', /^\/api\/config$/, async ({ req }) => {
  const [settings, availability, user] = await Promise.all([getSettings(), getAvailability(), currentUser(req)])
  const admin = !!user && isAdmin(user)
  return json({
    priceBook: priceBook(settings),
    // Admins also get the draft price book, to preview unpublished prices (never shown to customers).
    draftBook: admin ? priceBook(settings, true) : null,
    payments: { active: paymentsActive(settings), provider: 'stripe', testMode: stripeMode() !== 'live', mode: settings.paymentMode, simulated: isDemo() && !(stripeReady() && stripeMode() === 'test') },
    availability: { published: availability.published, timeZone: availability.timeZone, holdMinutes: availability.holdMinutes },
    consultations: consultationTypes,
    meetings: meetingTypes,
    user: user ? publicUser(user) : null,
    storage: 'database',
    demo: isDemo(),
  })
})

// ── Demo mode (server/demo.ts): separate demo records, simulated payments, no admin, no emails ─────────────
route('POST', /^\/api\/demo\/start$/, async ({ req }) => {
  await cleanupDemo()
  return json({ demo: true }, 200, { 'Set-Cookie': demoCookie(req, true) })
})
route('POST', /^\/api\/demo\/leave$/, async ({ req }) => {
  const res = json({ demo: false })
  res.headers.append('Set-Cookie', demoCookie(req, false))
  res.headers.append('Set-Cookie', `wde_demo_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`)
  return res
})
route('POST', /^\/api\/demo\/customer$/, async ({ req }) => {
  const { user, cookie } = await demoCustomer(req)
  return json({ user }, 201, { 'Set-Cookie': cookie })
})
route('POST', /^\/api\/demo\/pay$/, async ({ req }) => {
  const user = await requireUser(req)
  return json(await demoPay(user, await readJson(req), req))
})
route('POST', /^\/api\/demo\/quote$/, async ({ req }) => {
  const user = await requireUser(req)
  return json(await demoStudioQuote(user, str((await readJson(req)).ref, 20), req))
})
route('POST', /^\/api\/demo\/quotes\/(Q-[A-Z0-9]{6})\/pay$/, async ({ req, params }) => json(await demoPayQuote(params[0], await readJson(req), req)))

route('POST', /^\/api\/quote$/, async ({ req }) => {
  const body = await readJson(req)
  const s = await getSettings()
  return json(await serverQuote(readItems(body.items, s.maxMonths)))
})

route('GET', /^\/api\/availability$/, async ({ url }) => {
  const a = await getAvailability()
  const date = url.searchParams.get('date')
  if (date) {
    const slots = await slotsFor(a, date, url.searchParams.get('consultation'))
    const directBooked = await sql()<{ service_interest: string }[]>`
      select service_interest from ${T('enquiries')}
      where source = 'direct_booking' and status <> 'archived' and service_interest like ${'%' + date + '%'}
    `.catch(() => [])
    const merged = slots.map((s) => {
      const takenByDirect = directBooked.some((r) => r.service_interest.includes(`at ${s.time}`))
      return takenByDirect ? { ...s, available: false } : s
    })
    return json({ date, slots: merged, timeZone: a.timeZone })
  }
  return json({ published: a.published, dates: await datesWithFreeTimes(a), timeZone: a.timeZone })
})

// ── Accounts ───────────────────────────────────────────────────────────────────────────────────────────
route('POST', /^\/api\/auth\/register$/, async ({ req }) => {
  const { user, cookie } = await register(req, await readJson(req))
  return json({ user }, 201, { 'Set-Cookie': cookie })
})
route('POST', /^\/api\/auth\/login$/, async ({ req }) => {
  const { user, cookie } = await login(req, await readJson(req))
  return json({ user }, 200, { 'Set-Cookie': cookie })
})
route('POST', /^\/api\/auth\/logout$/, async ({ req }) => json({ ok: true }, 200, { 'Set-Cookie': await logout(req) }))
route('GET', /^\/api\/me$/, async ({ req }) => {
  const u = await currentUser(req)
  return json({ user: u ? publicUser(u) : null })
})
route('PATCH', /^\/api\/me$/, async ({ req }) => {
  const u = await requireUser(req)
  return json({ user: publicUser(await updateProfile(u, await readJson(req))) })
})

// ── Bookings and payments ──────────────────────────────────────────────────────────────────────────────
route('POST', /^\/api\/bookings$/, async ({ req }) => {
  const user = await requireUser(req)
  const { ref, created } = await createBooking(user, await readJson(req), req)
  const x = await ownProject(user, ref)
  if (created) await bookingCreated((await loadProject(ref))!, req)
  return json(x, created ? 201 : 200)
})
route('GET', new RegExp(`^/api/bookings/${REF}$`), async ({ req, params }) => {
  const user = await requireUser(req)
  return json(await ownProject(user, params[0]))
})
route('POST', /^\/api\/payments\/checkout$/, async ({ req }) => {
  const user = await requireUser(req)
  return json(await projectCheckout(user, str((await readJson(req)).ref, 20), req))
})
route('POST', /^\/api\/payments\/cancel$/, async ({ req }) => {
  const user = await requireUser(req)
  return json(await cancelCheckout(user, str((await readJson(req)).ref, 20)))
})
route('GET', /^\/api\/quotes\/(Q-[A-Z0-9]{6})$/, async ({ url, params }) => json(await quoteFromLink(params[0], url.searchParams.get('t') ?? '')))
route('POST', /^\/api\/quotes\/(Q-[A-Z0-9]{6})\/checkout$/, async ({ req, params }) => {
  const token = str((await readJson(req)).t, 80)
  const q = await quoteFromLink(params[0], token)
  return json(await quoteCheckout(params[0], q.project.ref, q.customer.email, token, req))
})
route('POST', /^\/api\/payments\/webhook\/stripe$/, async ({ req }) => json(await stripeWebhook(req)))

// ── Your records ───────────────────────────────────────────────────────────────────────────────────────
route('GET', /^\/api\/account\/projects$/, async ({ req }) => {
  const u = await requireUser(req)
  return json({ projects: await listOwn(u) })
})

// ── Studio admin ───────────────────────────────────────────────────────────────────────────────────────
route('GET', /^\/api\/admin\/settings$/, async ({ req }) => {
  await requireAdmin(req)
  return json({
    settings: await getSettings(),
    availability: await getAvailability(),
    env: { database: dbConfigured(), stripe: stripeMode(), stripeReady: stripeReady(), webhookSecret: !!process.env.STRIPE_WEBHOOK_SECRET, email: !!process.env.RESEND_API_KEY, emailFrom: process.env.EMAIL_FROM ?? null },
  })
})
route('PUT', /^\/api\/admin\/settings$/, async ({ req }) => {
  const admin = await requireAdmin(req)
  const body = await readJson(req, 200_000)
  return json({ settings: await saveSettings(cleanSettings(body.settings, await getSettings()), admin.email) })
})
route('PUT', /^\/api\/admin\/availability$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ availability: await saveAvailability(cleanAvailability((await readJson(req)).availability, await getAvailability())) })
})
route('GET', /^\/api\/admin\/projects$/, async ({ req }) => {
  await requireAdmin(req)
  await expireHolds()
  const rows = await sql()<{ ref: string; status: ProjectStatus; pricing_path: string; total_minor: string | null; currency: string | null; created_at: Date; customer: string; booking_status: string | null; local_date: string | null; local_time: string | null; payment_status: string | null; quote_status: string | null }[]>`
    select p.ref, p.status, p.pricing_path, p.total_minor, p.currency, p.created_at, coalesce(nullif(b.contact_name, ''), c.email) as customer,
      b.status as booking_status, to_char(b.local_date, 'YYYY-MM-DD') as local_date, b.local_time,
      (select status from ${T('payments')} x where x.project_id = p.id order by created_at desc limit 1) as payment_status,
      (select status from ${T('quotes')} q where q.project_id = p.id order by created_at desc limit 1) as quote_status
    from ${T('projects')} p join ${T('customers')} c on c.id = p.customer_id left join ${T('bookings')} b on b.project_id = p.id
    order by p.created_at desc limit 300`
  const emails = await sql()`select to_address, template, subject, related_ref, status, error, created_at from ${T('email_log')} order by id desc limit 40`
  return json({
    projects: rows.map((r) => ({ ref: r.ref, status: r.status, pricingPath: r.pricing_path, total: r.total_minor === null ? null : Number(r.total_minor), currency: r.currency, createdAt: r.created_at.toISOString(), customer: r.customer, bookingStatus: r.booking_status, date: r.local_date, time: r.local_time, paymentStatus: r.payment_status, quoteStatus: r.quote_status })),
    emails,
    statuses: PROJECT_STATUSES,
  })
})
route('GET', new RegExp(`^/api/admin/projects/${REF}$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json(await ownProject(admin, params[0], true))
})
route('POST', new RegExp(`^/api/admin/projects/${REF}/status$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  const body = await readJson(req)
  const status = str(body.status, 40) as ProjectStatus
  if (status === 'payment_successful') throw new HttpError(422, 'invalid', 'A payment is marked successful only by Stripe’s verified webhook.')
  await setProjectStatus(params[0], status, str(body.note, 300) || `Set by the studio (${admin.email}).`)
  return json(await ownProject(admin, params[0], true))
})
route('POST', new RegExp(`^/api/admin/projects/${REF}/quote$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  const x = await saveDraftQuote(params[0], await readJson(req), admin.email)
  return json(await ownProject(admin, x.project.ref, true))
})
route('POST', new RegExp(`^/api/admin/projects/${REF}/quote/send$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  const r = await sendQuote(params[0], req)
  return json({ link: r.link, email: r.email, ...(await ownProject(admin, params[0], true)) })
})
route('POST', new RegExp(`^/api/admin/projects/${REF}/quote/void$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  await voidQuote(params[0])
  return json(await ownProject(admin, params[0], true))
})
route('POST', new RegExp(`^/api/admin/bookings/${REF}$`), async ({ req, params }) => {
  const admin = await requireAdmin(req)
  const body = await readJson(req)
  const status = str(body.status, 20) as BookingStatus
  if (!['confirmed', 'declined', 'cancelled', 'completed'].includes(status)) throw new HttpError(422, 'invalid', 'Choose confirm, decline, cancel or completed.')
  await setBookingStatus(params[0], status, str(body.note, 300) || `Set by the studio (${admin.email}).`)
  return json(await ownProject(admin, params[0], true))
})

// ── E-commerce & Catalog (public + customer) ───────────────────────────────────────────────────────────
route('GET', /^\/api\/services$/, async ({ url }) => {
  return json({
    services: await listServices({
      category: url.searchParams.get('category') ?? undefined,
      type: url.searchParams.get('type') ?? undefined,
      search: url.searchParams.get('search') ?? undefined,
    }),
  })
})
route('GET', /^\/api\/services\/([a-z0-9-]+)$/, async ({ params }) => {
  return json({ service: await getServiceByIdOrSlug(params[0]) })
})
route('GET', /^\/api\/categories$/, async () => {
  return json({ categories: await listCategories(false) })
})
route('GET', /^\/api\/content$/, async () => {
  return json({ content: await listCmsContent(false) })
})
route('GET', /^\/api\/store-settings$/, async () => {
  return json({ settings: await getStoreSettings() })
})

route('GET', /^\/api\/cart$/, async ({ req }) => {
  const u = await requireUser(req)
  return json(await getCart(u))
})
route('POST', /^\/api\/cart\/items$/, async ({ req }) => {
  const u = await requireUser(req)
  return json(await addCartItem(u, await readJson(req)), 201)
})
route('DELETE', /^\/api\/cart\/items\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const u = await requireUser(req)
  return json(await removeCartItem(u, params[0]))
})
route('DELETE', /^\/api\/cart$/, async ({ req }) => {
  const u = await requireUser(req)
  return json(await clearCart(u))
})

route('GET', /^\/api\/orders$/, async ({ req }) => {
  const u = await requireUser(req)
  return json({ orders: await listCustomerOrders(u) })
})
route('POST', /^\/api\/orders$/, async ({ req }) => {
  const u = await requireUser(req)
  const body = await readJson(req)
  return json(await createOrderFromCart(u, str(body.notes, 1000)), 201)
})
route('GET', /^\/api\/orders\/(ORD-[A-Z0-9]{6})$/, async ({ req, params }) => {
  const u = await requireUser(req)
  return json(await getOrderByRef(u, params[0], false))
})

// ── Admin CMS ──────────────────────────────────────────────────────────────────────────────────────────
route('GET', /^\/api\/admin\/dashboard$/, async ({ req }) => {
  await requireAdmin(req)
  return json(await getAdminDashboard())
})

route('GET', /^\/api\/admin\/categories$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ categories: await listCategories(true) })
})
route('POST', /^\/api\/admin\/categories$/, async ({ req }) => {
  const admin = await requireAdmin(req)
  return json({ category: await createCategory(admin, await readJson(req), req) }, 201)
})
route('PUT', /^\/api\/admin\/categories\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ category: await updateCategory(admin, params[0], await readJson(req), req) })
})
route('DELETE', /^\/api\/admin\/categories\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json(await deleteCategory(admin, params[0], req))
})

route('GET', /^\/api\/admin\/services$/, async ({ req, url }) => {
  await requireAdmin(req)
  return json({
    services: await listServices({
      includeAll: true,
      category: url.searchParams.get('category') ?? undefined,
      type: url.searchParams.get('type') ?? undefined,
      search: url.searchParams.get('search') ?? undefined,
    }),
  })
})
route('POST', /^\/api\/admin\/services$/, async ({ req }) => {
  const admin = await requireAdmin(req)
  return json({ service: await createService(admin, await readJson(req), req) }, 201)
})
route('GET', /^\/api\/admin\/services\/([0-9a-z-]+)$/i, async ({ req, params }) => {
  await requireAdmin(req)
  return json({ service: await getServiceByIdOrSlug(params[0], true) })
})
route('PUT', /^\/api\/admin\/services\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ service: await updateService(admin, params[0], await readJson(req), req) })
})
route('DELETE', /^\/api\/admin\/services\/([0-9a-f-]+)$/i, async ({ req, url, params }) => {
  const admin = await requireAdmin(req)
  const hard = url.searchParams.get('hard') === 'true'
  return json(await archiveService(admin, params[0], hard, req))
})
route('POST', /^\/api\/admin\/services\/([0-9a-f-]+)\/images$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ image: await addServiceImage(admin, params[0], await readJson(req, 5_000_000), req) }, 201)
})
route('DELETE', /^\/api\/admin\/images\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json(await removeServiceImage(admin, params[0], req))
})
route('PUT', /^\/api\/admin\/services\/([0-9a-f-]+)\/price$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ price: await upsertServicePrice(admin, params[0], await readJson(req), req) })
})

route('GET', /^\/api\/admin\/orders$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ orders: await listAllOrders() })
})
route('GET', /^\/api\/admin\/orders\/(ORD-[A-Z0-9]{6})$/, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json(await getOrderByRef(admin, params[0], true))
})
route('POST', /^\/api\/admin\/orders\/(ORD-[A-Z0-9]{6})\/status$/, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  const body = await readJson(req)
  return json({ order: await updateOrderStatus(admin, params[0], str(body.status, 30), req) })
})

route('GET', /^\/api\/admin\/customers$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ customers: await listCustomers() })
})
route('GET', /^\/api\/admin\/customers\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  await requireAdmin(req)
  return json(await getCustomerDetails(params[0]))
})

route('GET', /^\/api\/admin\/payments$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ payments: await listPayments() })
})

route('GET', /^\/api\/admin\/content$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ content: await listCmsContent(true) })
})
route('PUT', /^\/api\/admin\/content\/([a-z0-9._-]+)$/, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ content: await upsertCmsContent(admin, params[0], await readJson(req), req) })
})

route('GET', /^\/api\/admin\/store-settings$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ settings: await getStoreSettings() })
})
route('PUT', /^\/api\/admin\/store-settings$/, async ({ req }) => {
  const admin = await requireAdmin(req)
  return json({ settings: await updateStoreSettings(admin, await readJson(req), req) })
})

// ── Enquiries & Homepage Section Media ─────────────────────────────────────────────────────────────────
route('POST', /^\/api\/enquiries$/, async ({ req }) => {
  return json({ enquiry: await createEnquiry(await readJson(req)) }, 201)
})
route('POST', /^\/api\/direct-bookings$/, async ({ req }) => {
  const b = await readJson(req)
  const name = str(b.name, 120)
  const email = str(b.email, 200).toLowerCase()
  const phone = str(b.phone, 30)
  const company = str(b.company, 160)
  const serviceName = str(b.serviceName, 160) || 'General Consultation'
  const meetingType = str(b.meetingType, 60) || 'Video Meet'
  const message = str(b.message, 2000)
  const date = str(b.date, 10)
  const time = str(b.time, 5)
  if (!name || !email || !phone || !date || !time) {
    throw new HttpError(422, 'invalid', 'Please fill in your name, email, phone, date and time.')
  }
  const existing = await sql()<{ id: string }[]>`
    select id from ${T('enquiries')}
    where source = 'direct_booking' and status <> 'archived'
      and service_interest like ${'%' + date + ' at ' + time + '%'}
    limit 1`
  if (existing.length > 0) {
    throw new HttpError(409, 'slot_taken', `The ${time} slot on ${date} is already booked. Please choose another time.`)
  }
  const ref = `WDE-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  // Insert free consultation enquiry into enquiries table (zero payment) and notify studio by email
  const enquiry = await createEnquiry({
    name,
    email,
    phone,
    company,
    serviceInterest: `${serviceName} · ${meetingType} (${date} at ${time})`,
    message: message || `Free ${meetingType.toLowerCase()} consultation booked for ${date} at ${time}.`,
    source: 'direct_booking',
  })
  return json({ booking: { ref: enquiry.ref ?? ref, serviceName, meetingType, date, time, status: 'requested', free: true } }, 201)
})
route('GET', /^\/api\/section-images$/, async () => {
  return json({ images: await listSectionImages(false) })
})
route('GET', /^\/api\/admin\/enquiries$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ enquiries: await listEnquiries() })
})
route('POST', /^\/api\/admin\/enquiries\/([0-9a-f-]+)\/status$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ enquiry: await updateEnquiryStatus(admin, params[0], await readJson(req), req) })
})
route('GET', /^\/api\/admin\/section-images$/, async ({ req }) => {
  await requireAdmin(req)
  return json({ images: await listSectionImages(true) })
})
route('POST', /^\/api\/admin\/section-images$/, async ({ req }) => {
  const admin = await requireAdmin(req)
  return json({ image: await createSectionImage(admin, await readJson(req, 5_000_000), req) }, 201)
})
route('PUT', /^\/api\/admin\/section-images\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json({ image: await updateSectionImage(admin, params[0], await readJson(req, 5_000_000), req) })
})
route('DELETE', /^\/api\/admin\/section-images\/([0-9a-f-]+)$/i, async ({ req, params }) => {
  const admin = await requireAdmin(req)
  return json(await deleteSectionImage(admin, params[0], req))
})

// Admin input cleaning: only known fields, integers for money (minor units), sane ranges.
const intOrNull = (v: unknown, max = 1e10) => (v === null || v === '' || v === undefined ? null : Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : null)
function cleanSettings(raw: unknown, prev: Settings): Settings {
  const r = (raw ?? {}) as Partial<Settings>
  const rates: Settings['rates'] = {}
  for (const [id, e] of Object.entries(r.rates ?? {})) if (/^[a-z0-9-]{2,60}$/.test(id) && intOrNull(e?.amount) !== null) rates[id] = { amount: intOrNull(e?.amount), approved: !!e?.approved }
  const code = typeof r.currency?.code === 'string' && /^[A-Z]{3}$/.test(r.currency.code) ? r.currency.code : null
  const percent = typeof r.tax?.percent === 'number' && r.tax.percent >= 0 && r.tax.percent <= 50 ? r.tax.percent : null
  const dmode = r.deposit?.mode === 'fixed' ? 'fixed' : 'percent'
  const dval = dmode === 'percent' ? (typeof r.deposit?.value === 'number' && r.deposit.value > 0 && r.deposit.value <= 100 ? r.deposit.value : null) : intOrNull(r.deposit?.value)
  return {
    ...prev,
    currency: { code, approved: !!r.currency?.approved && !!code },
    rates,
    tax: { enabled: !!r.tax?.enabled, label: typeof r.tax?.label === 'string' && r.tax.label.trim() ? r.tax.label.trim().slice(0, 20) : 'VAT', percent, inclusive: !!r.tax?.inclusive, approved: !!r.tax?.approved && percent !== null },
    deposit: { mode: dmode, value: dval, approved: !!r.deposit?.approved && dval !== null },
    paymentMode: r.paymentMode === 'deposit' ? 'deposit' : 'full',
    maxMonths: Number.isInteger(r.maxMonths) && r.maxMonths! >= 1 && r.maxMonths! <= 36 ? r.maxMonths! : prev.maxMonths,
    paymentsEnabled: !!r.paymentsEnabled,
  }
}
function cleanAvailability(raw: unknown, prev: Availability): Availability {
  const r = (raw ?? {}) as Partial<Availability>
  const tz = typeof r.timeZone === 'string' && Intl.supportedValuesOf('timeZone').includes(r.timeZone) ? r.timeZone : prev.timeZone
  const time = (t: unknown) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)
  const day = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d))
  return {
    ...prev,
    published: !!r.published,
    timeZone: tz,
    workingDays: Array.isArray(r.workingDays) ? [...new Set(r.workingDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : prev.workingDays,
    slots: Array.isArray(r.slots) ? [...new Set(r.slots.filter(time))].sort() : prev.slots,
    minNoticeDays: Number.isInteger(r.minNoticeDays) && r.minNoticeDays! >= 0 && r.minNoticeDays! <= 30 ? r.minNoticeDays! : prev.minNoticeDays,
    horizonDays: Number.isInteger(r.horizonDays) && r.horizonDays! >= 1 && r.horizonDays! <= 365 ? r.horizonDays! : prev.horizonDays,
    blackoutDates: Array.isArray(r.blackoutDates) ? [...new Set(r.blackoutDates.filter(day))].sort() : prev.blackoutDates,
    blockedSlots: Array.isArray(r.blockedSlots) ? r.blockedSlots.filter((s) => s && day(s.date) && time(s.time)).map((s) => ({ date: s.date, time: s.time })) : prev.blockedSlots,
    holdMinutes: Number.isInteger(r.holdMinutes) && r.holdMinutes! >= 30 && r.holdMinutes! <= 1440 ? r.holdMinutes! : prev.holdMinutes,
  }
}

// ── Entry ──────────────────────────────────────────────────────────────────────────────────────────────
export async function handle(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url)
    const match = routes.find(([m, re]) => m === req.method && re.test(url.pathname))
    if (!match) {
      const exists = routes.some(([, re]) => re.test(url.pathname))
      throw new HttpError(exists ? 405 : 404, exists ? 'method_not_allowed' : 'not_found', exists ? 'Method not allowed.' : 'Not found.')
    }
    // Webhooks come from Stripe (signed); everything else must come from the website itself.
    if (!url.pathname.startsWith('/api/payments/webhook/')) assertSameOrigin(req)
    const params = url.pathname.match(match[1])!.slice(1)
    // Demo mode: every database read and write of this request goes to the separate demo schema. Stripe's webhook
    // is never switched by a cookie (it routes demo test payments by their metadata instead).
    const demo = demoRequested(req) && !url.pathname.startsWith('/api/payments/webhook/') && !url.pathname.startsWith('/api/demo/start') && !url.pathname.startsWith('/api/demo/leave')
    return await (demo ? withDemo(() => match[2]({ req, url, params })) : match[2]({ req, url, params }))
  } catch (e) {
    if (e instanceof StorageNotConfigured) return errorResponse(new HttpError(503, 'storage_not_configured', 'Accounts and bookings are not available yet: the studio is completing the website’s setup.'))
    return errorResponse(e)
  }
}
