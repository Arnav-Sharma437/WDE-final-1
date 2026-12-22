// One-off: generates src/pricing/catalog.ts, the selling STRUCTURE of the nine services (client decision,
// 23 Nov 2026: every individual offering is selectable on its own; packages are optional bundles).
//
// - Offerings: each service's own deliverables list (src/content/services.ts, from the client's catalogue),
//   umbrella entries left out (they are covered by packages). Each has a pricing unit and a control:
//   quantity (per unit), once (a single scope), monthly (per month), or scope (choose one priced option).
// - Optional add-ons: the client's catalogue add-ons that are not already offerings.
// - Packages: the client's catalogue tiers (reference/WDE-Content-Data.json OFFERINGS), optional bundles.
// No amounts: every offering, scope option, add-on and package is a price field the studio sets and approves.
import { readFileSync, writeFileSync } from 'node:fs'
import { COPY } from './offering-copy.mjs'
const d = JSON.parse(readFileSync(new URL('../../../reference/WDE-Content-Data.json', import.meta.url), 'utf8'))
const offeringsData = Object.values(d.OFFERINGS)
const prices = Object.fromEntries((Array.isArray(d.PRICES) ? d.PRICES : Object.values(d.PRICES)).map((p) => [p.id, p]))
const banned = /\b(photo(graph\w*)?|videos?|videograph\w*|film\w*|audio|radio|broadcast\w*|jingles?|voice[\s-]?overs?|sonic|ivr|tv|music\w*|reels?|youtube|podcasts?|post[\s-]?production|production company)\b/i
const id = (prefix, label) => `${prefix}-${label.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

// [label, unit, control, max] — control: q = quantity, 1 = once, m = monthly; scope options as an array.
const O = {
  branding: ['br', [
    ['Brand strategy', 'per project', 1], ['Brand positioning', 'per project', 1], ['Brand naming', 'per naming project', 1],
    ['Visual identity', 'per identity', 1], ['Complete brand identity', 'per project', 1], ['Brand guidelines', 'per guidelines document', 1],
    ['Complete brand book', 'per brand book', 1], ['Brand voice', 'per project', 1], ['Brand messaging', 'per project', 1],
    ['Rebranding', 'per project', 1], ['Brand refresh', 'per project', 1], ['Digital branding', 'per project', 1],
    ['Brand patterns', 'per pattern', 'q', 10], ['Brand applications', 'per application', 'q', 20], ['Creative direction', 'per session', 'q', 10],
  ]],
  'logo-design': ['lg', [['Logo design', 'per logo', 'q', 5], ['Logo variations', 'per variation', 'q', 10], ['Logo systems', 'per logo system', 1]]],
  'packaging-design': ['pk', [
    ['Product packaging', 'per product', 'q', 50], ['Box design', 'per box', 'q', 50], ['Carton design', 'per carton', 'q', 50],
    ['Sleeve design', 'per sleeve', 'q', 50], ['Label design', 'per label', 'q', 50], ['Sticker design', 'per sticker', 'q', 50],
    ['Packaging systems', 'per product range', 'q', 10], ['Packaging mockups', 'per mockup set', 'q', 20], ['SKU adaptations', 'per SKU', 'q', 50],
    ['Dieline artwork application', 'per dieline', 'q', 50],
  ]],
  'marketing-collaterals-print': ['cp', [
    ['Business cards', 'per design', 'q', 20], ['Letterheads', 'per design', 'q', 10], ['Envelopes', 'per design', 'q', 10],
    ['Brochures', 'per page', 'q', 48], ['Catalogues', 'per page', 'q', 100], ['Company profiles', 'per page', 'q', 48],
    ['Flyers', 'per design', 'q', 20], ['Posters', 'per design', 'q', 20], ['Banners', 'per design', 'q', 20], ['Standees', 'per design', 'q', 20],
    ['Menus', 'per page', 'q', 24], ['Invitations', 'per design', 'q', 20], ['Signage', 'per sign', 'q', 20], ['Print ready artwork', 'per format', 'q', 50],
  ]],
  'graphic-creative-design': ['gd', [
    ['Client pitch decks', 'per slide', 'q', 60], ['Corporate presentations', 'per slide', 'q', 60], ['Presentation templates', 'per template', 'q', 5],
    ['Infographics', 'per infographic', 'q', 20], ['Event branding', 'per event', 'q', 5], ['Communication design', 'per design', 'q', 30],
  ]],
  'social-media-marketing': ['sm', [
    ['Social media strategy', 'per strategy', 1], ['Social media management', 'per month', 'm'], ['Monthly content calendars', 'per month', 'm'],
    ['Content creation', 'per post', 'q', 60], ['Social media graphics', 'per graphic', 'q', 60], ['Social media template kit', 'per kit', 1],
    ['Influencer collaborations', 'per collaboration', 'q', 10],
  ]],
  'digital-marketing-seo': ['dm', [
    ['SEO audits', 'per website', 'q', 5], ['Keyword research', 'per project', 1], ['On page SEO', 'per page', 'q', 100],
    ['Technical SEO', 'per website', 'q', 5], ['SEO optimisation', 'per month', 'm'], ['Content strategy', 'per strategy', 1],
    ['Paid advertising', 'per month (management; media spend separate)', 'm'], ['Digital campaign management', 'per month', 'm'], ['Analytics and reporting', 'per month', 'm'],
  ]],
  'website-design-development': ['wd', [
    ['Website design', 'per page', 'q', 50], ['Website development', 'per page', 'q', 50], ['Website redesign', 'per page', 'q', 50],
    ['Landing pages', 'per landing page', 'q', 10],
    ['Ecommerce websites', 'per website', ['Up to 25 products', 'Up to 100 products', 'Over 100 products']],
    ['UX/UI design', 'per screen', 'q', 60],
  ]],
  'advertising-campaigns': ['ad', [
    ['Campaign key visuals', 'per key visual', 'q', 10], ['Advertising creatives', 'per creative', 'q', 50], ['Digital banners', 'per banner size', 'q', 50],
    ['Multichannel advertising', 'per campaign', 'q', 5], ['Digital and social advertising', 'per campaign', 'q', 5],
    ['Experiential campaigns', 'per campaign', 'q', 5], ['Cause marketing campaigns', 'per campaign', 'q', 5],
  ]],
}
// Catalogue offerings providing packages and add-ons per service.
const MAP = {
  branding: ['brand-strategy', 'brand-naming', 'identity-system', 'brand-book-design', 'brand-refresh'],
  'logo-design': ['logo-design'],
  'packaging-design': ['packaging-design', 'label-design'],
  'marketing-collaterals-print': ['stationery', 'brochure'],
  'graphic-creative-design': ['pitch-deck'],
  'social-media-marketing': ['social-media-management', 'social-template-kit'],
  'digital-marketing-seo': ['seo', 'paid-advertising'],
  'website-design-development': ['website-design'],
  'advertising-campaigns': ['campaign-creative', 'campaign-toolkit'],
}
// Add-ons already covered by an offering are left out.
const ADDON_COPY = {
  'addon-competitor-report': ['A written review of your competitors’ brands, messaging and positioning.', ['Competitor review report']],
  'addon-presentation-template': ['An editable branded presentation master your team can reuse.', ['Master slides', 'Editable template']],
  'addon-social-avatars': ['Profile images and cover artwork sized for each social platform.', ['Profile and cover images']],
  'addon-logo-route': ['An additional creative concept route explored during logo development.', ['One more concept route']],
  'addon-web-copy': ['Website copy written for your pages, priced per page.', ['Page copy, edited and ready to publish']],
  'addon-reporting-dashboard': ['An analytics dashboard set up to track your key results.', ['Dashboard setup', 'Walkthrough']],
}
const ADDON_OVERLAP = new Set(['sku-adaptation', 'print-adaptation', 'addon-packaging-mockups', 'addon-web-page', 'pitch-deck-slide'])

const out = {}
for (const [slug, [prefix, list]] of Object.entries(O)) {
  const copy = new Map(COPY[slug].flatMap(([cat, , rows]) => rows.map(([label, description, includes]) => [label, { category: id('cat', cat), description, includes }])))
  const offerings = list.map(([label, unit, control, max]) => {
    const oid = id(prefix, label)
    const c = copy.get(label)
    if (!c) throw new Error(`No copy for ${slug} / ${label}`)
    if (Array.isArray(control)) return { id: oid, label, ...c, unit, control: 'scope', max: 1, scopes: control.map((s) => ({ id: id(oid, s), label: s })) }
    return { id: oid, label, ...c, unit, control: control === 'q' ? 'quantity' : control === 'm' ? 'monthly' : 'once', max: control === 'q' ? max : 1 }
  })
  const categories = COPY[slug].map(([title, intro]) => ({ id: id('cat', title), title, intro }))
  const packages = []
  const addons = new Map()
  for (const oslug of MAP[slug]) {
    const o = offeringsData.find((x) => x.slug === oslug)
    for (const t of o.tiers) {
      if (packages.some((p) => p.id === t.priceId)) continue
      const p = prices[t.priceId]
      packages.push({ id: t.priceId, label: t.name, billing: p?.billing ?? 'one-off', turnaround: t.turnaround ?? null, deliverables: (t.deliverables ?? []).filter((x) => !banned.test(x)) })
    }
    for (const a of o.addons ?? []) {
      const label = prices[a.priceId]?.label ?? a.priceId
      if (ADDON_OVERLAP.has(a.priceId) || banned.test(label) || addons.has(a.priceId)) continue
      addons.set(a.priceId, { id: a.priceId, label, category: 'addons', description: ADDON_COPY[a.priceId]?.[0] ?? '', includes: ADDON_COPY[a.priceId]?.[1] ?? [], unit: a.unit ? `per ${a.unit}` : 'per project', control: (a.max ?? 1) > 1 ? 'quantity' : 'once', max: a.max ?? 1 })
    }
  }
  out[slug] = { slug, categories, offerings, addons: [...addons.values()], packages }
}

writeFileSync(
  new URL('../../src/pricing/catalog.ts', import.meta.url),
  `/**
 * What customers can buy on each service page (client decision, 23 Nov 2026): every individual OFFERING on its own,
 * optional ADD-ONS, and optional PACKAGES (ready-made bundles from the client's catalogue). Generated by
 * scripts/once/gen-offerings.mjs from src/content/services.ts and reference/WDE-Content-Data.json.
 *
 * No amounts live here. Each offering, scope option, add-on and package id is a price field set and approved in
 * /admin (GBP). Until approved it shows as "Pending approval". Monthly items are charged per month.
 */
import type { ServicePricing } from './types.ts'
import type { ServiceSlug } from '../content/services.ts'

export const catalog: Record<ServiceSlug, ServicePricing> = ${JSON.stringify(out, null, 2)}
`,
)
let n = 0
for (const [k, v] of Object.entries(out)) {
  const f = v.offerings.reduce((t, o) => t + (o.scopes ? o.scopes.length : 1), 0) + v.addons.length + v.packages.length
  n += f
  console.log(`${k}: ${v.offerings.length} offerings, ${v.addons.length} add-ons, ${v.packages.length} packages (${f} price fields)`)
}
console.log('price fields', n)
