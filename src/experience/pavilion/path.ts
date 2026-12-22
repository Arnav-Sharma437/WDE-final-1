/**
 * The camera, light and exhibit state at scroll position p: a pure function (browser only, uses the shots).
 * The camera orbits the table around its axis between compositions (cylindrical interpolation), so it never cuts
 * through the table; every move is eased in and out.
 */
import { SHOTS, type Shot, type V3 } from './shots'
import { SEGMENTS, buildAt, locate } from './timeline'

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
function cyl(a: V3, b: V3, t: number): V3 {
  const ta = Math.atan2(a[0], a[2])
  const tb = Math.atan2(b[0], b[2])
  let d = tb - ta
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  const r = lerp(Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2]), t)
  const th = ta + d * t
  return [r * Math.sin(th), lerp(a[1], b[1], t), r * Math.cos(th)]
}
const lin = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/** Camera + light, and the progress of every chapter animation. */
export type Frame = {
  shot: Shot
  /** Identity Case (opens in Branding, closes on the way to Packaging). */
  caseT: number
  /** Campaign Table. */
  ecoT: number
  /** Packaging fold (station S03 Develop). */
  pkgD: number
  /** Graphic Designing layers (station S05 Develop). */
  gfxD: number
  /** Website: lid (S08 Transform) and build (S08 Develop). */
  webT: number
  webD: number
  /** Ads & Campaigns reveal (maquettes, phone, campaign wall). */
  adsT: number
}

const CASE_CLOSE = SEGMENTS.findIndex((s) => s.caseClose)
const ECO_BUILD = SEGMENTS.findIndex((s) => s.build === 'eco')
const ECO_APPROACH = SEGMENTS.findIndex((s) => s.ecoApproach)
const WEB_LID = SEGMENTS.findIndex((s) => s.webLid)

/** The two compositions the camera is between at (segment i, position u), and the position between them. */
function names(i: number, u: number, portrait: boolean): [string, string, number] {
  const s = SEGMENTS[i]
  // Phones: the Digital & Social chapter holds on the Social area, pans across, then holds on the Digital area.
  if (portrait && s.build === 'eco') return ['digitalM1', 'digitalM2', Math.min(1, Math.max(0, (u - 0.25) / 0.5))]
  if (portrait && (s.from === 'digital' || s.to === 'digital')) {
    const map = (n: string, role: 'from' | 'to') => (n !== 'digital' ? n : i < ECO_BUILD ? 'digitalM1' : i > ECO_BUILD ? 'digitalM2' : role === 'from' ? 'digitalM1' : 'digitalM2')
    return [map(s.from, 'from'), map(s.to, 'to'), u]
  }
  if (s.keys) {
    for (let k = 0; k < s.keys.length - 1; k++) {
      const [a, na] = s.keys[k]
      const [b, nb] = s.keys[k + 1]
      if (u <= b || k === s.keys.length - 2) return [na, nb, b > a ? Math.min(1, Math.max(0, (u - a) / (b - a))) : 1]
    }
  }
  return [s.from, s.to, u]
}

export function frameAt(p: number, portrait: boolean): Frame {
  const { i, u } = locate(p)
  const [fa, fb, uu] = names(i, u, portrait)
  const e = ease(uu)
  const A = SHOTS[fa]
  const B = SHOTS[fb]
  const a = portrait && A.portrait ? A.portrait : A
  const b = portrait && B.portrait ? B.portrait : B
  const shot: Shot = {
    pos: cyl(a.pos, b.pos, e),
    target: cyl(a.target, b.target, e),
    lens: lerp(a.lens, b.lens, e),
    amb: lerp(A.amb, B.amb, e),
    spot: lerp(A.spot, B.spot, e),
    spotAngle: lerp(A.spotAngle, B.spotAngle, e),
    spotFrom: cyl(A.spotFrom, B.spotFrom, e),
    spotAt: lin(A.spotAt, B.spotAt, e),
  }
  const open = buildAt('case', p)
  const caseT = i < CASE_CLOSE ? open : i === CASE_CLOSE ? 1 - Math.min(1, u / 0.6) : 0
  const ecoT = portrait ? (i < ECO_APPROACH ? 0 : i === ECO_APPROACH ? u : 1) : buildAt('eco', p)
  const webT = i < WEB_LID ? 0 : i === WEB_LID ? Math.min(1, Math.max(0, (u - 0.35) / 0.65)) : 1
  return { shot, caseT, ecoT, pkgD: buildAt('pkg', p), gfxD: buildAt('gfx', p), webT, webD: buildAt('web', p), adsT: buildAt('ads', p) }
}
