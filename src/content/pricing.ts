/**
 * Pricing copy shared by the service pages, the project review and booking.
 *
 * Prices themselves are NOT here: the structure of every service (packages, add-ons, units) is
 * src/pricing/catalog.ts, and every amount, the currency, tax and the deposit are set and approved by the
 * studio in /admin and stored server-side. The source price list (reference/WDE-Content-Data.json, PRICES) is
 * explicitly provisional ("NOT approved We Do Effects prices"), so nothing from it is published.
 */
export const pricingCopy = {
  heading: 'Pricing',
  pending: 'Prices are being finalised by the studio. Your estimate updates as soon as they are published.',
  factors: ['The scope and number of deliverables', 'Formats, sizes and the number of versions', 'Your timeline', 'Rounds of refinement', 'Supplier, print or platform requirements'],
  vat: 'Estimates show taxes once the studio has confirmed how they apply. Your project is confirmed only after a consultation and a written quotation.',
  notConfirmed: 'An estimate is not a confirmed project. Your project is confirmed only after a consultation and a written quotation.',
} as const
