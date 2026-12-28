/**
 * Admin CMS backend: services/products, categories, images, pricing, CMS content,
 * store settings, dashboard overview, customers, payments, and admin activity logs.
 *
 * Every mutation requires an authenticated admin (requireAdmin) and records an entry
 * in admin_activity_logs. Money is stored in minor units (pence), nullable when unset.
 */
import { randomBytes } from 'node:crypto'
import { sql, T, transaction, isConflict } from './db.ts'
import { HttpError, clientIp, str, EMAIL } from './http.ts'
import { sendMail, studioInbox } from './email.ts'
import type { User } from './auth.ts'

const SLUG = /^[a-z0-9][a-z0-9-]{0,120}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SERVICE_TYPES = new Set(['discipline', 'offering', 'addon', 'package'])
const SERVICE_STATUSES = new Set(['draft', 'published', 'archived'])
const CONTENT_STATUSES = new Set(['draft', 'published'])

const assertUuid = (id: string, label = 'ID') => {
  if (!UUID.test(id)) throw new HttpError(400, 'invalid_id', `Invalid ${label}.`)
  return id
}

const optInt = (v: unknown, min = 0, max = 1e10): number | null => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new HttpError(422, 'invalid', `Expected an integer between ${min} and ${max}.`)
  }
  return v
}

export async function logAdminAction(
  admin: User,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown>,
  req?: Request,
) {
  await sql()`
    insert into ${T('admin_activity_logs')} (admin_id, admin_email, action, entity_type, entity_id, details, ip_address)
    values (${admin.id}, ${admin.email}, ${action}, ${entityType}, ${entityId}, ${sql().json(details as never)}, ${req ? clientIp(req) : null})
  `.catch((e) => console.error('admin_activity_logs', e))
}

// ── Dashboard ──────────────────────────────────────────────────────────────────────────────────────────
export async function getAdminDashboard() {
  const [svc] = await sql()<{ total: number; published: number; draft: number; archived: number }[]>`
    select
      count(*)::int as total,
      count(*) filter (where status = 'published')::int as published,
      count(*) filter (where status = 'draft')::int as draft,
      count(*) filter (where status = 'archived')::int as archived
    from ${T('services')} where deleted_at is null`
  const [cust] = await sql()<{ total: number }[]>`select count(*)::int as total from ${T('customers')} where role = 'customer'`
  const [ord] = await sql()<{ total: number; paid: number; pending: number; revenue_minor: string }[]>`
    select
      count(*)::int as total,
      count(*) filter (where payment_status = 'succeeded')::int as paid,
      count(*) filter (where status in ('pending', 'awaiting_payment'))::int as pending,
      coalesce(sum(total_minor) filter (where payment_status = 'succeeded'), 0)::text as revenue_minor
    from ${T('orders')}`
  const paymentSummary = await sql()<{ status: string; count: number; total_minor: string }[]>`
    select status, count(*)::int as count, coalesce(sum(amount_minor), 0)::text as total_minor
    from ${T('payments')} group by status order by status`
  const recentOrders = await sql()`
    select o.id, o.ref, o.status, o.payment_status, o.currency, o.total_minor, o.created_at,
           c.email as customer_email, c.name as customer_name
    from ${T('orders')} o join ${T('customers')} c on c.id = o.customer_id
    order by o.created_at desc limit 10`
  return {
    services: svc,
    customers: cust.total,
    orders: {
      total: ord.total,
      paid: ord.paid,
      pending: ord.pending,
      revenueMinor: Number(ord.revenue_minor),
    },
    payments: paymentSummary.map((p) => ({ status: p.status, count: p.count, totalMinor: Number(p.total_minor) })),
    recentOrders,
  }
}

// ── Categories ─────────────────────────────────────────────────────────────────────────────────────────
export async function listCategories(includeInactive = false) {
  return includeInactive
    ? sql()`select * from ${T('service_categories')} order by sort_order asc, name asc`
    : sql()`select * from ${T('service_categories')} where is_active = true order by sort_order asc, name asc`
}

export async function createCategory(admin: User, body: Record<string, unknown>, req: Request) {
  const slug = str(body.slug, 80).toLowerCase()
  const name = str(body.name, 160)
  if (!SLUG.test(slug)) throw new HttpError(422, 'invalid', 'Category slug must be lowercase letters, numbers, and hyphens.')
  if (!name) throw new HttpError(422, 'invalid', 'Category name is required.')
  const description = str(body.description, 1000)
  const parentServiceSlug = body.parentServiceSlug ? str(body.parentServiceSlug, 120) : null
  const sortOrder = optInt(body.sortOrder, 0, 100000) ?? 0
  const isActive = body.isActive === undefined ? true : Boolean(body.isActive)
  try {
    const [row] = await sql()`
      insert into ${T('service_categories')} (slug, name, description, parent_service_slug, sort_order, is_active)
      values (${slug}, ${name}, ${description}, ${parentServiceSlug}, ${sortOrder}, ${isActive})
      returning *`
    await logAdminAction(admin, 'create', 'category', String(row.id), { slug, name }, req)
    return row
  } catch (e) {
    if (isConflict(e)) throw new HttpError(409, 'duplicate_slug', 'A category with that slug already exists.')
    throw e
  }
}

export async function updateCategory(admin: User, id: string, body: Record<string, unknown>, req: Request) {
  assertUuid(id, 'category ID')
  const [prev] = await sql()`select * from ${T('service_categories')} where id = ${id}`
  if (!prev) throw new HttpError(404, 'not_found', 'Category not found.')
  const slug = body.slug !== undefined ? str(body.slug, 80).toLowerCase() : String(prev.slug)
  const name = body.name !== undefined ? str(body.name, 160) : String(prev.name)
  if (!SLUG.test(slug)) throw new HttpError(422, 'invalid', 'Invalid category slug.')
  if (!name) throw new HttpError(422, 'invalid', 'Category name is required.')
  const [row] = await sql()`
    update ${T('service_categories')} set
      slug = ${slug},
      name = ${name},
      description = ${body.description !== undefined ? str(body.description, 1000) : String(prev.description)},
      parent_service_slug = ${body.parentServiceSlug !== undefined ? (body.parentServiceSlug ? str(body.parentServiceSlug, 120) : null) : prev.parent_service_slug},
      sort_order = ${body.sortOrder !== undefined ? (optInt(body.sortOrder, 0, 100000) ?? 0) : Number(prev.sort_order)},
      is_active = ${body.isActive !== undefined ? Boolean(body.isActive) : Boolean(prev.is_active)},
      updated_at = now()
    where id = ${id} returning *`
  await logAdminAction(admin, 'update', 'category', id, { slug, name }, req)
  return row
}

export async function deleteCategory(admin: User, id: string, req: Request) {
  assertUuid(id, 'category ID')
  const [row] = await sql()`delete from ${T('service_categories')} where id = ${id} returning id, slug`
  if (!row) throw new HttpError(404, 'not_found', 'Category not found.')
  await logAdminAction(admin, 'delete', 'category', id, { slug: row.slug }, req)
  return { deleted: true, id }
}

// ── Services / Products ────────────────────────────────────────────────────────────────────────────────
export async function listServices(opts: { includeAll?: boolean; category?: string; type?: string; search?: string } = {}) {
  const rows = await sql()`
    select s.*,
      c.name as category_name, c.slug as category_slug,
      coalesce(
        (select json_agg(img order by img.is_primary desc, img.sort_order asc, img.created_at asc)
         from ${T('service_images')} img where img.service_id = s.id), '[]'::json
      ) as images,
      coalesce(
        (select json_agg(v order by v.sort_order asc, v.name asc)
         from ${T('service_variants')} v where v.service_id = s.id), '[]'::json
      ) as variants,
      coalesce(
        (select json_agg(pr order by pr.field_id asc)
         from ${T('service_catalog_prices')} pr where pr.service_id = s.id), '[]'::json
      ) as prices
    from ${T('services')} s
    left join ${T('service_categories')} c on c.id = s.category_id
    where s.deleted_at is null
      ${opts.includeAll ? sql()`` : sql()`and s.status = 'published' and s.is_visible = true`}
      ${opts.type && SERVICE_TYPES.has(opts.type) ? sql()`and s.service_type = ${opts.type}` : sql()``}
      ${opts.category ? sql()`and c.slug = ${opts.category}` : sql()``}
      ${opts.search ? sql()`and (s.name ilike ${'%' + opts.search + '%'} or s.description ilike ${'%' + opts.search + '%'})` : sql()``}
    order by s.sort_order asc, s.name asc`
  return rows
}

export async function getServiceByIdOrSlug(idOrSlug: string, includeAll = false) {
  const byId = UUID.test(idOrSlug)
  const [row] = await sql()`
    select s.*,
      c.name as category_name, c.slug as category_slug,
      coalesce(
        (select json_agg(img order by img.is_primary desc, img.sort_order asc, img.created_at asc)
         from ${T('service_images')} img where img.service_id = s.id), '[]'::json
      ) as images,
      coalesce(
        (select json_agg(v order by v.sort_order asc, v.name asc)
         from ${T('service_variants')} v where v.service_id = s.id), '[]'::json
      ) as variants,
      coalesce(
        (select json_agg(pr order by pr.field_id asc)
         from ${T('service_catalog_prices')} pr where pr.service_id = s.id), '[]'::json
      ) as prices
    from ${T('services')} s
    left join ${T('service_categories')} c on c.id = s.category_id
    where s.deleted_at is null
      and ${byId ? sql()`s.id = ${idOrSlug}` : sql()`s.slug = ${idOrSlug}`}
      ${includeAll ? sql()`` : sql()`and s.status = 'published' and s.is_visible = true`}`
  if (!row) throw new HttpError(404, 'not_found', 'Service not found.')
  return row
}

export async function createService(admin: User, body: Record<string, unknown>, req: Request) {
  const slug = str(body.slug, 120).toLowerCase()
  const name = str(body.name, 200)
  if (!SLUG.test(slug)) throw new HttpError(422, 'invalid', 'Service slug must be lowercase letters, numbers, and hyphens.')
  if (!name) throw new HttpError(422, 'invalid', 'Service name is required.')
  const serviceType = str(body.serviceType || 'offering', 20)
  if (!SERVICE_TYPES.has(serviceType)) throw new HttpError(422, 'invalid', 'Invalid service type.')
  const status = str(body.status || 'draft', 20)
  if (!SERVICE_STATUSES.has(status)) throw new HttpError(422, 'invalid', 'Invalid service status.')
  const categoryId = body.categoryId ? assertUuid(String(body.categoryId), 'category ID') : null
  const parentId = body.parentId ? assertUuid(String(body.parentId), 'parent ID') : null
  try {
    const [row] = await sql()`
      insert into ${T('services')} (
        slug, code, number, name, short_name, strapline, description,
        category_id, service_type, parent_id, unit, control, max_qty,
        features, deliverables, specifications, sort_order, status,
        is_visible, is_available, seo_title, seo_description, seo_slug
      ) values (
        ${slug},
        ${body.code ? str(body.code, 80) : null},
        ${body.number ? str(body.number, 10) : null},
        ${name},
        ${body.shortName ? str(body.shortName, 80) : null},
        ${body.strapline ? str(body.strapline, 400) : null},
        ${str(body.description, 8000)},
        ${categoryId},
        ${serviceType},
        ${parentId},
        ${str(body.unit || 'per project', 60)},
        ${str(body.control || 'once', 30)},
        ${optInt(body.maxQty, 1, 999) ?? 1},
        ${sql().json((Array.isArray(body.features) ? body.features : []) as never)},
        ${sql().json((Array.isArray(body.deliverables) ? body.deliverables : []) as never)},
        ${sql().json((body.specifications && typeof body.specifications === 'object' ? body.specifications : {}) as never)},
        ${optInt(body.sortOrder, 0, 100000) ?? 0},
        ${status},
        ${body.isVisible === undefined ? true : Boolean(body.isVisible)},
        ${body.isAvailable === undefined ? true : Boolean(body.isAvailable)},
        ${body.seoTitle ? str(body.seoTitle, 160) : null},
        ${body.seoDescription ? str(body.seoDescription, 320) : null},
        ${body.seoSlug ? str(body.seoSlug, 120).toLowerCase() : slug}
      ) returning *`
    await logAdminAction(admin, 'create', 'service', String(row.id), { slug, name }, req)
    return row
  } catch (e) {
    if (isConflict(e)) throw new HttpError(409, 'duplicate_slug', 'A service with that slug already exists.')
    throw e
  }
}

export async function updateService(admin: User, id: string, body: Record<string, unknown>, req: Request) {
  assertUuid(id, 'service ID')
  const [prev] = await sql()`select * from ${T('services')} where id = ${id} and deleted_at is null`
  if (!prev) throw new HttpError(404, 'not_found', 'Service not found.')
  const slug = body.slug !== undefined ? str(body.slug, 120).toLowerCase() : String(prev.slug)
  const name = body.name !== undefined ? str(body.name, 200) : String(prev.name)
  if (!SLUG.test(slug)) throw new HttpError(422, 'invalid', 'Invalid service slug.')
  if (!name) throw new HttpError(422, 'invalid', 'Service name is required.')
  const status = body.status !== undefined ? str(body.status, 20) : String(prev.status)
  if (!SERVICE_STATUSES.has(status)) throw new HttpError(422, 'invalid', 'Invalid service status.')
  const categoryId = body.categoryId !== undefined ? (body.categoryId ? assertUuid(String(body.categoryId), 'category ID') : null) : prev.category_id
  const [row] = await sql()`
    update ${T('services')} set
      slug = ${slug},
      name = ${name},
      short_name = ${body.shortName !== undefined ? (body.shortName ? str(body.shortName, 80) : null) : prev.short_name},
      strapline = ${body.strapline !== undefined ? (body.strapline ? str(body.strapline, 400) : null) : prev.strapline},
      description = ${body.description !== undefined ? str(body.description, 8000) : String(prev.description)},
      category_id = ${categoryId},
      unit = ${body.unit !== undefined ? str(body.unit, 60) : String(prev.unit)},
      features = ${body.features !== undefined ? sql().json((Array.isArray(body.features) ? body.features : []) as never) : sql().json(prev.features as never)},
      deliverables = ${body.deliverables !== undefined ? sql().json((Array.isArray(body.deliverables) ? body.deliverables : []) as never) : sql().json(prev.deliverables as never)},
      specifications = ${body.specifications !== undefined ? sql().json((body.specifications && typeof body.specifications === 'object' ? body.specifications : {}) as never) : sql().json(prev.specifications as never)},
      sort_order = ${body.sortOrder !== undefined ? (optInt(body.sortOrder, 0, 100000) ?? 0) : Number(prev.sort_order)},
      status = ${status},
      is_visible = ${body.isVisible !== undefined ? Boolean(body.isVisible) : Boolean(prev.is_visible)},
      is_available = ${body.isAvailable !== undefined ? Boolean(body.isAvailable) : Boolean(prev.is_available)},
      seo_title = ${body.seoTitle !== undefined ? (body.seoTitle ? str(body.seoTitle, 160) : null) : prev.seo_title},
      seo_description = ${body.seoDescription !== undefined ? (body.seoDescription ? str(body.seoDescription, 320) : null) : prev.seo_description},
      seo_slug = ${body.seoSlug !== undefined ? (body.seoSlug ? str(body.seoSlug, 120).toLowerCase() : null) : prev.seo_slug},
      updated_at = now()
    where id = ${id} returning *`
  await logAdminAction(admin, 'update', 'service', id, { slug, name, status }, req)
  return row
}

export async function archiveService(admin: User, id: string, hardDelete = false, req?: Request) {
  assertUuid(id, 'service ID')
  const [row] = hardDelete
    ? await sql()`update ${T('services')} set deleted_at = now(), status = 'archived', is_visible = false, is_available = false, updated_at = now() where id = ${id} and deleted_at is null returning id, slug`
    : await sql()`update ${T('services')} set status = 'archived', is_visible = false, updated_at = now() where id = ${id} and deleted_at is null returning id, slug`
  if (!row) throw new HttpError(404, 'not_found', 'Service not found.')
  await logAdminAction(admin, hardDelete ? 'soft_delete' : 'archive', 'service', id, { slug: row.slug }, req)
  return { archived: true, softDeleted: hardDelete, id }
}

// ── Service Images ─────────────────────────────────────────────────────────────────────────────────────
export async function addServiceImage(admin: User, serviceId: string, body: Record<string, unknown>, req: Request) {
  assertUuid(serviceId, 'service ID')
  const url = str(body.url, 4_000_000)
  if (!url || !/^(https?:\/\/|\/|data:image\/(jpeg|png|webp|avif|gif|svg\+xml);base64,)/.test(url)) {
    throw new HttpError(422, 'invalid', 'Image must be a valid https://, /, or uploaded base64 image.')
  }
  const altText = str(body.altText, 300)
  const isPrimary = Boolean(body.isPrimary)
  const sortOrder = optInt(body.sortOrder, 0, 10000) ?? 0
  const mimeType = body.mimeType ? str(body.mimeType, 80) : null
  if (mimeType && !/^image\/(jpeg|png|webp|avif|gif|svg\+xml)$/.test(mimeType)) {
    throw new HttpError(422, 'invalid_mime', 'Only jpeg, png, webp, avif, gif, or svg images are allowed.')
  }
  const sizeBytes = optInt(body.sizeBytes, 0, 20 * 1024 * 1024)
  return transaction(async (tx) => {
    const q = (t: string) => tx(`${(sql() as unknown as { options?: { schema?: string } }).options?.schema ?? ''}` ? t : t)
    void q
    if (isPrimary) await tx`update ${T('service_images')} set is_primary = false where service_id = ${serviceId}`
    const [row] = await tx`
      insert into ${T('service_images')} (service_id, url, alt_text, is_primary, sort_order, mime_type, size_bytes)
      values (${serviceId}, ${url}, ${altText}, ${isPrimary}, ${sortOrder}, ${mimeType}, ${sizeBytes})
      returning *`
    await logAdminAction(admin, 'add_image', 'service_image', String(row.id), { serviceId, url }, req)
    return row
  })
}

export async function removeServiceImage(admin: User, imageId: string, req: Request) {
  assertUuid(imageId, 'image ID')
  const [row] = await sql()`delete from ${T('service_images')} where id = ${imageId} returning id, service_id, url`
  if (!row) throw new HttpError(404, 'not_found', 'Image not found.')
  await logAdminAction(admin, 'delete_image', 'service_image', imageId, { serviceId: row.service_id }, req)
  return { deleted: true, id: imageId }
}

// ── Service Pricing (NULL supported; syncs approved rates to service_prices for existing pricing API) ──
export async function upsertServicePrice(admin: User, serviceId: string, body: Record<string, unknown>, req: Request) {
  assertUuid(serviceId, 'service ID')
  const [svc] = await sql()`select id, code from ${T('services')} where id = ${serviceId} and deleted_at is null`
  if (!svc) throw new HttpError(404, 'not_found', 'Service not found.')
  const variantId = body.variantId ? assertUuid(String(body.variantId), 'variant ID') : null
  const fieldId = str(body.fieldId || svc.code || '', 80).toLowerCase()
  if (!/^[a-z0-9-]{2,80}$/.test(fieldId)) throw new HttpError(422, 'invalid', 'Valid fieldId is required.')
  const currency = str(body.currency || 'GBP', 3).toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(422, 'invalid', 'Currency must be a 3-letter ISO code.')
  const amountMinor = optInt(body.amountMinor, 0, 1e10)
  const saleAmountMinor = optInt(body.saleAmountMinor, 0, 1e10)
  if (saleAmountMinor !== null && amountMinor !== null && saleAmountMinor > amountMinor) {
    throw new HttpError(422, 'invalid', 'Sale price cannot exceed the regular price.')
  }
  const approved = Boolean(body.approved) && amountMinor !== null
  const discountLabel = body.discountLabel ? str(body.discountLabel, 80) : null

  return transaction(async (tx) => {
    const [row] = await tx`
      insert into ${T('service_catalog_prices')} (
        service_id, variant_id, field_id, currency, amount_minor, sale_amount_minor, discount_label, approved, updated_by, updated_at
      ) values (
        ${serviceId}, ${variantId}, ${fieldId}, ${currency}, ${amountMinor}, ${saleAmountMinor}, ${discountLabel}, ${approved}, ${admin.email}, now()
      )
      on conflict (field_id) do update set
        currency = excluded.currency,
        amount_minor = excluded.amount_minor,
        sale_amount_minor = excluded.sale_amount_minor,
        discount_label = excluded.discount_label,
        approved = excluded.approved,
        updated_by = excluded.updated_by,
        updated_at = now()
      returning *`
    // Keep existing booking/quote service_prices table in sync when fieldId matches its constraint
    if (/^[a-z0-9-]{2,60}$/.test(fieldId)) {
      const effectiveMinor = saleAmountMinor ?? amountMinor
      await tx`
        insert into ${T('service_prices')} (field_id, amount_minor, approved, updated_at, updated_by)
        values (${fieldId}, ${effectiveMinor}, ${approved}, now(), ${admin.email})
        on conflict (field_id) do update set
          amount_minor = excluded.amount_minor,
          approved = excluded.approved,
          updated_at = now(),
          updated_by = excluded.updated_by`
    }
    await logAdminAction(admin, 'update_price', 'service_price', String(row.id), { fieldId, amountMinor, saleAmountMinor, approved }, req)
    return row
  })
}

// ── Customers & Payments (Admin read) ──────────────────────────────────────────────────────────────────
export async function listCustomers() {
  return sql()`
    select c.id, c.email, c.name, c.phone, c.company, c.role, c.created_at,
      (select count(*)::int from ${T('orders')} o where o.customer_id = c.id) as order_count,
      (select coalesce(sum(total_minor), 0)::bigint from ${T('orders')} o where o.customer_id = c.id and o.payment_status = 'succeeded') as total_spent_minor
    from ${T('customers')} c
    order by c.created_at desc limit 500`
}

export async function getCustomerDetails(id: string) {
  assertUuid(id, 'customer ID')
  const [customer] = await sql()`select id, email, name, phone, company, role, created_at from ${T('customers')} where id = ${id}`
  if (!customer) throw new HttpError(404, 'not_found', 'Customer not found.')
  const orders = await sql()`select * from ${T('orders')} where customer_id = ${id} order by created_at desc`
  const projects = await sql()`select id, ref, status, pricing_path, currency, total_minor, created_at from ${T('projects')} where customer_id = ${id} order by created_at desc`
  return { customer, orders, projects }
}

export async function listPayments() {
  return sql()`
    select p.id, p.project_id, p.order_id, p.booking_ref, p.purpose, p.amount_minor, p.currency,
           p.status, p.provider, p.livemode, p.stripe_checkout_session_id, p.stripe_payment_intent_id,
           p.receipt_url, p.failure_message, p.created_at, p.paid_at
    from ${T('payments')} p
    order by p.created_at desc limit 300`
    .catch(async () => sql()`
      select id, project_id, booking_ref, purpose, amount_minor, currency,
             status, provider, livemode, stripe_checkout_session_id, stripe_payment_intent_id,
             receipt_url, failure_message, created_at, paid_at
      from ${T('payments')}
      order by created_at desc limit 300`)
}

// ── CMS Content ────────────────────────────────────────────────────────────────────────────────────────
export async function listCmsContent(includeDrafts = false) {
  return includeDrafts
    ? sql()`select * from ${T('cms_content')} order by section asc, key asc`
    : sql()`select * from ${T('cms_content')} where status = 'published' order by section asc, key asc`
}

export async function upsertCmsContent(admin: User, key: string, body: Record<string, unknown>, req: Request) {
  const cleanKey = key.trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9._-]{0,120}$/.test(cleanKey)) throw new HttpError(422, 'invalid', 'Invalid content key.')
  const status = str(body.status || 'published', 20)
  if (!CONTENT_STATUSES.has(status)) throw new HttpError(422, 'invalid', 'Invalid content status.')
  const [row] = await sql()`
    insert into ${T('cms_content')} (key, section, title, body, metadata, status, updated_by, updated_at)
    values (
      ${cleanKey}, ${str(body.section || 'general', 80)}, ${str(body.title, 300)},
      ${str(body.body, 20000)}, ${sql().json((body.metadata && typeof body.metadata === 'object' ? body.metadata : {}) as never)},
      ${status}, ${admin.email}, now()
    )
    on conflict (key) do update set
      section = excluded.section,
      title = excluded.title,
      body = excluded.body,
      metadata = excluded.metadata,
      status = excluded.status,
      updated_by = excluded.updated_by,
      updated_at = now()
    returning *`
  await logAdminAction(admin, 'upsert', 'cms_content', cleanKey, { status }, req)
  return row
}

// ── Store Settings ─────────────────────────────────────────────────────────────────────────────────────
export async function getStoreSettings() {
  const [row] = await sql()`select * from ${T('store_settings')} where id = true`
  return row ?? null
}

export async function updateStoreSettings(admin: User, body: Record<string, unknown>, req: Request) {
  const prev = (await getStoreSettings()) as Record<string, unknown> | null
  const currency = body.currency !== undefined ? str(body.currency, 3).toUpperCase() : String(prev?.currency ?? 'GBP')
  if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(422, 'invalid', 'Currency must be a 3-letter ISO code.')
  const taxPercent = body.taxPercent === null || body.taxPercent === '' ? null : Number(body.taxPercent ?? prev?.tax_percent ?? 0)
  if (taxPercent !== null && (Number.isNaN(taxPercent) || taxPercent < 0 || taxPercent > 50)) {
    throw new HttpError(422, 'invalid', 'Tax percent must be between 0 and 50.')
  }
  const [row] = await sql()`
    insert into ${T('store_settings')} (
      id, store_name, currency, tax_enabled, tax_label, tax_percent, tax_inclusive,
      support_email, support_phone, checkout_enabled, updated_by, updated_at
    ) values (
      true,
      ${str(body.storeName ?? prev?.store_name ?? 'Studio We Do Effects', 160)},
      ${currency},
      ${body.taxEnabled !== undefined ? Boolean(body.taxEnabled) : Boolean(prev?.tax_enabled)},
      ${str(body.taxLabel ?? prev?.tax_label ?? 'VAT', 20)},
      ${taxPercent},
      ${body.taxInclusive !== undefined ? Boolean(body.taxInclusive) : Boolean(prev?.tax_inclusive)},
      ${str(body.supportEmail ?? prev?.support_email ?? 'hi@wedoeffects.co.uk', 200)},
      ${str(body.supportPhone ?? prev?.support_phone ?? '', 40)},
      ${body.checkoutEnabled !== undefined ? Boolean(body.checkoutEnabled) : Boolean(prev?.checkout_enabled)},
      ${admin.email},
      now()
    )
    on conflict (id) do update set
      store_name = excluded.store_name,
      currency = excluded.currency,
      tax_enabled = excluded.tax_enabled,
      tax_label = excluded.tax_label,
      tax_percent = excluded.tax_percent,
      tax_inclusive = excluded.tax_inclusive,
      support_email = excluded.support_email,
      support_phone = excluded.support_phone,
      checkout_enabled = excluded.checkout_enabled,
      updated_by = excluded.updated_by,
      updated_at = now()
    returning *`
  await logAdminAction(admin, 'update', 'store_settings', 'singleton', { currency, checkoutEnabled: row.checkout_enabled }, req)
  return row
}

// ── Enquiries (public submit + email notification + Admin CMS management) ──────────────────────────────
const ENQUIRY_STATUSES = new Set(['new', 'in_review', 'replied', 'archived'])
const makeEnquiryRef = () => `ENQ-${randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`

export async function createEnquiry(body: Record<string, unknown>) {
  const name = str(body.name, 160)
  const email = str(body.email, 200).toLowerCase()
  const phone = str(body.phone, 40)
  const company = str(body.company, 160)
  const serviceInterest = str(body.serviceInterest, 200)
  const message = str(body.message, 5000)
  if (!name) throw new HttpError(422, 'invalid', 'Name is required.')
  if (!EMAIL.test(email)) throw new HttpError(422, 'invalid', 'Valid email address is required.')
  if (!message) throw new HttpError(422, 'invalid', 'Message is required.')
  const ref = makeEnquiryRef()
  const [row] = await sql()`
    insert into ${T('enquiries')} (ref, name, email, phone, company, service_interest, message, status, source)
    values (${ref}, ${name}, ${email}, ${phone}, ${company}, ${serviceInterest}, ${message}, 'new', ${str(body.source || 'website', 40)})
    returning *`
  // Non-blocking email alert to studio inbox (uses existing Resend integration & email_log)
  void sendMail({
    to: studioInbox(),
    subject: `New Enquiry ${ref}: ${serviceInterest || name}`,
    template: 'enquiry_received',
    ref,
    heading: `New website enquiry (${ref})`,
    paragraphs: [message],
    rows: [
      ['Name', name],
      ['Email', email],
      ['Phone', phone || '—'],
      ['Company', company || '—'],
      ['Service', serviceInterest || 'General'],
    ],
  })
  return row
}

export async function listEnquiries() {
  return sql()`select * from ${T('enquiries')} order by created_at desc limit 300`
}

export async function updateEnquiryStatus(admin: User, id: string, body: Record<string, unknown>, req: Request) {
  assertUuid(id, 'enquiry ID')
  const status = str(body.status, 20)
  if (!ENQUIRY_STATUSES.has(status)) throw new HttpError(422, 'invalid', 'Invalid enquiry status.')
  const notes = body.adminNotes !== undefined ? str(body.adminNotes, 2000) : undefined
  const [row] = notes !== undefined
    ? await sql()`update ${T('enquiries')} set status = ${status}, admin_notes = ${notes}, updated_at = now() where id = ${id} returning *`
    : await sql()`update ${T('enquiries')} set status = ${status}, updated_at = now() where id = ${id} returning *`
  if (!row) throw new HttpError(404, 'not_found', 'Enquiry not found.')
  await logAdminAction(admin, 'update_status', 'enquiry', id, { status }, req)
  return row
}

// ── Homepage Section Images (upload / update / delete per section) ─────────────────────────────────────
export async function listSectionImages(includeInactive = false) {
  return includeInactive
    ? sql()`select * from ${T('site_section_images')} order by sort_order asc, section_key asc`
    : sql()`select * from ${T('site_section_images')} where is_active = true order by sort_order asc, section_key asc`
}

export async function createSectionImage(admin: User, body: Record<string, unknown>, req: Request) {
  const sectionKey = str(body.sectionKey, 80).toLowerCase()
  const sectionLabel = str(body.sectionLabel, 160)
  const imageUrl = str(body.imageUrl, 4_000_000)
  if (!/^[a-z0-9][a-z0-9_-]{0,80}$/.test(sectionKey)) throw new HttpError(422, 'invalid', 'Invalid section key.')
  if (!sectionLabel) throw new HttpError(422, 'invalid', 'Section label is required.')
  if (!imageUrl || !/^(https?:\/\/|\/|data:image\/(jpeg|png|webp|avif|gif|svg\+xml);base64,)/.test(imageUrl)) {
    throw new HttpError(422, 'invalid', 'Image must be a valid URL or uploaded image.')
  }
  const [row] = await sql()`
    insert into ${T('site_section_images')} (section_key, section_label, title, image_url, alt_text, sort_order, is_active, updated_by)
    values (
      ${sectionKey}, ${sectionLabel}, ${str(body.title, 200)}, ${imageUrl},
      ${str(body.altText, 300)}, ${optInt(body.sortOrder, 0, 10000) ?? 0},
      ${body.isActive === undefined ? true : Boolean(body.isActive)}, ${admin.email}
    ) returning *`
  await logAdminAction(admin, 'create', 'section_image', String(row.id), { sectionKey, sectionLabel }, req)
  return row
}

export async function updateSectionImage(admin: User, id: string, body: Record<string, unknown>, req: Request) {
  assertUuid(id, 'section image ID')
  const [prev] = await sql()`select * from ${T('site_section_images')} where id = ${id}`
  if (!prev) throw new HttpError(404, 'not_found', 'Section image not found.')
  const imageUrl = body.imageUrl !== undefined ? str(body.imageUrl, 4_000_000) : String(prev.image_url)
  if (!imageUrl || !/^(https?:\/\/|\/|data:image\/(jpeg|png|webp|avif|gif|svg\+xml);base64,)/.test(imageUrl)) {
    throw new HttpError(422, 'invalid', 'Image must be a valid URL or uploaded image.')
  }
  const [row] = await sql()`
    update ${T('site_section_images')} set
      section_label = ${body.sectionLabel !== undefined ? str(body.sectionLabel, 160) : String(prev.section_label)},
      title = ${body.title !== undefined ? str(body.title, 200) : String(prev.title)},
      image_url = ${imageUrl},
      alt_text = ${body.altText !== undefined ? str(body.altText, 300) : String(prev.alt_text)},
      is_active = ${body.isActive !== undefined ? Boolean(body.isActive) : Boolean(prev.is_active)},
      updated_by = ${admin.email},
      updated_at = now()
    where id = ${id} returning *`
  await logAdminAction(admin, 'update', 'section_image', id, { sectionKey: row.section_key }, req)
  return row
}

export async function deleteSectionImage(admin: User, id: string, req: Request) {
  assertUuid(id, 'section image ID')
  const [row] = await sql()`delete from ${T('site_section_images')} where id = ${id} returning id, section_key`
  if (!row) throw new HttpError(404, 'not_found', 'Section image not found.')
  await logAdminAction(admin, 'delete', 'section_image', id, { sectionKey: row.section_key }, req)
  return { deleted: true, id }
}
