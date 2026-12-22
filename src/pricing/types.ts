/** Types shared by the pricing engine (browser and server). Amounts are integers in minor units (pence). */
import type { ServiceSlug } from '../content/services.ts'

export type Billing = 'one-off' | 'monthly'

/**
 * How an item is chosen:
 * - quantity: a number of units (1 to `max`), priced per unit
 * - once: a single scope of work
 * - monthly: a number of months, priced per month
 * - scope: one of several priced options (for work that is not naturally counted)
 */
export type Control = 'quantity' | 'once' | 'monthly' | 'scope'

/** An individual offering or an optional add-on. Its id (or each scope option's id) is the price field. */
export type OfferingDef = {
  id: string
  label: string
  /** Category id (service offerings) or 'addons'. */
  category: string
  /** One-sentence explanation (draft copy for the studio to review). */
  description: string
  /** What the offering includes (deliverables or scope). */
  includes: readonly string[]
  unit: string
  control: Control
  max: number
  scopes?: readonly { id: string; label: string }[]
}

/** A group of related offerings within a service. */
export type CategoryDef = { id: string; title: string; intro: string }

/** An optional package (a ready-made bundle from the client's catalogue). Its id is the price field. */
export type PackageDef = { id: string; label: string; billing: Billing; turnaround: string | null; deliverables: readonly string[] }

export type ServicePricing = {
  slug: ServiceSlug
  categories: readonly CategoryDef[]
  offerings: readonly OfferingDef[]
  addons: readonly OfferingDef[]
  packages: readonly PackageDef[]
}

export type ItemKind = 'offering' | 'addon' | 'package'

/** One cart line: an offering, add-on or package of a service, with its quantity, months or scope. */
export type Selection = {
  slug: ServiceSlug
  kind: ItemKind
  itemId: string
  quantity: number
  /** Months for monthly items (1 otherwise). */
  months: number
  /** The chosen option for scope items. */
  scopeId: string | null
  /** An optional note for the studio. */
  note: string
}

/** One price field as the studio sets it (admin). `amount` in minor units; null = not set yet. */
export type RateEntry = { amount: number | null; approved: boolean }

/** Every price setting, stored server-side and edited in the admin pricing screen. */
export type PricingSettings = {
  currency: { code: string | null; approved: boolean }
  rates: Record<string, RateEntry>
  tax: { enabled: boolean; label: string; percent: number | null; inclusive: boolean; approved: boolean }
  deposit: { mode: 'fixed' | 'percent'; value: number | null; approved: boolean }
  /** Longest term offered for monthly items. */
  maxMonths: number
  updatedAt: string | null
  updatedBy: string | null
}

/**
 * The prices a calculation may use. Public: approved values only. Admin preview: drafts too (`draft: true`,
 * never shown to customers). A rate that is missing here is "pending approval".
 */
export type PriceBook = {
  currency: string | null
  rates: Record<string, number>
  tax: { label: string; percent: number; inclusive: boolean } | null
  deposit: { mode: 'fixed' | 'percent'; value: number } | null
  maxMonths: number
  draft: boolean
}

export type LineQuote = { id: string; kind: ItemKind; label: string; unitAmount: number | null; units: number; months: number; billing: Billing; amount: number | null }

export type ItemQuote = { slug: ServiceSlug; lines: LineQuote[]; amount: number | null; missing: string[] }

export type CartQuote = {
  currency: string | null
  items: ItemQuote[]
  subtotal: number | null
  tax: { label: string; percent: number; inclusive: boolean; amount: number } | null
  total: number | null
  deposit: number | null
  balance: number | null
  /** Price fields without an approved amount (the estimate is incomplete until they are approved). */
  missing: string[]
  draft: boolean
}
