/** The Pavilion's camera and light compositions (desktop, with a dedicated phone framing for each). */
import { LAP } from '../data/world.ts'
import { DEG } from './kit'
import { serviceAngle, trayCentre } from './Table'

type V3 = [number, number, number]
type Cam = { pos: V3; target: V3; up?: V3; lens: number }
export type Shot = Cam & { amb: number; spot: number; spotAngle: number; spotFrom: V3; spotAt: V3; portrait?: Cam }

export type { V3 }
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sc = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]

/** Camera looking at c from azimuth az (degrees, clockwise from +Z), elevation, distance. shift > 0 moves the
 * subject to the right of frame (room for the text panel on the left). */
function view(c: V3, azDeg: number, elev: number, dist: number, lens: number, shift = 0, lift = 0): Cam {
  const a = azDeg * DEG
  const dir: V3 = [Math.sin(a) * Math.cos(elev * DEG), Math.sin(elev * DEG), Math.cos(a) * Math.cos(elev * DEG)]
  const right: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const up: V3 = [-Math.sin(elev * DEG) * Math.sin(a), Math.cos(elev * DEG), -Math.sin(elev * DEG) * Math.cos(a)]
  return { pos: add(c, sc(dir, dist)), target: add(add(c, sc(right, -shift * dist)), sc(up, -lift * dist)), lens }
}

function chapter(i: number, o: { ty: number; elev: number; dist: number; lens?: number; yaw?: number; shift?: number; fwd?: number; pd?: number; pe?: number }): Shot {
  const c0 = trayCentre(i)
  const a = serviceAngle(i) * DEG
  const c: V3 = [c0[0] + Math.sin(a) * (o.fwd ?? 0), o.ty, c0[2] + Math.cos(a) * (o.fwd ?? 0)]
  const az = serviceAngle(i) + (o.yaw ?? 0)
  return {
    ...view(c, az, o.elev, o.dist, o.lens ?? 52, o.shift ?? 0.2),
    // phone: its own framing per chapter (distance, elevation), objects placed just above the text panel
    portrait: view(c, az, o.elev + (o.pe ?? 8), o.dist * (o.pd ?? 1.0), (o.lens ?? 52) * 0.62, 0, 0.07),
    amb: 0.9,
    spot: 9,
    spotAngle: 0.38,
    spotFrom: [c0[0] * 1.6, 2.8, c0[2] * 1.6],
    spotAt: [c0[0], 0, c0[2]],
  }
}



/**
 * A point of an exhibit in world space: exhibit-local (x, y, z) inside display area i, placed with the same offset
 * and scale as Exhibits.tsx (local +z points out of the table, toward the viewer).
 */
function exhibitPoint(i: number, off: readonly [number, number], s: number, l: V3): V3 {
  const c = trayCentre(i)
  const th = serviceAngle(i) * DEG
  const x = off[0] + s * l[0]
  const z = off[1] + s * l[2]
  return [c[0] + x * Math.cos(th) + z * Math.sin(th), s * l[1], c[2] - x * Math.sin(th) + z * Math.cos(th)]
}
const PKG = { off: [0.02, -0.12] as const, s: 1.55 }
const WEB = { off: [-0.06, -0.2] as const, s: 1.45 }
const ADS = { off: [0, -0.02] as const, s: 1.2 }
const ECO = { off: [0, -0.02] as const, s: 1 }
/** Phone framing of one Digital & Social area (side -1 Social, +1 Digital), square on to its tray. */
function phoneArea(side: -1 | 1): Shot {
  const c = exhibitPoint(3, ECO.off, ECO.s, [side * 0.5, 0.19, -0.1])
  const v = view(c, serviceAngle(3) - side * 8, 27, 2.75, 30, 0, 0.06)
  return { ...v, portrait: v, amb: 0.9, spot: 9, spotAngle: 0.38, spotFrom: [0, 2.8, -2.3], spotAt: trayCentre(3) }
}
/** A close-up of an exhibit: desktop frames it right of the text panel, phones above the bottom panel. */
function close(i: number, c: V3, o: { yaw?: number; elev: number; dist: number; lens: number; shift?: number; pDist: number; pLens?: number; amb?: number }): Shot {
  const az = serviceAngle(i) + (o.yaw ?? 0)
  const c0 = trayCentre(i)
  return {
    ...view(c, az, o.elev, o.dist, o.lens, o.shift ?? 0.17),
    portrait: view(c, az, o.elev + 4, o.pDist, o.pLens ?? 30, 0, 0.12),
    amb: o.amb ?? 0.9,
    spot: 9,
    spotAngle: 0.36,
    spotFrom: [c0[0] * 1.6, 2.8, c0[2] * 1.6],
    spotAt: [c0[0], 0, c0[2]],
  }
}

export const SHOTS: Record<string, Shot> = {
  // Opening: an angled, low-light close-up of the drum: the logo, the aluminium crown and the table falling away below.
  // Then one continuous clockwise spiral rises out to the studio and settles on Branding; the room light comes up.
  open1: { ...view([0, 0.2, 0.02], 16, 46, 2.35, 38), amb: 0.38, spot: 6, spotAngle: 0.55, spotFrom: [-2.4, 1.3, 0.2], spotAt: [0, 0.2, 0], portrait: view([0, 0.2, 0.02], 12, 52, 3.4, 34) },
  open2: { ...view([0, 0.05, 0.1], 11, 54, 3.6, 32), amb: 0.6, spot: 6, spotAngle: 0.6, spotFrom: [-2.2, 2.2, 1.4], spotAt: [0, 0.15, 0], portrait: view([0, 0.05, 0.1], 18, 60, 5.0, 30) },
  open3: { ...view([0, -0.1, 0.2], 5, 36, 5.0, 22), amb: 0.9, spot: 7, spotAngle: 0.5, spotFrom: [0, 2.7, 1.6], spotAt: trayCentre(0), portrait: view([0, -0.1, 0.2], 6, 44, 6.2, 22) },
  open4: { ...view([0, 0.15, 1.2], 2, 34, 2.9, 26), amb: 0.95, spot: 8, spotAngle: 0.42, spotFrom: [0, 2.7, 1.9], spotAt: trayCentre(0), portrait: view([0, 0.15, 1.2], 2, 40, 4.0, 26) },
  // Six chapters
  branding: chapter(0, { ty: 0.2, elev: 32, dist: 3.55, lens: 48, shift: 0.17 }),
  packaging: chapter(1, { ty: 0.16, elev: 27, dist: 3.1, yaw: 5, shift: 0.17 }),
  graphic: chapter(2, { ty: 0.3, elev: 16, dist: 2.5, lens: 40, yaw: 3, shift: 0.18 }),
  digital: chapter(3, { ty: 0.22, elev: 21, dist: 3.95, lens: 48, shift: 0.15, pd: 1.2, pe: 38 }),
  website: chapter(4, { ty: 0.22, elev: 16, dist: 3.2, yaw: 2, shift: 0.17 }),
  ads: chapter(5, { ty: 0.42, elev: 11, dist: 3.2, lens: 32, shift: 0.16, pd: 0.9 }),
  // 02 Packaging: high over the flat dieline, then closer as the walls rise
  pkgTop: close(1, exhibitPoint(1, PKG.off, PKG.s, [-0.05, 0.0, 0.14]), { yaw: 4, elev: 64, dist: 1.75, lens: 45, pDist: 2.5, pLens: 32 }),
  pkgClose: close(1, exhibitPoint(1, PKG.off, PKG.s, [-0.05, 0.05, 0.1]), { yaw: 10, elev: 34, dist: 1.35, lens: 45, pDist: 2.0, pLens: 32 }),
  // 05 Website close-ups, following the build: wireframe (acrylic + screen), the UI, the code, the devices
  webWire: close(4, exhibitPoint(4, WEB.off, WEB.s, [-0.15, 0.15, 0.04]), { yaw: -10, elev: 12, dist: 1.4, lens: 40, shift: 0.08, pDist: 2.0 }),
  webUI: close(4, exhibitPoint(4, WEB.off, WEB.s, [0, LAP.aY, LAP.aZ]), { elev: 8, dist: 0.82, lens: 40, shift: 0.16, pDist: 1.36 }),
  webCode: close(4, exhibitPoint(4, WEB.off, WEB.s, [0, LAP.aY, LAP.aZ]), { elev: 8, dist: 0.62, lens: 40, shift: 0.16, pDist: 1.15 }),
  webResp: close(4, exhibitPoint(4, WEB.off, WEB.s, [0.18, 0.14, 0.18]), { yaw: 6, elev: 12, dist: 1.6, lens: 45, pDist: 2.3, pLens: 32 }),
  // 06 Ads: close to the table's campaign pieces before the camera pulls back to the lit campaign wall
  adsNear: close(5, exhibitPoint(5, ADS.off, ADS.s, [0.1, 0.16, -0.08]), { elev: 16, dist: 1.9, lens: 40, pDist: 2.6, amb: 0.8 }),
  // Phone only: the Digital & Social chapter pans from the Social Media Marketing area to the Digital Marketing area
  digitalM1: phoneArea(-1),
  digitalM2: phoneArea(1),
}
