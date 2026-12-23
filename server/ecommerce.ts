/**
 * Standard e-commerce backend: shopping carts, orders, and unpriced-service checkout protection.
 * Runs alongside the existing booking/quote/project system without altering it.
 */
import { randomBytes } from 'node:crypto'
import { sql, T, transaction } from './db.ts'
import { HttpError, str } from './http.ts'
import type { User } from './auth.ts'
import { logAdminAction } from './cms.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ORDER_STATUSES = new Set(['pending', 'awaiting_payment', 'paid', 'in_progress', 'completed', 'cancelled', 'refunded'])
const makeOrderRef = () => `ORD-${randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`

const assertUuid = (id: string, label = 'ID') => {
  if (!UUID.test(id)) throw new HttpError(400, 'invalid_id', `Invalid ${label}.`)
  return id
}

// ── Cart ───────────────────────────────────────────────────────────────────────────────────────────────
async function getOrCreateCart(user: User) {
  const [existing] = await sql()`select * from ${T('carts')} where customer_id = ${user.id}`
  if (existing) return existing
  const [created] = await sql()`insert into ${T('carts')} (customer_id) values (${user.id}) returning *`
  return created
}

export async function getCart(user: User) {
  const cart = await getOrCreateCart(user)
  const items = await sql()`
    select ci.id, ci.quantity, ci.months, ci.metadata, ci.service_id, ci.variant_id,
           s.slug as service_slug, s.name as service_name, s.service_type, s.unit, s.status, s.is_available,
           v.name as variant_name, v.scope_id,
           coalesce(
             (select pr.sale_amount_minor from ${T('service_catalog_prices')} pr
              where pr.service_id = ci.service_id and pr.variant_id is not distinct from ci.variant_id and pr.approved = true limit 1),
             (select pr.amount_minor from ${T('service_catalog_prices')} pr
              where pr.service_id = ci.service_id and pr.variant_id is not distinct from ci.variant_id and pr.approved = true limit 1)
           ) as unit_amount_minor
    from ${T('cart_items')} ci
    join ${T('services')} s on s.id = ci.service_id
    left join ${T('service_variants')} v on v.id = ci.variant_id
    where ci.cart_id = ${cart.id} and s.deleted_at is null
    order by ci.created_at asc`
  return { cart, items }
}

export async function addCartItem(user: User, body: Record<string, unknown>) {
  const serviceId = assertUuid(str(body.serviceId, 60), 'service ID')
  const variantId = body.variantId ? assertUuid(str(body.variantId, 60), 'variant ID') : null
  const quantity = Number.isInteger(body.quantity) ? Math.max(1, Math.min(999, body.quantity as number)) : 1
  const months = Number.isInteger(body.months) ? Math.max(1, Math.min(36, body.months as number)) : 1

  const [svc] = await sql()`select id, status, is_available from ${T('services')} where id = ${serviceId} and deleted_at is null`
  if (!svc || svc.status !== 'published' || !svc.is_available) {
    throw new HttpError(404, 'service_unavailable', 'This service is not currently available.')
  }
  const cart = await getOrCreateCart(user)
  await sql()`
    insert into ${T('cart_items')} (cart_id, service_id, variant_id, quantity, months)
    values (${cart.id}, ${serviceId}, ${variantId}, ${quantity}, ${months})
    on conflict (cart_id, service_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid))
    do update set quantity = excluded.quantity, months = excluded.months, updated_at = now()`
  return getCart(user)
}

export async function removeCartItem(user: User, itemId: string) {
  assertUuid(itemId, 'cart item ID')
  const cart = await getOrCreateCart(user)
  await sql()`delete from ${T('cart_items')} where id = ${itemId} and cart_id = ${cart.id}`
  return getCart(user)
}

export async function clearCart(user: User) {
  const cart = await getOrCreateCart(user)
  await sql()`delete from ${T('cart_items')} where cart_id = ${cart.id}`
  return getCart(user)
}

// ── Orders (strictly blocks checkout for any unpriced service) ─────────────────────────────────────────
export async function createOrderFromCart(user: User, notes = '') {
  const { cart, items } = await getCart(user)
  if (!items.length) throw new HttpError(422, 'empty_cart', 'Your cart is empty.')

  // Enforce pricing integrity: never trust frontend prices, block checkout if any item lacks an approved price.
  const unpriced = items.filter((it) => it.unit_amount_minor === null || it.unit_amount_minor === undefined)
  if (unpriced.length) {
    throw new HttpError(
      422,
      'unpriced_service',
      `Checkout cannot proceed because the following service(s) do not have a finalized price yet: ${unpriced.map((u) => u.service_name).join(', ')}.`,
    )
  }

  const [store] = await sql()`select * from ${T('store_settings')} where id = true`
  const currency = String(store?.currency ?? 'GBP')
  let subtotalMinor = 0
  for (const it of items) {
    subtotalMinor += Number(it.unit_amount_minor) * Number(it.quantity) * Number(it.months)
  }
  const taxEnabled = Boolean(store?.tax_enabled) && store?.tax_percent !== null && store?.tax_percent !== undefined
  const taxPercent = taxEnabled ? Number(store.tax_percent) : null
  const taxLabel = taxEnabled ? String(store.tax_label ?? 'VAT') : null
  const taxInclusive = Boolean(store?.tax_inclusive)
  const taxMinor = taxEnabled && taxPercent !== null
    ? (taxInclusive ? 0 : Math.round((subtotalMinor * taxPercent) / 100))
    : 0
  const totalMinor = subtotalMinor + taxMinor
  const ref = makeOrderRef()

  return transaction(async (tx) => {
    const [order] = await tx`
      insert into ${T('orders')} (
        ref, customer_id, status, payment_status, currency,
        subtotal_minor, tax_label, tax_percent, tax_minor, discount_minor, total_minor, notes
      ) values (
        ${ref}, ${user.id}, 'awaiting_payment', 'unpaid', ${currency},
        ${subtotalMinor}, ${taxLabel}, ${taxPercent}, ${taxMinor}, 0, ${totalMinor}, ${str(notes, 1000)}
      ) returning *`

    for (const it of items) {
      const unitMinor = Number(it.unit_amount_minor)
      const lineMinor = unitMinor * Number(it.quantity) * Number(it.months)
      await tx`
        insert into ${T('order_items')} (
          order_id, service_id, variant_id, service_slug, service_name, variant_name,
          quantity, months, unit_amount_minor, line_amount_minor
        ) values (
          ${order.id}, ${it.service_id}, ${it.variant_id}, ${it.service_slug}, ${it.service_name}, ${it.variant_name ?? null},
          ${it.quantity}, ${it.months}, ${unitMinor}, ${lineMinor}
        )`
    }
    await tx`delete from ${T('cart_items')} where cart_id = ${cart.id}`
    const orderItems = await tx`select * from ${T('order_items')} where order_id = ${order.id} order by created_at asc`
    return { order, items: orderItems }
  })
}

export async function listCustomerOrders(user: User) {
  return sql()`
    select o.*,
      coalesce((select json_agg(oi order by oi.created_at asc) from ${T('order_items')} oi where oi.order_id = o.id), '[]'::json) as items
    from ${T('orders')} o
    where o.customer_id = ${user.id}
    order by o.created_at desc`
}

export async function getOrderByRef(user: User, ref: string, admin = false) {
  const [order] = admin
    ? await sql()`select o.*, c.email as customer_email, c.name as customer_name from ${T('orders')} o join ${T('customers')} c on c.id = o.customer_id where o.ref = ${ref}`
    : await sql()`select * from ${T('orders')} where ref = ${ref} and customer_id = ${user.id}`
  if (!order) throw new HttpError(404, 'not_found', 'Order not found.')
  const items = await sql()`select * from ${T('order_items')} where order_id = ${order.id} order by created_at asc`
  return { order, items }
}

export async function listAllOrders() {
  return sql()`
    select o.*, c.email as customer_email, c.name as customer_name,
      coalesce((select json_agg(oi order by oi.created_at asc) from ${T('order_items')} oi where oi.order_id = o.id), '[]'::json) as items
    from ${T('orders')} o
    join ${T('customers')} c on c.id = o.customer_id
    order by o.created_at desc limit 300`
}

export async function updateOrderStatus(admin: User, ref: string, status: string, req: Request) {
  if (!ORDER_STATUSES.has(status)) throw new HttpError(422, 'invalid', 'Invalid order status.')
  const [row] = await sql()`
    update ${T('orders')} set status = ${status}, updated_at = now()
    where ref = ${ref} returning *`
  if (!row) throw new HttpError(404, 'not_found', 'Order not found.')
  await logAdminAction(admin, 'update_status', 'order', ref, { status }, req)
  return row
}
