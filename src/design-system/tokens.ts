/**
 * JavaScript mirror of the design tokens in src/styles/tokens.css, for code that can't read CSS:
 * Motion transitions, GSAP timelines, Three.js / R3F materials and matchMedia.
 *
 * Keep in sync with tokens.css. `npm run check:tokens` verifies palette, breakpoints,
 * durations and easings match.
 */

/** Exact brand book palette (p.05). */
export const palette = {
  midnightBlack: '#050609',
  deepNavy: '#07152E',
  sapphireBlue: '#123FA8',
  electricBlue: '#087BEE',
  cyanAccent: '#00C8F0',
  pureWhite: '#FFFFFF',
  coolGrey: '#B8BCC5',
} as const

export type PaletteName = keyof typeof palette

/**
 * Functional UI colours for status feedback. NOT part of the brand palette: never use them in
 * graphics, ribbons or 3D scenes. Success uses palette.cyanAccent (palette.sapphireBlue on white).
 */
export const functional = {
  errorOnDark: '#FF5C6C',
  errorOnLight: '#B4232F',
  warningOnDark: '#F5B547',
  warningOnLight: '#8A5300',
} as const

/** The approved gradient sequence: Deep Navy → Sapphire Blue → Electric Blue → Cyan. */
export const brandGradient = [
  { color: palette.deepNavy, stop: 0 },
  { color: palette.sapphireBlue, stop: 0.36 },
  { color: palette.electricBlue, stop: 0.7 },
  { color: palette.cyanAccent, stop: 1 },
] as const

/** Min-width breakpoints in px (CSS uses the same values in rem). */
export const breakpoints = {
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const

export type Breakpoint = keyof typeof breakpoints

/** Media queries for matchMedia / gsap.matchMedia. */
export const media = {
  sm: `(width >= ${breakpoints.sm / 16}rem)`,
  md: `(width >= ${breakpoints.md / 16}rem)`,
  lg: `(width >= ${breakpoints.lg / 16}rem)`,
  xl: `(width >= ${breakpoints.xl / 16}rem)`,
  '2xl': `(width >= ${breakpoints['2xl'] / 16}rem)`,
  reducedMotion: '(prefers-reduced-motion: reduce)',
  fullMotion: '(prefers-reduced-motion: no-preference)',
  finePointer: '(hover: hover) and (pointer: fine)',
} as const

/** Durations in milliseconds. Motion and GSAP take seconds: use `seconds()`. */
export const duration = {
  instant: 100,
  fast: 180,
  base: 280,
  moderate: 450,
  slow: 700,
  cinematic: 1200,
} as const

export const seconds = (ms: number) => ms / 1000

/** Exits run at ~65% of the matching enter duration. */
export const exitDuration = (enterMs: number) => Math.round(enterMs * 0.65)

/** Cubic-bezier control points, usable directly as a Motion `ease`. */
export const ease = {
  out: [0.16, 1, 0.3, 1],
  in: [0.7, 0, 0.84, 0],
  inOut: [0.65, 0, 0.35, 1],
  standard: [0.2, 0, 0, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>

/** Closest built-in GSAP eases to the curves above (no plugin needed). */
export const gsapEase = {
  out: 'expo.out',
  in: 'expo.in',
  inOut: 'power3.inOut',
  standard: 'power2.out',
  linear: 'none',
} as const

/** Motion springs. Low bounce keeps movement cinematic rather than playful. */
export const spring = {
  /** Default for interactive UI: responsive, settles without overshoot you can see. */
  responsive: { type: 'spring', visualDuration: 0.35, bounce: 0.1 },
  /** Larger elements, panels, layout changes. */
  gentle: { type: 'spring', visualDuration: 0.6, bounce: 0 },
} as const

export const stagger = {
  /** Per-item delay in ms. */
  step: 40,
  /** Cap on a whole staggered group, so long lists don't drag. */
  maxTotal: 400,
} as const

/** Travel distances for reveal / exit translations, in px. */
export const distance = {
  sm: 8,
  md: 24,
  lg: 48,
} as const

/**
 * Scroll-driven 3D experience (homepage). See DESIGN-SYSTEM.md §8.
 * Scroll position is the single source of truth for scene progress: down advances, up reverses,
 * stopping holds. No autoplay, no snapping.
 */
export const experience = {
  /** Seconds the scene takes to catch up with the scroll position (GSAP ScrollTrigger `scrub`). Small, so a stop reads as a hold. */
  scrubSmoothing: 0.6,
  /** Device pixel ratio cap for the WebGL canvas. */
  maxDpr: 2,
} as const

export const zIndex = {
  below: -1,
  base: 0,
  raised: 10,
  sticky: 100,
  header: 200,
  overlay: 300,
  modal: 400,
  toast: 500,
} as const
