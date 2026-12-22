/**
 * The Pavilion's scroll timeline: pure data and pure functions, no Three.js (safe to import while prerendering).
 *
 * The homepage scroll runs p = 0 … TOTAL "screens". Every chapter has an approach (the camera orbits to it), a
 * BUILD (its own animation plays, driven by the scroll, sometimes with a camera path of close-ups) and a rest.
 * Every value the page shows is a pure function of p: scrolling up replays the same states in reverse, and the
 * scene holds exactly where scrolling stops.
 */

/** The six chapter animations (and the Website lid, which opens as the camera arrives). */
export type Build = 'case' | 'pkg' | 'gfx' | 'eco' | 'web' | 'ads'

export type Seg = {
  from: string
  to: string
  len: number
  /** Chapter (0–5) whose panel is leaving / arriving; null in the opening. */
  chFrom: number | null
  chTo: number | null
  /** This segment plays a chapter's animation (progress 0 → 1 across the segment). */
  build?: Build
  /** Camera keyframes inside the segment: [position 0–1, shot]. */
  keys?: readonly (readonly [number, string])[]
  /** The Identity Case closes on the way to Packaging. */
  caseClose?: true
  /** Phones: the Campaign Table builds during the approach, then the camera pans across its three zones. */
  ecoApproach?: true
  /** The laptop lid opens as the camera arrives at Website. */
  webLid?: true
}

export const SEGMENTS: readonly Seg[] = [
  // Opening: from the logo on the drum, rising over the studio, into Branding
  { from: 'open1', to: 'open1', len: 0.35, chFrom: null, chTo: null },
  { from: 'open1', to: 'open2', len: 1.0, chFrom: null, chTo: null },
  { from: 'open2', to: 'open3', len: 1.0, chFrom: null, chTo: null },
  { from: 'open3', to: 'open4', len: 0.8, chFrom: null, chTo: null },
  { from: 'open4', to: 'branding', len: 0.9, chFrom: null, chTo: 0 },
  // 01 Branding: the Identity Case opens and reveals the complete identity
  { from: 'branding', to: 'branding', len: 2.2, chFrom: 0, chTo: 0, build: 'case' },
  { from: 'branding', to: 'branding', len: 0.6, chFrom: 0, chTo: 0 },
  // 02 Packaging: high over the flat dieline, which folds into the box; the lid closes, opens; the family lights
  { from: 'branding', to: 'pkgTop', len: 1.3, chFrom: 0, chTo: 1, caseClose: true },
  { from: 'pkgTop', to: 'packaging', len: 2.2, chFrom: 1, chTo: 1, build: 'pkg', keys: [[0, 'pkgTop'], [0.42, 'pkgClose'], [1, 'packaging']] },
  { from: 'packaging', to: 'packaging', len: 0.6, chFrom: 1, chTo: 1 },
  // 03 Graphic Designing: the deck stands, then the layers rise back to front
  { from: 'packaging', to: 'graphic', len: 1.3, chFrom: 1, chTo: 2 },
  { from: 'graphic', to: 'graphic', len: 1.8, chFrom: 2, chTo: 2, build: 'gfx' },
  { from: 'graphic', to: 'graphic', len: 0.6, chFrom: 2, chTo: 2 },
  // 04 Digital & Social: the key visual, the lines out to both disciplines, both rise together, the rings
  { from: 'graphic', to: 'digital', len: 1.3, chFrom: 2, chTo: 3, ecoApproach: true },
  { from: 'digital', to: 'digital', len: 1.8, chFrom: 3, chTo: 3, build: 'eco' },
  { from: 'digital', to: 'digital', len: 0.6, chFrom: 3, chTo: 3 },
  // 05 Website: the lid opens on arrival; then close-ups follow the build from wireframe to UI to code to devices
  { from: 'digital', to: 'website', len: 1.3, chFrom: 3, chTo: 4, webLid: true },
  {
    from: 'website',
    to: 'website',
    len: 3.0,
    chFrom: 4,
    chTo: 4,
    build: 'web',
    keys: [[0, 'website'], [0.2, 'webWire'], [0.4, 'webUI'], [0.52, 'webCode'], [0.64, 'webCode'], [0.88, 'webResp'], [1, 'website']],
  },
  { from: 'website', to: 'website', len: 0.6, chFrom: 4, chTo: 4 },
  // 06 Ads & Campaigns: the maquettes stand up, the phone wakes, the campaign wall lights section by section
  { from: 'website', to: 'adsNear', len: 1.4, chFrom: 4, chTo: 5 },
  { from: 'adsNear', to: 'ads', len: 1.8, chFrom: 5, chTo: 5, build: 'ads', keys: [[0, 'adsNear'], [0.35, 'adsNear'], [1, 'ads']] },
  { from: 'ads', to: 'ads', len: 1.0, chFrom: 5, chTo: 5 },
]

export const SEG_START = SEGMENTS.map((_, i) => SEGMENTS.slice(0, i).reduce((sum, s) => sum + s.len, 0))
export const TOTAL = SEG_START[SEG_START.length - 1] + SEGMENTS[SEGMENTS.length - 1].len

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** The segment at p, and the position within it (0–1). */
export function locate(p: number): { i: number; u: number } {
  const q = Math.min(Math.max(p, 0), TOTAL)
  for (let i = 0; i < SEGMENTS.length; i++) {
    const end = SEG_START[i] + SEGMENTS[i].len
    if (q <= end || i === SEGMENTS.length - 1) return { i, u: clamp01((q - SEG_START[i]) / SEGMENTS[i].len) }
  }
  return { i: SEGMENTS.length - 1, u: 1 }
}

/** Where each chapter is complete and at rest (the rail jumps here). */
export function holdP(ch: number): number {
  const i = SEGMENTS.findIndex((s) => s.chFrom === ch && s.chTo === ch && !s.build)
  return SEG_START[i] + SEGMENTS[i].len * 0.4
}

/** Progress (0–1) of one chapter animation at p. */
export function buildAt(kind: Build, p: number): number {
  const { i, u } = locate(p)
  const b = SEGMENTS.findIndex((s) => s.build === kind)
  return i < b ? 0 : i === b ? u : 1
}

export type Overlay = { panel: number | null; panelVis: number; active: number | null; cue: number }

export function overlayAt(p: number): Overlay {
  const { i, u } = locate(p)
  const s = SEGMENTS[i]
  let panel: number | null = null
  let panelVis = 0
  if (s.chFrom === s.chTo) {
    panel = s.chTo
    panelVis = s.chTo === null ? 0 : 1
  } else if (u < 0.5) {
    panel = s.chFrom
    panelVis = s.chFrom === null ? 0 : 1 - smooth(0, 0.3, u)
  } else {
    panel = s.chTo
    panelVis = s.chTo === null ? 0 : smooth(0.62, 0.92, u)
  }
  const active = s.chFrom === s.chTo ? s.chTo : u < 0.5 ? s.chFrom : s.chTo
  return { panel, panelVis, active, cue: 1 - smooth(0, 0.55, p) }
}

/** Reduced motion: each region of the scroll shows its chapter's finished composition (no camera moves). */
const ANCHORS = [0, ...[0, 1, 2, 3, 4, 5].map(holdP)]
export function reducedP(p: number): number {
  let best = ANCHORS[0]
  for (let k = 1; k < ANCHORS.length; k++) if (p >= (ANCHORS[k - 1] + ANCHORS[k]) / 2) best = ANCHORS[k]
  return best
}
