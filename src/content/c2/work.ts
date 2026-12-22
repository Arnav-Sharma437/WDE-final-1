/**
 * Concept 02 portfolio: the single source for every project on the site (the orbit's service accordions,
 * Selected work, /work and each service page). Each item belongs to a service and a `category`: the category is
 * the accordion panel title when a visitor opens that service from the homepage orbit, and each category has its
 * own page, /services/<service>/<category> (the hero, a small collage and the calculator, opened on the
 * calculator groups listed in PRICING_FOCUS).
 *
 * To replace a piece later, change its `image`, `title`, `summary` or `label` here: no component changes.
 * Images live in public/c2/work/ (1600 x 1600, work inside the central safe area, so CSS can crop to any shape):
 *   scripts/c2-assets.py   crops and boards from genuine WDE material and the Bath Superstore brand book.
 *                          The four wde-website* boards are now screenshots of this site: do not regenerate them.
 *   scripts/c2-render.mjs  renders the concept boards in brand/source/c2/ (packaging categories with no real images).
 *
 * Labels are honest about status. Nothing here is presented as a finished, published client commission:
 *   'Studio Exploration'  WDE's own brand system and promotional pieces.
 *   'Creative Concept'    Bath Superstore UK concept work. NEEDS THE CLIENT'S PERMISSION before public launch.
 *   'Concept Project'     Speculative studio concepts (fictional product names), made to show a category.
 */
import { servicePath, type ServiceSlug } from '../services'
import PHOTOS from '../c6/photos.json'

export type WorkLabel = 'Studio Exploration' | 'Creative Concept' | 'Concept Project' | 'Placeholder image'

export type WorkItem = {
  id: string
  /** The kind of work, e.g. "Food & beverage packaging": the accordion panel title. */
  category: string
  title: string
  /** Who or what it is for. */
  client: string
  service: ServiceSlug
  label: WorkLabel
  image: string
  /** Describes the image for screen readers. */
  alt: string
  summary: string
  /** Optional CSS object-position for tight crops (default: centre). */
  focus?: string
  /** Client material that must be approved by the client before the site is public. */
  needsClientApproval?: boolean
}

const img = (name: string) => `/c2/work/${name}.webp`
const BATH = 'Bath Superstore UK'
const WDE = 'We Do Effects'
const CONCEPT = 'Studio concept'

const studioWork: readonly WorkItem[] = [
  // 01 Branding
  { id: 'wde-brand-book', category: 'Logo & identity systems', title: 'Logo identity system', client: WDE, service: 'branding', label: 'Studio Exploration', image: img('wde-brand-book'), alt: 'Brand book spread showing the We Do Effects logo, its variations on dark and light backgrounds, and its elements.', summary: 'The master logo, its lockups and the camera-symbol element, documented as one system in the studio brand book.' },
  { id: 'bath-brand-kit', category: 'Retail brand identity', title: 'Neighbourhood supermarket identity', client: BATH, service: 'branding', label: 'Creative Concept', image: img('bath-brand-kit'), alt: 'Bath Superstore brand kit page with the logo, colour palette, typography and a basket of fresh produce.', summary: 'A friendly, fresh identity for a local superstore: logo, navy and orange palette, type hierarchy and photography direction.', needsClientApproval: true },
  { id: 'wde-colour-system', category: 'Colour & typography', title: 'Colour and gradient system', client: WDE, service: 'branding', label: 'Studio Exploration', image: img('wde-colour-system'), alt: 'Brand book page with the We Do Effects colour palette, gradient sequence and usage proportions.', summary: 'Seven colours, one gradient and the proportions that keep every touchpoint recognisably WDE.' },
  { id: 'wde-stationery', category: 'Stationery & print', title: 'Corporate stationery', client: WDE, service: 'branding', label: 'Studio Exploration', image: img('wde-stationery'), alt: 'We Do Effects letterhead, envelope and business card arranged on a light surface.', summary: 'Letterhead, DL envelope and business card carrying the identity into everyday correspondence.' },
  { id: 'bath-stationery', category: 'Brand applications', title: 'Stationery in every detail', client: BATH, service: 'branding', label: 'Creative Concept', image: img('bath-stationery'), alt: 'Bath Superstore letterhead, die-cut business card, envelope and email signature.', summary: 'A die-cut business card, letterhead, envelope and email signature built from one stationery system.', needsClientApproval: true },

  // 02 Packaging (order = the homepage accordion)
  { id: 'food', category: 'Food & beverage', title: 'Coffee range: pouch, can and box', client: CONCEPT, service: 'packaging-design', label: 'Concept Project', image: img('food'), alt: 'Concept coffee packaging: a navy stand-up pouch, a cyan can and a white box with a gradient band, for a fictional brand.', summary: 'One brand language carried across three formats, so the range reads as a family on the shelf. A studio concept with a fictional brand.' },
  { id: 'skincare', category: 'Skincare & cosmetics', title: 'Serum, cream and tube set', client: CONCEPT, service: 'packaging-design', label: 'Concept Project', image: img('skincare'), alt: 'Concept skincare packaging: a white dropper bottle, a cream jar with a blue lid and a cyan tube, for a fictional brand.', summary: 'Clean forms, a calm palette and quiet typography for a premium skincare range. A studio concept with a fictional brand.' },
  { id: 'labels', category: 'Retail packaging', title: 'Colour-coded jar labels', client: CONCEPT, service: 'packaging-design', label: 'Concept Project', image: img('labels'), alt: 'Concept labels: three jars with round colour-coded labels and a sheet of matching stickers.', summary: 'A label system that tells flavours apart at a glance and scales to new products. A studio concept with fictional products.' },
  { id: 'wde-presentation-box', category: 'Premium packaging', title: 'Presentation box', client: WDE, service: 'packaging-design', label: 'Studio Exploration', image: img('wde-presentation-box'), alt: 'An open navy presentation box lined in white, with the We Do Effects mark inside the lid.', summary: 'A rigid presentation box in the studio colours for delivering brand books and print to clients.' },
  { id: 'bath-packaging-games', category: 'Creative campaign packaging', title: 'Kraft bags you can play with', client: BATH, service: 'packaging-design', label: 'Creative Concept', image: img('bath-packaging-games'), alt: 'Three kraft paper grocery bags printed with illustrated games: Guess the Veg, Spot the Difference and What’s in Season.', summary: 'Everyday grocery bags turned into a brand touchpoint: illustrated games and seasonal activities that make the walk home more fun.', needsClientApproval: true },

  // 03 Graphic Designing
  { id: 'wde-poster', category: 'Posters', title: 'Be the Brand', client: WDE, service: 'graphic-creative-design', label: 'Studio Exploration', image: img('wde-poster'), alt: 'Poster with the headline “Be the Brand. They All Notice.” over a black-and-white crowd photograph.', summary: 'A poster that makes one idea impossible to miss: bold serif type, a single image, no clutter.' },
  { id: 'wde-pitch-deck', category: 'Pitch decks & presentations', title: 'Client proposal deck', client: WDE, service: 'graphic-creative-design', label: 'Studio Exploration', image: img('wde-pitch-deck'), alt: 'Cover slide of a proposal deck titled “A Creative Partnership for Your Brand”.', summary: 'A proposal deck designed to be read in a meeting and remembered after it.' },
  { id: 'wde-brochure', category: 'Brochures', title: 'Studio brochure', client: WDE, service: 'graphic-creative-design', label: 'Studio Exploration', image: img('wde-brochure'), alt: 'Outside spread of the We Do Effects tri-fold brochure in navy and blue.', summary: 'A tri-fold brochure introducing the studio, its services and how to get in touch.' },
  { id: 'bath-print-collaterals', category: 'Marketing collaterals', title: 'Print and marketing collaterals', client: BATH, service: 'graphic-creative-design', label: 'Creative Concept', image: img('bath-print-collaterals'), alt: 'Bath Superstore tri-fold brochure, promotional flyer, poster and banner advertisement.', summary: 'Brochure, flyer, poster and banner sharing one layout system for in-store and local promotion.', needsClientApproval: true },
  { id: 'wde-print-social', category: 'Flyers & promotional', title: 'Flyer and post pairing', client: WDE, service: 'graphic-creative-design', label: 'Studio Exploration', image: img('wde-print-social'), alt: 'A We Do Effects flyer beside a square post reading “A logo isn’t a brand”.', summary: 'The same message designed for print and for the feed, so a campaign looks consistent everywhere.' },

  // 04 Digital & Social Media Marketing
  { id: 'wde-social-stories', category: 'Story series', title: 'Instagram story series', client: WDE, service: 'digital-social-media-marketing', label: 'Studio Exploration', image: img('wde-social-stories'), alt: 'Three Instagram stories: “Ideas that move brands”, “Concept to campaign” and “What goes into the frame?”.', summary: 'A story series that shows the thinking behind the work, designed as a set for a consistent grid.' },
  { id: 'bath-social-posts', category: 'Social post systems', title: 'Six post styles for every week', client: BATH, service: 'digital-social-media-marketing', label: 'Creative Concept', image: img('bath-social-posts'), alt: 'Six Bath Superstore Instagram post templates: Fresh Picks, Weekly Offers, Everyday Essentials, Shop Local, Seasonal Favourites and Good Food Delivered.', summary: 'Six post styles covering produce, offers, pantry, store, seasonal and delivery content: a healthy mix for every week.', needsClientApproval: true },
  { id: 'wde-social-grid', category: 'Content grids', title: 'A consistent feed', client: WDE, service: 'digital-social-media-marketing', label: 'Studio Exploration', image: img('wde-social-grid'), alt: 'A grid of six We Do Effects social posts in navy and blue, with service icons and campaign messages.', summary: 'Posts planned as a grid, so the profile looks considered at a glance and every post still works alone.' },
  { id: 'wde-social-posts', category: 'Feed posts', title: 'Problem-first feed posts', client: WDE, service: 'digital-social-media-marketing', label: 'Studio Exploration', image: img('wde-social-posts'), alt: 'Two square social posts: “Your vision, our execution” and “Too many moving parts?”.', summary: 'Square feed posts that speak to a business owner’s problem first, then the answer.' },

  // 05 Website Design & Development
  { id: 'wde-website', category: 'Business websites', title: 'We Do Effects website', client: WDE, service: 'website-design-development', label: 'Studio Exploration', image: img('wde-website'), alt: 'The We Do Effects website shown on a desktop frame, a tablet and a phone.', summary: 'The studio’s own website: a cinematic tour of six services with pricing, booking and payment built in.' },
  { id: 'bath-website', category: 'E-commerce', title: 'Online grocery experience', client: BATH, service: 'website-design-development', label: 'Creative Concept', image: img('bath-website'), alt: 'Bath Superstore website on a laptop and a phone, with the headline “Fresh Groceries. Everyday Essentials.”', summary: 'A mobile-first shop for everyday groceries: category browsing, offers and a quick checkout.', needsClientApproval: true },
  { id: 'wde-website-mobile', category: 'Mobile-first design', title: 'Designed for every screen', client: WDE, service: 'website-design-development', label: 'Studio Exploration', image: img('wde-website-mobile'), alt: 'The We Do Effects website on a tablet and a phone.', summary: 'Layouts designed for phones and tablets from the start, not shrunk from the desktop.' },
  { id: 'wde-website-wireframe', category: 'UX & wireframes', title: 'From wireframe to build', client: WDE, service: 'website-design-development', label: 'Studio Exploration', image: img('wde-website-wireframe'), alt: 'Wireframe view of the We Do Effects homepage layout.', summary: 'Every page starts as structure: layout, hierarchy and journeys agreed before the visual design.' },
  { id: 'wde-website-code', category: 'Development', title: 'Built to last', client: WDE, service: 'website-design-development', label: 'Studio Exploration', image: img('wde-website-code'), alt: 'The website’s code shown beside a preview of the page it builds.', summary: 'Hand-built, fast and accessible, with the content and pricing easy to update.' },

  // 06 Ads & Campaigns
  { id: 'wde-key-visual', category: 'Campaign key visuals', title: 'We Don’t Just Create', client: WDE, service: 'advertising-campaigns', label: 'Studio Exploration', image: img('wde-key-visual'), alt: 'Campaign banner reading “We Don’t Just Create. We Help Your Brand Grow.” with the six services fanned behind a seated figure.', summary: 'One key visual that holds the whole offer, ready to adapt to every placement.' },
  { id: 'wde-billboard', category: 'Outdoor', title: 'Outdoor billboard', client: WDE, service: 'advertising-campaigns', label: 'Studio Exploration', image: img('wde-billboard'), alt: 'Billboard artwork for We Do Effects.', summary: 'A large-format billboard: one message, one mark, readable from across the street.' },
  { id: 'wde-ad-suite', category: 'Social ads', title: 'Story, feed and search', client: WDE, service: 'advertising-campaigns', label: 'Studio Exploration', image: img('wde-ad-suite'), alt: 'A story ad, a feed ad and a search ad for We Do Effects.', summary: 'One campaign idea adapted to story, feed and search placements without losing its voice.' },
  { id: 'wde-display-suite', category: 'Display banners', title: 'Display banners', client: WDE, service: 'advertising-campaigns', label: 'Studio Exploration', image: img('wde-display-suite'), alt: 'A set of display banner ads in several sizes reading “Be found” and “Make your brand the one they find”.', summary: 'Display banners in standard sizes, built from one key visual.' },
  { id: 'wde-search-ad', category: 'Search ads', title: 'Search ad copy', client: WDE, service: 'advertising-campaigns', label: 'Studio Exploration', image: img('wde-search-ad'), alt: 'A search advert for We Do Effects with headlines and description.', summary: 'Search ads written to the character limits and the questions people actually type.' },
]

/**
 * Concept 6: free placeholder photographs (public/c6/work/SOURCES.md) stand in for the studio's work until its own
 * pieces are supplied, so the same few studio boards do not repeat. Labelled as placeholders, never as client work.
 */
export const work: readonly WorkItem[] = studioWork.map((w) => ({
  ...w,
  title: w.category,
  label: 'Placeholder image',
  image: `/c6/work/${w.id}.webp`,
  alt: (PHOTOS as Record<string, string[]>)[w.id][2],
  summary: 'A placeholder photograph for this kind of work, shown until the studio’s own pieces are added.',
  focus: undefined,
  needsClientApproval: undefined,
}))

export const workById = (id: string) => work.find((w) => w.id === id)
export const workFor = (slug: ServiceSlug) => work.filter((w) => w.service === slug)

/** URL part of a category: "Skincare & cosmetics" → "skincare-and-cosmetics". */
export const categorySlug = (w: Pick<WorkItem, 'category'>) => w.category.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
export const categoryPath = (w: WorkItem) => `${servicePath(w.service)}/${categorySlug(w)}`
export const categoryOf = (slug: ServiceSlug, category: string) => workFor(slug).find((w) => categorySlug(w) === category)

/**
 * The calculator groups (src/pricing/catalog.ts category ids) a category page opens with; the rest of the
 * service's options stay one click away under "More options".
 */
const PRICING_FOCUS: Record<string, readonly string[]> = {
  'wde-brand-book': ['cat-logo-design', 'cat-identity-and-design', 'cat-logo-extensions'],
  'bath-brand-kit': ['cat-identity-and-design', 'cat-strategy-and-positioning', 'cat-guidelines-and-brand-books'],
  'wde-colour-system': ['cat-identity-and-design', 'cat-guidelines-and-brand-books'],
  'wde-stationery': ['cat-stationery', 'cat-promotional-print', 'cat-print-production'],
  'bath-stationery': ['cat-stationery', 'cat-brochures-and-documents', 'cat-promotional-print'],
  food: ['cat-packaging-design', 'cat-artwork-and-presentation'],
  skincare: ['cat-packaging-design', 'cat-artwork-and-presentation'],
  labels: ['cat-labels-and-stickers', 'cat-packaging-design'],
  'wde-presentation-box': ['cat-packaging-design', 'cat-artwork-and-presentation'],
  'bath-packaging-games': ['cat-packaging-design', 'cat-labels-and-stickers'],
  'wde-poster': ['cat-visual-communication'],
  'wde-pitch-deck': ['cat-presentations'],
  'wde-brochure': ['cat-visual-communication', 'cat-presentations'],
  'bath-print-collaterals': ['cat-visual-communication'],
  'wde-print-social': ['cat-visual-communication'],
  'wde-social-stories': ['cat-content', 'cat-strategy-and-management'],
  'bath-social-posts': ['cat-content', 'cat-strategy-and-management'],
  'wde-social-grid': ['cat-content', 'cat-strategy-and-management'],
  'wde-social-posts': ['cat-content', 'cat-paid-media'],
  'wde-website': ['cat-design', 'cat-build'],
  'bath-website': ['cat-build', 'cat-design'],
  'wde-website-mobile': ['cat-design', 'cat-build'],
  'wde-website-wireframe': ['cat-design'],
  'wde-website-code': ['cat-build'],
  'wde-key-visual': ['cat-campaign-creative'],
  'wde-billboard': ['cat-campaigns', 'cat-campaign-creative'],
  'wde-ad-suite': ['cat-campaign-creative', 'cat-campaigns'],
  'wde-display-suite': ['cat-campaign-creative'],
  'wde-search-ad': ['cat-campaigns'],
}
export const pricingFocus = (w: WorkItem | null | undefined) => (w ? PRICING_FOCUS[w.id] : undefined)

/**
 * Calculator pictures: each option on a service page shows an example from this portfolio, so customers can see
 * what they are choosing. A keyword match on the option's name wins; otherwise its calculator group's examples are
 * used in turn (so neighbouring tiles differ); otherwise the service's own work. Change a picture here.
 */
const OPTION_EXAMPLES: [RegExp, string][] = [
  [/business card|letterhead|envelope|stationery/i, 'wde-stationery'],
  [/brochure|catalogue|company profile|menu/i, 'wde-brochure'],
  [/poster|flyer|standee|invitation/i, 'wde-poster'],
  [/digital banner|display/i, 'wde-display-suite'],
  [/banner|signage/i, 'bath-print-collaterals'],
  [/logo/i, 'wde-brand-book'],
  [/guideline|brand book/i, 'wde-colour-system'],
  [/pattern|colour/i, 'wde-colour-system'],
  [/label|sticker/i, 'labels'],
  [/box|carton|mockup/i, 'wde-presentation-box'],
  [/sleeve|sku|dieline/i, 'food'],
  [/pitch|presentation|deck/i, 'wde-pitch-deck'],
  [/infographic|communication/i, 'bath-print-collaterals'],
  [/event/i, 'wde-key-visual'],
  [/template kit|graphics/i, 'bath-social-posts'],
  [/calendar|content creation|influencer/i, 'wde-social-stories'],
  [/seo|keyword|analytics|report/i, 'wde-website-wireframe'],
  [/paid|advertising|ads?\b/i, 'wde-ad-suite'],
  [/ecommerce|e-commerce/i, 'bath-website'],
  [/landing/i, 'wde-website-mobile'],
  [/ux|ui|redesign/i, 'wde-website-wireframe'],
  [/development/i, 'wde-website-code'],
  [/website/i, 'wde-website'],
  [/key visual|campaign/i, 'wde-key-visual'],
  [/experiential|multichannel|outdoor/i, 'wde-billboard'],
]
const GROUP_EXAMPLES: Record<string, readonly string[]> = {
  'cat-strategy-and-positioning': ['bath-brand-kit', 'wde-colour-system', 'wde-brand-book'],
  'cat-identity-and-design': ['wde-brand-book', 'bath-brand-kit', 'bath-stationery'],
  'cat-evolution-and-direction': ['bath-brand-kit', 'wde-brand-book'],
  'cat-packaging-design': ['food', 'skincare', 'bath-packaging-games', 'wde-presentation-box', 'labels'],
  'cat-strategy-and-management': ['wde-social-grid', 'bath-social-posts', 'wde-social-stories'],
  'cat-content': ['bath-social-posts', 'wde-social-posts', 'wde-social-stories'],
  'cat-content-and-analytics': ['wde-social-grid', 'wde-website-wireframe'],
  'cat-campaigns': ['wde-billboard', 'wde-ad-suite', 'wde-key-visual'],
}

/** The example picture for a calculator option (`group` is its catalogue category; `index` its place there). */
export function exampleFor(slug: ServiceSlug, label: string, group: string, index: number): WorkItem {
  const own = workFor(slug)
  const byWord = OPTION_EXAMPLES.find(([re]) => re.test(label))?.[1]
  const pool = GROUP_EXAMPLES[group]
  const id = byWord ?? pool?.[index % pool.length] ?? own[index % own.length].id
  return workById(id) ?? own[0]
}
