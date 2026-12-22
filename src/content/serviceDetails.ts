/**
 * Service detail copy for the six service pages.
 * Prices and priced tiers are deliberately not included: quotation-based (see content/pricing.ts).
 */
import type { ServiceSlug } from './services'

export type ServiceDetail = {
  intro: string | null
  idealFor: string | null
  process: readonly { title: string; text: string }[]
  includes: readonly string[]
  /** Source offerings in the content data. */
  sources: readonly string[]
}

export const serviceDetails: Record<ServiceSlug, ServiceDetail> = {
  branding: {
    intro: 'One coherent visual language — from strategy and marks to complete print collaterals.',
    idealFor: 'Brands preparing to launch, rebrand, or roll out consistently across identity, brand books and print.',
    process: [
      {
        title: 'Strategy & Mark',
        text: 'Positioning, naming and primary logo concepts developed with strategic rationale.',
      },
      {
        title: 'Identity & Brand Book',
        text: 'Logo variations, colour system, typography hierarchy and comprehensive brand guidelines.',
      },
      {
        title: 'Collaterals & Print Rollout',
        text: 'Corporate stationery, brochures, company profiles and print-ready production masters delivered together.',
      },
    ],
    includes: [
      'Complete logo suite (primary, secondary lockup, wordmark, icon & favicon)',
      'Master logo files: SVG, PDF, EPS and PNG',
      'Colour palette with HEX and RGB values',
      'Typography system and hierarchy',
      'Graphic elements and brand patterns',
      'Complete brand book and usage guidelines',
      'Positioning statement, brand values & messaging framework',
      'Double-sided business cards & A4 letterhead + editable template',
      'DL envelopes & corporate stationery suite',
      'Brochure & company profile layout with print-ready PDFs',
    ],
    sources: [
      'identity-system',
      'brand-strategy',
      'brand-book-design',
      'brand-refresh',
      'logo-design',
      'brochure',
      'stationery',
      'print-artwork',
    ],
  },
  'packaging-design': {
    intro: 'Packaging people reach for.',
    idealFor: 'Product launches, range extensions and redesigns.',
    process: [
      {
        title: 'Shelf audit',
        text: 'Category, competitors and how your product is bought.',
      },
      {
        title: 'Concepts',
        text: 'Two distinct routes visualised on the real pack format.',
      },
      {
        title: 'Artwork',
        text: 'Final artwork on the dieline, checked and print ready.',
      },
    ],
    includes: [
      'Back of pack layout (client supplies copy and regulatory content)',
      'Artwork applied to supplier dieline',
      'Print ready PDF with bleed and colour notes',
      'Artwork for every panel of a supplied box or carton dieline',
      'Finishes specification (foil, spot UV, emboss notes)',
      'Structural review of panel hierarchy',
      'Artwork set to supplied label size and shape',
      'Print ready PDF with bleed and finish notes',
    ],
    sources: ['packaging-design', 'label-design'],
  },
  'graphic-creative-design': {
    intro: 'Decks and key visuals that win the room.',
    idealFor: 'Investor pitches, new business presentations, posters, flyers and corporate updates.',
    process: [
      {
        title: 'Story',
        text: 'We shape the narrative and visual hierarchy with you.',
      },
      {
        title: 'Design',
        text: 'Every slide, poster and key visual crafted with intent.',
      },
      {
        title: 'Handover',
        text: 'Editable files and print-ready exports your team can roll out immediately.',
      },
    ],
    includes: [
      'Narrative review of your outline',
      'Charts and diagrams styled to your brand',
      'Editable PowerPoint or Keynote file',
      'Campaign posters, flyers and banners',
      'Typography and colour styles set up',
      'Print-ready PDF export and short guide for your team',
    ],
    sources: ['pitch-deck', 'social-template-kit'],
  },
  'digital-social-media-marketing': {
    intro: 'Always on brand across social feeds, search rankings and paid digital growth.',
    idealFor: 'Brands ready to build sustained visibility, organic search traffic and structured social performance.',
    process: [
      {
        title: 'Audit & Strategy',
        text: 'Channel audit, keyword opportunity map and monthly content pillars.',
      },
      {
        title: 'Create & Optimise',
        text: 'Branded social assets, on-page and technical SEO, plus high-intent paid ad creative.',
      },
      {
        title: 'Publish & Grow',
        text: 'Scheduled publishing, paid campaign management, keyword tracking and clear monthly reporting.',
      },
    ],
    includes: [
      'Monthly social content strategy & calendar',
      'Designed social posts, stories & editable template kit',
      'Captions, hashtag research and weekday community monitoring',
      'Technical SEO crawl, issue fixes & on-page optimisation',
      'Keyword research, opportunity map & competitor visibility snapshot',
      'Google Business Profile optimisation and local citations',
      'Search & social paid advertising structure and audience setup',
      'Ongoing campaign optimisation, analytics and monthly reporting',
    ],
    sources: ['social-media-management', 'social-template-kit', 'seo', 'paid-advertising'],
  },
  'website-design-development': {
    intro: 'Your best salesperson, open all hours.',
    idealFor: 'Launches, redesigns and businesses ready to sell online.',
    process: [
      {
        title: 'Structure',
        text: 'Sitemap, journeys and wireframes.',
      },
      {
        title: 'Design',
        text: 'Brand led UI for every breakpoint.',
      },
      {
        title: 'Build & launch',
        text: 'Development, testing and go live.',
      },
    ],
    includes: [
      'UX wireframe and conversion structure',
      'Custom design for desktop and mobile',
      'Development and content entry',
      'Contact or lead form',
      'Basic on page SEO setup',
      'Launch support',
      'Sitemap and UX wireframes',
      'Responsive development on a content managed platform',
      'Contact forms and analytics setup',
      'On page SEO foundations',
    ],
    sources: ['website-design'],
  },
  'advertising-campaigns': {
    intro: 'One idea, everywhere at once.',
    idealFor: 'Launches, seasonal campaigns and events.',
    process: [
      {
        title: 'Concept',
        text: 'One clear campaign idea.',
      },
      {
        title: 'Key visual',
        text: 'The master image the campaign is built on.',
      },
      {
        title: 'Adapt',
        text: 'Every format, consistent and correct.',
      },
    ],
    includes: [
      'Creative concept and headline direction',
      'Master key visual',
      'Asset list and delivery specification',
      'Campaign concept and messaging',
      'OOH billboard, shelter, magazine and digital ad adaptations',
      'Campaign toolkit guide',
    ],
    sources: ['campaign-creative', 'campaign-toolkit'],
  },
}
