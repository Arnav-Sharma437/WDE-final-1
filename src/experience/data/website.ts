/**
 * Scene 08 · the WDE website on the desk: what the screens show and the devices that show it. Pure data,
 * shared by the station (stations/S08.tsx) and the renderer (scripts/render-web.mjs), so the frames on
 * the laptop, tablet and phone are captured exactly as the station plays them.
 *
 * The website is this project's own, current homepage, the Pavilion (src/experience/pavilion/): the opening
 * (the original logo on the table's drum, the site header and the "Scroll to explore" cue), then the first scroll
 * (the camera spirals out over the Hexagon Pavilion and settles on chapter 01, Branding, with its text panel).
 * Frames are captured from the running site (WebGL on), never redrawn. Sizes are CSS px at each device's viewport.
 */
import { LAP } from './world.ts'

/** Tour positions (screens, src/experience/pavilion/timeline.ts) of the laptop's frames: the opening, then the
 * first scroll out to chapter 01 at rest. */
export const FRAMES = [0, 0.85, 1.85, 2.75, 3.6, 6.49] as const

/** The laptop's frames are packed 3 × 2 into one texture, each 960 × 600 (the 1280 × 800 render, scaled). */
export const ATLAS = { cols: 3, rows: 2, cellW: 960, cellH: 600 } as const

/** Device viewports (CSS px) and render scale. */
export const VIEWPORTS = {
  laptop: { w: 1280, h: 800, dpr: 1 },
  tablet: { w: 834, h: 1194, dpr: 1 },
  phone: { w: 390, h: 844, dpr: 2 },
} as const

/**
 * The 08 → 09 hero area (Revision C): 300 × 150 mm under the 12 mm band at the top of the laptop's
 * 302 × 189 mm screen. In the 1280 × 800 opening frame that is this rectangle, which holds the centred
 * logo lockup; Scene 09's billboard will carry the same crop (rendered as hero-2x1.png).
 */
export const HERO_CROP = (() => {
  const pxX = VIEWPORTS.laptop.w / LAP.activeW
  const pxY = VIEWPORTS.laptop.h / LAP.activeH
  const w = LAP.heroW * pxX
  const h = LAP.heroH * pxY
  return { x: (VIEWPORTS.laptop.w - w) / 2, y: LAP.navH * pxY, w, h }
})()

/** Tablet (11", 178 × 250 × 6 mm, 12 mm corners) and its screen, sized to the 834 × 1194 viewport. */
export const TABLET = { w: 0.178, h: 0.25, t: 0.006, r: 0.012, screenW: 0.162, screenH: 0.162 * (1194 / 834), lean: 15, foot: 0.012 } as const

/**
 * Scene 08 on portrait screens (the approved proposal's tablet and phone framing): the camera keeps this
 * share of the desktop frame's horizontal view (vertical-fit lenses would otherwise crop it to a sliver),
 * centred on desktop-relative x: the screen for the close-ups, the desk for the hold. Applied by the
 * stage's director with the weight journeyState().portrait.w (Scene 08 only; 0 in every other scene).
 */
export const PORTRAIT_08 = { k: { tablet: 0.9, phone: 0.86 }, aspect: { tablet: 0.7, phone: 0.46 }, c: { arrive: 0.58, close: 0.5, hold: 0.6 } } as const
