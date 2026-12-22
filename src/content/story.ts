/**
 * The homepage story order (DESIGN-SYSTEM.md §8), merged into 6 core disciplines:
 *
 *   Opening (WDE studio table with top-left logo & light beam, "Scroll to Explore Services")
 *   → 01 Branding (Brand book, logo system, collaterals & print)
 *   → 02 Packaging (Obscura Box, structural fold & packaging range)
 *   → 03 Graphic Designing (Layered acrylic key visuals & presentation boards)
 *   → 04 Digital & Social Media Marketing (Social media content + "Be Found." SEO & growth wall)
 *   → 05 Website Design & Development (Desktop, tablet and mobile responsive experience)
 *   → 06 Ads & Campaigns (Billboard, shelter, display, magazine and social ad)
 *   → Finale: the complete brand ecosystem around the unchanged WDE logo
 */
import type { ServiceSlug } from './services'

export type StoryStage = {
  id: string
  /** What the stage shows, in the client's words. */
  label: string
  /** Services this stage represents. Empty for the opening and the finale. */
  services: readonly ServiceSlug[]
}

export const story = [
  { id: 'opening', label: 'WDE table illuminated from the studio logo, ready to explore', services: [] },
  { id: 'branding', label: 'Branding: brand book, logo system, stationery & print in register', services: ['branding'] },
  { id: 'packaging-design', label: 'Packaging: deboss, fold, label and range', services: ['packaging-design'] },
  { id: 'graphic-creative-design', label: 'Graphic designing: a layered key visual and presentation boards', services: ['graphic-creative-design'] },
  { id: 'digital-social-media-marketing', label: 'Digital & social: content systems, search visibility and campaign proofs', services: ['digital-social-media-marketing'] },
  { id: 'website-design-development', label: 'Website: desktop, tablet and mobile', services: ['website-design-development'] },
  { id: 'advertising-campaigns', label: 'Ads & campaigns: billboard, shelter, display, magazine and social ad', services: ['advertising-campaigns'] },
  { id: 'ecosystem', label: 'The complete brand ecosystem around the WDE logo', services: [] },
] as const satisfies readonly StoryStage[]
