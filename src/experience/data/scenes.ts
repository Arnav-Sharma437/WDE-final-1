/**
 * Scene data for the homepage journey, "The Movement" (merged into 6 service chapters).
 *
 * `STATIONS` holds the 9 physical tabletop exhibits at sectors k = 1..9 so every 3D prop on the
 * table keeps its exact geometry and sector bounds (validated by `check:journey`).
 * Notice k = 3 holds Collaterals & Print (S04) and k = 4 holds Packaging (S03) so the camera
 * orbits strictly clockwise around the table across the 6 chapters:
 *   01 Branding (S01 Book -> S02 Logo -> S04 Collaterals & Print)
 *   02 Packaging (S03 Obscura Box)
 *   03 Graphic Designing (S05 Acrylic Layers)
 *   04 Digital & Social Media Marketing (S06 Social Phone -> S07 "Be Found." Rail)
 *   05 Website Design & Development (S08 Laptop, Tablet & Phone)
 *   06 Ads & Campaigns (S09 Magazine & Phone + Hall Billboard/Shelter/Display)
 */
import type { ServiceSlug } from '../../content/services.ts'
import { LOGO_ASPECT } from '../../content/logo.ts'

export type Kind = 'demo' | 'real' | 'mech' | 'engr'
export type Obj = readonly [label: string, kind: Kind, x: number, z: number, w: number, d: number, rot: number, y0: number, y1: number, shape: 'rect' | 'circle']
export type Zone = readonly [x: number, y: number, w: number, h: number]
export type CamHold = { yaw: number; elev: number; dist: number; t: readonly [number, number, number]; lens: number }

export type Station = {
  id: string
  k: number
  objects: readonly Obj[]
  cam: CamHold | null
  hero: Zone
}

export const STATIONS: readonly Station[] = [
  { id: 'opening', k: 0, objects: [], cam: null, hero: [24, 18, 52, 64] },
  // 1: S01 Branding Book
  {
    id: 's01-book',
    k: 1,
    objects: [
      ['Platen Ø0.70 (rises 18 mm, turns 90°)', 'mech', 0, 0.12, 0.7, 0.7, 0, 0, 0.018, 'circle'],
      ['Brand book, open (A4 portrait pages)', 'demo', -0.02, 0.1, 0.42, 0.297, -3, 0.02, 0.034, 'rect'],
      ["Pattern sheet A4 (under the book's edge)", 'demo', 0.06, -0.13, 0.297, 0.21, -6, 0.018, 0.019, 'rect'],
      ['Colour swatch fan (5 × 50 × 150)', 'demo', -0.33, 0.25, 0.15, 0.17, 0, 0.018, 0.022, 'rect'],
      ['Type specimen A5', 'demo', 0.3, 0.25, 0.148, 0.21, 8, 0.018, 0.019, 'rect'],
    ],
    cam: { yaw: 10, elev: 52, dist: 1.5, t: [-0.02, 0.03, 0.1], lens: 50 },
    hero: [36, 18, 60, 70],
  },
  // 2: S02 Logo Design
  {
    id: 's02-logo',
    k: 2,
    objects: [
      ['Lift column Ø0.18', 'mech', 0, 0, 0.18, 0.18, 0, 0, 0.42, 'circle'],
      ['Glass plinth 440 × 440 (mark 180 mm etched)', 'mech', 0, 0, 0.44, 0.44, 0, 0.42, 0.47, 'rect'],
      ['Logo system tiles (lockup 130 + 4 × 60 mm)', 'demo', 0, 0.18, 0.41, 0.06, 0, 0.47, 0.476, 'rect'],
      ['Signage plaque 400 × 400 (standing)', 'demo', 0, -0.24, 0.4, 0.02, 0, 0, 0.4, 'rect'],
      ['Favicon chip 16 mm', 'demo', -0.26, 0.33, 0.016, 0.016, 0, 0, 0.004, 'rect'],
    ],
    cam: { yaw: -10, elev: 28, dist: 1.8, t: [0, 0.47, 0], lens: 100 },
    hero: [34, 14, 56, 74],
  },
  // 3: S04 Collaterals & Print (placed at sector k = 3 so Branding covers k = 1, 2, 3)
  {
    id: 's04-print',
    k: 3,
    objects: [
      ['Press bed 560 × 560 (recessed)', 'mech', 0, 0.04, 0.56, 0.56, 0, -0.02, 0, 'rect'],
      ['Tri-fold brochure 297 × 210 open (HERO) on its easel 310 × 220', 'real', 0.06, 0.19, 0.31, 0.22, 0, 0.0035, 0.012, 'rect'],
      ['Letterhead A4 (on the A5 card)', 'real', -0.16, -0.085, 0.21, 0.297, -2, 0.0012, 0.0014, 'rect'],
      ['A5 card backing the letterhead', 'real', -0.135, -0.075, 0.21, 0.148, 6, 0.0006, 0.0012, 'rect'],
      ['DL envelopes ×3: UK back, India back, front', 'real', 0.135, -0.125, 0.235, 0.215, 0, 0.0006, 0.0025, 'rect'],
      ['Business cards ×4, UK acrylic 90 × 60 (two face up, two turned over) on the letterhead', 'real', -0.16, -0.09, 0.2, 0.14, -2, 0.0014, 0.007, 'rect'],
    ],
    cam: { yaw: 0, elev: 58, dist: 1.7, t: [0, 0, 0.04], lens: 50 },
    hero: [26, 30, 52, 64],
  },
  // 4: S03 Packaging (placed at sector k = 4)
  {
    id: 's03-packaging',
    k: 4,
    objects: [
      ['No. 01 presentation box blank, flat, inner face up (folds to 220 × 160 × 50; lid and open lid up to 0.25 m)', 'real', -0.05, 0.14, 0.436, 0.516, 0, 0, 0.25, 'rect'],
      ['No. 03 archive box, closed, standing on its front wall (316 × 231 × 66)', 'real', 0.08, -0.18, 0.316, 0.066, -8, 0, 0.231, 'rect'],
      ['No. 02 card case, closed (94 × 26 × 64)', 'real', 0.235, 0.03, 0.094, 0.064, -16, 0, 0.026, 'rect'],
    ],
    cam: { yaw: 24, elev: 30, dist: 1.25, t: [0.03, 0.08, 0.1], lens: 50 },
    hero: [40, 14, 54, 74],
  },
  // 5: S05 Graphic Design
  {
    id: 's05-graphic',
    k: 5,
    objects: [
      ['Acrylic display: plinth 670 × 120 with three 660 × 480 layers (banner, flyer + post, A3 poster)', 'real', 0, -0.05, 0.67, 0.12, 0, 0, 0.512, 'rect'],
      ['Fold sweep: the layers lie folded forward here before they rise (clear zone)', 'mech', 0, 0.2425, 0.66, 0.455, 0, 0, 0.02, 'rect'],
      ['Pitch deck slide 1 (180 × 101) on an acrylic stand', 'real', 0.43, 0.46, 0.19, 0.06, -12, 0, 0.11, 'rect'],
    ],
    cam: { yaw: 12, elev: 9, dist: 2.15, t: [0.1, 0.22, 0.1], lens: 50 },
    hero: [42, 14, 54, 70],
  },
  // 6: S06 Social Media
  {
    id: 's06-social',
    k: 6,
    objects: [
      ['Phone 75 × 160 on its dock (90 × 70), leaning back 12°', 'real', 0.25, 0.28, 0.09, 0.07, 10, 0, 0.175, 'rect'],
      ['Dock path on the bezel shuttle (clear while the dock arrives)', 'mech', 0.25, 0.42, 0.09, 0.2, 10, 0, 0.02, 'rect'],
      ['Story panel 1, "Ideas that move brands." (180 × 320, backlit)', 'real', -0.27, 0.0, 0.18, 0.03, 8, 0, 0.34, 'rect'],
      ['Story panel 2, "Concept to campaign." (180 × 320, backlit)', 'real', -0.075, -0.05, 0.18, 0.03, 8, 0, 0.34, 'rect'],
      ['Story panel 3, "What goes into the frame?" (180 × 320, backlit)', 'real', 0.12, -0.1, 0.18, 0.03, 8, 0, 0.34, 'rect'],
    ],
    cam: { yaw: -6, elev: 15, dist: 2.2, t: [-0.04, 0.14, 0.05], lens: 70 },
    hero: [22, 15, 42, 75],
  },
  // 7: S07 Digital Marketing & SEO ("Be Found.")
  {
    id: 's07-seo',
    k: 7,
    objects: [
      ['Campaign wall: rail 960 × 30 rising 10°, four display panels (250², 150 × 267, 240 × 300, 220 × 150) and the arrow', 'real', 0.0, 0.36, 1.0, 0.05, 0, 0, 0.46, 'rect'],
      ['Feeder groove: hub ring → the rail’s low end (engraved, lit)', 'engr', 0.25, 0.0575, 0.777, 0.006, 50.0, -0.001, 0, 'rect'],
    ],
    cam: { yaw: 181, elev: 18, dist: 1.76, t: [0.0, 0.24, 0.36], lens: 50 },
    hero: [27, 28, 68, 62],
  },
  // 8: S08 Website Design & Development
  {
    id: 's08-website',
    k: 8,
    objects: [
      ['Laptop riser 300 × 240 × 120', 'mech', 0, 0, 0.3, 0.24, 0, 0, 0.12, 'rect'],
      ['Laptop 14" (HERO), lid 100°', 'demo', 0, 0, 0.31, 0.22, 0, 0.12, 0.34, 'rect'],
      ['Wireframe acrylic 240 × 150 on its foot, turned 22° to the camera', 'demo', -0.31, 0.22, 0.25, 0.04, -22, 0, 0.175, 'rect'],
      ['Tablet 11" (178 × 250) on its stand, leaning 15°', 'demo', 0.285, 0.22, 0.185, 0.08, 8, 0, 0.26, 'rect'],
      ['Phone (75 × 160, Scene 06 model) on its stand, leaning 12°', 'demo', 0.4, 0.38, 0.08, 0.065, 12, 0, 0.17, 'rect'],
    ],
    cam: { yaw: 0, elev: 13, dist: 1.65, t: [0.05, 0.13, 0.12], lens: 50 },
    hero: [26, 14, 70, 72],
  },
  // 9: S09 Advertising & Campaigns
  {
    id: 's09-campaigns',
    k: 9,
    objects: [
      ['Magazine, open to the ad (A4 spread)', 'demo', 0.02, 0.12, 0.42, 0.297, 5, 0, 0.006, 'rect'],
      ['Phone 3 on stand (social ad)', 'demo', -0.27, 0.05, 0.08, 0.06, 0, 0, 0.16, 'rect'],
    ],
    cam: null,
    hero: [33, 16, 34, 26],
  },
] as const

export type Scene = {
  id: string
  /** Service shown by this scene chapter (null for opening and finale). */
  slug: ServiceSlug | null
  /** Chapter order 0..7 (0 = opening, 1..6 = 6 services, 7 = finale). */
  k: number
  pace: readonly [transform: number, develop: number, hold: number]
  type: { size: string; zone: Zone; inline?: boolean } | null
  plate: Zone | null
  hero: Zone
  portrait?: { type: Zone; plate: Zone; fitHeight?: boolean }
}

const PORTRAIT_ZONES = { type: [6, 19, 88, 16], plate: [6, 68, 70, 12], fitHeight: true } as const satisfies Scene['portrait']

export const SCENES: readonly Scene[] = [
  {
    id: 'opening',
    slug: null,
    k: 0,
    pace: [0.4, 0.2, 0],
    type: null,
    plate: null,
    hero: [20, 22, 60, 62],
  },
  {
    id: 'branding',
    slug: 'branding',
    k: 1,
    pace: [0.6, 2.5, 0.7],
    type: { size: 'clamp(56px, 6.4vw, 128px)', zone: [6, 16, 32, 24] },
    plate: [6, 70, 26, 20],
    hero: [30, 22, 58, 66],
    portrait: PORTRAIT_ZONES,
  },
  {
    id: 'packaging-design',
    slug: 'packaging-design',
    k: 2,
    pace: [0.7, 1.2, 0.7],
    type: { size: 'clamp(64px, 7.6vw, 150px)', zone: [6, 18, 30, 30] },
    plate: [6, 68, 26, 22],
    hero: [40, 14, 54, 74],
    portrait: PORTRAIT_ZONES,
  },
  {
    id: 'graphic-creative-design',
    slug: 'graphic-creative-design',
    k: 3,
    pace: [0.6, 0.9, 0.7],
    type: { size: 'clamp(60px, 7vw, 140px)', zone: [8, 22, 34, 44] },
    plate: [6, 72, 24, 18],
    hero: [42, 14, 54, 70],
    portrait: PORTRAIT_ZONES,
  },
  {
    id: 'digital-social-media-marketing',
    slug: 'digital-social-media-marketing',
    k: 4,
    pace: [0.7, 2.1, 0.7],
    type: { size: 'clamp(44px, 4.6vw, 94px)', zone: [6, 16, 48, 16] },
    plate: [6, 72, 28, 18],
    hero: [27, 28, 68, 62],
    portrait: PORTRAIT_ZONES,
  },
  {
    id: 'website-design-development',
    slug: 'website-design-development',
    k: 5,
    pace: [0.6, 1.0, 0.7],
    type: { size: 'clamp(48px, 4.6vw, 100px)', zone: [6, 15, 32, 13] },
    plate: [6, 72, 24, 18],
    hero: [26, 14, 70, 72],
    portrait: { type: [6, 19, 88, 14], plate: [6, 68, 70, 12] },
  },
  {
    id: 'advertising-campaigns',
    slug: 'advertising-campaigns',
    k: 6,
    pace: [0.9, 0.9, 0.7],
    type: { size: 'clamp(56px, 6.4vw, 124px)', zone: [69, 12, 28, 22] },
    plate: [6, 74, 24, 16],
    hero: [33, 16, 34, 26],
    portrait: { type: [6, 19, 88, 14], plate: [6, 68, 70, 12] },
  },
  {
    id: 'finale',
    slug: null,
    k: 7,
    pace: [0.7, 0.5, 0.8],
    type: { size: 'clamp(30px, 2.8vw, 56px)', zone: [5, 14, 28, 14] },
    plate: null,
    hero: [22, 17, 56, 82],
    portrait: { type: [8, 14, 84, 12], plate: [8, 80, 84, 10] },
  },
]

/** Protected screen zones (desktop, %): header lockup top-left, progress rail top-right. */
export const HEADER_ZONE: Zone = [2, 2, 22, 12]
export const RAIL_ZONE: Zone = [72, 1, 27, 9]

/** Logo readability (plan §3): letter heights as a fraction of the unmodified lockup's width. */
export const LOGO_RATIOS = { studio: 0.0344, weDo: 0.1313, aspect: LOGO_ASPECT } as const
export const LOGO_WIDTHS = { opening: 360, header: 216, finale: 320 } as const
