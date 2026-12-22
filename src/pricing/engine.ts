/**
 * The pricing engine: one calculation, used by the service pages (live price), the cart, and the server, which
 * recalculates every amount itself from the selections and its own price book (never a browser price).
 *
 *   line      = unit price × quantity                (quantity items; once and scope items count 1)
 *               unit price × months                  (monthly items and monthly packages)
 *   subtotal  = Σ lines;  tax (if configured and approved);  total
 *   deposit   = fixed amount, or percent of the total (if configured and approved);  balance = total − deposit
 *
 * A line whose price field is not in the price book has no amount, and every total depending on it is null:
 * the page then says "Pending approval" rather than showing a partial figure as a price.
 */
import { catalog } from './catalog.ts'
import type { Billing, CartQuote, ItemKind, ItemQuote, OfferingDef, PackageDef, PriceBook, Selection, ServicePricing } from './types.ts'
import { services, type ServiceSlug } from '../content/services.ts'

const SLUGS = new Set<string>(services.map((s) => s.slug))
const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export const pricingFor = (slug: ServiceSlug): ServicePricing => catalog[slug]

type Found = { kind: 'offering' | 'addon'; def: OfferingDef } | { kind: 'package'; def: PackageDef }

export function findItem(slug: ServiceSlug, kind: ItemKind, itemId: string): Found | null {
  const c = catalog[slug]
  if (kind === 'package') {
    const def = c.packages.find((p) => p.id === itemId)
    return def ? { kind, def } : null
  }
  const def = (kind === 'addon' ? c.addons : c.offerings).find((o) => o.id === itemId)
  return def ? { kind, def } : null
}

const billingOf = (f: Found): Billing => (f.kind === 'package' ? f.def.billing : f.def.control === 'monthly' ? 'monthly' : 'one-off')

/** A new selection of an item with sensible starting values (1 unit, 1 month, the first scope option). */
export function newSelection(slug: ServiceSlug, kind: ItemKind, itemId: string): Selection {
  const f = findItem(slug, kind, itemId)
  const scopeId = f && f.kind !== 'package' && f.def.control === 'scope' ? (f.def.scopes?.[0]?.id ?? null) : null
  return { slug, kind, itemId, quantity: 1, months: 1, scopeId, note: '' }
}

/**
 * Checks and cleans a selection from anywhere (form, storage, request body). Unknown items and options are
 * refused and numbers are clamped to what the catalogue allows. Returns null if it can't be used.
 */
export function normaliseSelection(input: unknown, maxMonths = 12): Selection | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as Record<string, unknown>
  if (typeof raw.slug !== 'string' || !SLUGS.has(raw.slug)) return null
  const slug = raw.slug as ServiceSlug
  const kind = raw.kind === 'addon' || raw.kind === 'package' ? raw.kind : raw.kind === 'offering' ? 'offering' : null
  if (!kind || typeof raw.itemId !== 'string') return null
  const f = findItem(slug, kind, raw.itemId)
  if (!f) return null
  const monthly = billingOf(f) === 'monthly'
  let quantity = 1
  let scopeId: string | null = null
  if (f.kind !== 'package') {
    if (f.def.control === 'quantity') quantity = int(raw.quantity, 1, f.def.max, 1)
    if (f.def.control === 'scope') {
      scopeId = f.def.scopes?.find((s) => s.id === raw.scopeId)?.id ?? null
      if (!scopeId) return null
    }
  }
  return { slug, kind, itemId: f.def.id, quantity, months: monthly ? int(raw.months, 1, maxMonths, 1) : 1, scopeId, note: typeof raw.note === 'string' ? raw.note.slice(0, 500) : '' }
}

/** The price field a selection is charged at: the chosen scope option, or the item itself. */
export const priceFieldOf = (sel: Selection) => sel.scopeId ?? sel.itemId

export function quoteItem(sel: Selection, book: PriceBook): ItemQuote {
  const f = findItem(sel.slug, sel.kind, sel.itemId)!
  const billing = billingOf(f)
  const id = priceFieldOf(sel)
  const unitAmount = book.rates[id] ?? null
  const units = sel.quantity
  const months = billing === 'monthly' ? sel.months : 1
  const amount = unitAmount === null ? null : unitAmount * units * months
  const line = { id, kind: sel.kind, label: titleOf(sel), unitAmount, units, months, billing, amount }
  return { slug: sel.slug, lines: [line], amount, missing: amount === null ? [id] : [] }
}

export function depositFor(total: number | null, book: PriceBook): number | null {
  const d = book.deposit
  if (!d) return null
  if (d.mode === 'fixed') return total === null ? d.value : Math.min(d.value, total)
  return total === null ? null : Math.round((total * d.value) / 100)
}

export function quoteCart(selections: readonly Selection[], book: PriceBook): CartQuote {
  const items = selections.map((s) => quoteItem(s, book))
  const missing = [...new Set(items.flatMap((i) => i.missing))]
  const subtotal = items.length && !missing.length ? items.reduce((t, i) => t + (i.amount ?? 0), 0) : null
  let tax: CartQuote['tax'] = null
  let total = subtotal
  if (book.tax && subtotal !== null) {
    const p = book.tax.percent
    const amount = book.tax.inclusive ? Math.round(subtotal - subtotal / (1 + p / 100)) : Math.round((subtotal * p) / 100)
    tax = { ...book.tax, amount }
    total = book.tax.inclusive ? subtotal : subtotal + amount
  }
  const deposit = depositFor(total, book)
  return { currency: book.currency, items, subtotal, tax, total, deposit, balance: total !== null && deposit !== null ? total - deposit : null, missing, draft: book.draft }
}

/** An empty price book: nothing approved yet. */
export const emptyBook = (): PriceBook => ({ currency: null, rates: {}, tax: null, deposit: null, maxMonths: 12, draft: false })

/** £1,200 for whole pounds, £1,250.50 otherwise. */
export function formatMoney(minor: number | null, currency: string | null): string {
  if (minor === null || !currency) return '—'
  const whole = minor % 100 === 0
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(minor / 100)
}

/** The item's name, with its scope option where it has one. */
export function titleOf(sel: Selection): string {
  const f = findItem(sel.slug, sel.kind, sel.itemId)
  if (!f) return sel.itemId
  const scope = f.kind !== 'package' && sel.scopeId ? f.def.scopes?.find((s) => s.id === sel.scopeId)?.label : null
  return scope ? `${f.def.label}: ${scope}` : f.def.label
}

/** Readable summary of a selection (cart, review, records). */
export function describeSelection(sel: Selection): { title: string; details: string[] } {
  const f = findItem(sel.slug, sel.kind, sel.itemId)!
  const details: string[] = []
  if (f.kind === 'package') details.push('Package')
  else if (f.kind === 'addon') details.push('Add-on')
  if (f.kind !== 'package' && f.def.control === 'quantity') details.push(`${sel.quantity} × ${f.def.unit.replace(/^per /, '')}`)
  if (billingOf(f) === 'monthly') details.push(`${sel.months} month${sel.months === 1 ? '' : 's'}`)
  if (sel.note) details.push(`Note: ${sel.note}`)
  return { title: titleOf(sel), details }
}

/** Unit label for display, e.g. "per page" or "per month". */
export const unitOf = (sel: Selection) => {
  const f = findItem(sel.slug, sel.kind, sel.itemId)
  return !f ? '' : f.kind === 'package' ? (f.def.billing === 'monthly' ? 'per month' : 'per package') : f.def.unit
}

/** Every price field in the catalogue, by service: what the studio must set and approve. */
export function priceFields() {
  return services.map((s) => {
    const c = catalog[s.slug as ServiceSlug]
    const fromOffering = (o: OfferingDef, kind: 'offering' | 'addon') =>
      o.control === 'scope'
        ? (o.scopes ?? []).map((x) => ({ id: x.id, label: `${o.label}: ${x.label}`, kind, billing: 'one-off' as Billing, unit: o.unit }))
        : [{ id: o.id, label: o.label, kind, billing: (o.control === 'monthly' ? 'monthly' : 'one-off') as Billing, unit: o.unit }]
    return {
      slug: s.slug as ServiceSlug,
      name: s.name,
      fields: [
        ...c.offerings.flatMap((o) => fromOffering(o, 'offering')),
        ...c.addons.flatMap((o) => fromOffering(o, 'addon')),
        ...c.packages.map((p) => ({ id: p.id, label: p.label, kind: 'package' as const, billing: p.billing, unit: p.billing === 'monthly' ? 'per month' : 'per package' })),
      ],
    }
  })
}
