/**
 * Concept 02: how each of the six services is presented (homepage orbit, service explorer, service pages).
 * Copy is short and plain on purpose. Service names, straplines, deliverables and process come from
 * content/services.ts and content/serviceDetails.ts, so there is one source of truth for the offer.
 */
import type { ServiceSlug } from '../services'

export type Chapter = {
  slug: ServiceSlug
  /** The orbit card image: an id from content/c2/work.ts. */
  cover: string
  /** One sentence a first-time visitor understands: what WDE does for them. */
  promise: string
  /** Service page hero composition: each service has its own art direction within the one design system. */
  hero: 'brandbook' | 'shelf' | 'posterwall' | 'feed' | 'browser' | 'billboard'
  /** Up to three work ids composed in the hero (first = the largest). */
  art: readonly string[]
  /** A short line set in large type above the process: the service's point of view. */
  statement: string
}

export const chapters: readonly Chapter[] = [
  { slug: 'branding', cover: 'wde-brand-book', promise: 'A clear identity people recognise and remember, from the logo to the letterhead.', hero: 'brandbook', art: ['wde-brand-book', 'bath-brand-kit', 'wde-stationery'], statement: 'A brand is every detail, used the same way, every time.' },
  { slug: 'packaging-design', cover: 'bath-packaging-games', promise: 'Packaging that stands out on the shelf and gives people a reason to pick it up.', hero: 'shelf', art: ['bath-packaging-games', 'skincare', 'food'], statement: 'The shelf is a crowded room. Your pack should be the one people notice.' },
  { slug: 'graphic-creative-design', cover: 'wde-poster', promise: 'Posters, decks and print that say one thing well and look the part.', hero: 'posterwall', art: ['wde-poster', 'wde-pitch-deck', 'bath-print-collaterals'], statement: 'Say one thing, say it beautifully, and make it easy to read.' },
  { slug: 'digital-social-media-marketing', cover: 'bath-social-posts', promise: 'Social content and digital marketing that keep your brand in front of the right people.', hero: 'feed', art: ['wde-social-stories', 'bath-social-posts', 'wde-social-grid'], statement: 'Consistent content, planned as a system, published with purpose.' },
  { slug: 'website-design-development', cover: 'wde-website', promise: 'Websites that look premium, load fast and turn visitors into enquiries.', hero: 'browser', art: ['wde-website', 'bath-website', 'wde-website-mobile'], statement: 'Beautiful first, but always clear, fast and easy to use.' },
  { slug: 'advertising-campaigns', cover: 'wde-ad-suite', promise: 'One strong campaign idea, adapted for outdoor, print, social and digital.', hero: 'billboard', art: ['wde-key-visual', 'wde-ad-suite', 'wde-billboard'], statement: 'One idea, strong enough to work at every size and in every place.' },
]

export const chapterFor = (slug: string) => chapters.find((c) => c.slug === slug)
