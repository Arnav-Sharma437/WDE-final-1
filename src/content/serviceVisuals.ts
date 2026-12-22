/**
 * Visual examples on the six service pages: WDE's own approved artwork from the homepage journey,
 * and each service's chapter rendered from the homepage Pavilion (public/services/pavilion-*.webp).
 */
import type { ServiceSlug } from './services'

export type Visual = { src: string; width: number; height: number; caption: string; credit?: string }

export const serviceVisuals: Record<ServiceSlug, { scene: Visual; examples: readonly Visual[] }> = {
  branding: {
    scene: {
      src: '/services/pavilion-branding.webp',
      width: 1140,
      height: 784,
      caption: '01 Branding: the Identity Case, open',
    },
    examples: [
      {
        src: '/journey/s01/brand-book-03-logo-identity.webp',
        width: 2048,
        height: 1448,
        caption: 'Brand book: logo and identity',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s02/wde-lockup-white.webp',
        width: 2048,
        height: 863,
        caption: 'Primary logo lockup & modular marks',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s01/brand-book-05-colour.webp',
        width: 2048,
        height: 1448,
        caption: 'Brand book: colour system',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s01/brand-book-06-typography.webp',
        width: 2048,
        height: 1448,
        caption: 'Brand book: typography',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s04/card-uk.webp',
        width: 1063,
        height: 709,
        caption: 'Acrylic business card (UK)',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s04/brochure-outside.webp',
        width: 2400,
        height: 1697,
        caption: 'Tri-fold brochure & corporate stationery',
        credit: "WDE's own work",
      },
    ],
  },
  'packaging-design': {
    scene: {
      src: '/services/pavilion-packaging-design.webp',
      width: 1140,
      height: 784,
      caption: '02 Packaging: the presentation box, folded and open',
    },
    examples: [
      {
        src: '/journey/s04/brochure-outside.webp',
        width: 2400,
        height: 1697,
        caption: 'Packaging dieline & structural fold prototype',
        credit: 'WDE bespoke packaging suite',
      },
      {
        src: '/journey/s04/card-uk.webp',
        width: 1063,
        height: 709,
        caption: 'Tactile finish: embossed foil on matte 600gsm stock',
        credit: 'WDE print production',
      },
      {
        src: '/journey/s04/brochure-inside.webp',
        width: 2400,
        height: 1697,
        caption: 'Interior packaging sleeve & dieline specification',
        credit: 'WDE production specification',
      },
    ],
  },
  'graphic-creative-design': {
    scene: {
      src: '/services/pavilion-graphic-creative-design.webp',
      width: 1140,
      height: 784,
      caption: '03 Graphic Designing: the acrylic layers and pitch deck',
    },
    examples: [
      {
        src: '/journey/s05/poster.webp',
        width: 1448,
        height: 2048,
        caption: 'A3 poster',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s05/banner.webp',
        width: 2048,
        height: 1154,
        caption: 'Banner',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s05/flyer.webp',
        width: 1024,
        height: 1453,
        caption: 'A5 flyer',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s05/pitch-deck-01.webp',
        width: 1600,
        height: 900,
        caption: 'Pitch deck cover',
        credit: "WDE's own work",
      },
    ],
  },
  'digital-social-media-marketing': {
    scene: {
      src: '/services/pavilion-digital-social-media-marketing.webp',
      width: 1140,
      height: 784,
      caption: '04 Digital & Social Media Marketing: Social Media Marketing and Digital Marketing',
    },
    examples: [
      {
        src: '/journey/s06/story-ideas-that-move-brands.webp',
        width: 720,
        height: 1279,
        caption: 'Story: Ideas that move brands',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s06/post-your-vision.webp',
        width: 512,
        height: 512,
        caption: 'Post: Your vision. Our execution.',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s07/feed-ad.webp',
        width: 1080,
        height: 1350,
        caption: '"Be Found." feed ad',
        credit: 'Demonstration concept by WDE',
      },
      {
        src: '/journey/s07/display-suite.webp',
        width: 1600,
        height: 1600,
        caption: '"Be Found." display suite',
        credit: 'Demonstration concept by WDE',
      },
      {
        src: '/journey/s07/search-ad.webp',
        width: 1408,
        height: 960,
        caption: '"Be Found." search ad concept',
        credit: 'Demonstration concept by WDE',
      },
      {
        src: '/journey/s06/story-concept-to-campaign.webp',
        width: 720,
        height: 1279,
        caption: 'Story: Concept to campaign',
        credit: "WDE's own work",
      },
    ],
  },
  'website-design-development': {
    scene: {
      src: '/services/pavilion-website-design-development.webp',
      width: 1140,
      height: 784,
      caption: '05 Website Design & Development: laptop, tablet and phone',
    },
    examples: [
      {
        src: '/journey/s08/site-desktop-frames.webp',
        width: 2880,
        height: 1200,
        caption: 'Responsive desktop layout & screen choreography',
        credit: 'WDE digital design',
      },
      {
        src: '/journey/s08/site-wireframe.webp',
        width: 1280,
        height: 800,
        caption: 'Information architecture & UX blueprint',
        credit: 'WDE interface architecture',
      },
      {
        src: '/journey/s08/site-tablet.webp',
        width: 834,
        height: 1194,
        caption: 'Responsive tablet viewport architecture',
        credit: 'WDE responsive design',
      },
      {
        src: '/journey/s08/site-phone.webp',
        width: 390,
        height: 844,
        caption: 'Mobile UX, touch ergonomics & performance',
        credit: 'WDE mobile engineering',
      },
    ],
  },
  'advertising-campaigns': {
    scene: {
      src: '/services/pavilion-advertising-campaigns.webp',
      width: 1140,
      height: 784,
      caption: '06 Ads & Campaigns: the campaign wall and table pieces',
    },
    examples: [
      {
        src: '/journey/s09/billboard.webp',
        width: 2048,
        height: 1023,
        caption: 'Billboard: the website opening',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s05/poster.webp',
        width: 1448,
        height: 2048,
        caption: '6-sheet shelter: A3 poster',
        credit: "WDE's own work",
      },
      {
        src: '/journey/s05/banner.webp',
        width: 2048,
        height: 1154,
        caption: 'Display: banner',
        credit: "WDE's own work",
      },
    ],
  },
}
