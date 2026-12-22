/**
 * The WDE logo: one definition for the whole site. Every logo on the website (header, footer, the journey's
 * opening and header lockup) comes from these files, and the 3D journey's logo textures come from the same
 * master (src/experience/data/assets.ts).
 *
 * Master: brand/originals/WDE_Logo_Master.webp, the final logo supplied by the client on 23 Nov 2026, for
 * dark backgrounds, on a transparent canvas. The files below are that artwork with only the empty canvas
 * trimmed, scaled uniformly (scripts/brand-assets.mjs, `npm run brand:assets`). Never redraw, recolour,
 * crop, stretch or distort it. No light-background version has been supplied, so there is none here.
 */
const DIR = '/brand/logo/'

/** Trimmed artwork size of the master, in pixels. */
export const LOGO_ARTWORK = { width: 1730, height: 711 } as const

/** Width ÷ height of the logo. Every rendering keeps exactly this shape. */
export const LOGO_ASPECT = LOGO_ARTWORK.width / LOGO_ARTWORK.height

export const LOGO = {
  /** Default file (960 px wide). */
  src: `${DIR}wde-logo-white-960.webp`,
  srcSet: `${DIR}wde-logo-white-480.webp 480w, ${DIR}wde-logo-white-960.webp 960w, ${DIR}wde-logo-white-full.webp ${LOGO_ARTWORK.width}w`,
  /** PNG at the master's full width, for renderers that need PNG (the Scene 07 campaign creatives). */
  fullPng: `${DIR}wde-logo-white-full.png`,
} as const

/** Height in CSS pixels for a given width, keeping the logo's exact shape. */
export const logoHeight = (width: number) => Math.round(width / LOGO_ASPECT)

/**
 * Concept 02: the original BLACK logo for white and light backgrounds (brand/originals/WDE_Logo_Black_Transparent.png,
 * trimmed of empty canvas and scaled uniformly; never redrawn or recoloured). The white master above is for dark
 * backgrounds.
 */
export const LOGO_BLACK_ARTWORK = { width: 5407, height: 2234 } as const
export const LOGO_BLACK = {
  src: `${DIR}wde-logo-black-960.webp`,
  srcSet: `${DIR}wde-logo-black-480.webp 480w, ${DIR}wde-logo-black-960.webp 960w, ${DIR}wde-logo-black-full.webp 1730w`,
  aspect: LOGO_BLACK_ARTWORK.width / LOGO_BLACK_ARTWORK.height,
} as const
