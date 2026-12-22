/**
 * Homepage journey copy ("The Movement", 6-discipline showcase).
 *
 * Headlines are written in sentence case; CSS sets them in capitals (DESIGN-SYSTEM.md §2), so
 * screen readers read words, not letters.
 */
import type { ServiceSlug } from './services'

/** Two or three short lines per service scene, in order (01–06). */
export const statements: Record<ServiceSlug, readonly string[]> = {
  branding: ['Ideas', 'into identity.'],
  'packaging-design': ['Pressed', 'into form.'],
  'graphic-creative-design': ['Layer', 'by', 'layer.'],
  'digital-social-media-marketing': ['Always on.', 'Built to be found.'],
  'website-design-development': ['Open', 'for business.'],
  'advertising-campaigns': ['Identity', 'into impact.'],
}

export const homepage = {
  journeyLabel: 'The movement: one brand, six services',
  scrollCue: 'Scroll to Explore Services',
  skipJourney: 'Skip the journey',
  railLabel: 'Journey progress',
  reduceMotion: 'Reduce motion',
  disclosure: 'Shown on our own brand: the identity of We Do Effects.',
  plateLink: 'Explore the service',
  cta: ["Let's create", 'something that moves.'],
  servicesHeading: 'Our services',
  servicesIntro: 'Explore what we can create together.',
  tagline: 'Your Vision, Our Execution.',
} as const
