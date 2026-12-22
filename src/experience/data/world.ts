/**
 * World geometry for the homepage journey, "The Movement" (production plan, Revision C, approved).
 * Units: metres, Y up. The plate top is y = 0.
 *
 * Pure data and maths only: no three.js imports, so the build checks (scripts/check-journey.mjs)
 * run this exact file in Node.
 *
 * Sector k (1–9) is centred on azimuth α = −40°·(k−1), measured clockwise from the front (+Z).
 * Each sector has a local frame: origin at the work centre W (r = 1.05 m), +x = screen right,
 * +z = outward, toward the camera.
 */
export type V3 = [number, number, number]

export const DEG = Math.PI / 180

/** Work centre radius. */
export const WR = 1.05
/** Usable sector band (objects must stay inside it). The hub clear zone is everything inside RMIN. */
export const RMIN = 0.8
export const RMAX = 1.65
/** Half-width of a sector in degrees. */
export const HALF = 20
export const PLATE_R = 1.8
export const BEZEL_R = 1.7
export const HUB_R = 0.4
export const PEDESTAL_H = 0.75
export const HALL = { size: 20, floorY: -0.75, wallH: 7 } as const

/** Azimuth of sector k, in degrees. */
export const az = (k: number) => -40 * (k - 1)
/** Unit vector (X, Z) pointing outward at azimuth a (degrees). */
export const rhat = (a: number): [number, number] => [Math.sin(a * DEG), Math.cos(a * DEG)]
/** Local +x of a sector at azimuth a, in world (X, Z). */
export const xhat = (a: number): [number, number] => [Math.cos(a * DEG), -Math.sin(a * DEG)]

/** Sector-local (x, y, z) → world. */
export function toWorld(k: number, x: number, y: number, z: number): V3 {
  const a = az(k)
  const r = rhat(a)
  const t = xhat(a)
  return [(WR + z) * r[0] + x * t[0], y, (WR + z) * r[1] + x * t[1]]
}

/**
 * Camera model (plan §7, verified against three.js): focal lengths are vertical-fit labels.
 * vFOV = 2·atan(12 mm / f), set directly on camera.fov. Never use setFocalLength()/filmGauge.
 */
export const lensToVFov = (lens: number) => 2 * Math.atan(12 / lens)

/**
 * Laptop in sector 08 (local frame), Revision C geometry: a 14" 16:10 laptop on a 120 mm riser.
 * The lid hinges at the rear of the base; the opening angle is measured from closed (0° = flat).
 */
export const LAP = (() => {
  const riserH = 0.12
  const baseT = 0.01
  const hingeZ = -0.105
  const lidDeg = 100
  const lidT = 0.006
  const lidH = 0.215
  const bezelBottom = 0.012
  const activeW = 0.302
  const activeH = 0.189
  const navH = 0.012
  const heroW = 0.3
  const heroH = 0.15
  const hingeY = riserH + baseT
  const u = [Math.cos(lidDeg * DEG), Math.sin(lidDeg * DEG)] as const // lid direction (z, y)
  const n = [Math.sin(lidDeg * DEG), -Math.cos(lidDeg * DEG)] as const // front-face normal (z, y)
  const at = (s: number) => [hingeZ + u[0] * s + (n[0] * lidT) / 2, hingeY + u[1] * s + (n[1] * lidT) / 2] as const
  const sActive = bezelBottom + activeH / 2
  const sHero = bezelBottom + activeH - navH - heroH / 2
  const [aZ, aY] = at(sActive)
  const [hZ, hY] = at(sHero)
  return { riserH, baseT, hingeZ, hingeY, lidDeg, lidT, lidH, bezelBottom, activeW, activeH, navH, heroW, heroH, sActive, sHero, aZ, aY, hZ, hY }
})()

/** Sector 08's azimuth. The billboard stands on its inward axis, across the hall. */
export const AXIS8_DEG = 80
const [r80x, r80z] = rhat(AXIS8_DEG)
const [x80x, x80z] = xhat(AXIS8_DEG)
/** A point on the sector-08 axis at signed radius r (negative = the billboard side). */
export const onAxis8 = (r: number, y: number): V3 => [r * r80x, y, r * r80z]
/** Unit vector pointing from the plate toward the billboard (horizontal). */
export const TOWARD_BILLBOARD: V3 = [-r80x, 0, -r80z]

export const BILLBOARD = { w: 6.1, h: 3.05, dist: 9.0, y: 2.2, pos: onAxis8(-9.0, 2.2) } as const
/** 6-sheet shelter (1.2 × 1.8) and 55" display, flanking the billboard, nearer the plate. */
export const SHELTER = {
  w: 1.2,
  h: 1.8,
  cy: 0.55,
  pos: [BILLBOARD.pos[0] - 4.2 * x80x + r80x, 0.55, BILLBOARD.pos[2] - 4.2 * x80z + r80z] as V3,
}
export const DISPLAY = {
  w: 1.21,
  h: 0.68,
  cy: 0.85,
  pos: [BILLBOARD.pos[0] + 4.2 * x80x + r80x, 0.85, BILLBOARD.pos[2] + 4.2 * x80z + r80z] as V3,
}

/**
 * Scene 08 → 09 match (plan §7): the camera, the website's hero area and the billboard are
 * collinear, and the camera sits where both subtend the same angle.
 */
export const MATCH = (() => {
  const screenR = WR + LAP.hZ
  const screenY = LAP.hY
  const D = BILLBOARD.dist + screenR
  const ratio = BILLBOARD.w / LAP.heroW
  const d1 = D / (ratio - 1)
  const slope = (BILLBOARD.y - screenY) / D
  const camR = screenR + d1
  const camY = screenY - d1 * slope
  // Lens at the match: the hero fills 55% of a 16:9 frame's width.
  const hFov = 2 * Math.atan(LAP.heroW / 0.55 / 2 / d1)
  const vFov = 2 * Math.atan((Math.tan(hFov / 2) * 9) / 16)
  const lens = 12 / Math.tan(vFov / 2)
  const pullR = 3.2
  const pullY = screenY - (pullR - screenR) * slope
  const rimY = screenY - (PLATE_R - screenR) * slope
  return { screenR, screenY, D, ratio, d1, slope, camR, camY, lens, pullR, pullY, rimY }
})()

/** Scene 09 hold camera (desktop): r 3.2 m on the sector-08 axis, y 0.80, pitch −5°, 24mm. */
export const C9 = { r: 3.2, y: 0.8, pitch: -5, lens: 24 } as const
