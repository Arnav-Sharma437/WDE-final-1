/**
 * The six We Do Effects services. Positioning: CREATIVE MARKETING AGENCY.
 * Each service has its own detail page at /services/:slug and its own stage in the homepage story
 * (see story.ts and DESIGN-SYSTEM.md §8).
 *
 * Merged structure (6 disciplines):
 *   01 Branding (Brand strategy, brand book, logo systems, marketing collaterals & print)
 *   02 Packaging
 *   03 Graphic Designing
 *   04 Digital & Social Media Marketing (Social media, SEO & digital growth)
 *   05 Website Design & Development
 *   06 Ads & Campaigns
 */
export type Service = {
  /** URL slug: /services/{slug} */
  slug: string
  number: string
  name: string
  shortName: string
  /** One-line summary from source copy, or null where none exists yet (content gap). */
  strapline: string | null
  /** Deliverables named in the source catalogue / offerings. Not exhaustive, not priced. */
  deliverables: readonly string[]
  /** Where the copy came from, in reference/WDE-Content-Data.json. */
  sources: readonly string[]
}

export const services = [
  {
    slug: 'branding',
    number: '01',
    name: 'Branding',
    shortName: 'Branding',
    strapline: 'Strategy, logo systems, brand books, corporate collaterals and print.',
    deliverables: [
      'Brand strategy',
      'Brand positioning',
      'Brand naming',
      'Logo design & logo systems',
      'Visual identity',
      'Complete brand book & guidelines',
      'Brand voice & messaging',
      'Brand patterns & applications',
      'Business cards & letterheads',
      'Corporate stationery & envelopes',
      'Brochures, catalogues & profiles',
      'Print ready artwork',
      'Rebranding & brand refresh',
      'Creative direction',
    ],
    sources: [
      'CATEGORIES.branding (strapline, catalogue)',
      'OFFERINGS: brand-strategy, brand-naming, identity-system, brand-book-design, brand-refresh, logo-design, stationery, brochure, print-artwork',
    ],
  },
  {
    slug: 'packaging-design',
    number: '02',
    name: 'Packaging',
    shortName: 'Packaging',
    strapline: 'Packaging concepts, artwork on your supplier’s dieline and print ready files, for one SKU or a full box.',
    deliverables: [
      'Product packaging',
      'Box design',
      'Carton design',
      'Sleeve design',
      'Label design',
      'Sticker design',
      'Packaging systems',
      'Packaging mockups',
      'SKU adaptations',
      'Dieline artwork application',
    ],
    sources: ['OFFERINGS.packaging-design (summary)', 'OFFERINGS.label-design', 'CATEGORIES.packaging-print (catalogue: packaging items)'],
  },
  {
    slug: 'graphic-creative-design',
    number: '03',
    name: 'Graphic Designing',
    shortName: 'Graphic Designing',
    strapline: 'Pitch decks, presentations, key visuals, posters and communication design.',
    deliverables: [
      'Client pitch decks',
      'Corporate presentations',
      'Presentation templates',
      'Campaign posters & flyers',
      'Infographics',
      'Event branding',
      'Communication design',
    ],
    sources: ['CATEGORIES.creative-design (strapline, catalogue)', 'OFFERINGS.pitch-deck'],
  },
  {
    slug: 'digital-social-media-marketing',
    number: '04',
    name: 'Digital & Social Media Marketing',
    shortName: 'Digital & Social',
    strapline: 'Social media management, technical SEO audits, paid growth media and analytics.',
    deliverables: [
      'Social media strategy',
      'Social media management',
      'Monthly content calendars',
      'Content creation & graphics',
      'Social media template kit',
      'SEO audits & keyword research',
      'On page & technical SEO',
      'Paid advertising management',
      'Digital campaign management',
      'Analytics and reporting',
    ],
    sources: [
      'OFFERINGS.social-media-management, social-template-kit, seo, paid-advertising',
      'CATEGORIES.digital-marketing (catalogue: social, SEO, paid and analytics items)',
    ],
  },
  {
    slug: 'website-design-development',
    number: '05',
    name: 'Website Design & Development',
    shortName: 'Websites',
    strapline: 'Landing pages, business websites and ecommerce, designed and built.',
    deliverables: [
      'Website design',
      'Website development',
      'Website redesign',
      'Landing pages',
      'Ecommerce websites',
      'UX/UI design',
    ],
    sources: ['OFFERINGS.website-design (summary, trimmed)', 'CATEGORIES.digital-marketing (catalogue: website items)'],
  },
  {
    slug: 'advertising-campaigns',
    number: '06',
    name: 'Ads & Campaigns',
    shortName: 'Ads & Campaigns',
    strapline: 'A campaign key visual, or a full asset suite adapted across social, digital and print.',
    deliverables: [
      'Campaign key visuals',
      'Advertising creatives',
      'Digital banners',
      'Multichannel advertising',
      'Digital and social advertising',
      'Integrated campaign toolkit',
      'Experiential campaigns',
      'Cause marketing campaigns',
    ],
    sources: [
      'OFFERINGS.campaign-creative (summary)',
      'OFFERINGS.campaign-toolkit (audio assets excluded)',
      'CATEGORIES.creative-design (catalogue: campaign and advertising items)',
      'CATEGORIES.audio-campaigns (catalogue: campaign items only)',
    ],
  },
] as const satisfies readonly Service[]

export type ServiceSlug = (typeof services)[number]['slug']

export function getService(slug: string | undefined): Service | undefined {
  return services.find((s) => s.slug === slug)
}

export const servicePath = (slug: string) => `/services/${slug}`

/** Meta description: the strapline, or (content gap) the first sourced deliverables. */
export function serviceDescription(service: Service): string {
  return service.strapline ?? `${service.name}: ${service.deliverables.slice(0, 6).join(', ')} and more.`
}
