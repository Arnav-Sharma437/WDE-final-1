/**
 * The journey as a pure function of scroll: journeyState(p), p in screens (0 … TOTAL).
 *
 * Maps the 6 service chapters (+ opening + finale = 8 UI scenes) onto the 9 physical stations
 * seated clockwise around the table (`st[0..10]`):
 *   Opening -> 01 Branding (S01 Book -> S02 Logo -> S04 Collaterals & Print)
 *           -> 02 Packaging (S03 Obscura Box)
 *           -> 03 Graphic Designing (S05 Acrylic Display)
 *           -> 04 Digital & Social Media Marketing (S06 Social Phone -> S07 "Be Found." Rail)
 *           -> 05 Website Design & Development (S08 Laptop, Tablet, Phone)
 *           -> 06 Ads & Campaigns (S09 Magazine & Phone + Hall Billboard)
 *           -> Finale (Hub Ecosystem Overview)
 */
import { SCENES, STATIONS } from './scenes.ts'
import { PORTRAIT_08 } from './website.ts'
import { DOCK, POST_MATCH } from './social.ts'
import {
  BILLBOARD,
  C9,
  DEG,
  LAP,
  MATCH,
  TOWARD_BILLBOARD,
  az,
  lensToVFov,
  onAxis8,
  rhat,
  toWorld,
  type V3,
} from './world.ts'

/**
 * Exhibit mode (the Pavilion homepage): each approved exhibit is shown complete on its own display area, so the
 * old journey's hand-over effects into the next station must not run. Stations read the next station's progress
 * through nextSt(); in exhibit mode it reports "not started".
 */
export const handover = { off: false }
export const nextSt = (s: { st: [number, number][] }, i: number): [number, number] => (handover.off ? [0, 0] : s.st[i])

export const PORTRAIT_09 = { k: { tablet: 0.75, phone: 0.52 } } as const

// ── Small maths ───────────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
/** Rotate a vector around the vertical Y axis matching Three.js Matrix4.makeRotationY(theta). */
export function rotateY(v: V3, theta: number): V3 {
  if (Math.abs(theta) < 1e-9) return v
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]

// ── Pacing (8 UI windows: 0 = opening, 1..6 = services, 7 = finale) ──────────
export type Window = { start: number; tEnd: number; dEnd: number; end: number }
export const WINDOWS: readonly Window[] = (() => {
  let acc = 0
  return SCENES.map((s) => {
    const w = { start: acc, tEnd: acc + s.pace[0], dEnd: acc + s.pace[0] + s.pace[1], end: acc + s.pace[0] + s.pace[1] + s.pace[2] }
    acc = w.end
    return w
  })
})()
export const TOTAL = WINDOWS[WINDOWS.length - 1].end
export const FINALE = SCENES.length - 1

// ── Camera ────────────────────────────────────────────────────────────────────
export type Pose = { pos: V3; target: V3; up: V3; lens: number }
const UP_Y: V3 = [0, 1, 0]

function orbit(target: V3, a: number, e: number, d: number, lens: number): Pose {
  const ca = Math.cos(e * DEG)
  const pos: V3 = [target[0] + d * ca * Math.sin(a * DEG), target[1] + d * Math.sin(e * DEG), target[2] + d * ca * Math.cos(a * DEG)]
  const up: V3 = [-Math.sin(e * DEG) * Math.sin(a * DEG), Math.cos(e * DEG), -Math.sin(e * DEG) * Math.cos(a * DEG)]
  return { pos, target, up, lens }
}

/** A physical station's hold pose from `STATIONS[k]`. */
export function holdStationPose(k: number): Pose {
  const s = STATIONS[k]
  const c = s.cam!
  const hd = c.dist * Math.cos(c.elev * DEG)
  const lx = c.t[0] + hd * Math.sin(c.yaw * DEG)
  const lz = c.t[2] + hd * Math.cos(c.yaw * DEG)
  return {
    pos: toWorld(s.k, lx, c.t[1] + c.dist * Math.sin(c.elev * DEG), lz),
    target: toWorld(s.k, c.t[0], c.t[1], c.t[2]),
    up: UP_Y,
    lens: c.lens,
  }
}

function shiftLocalX(p: Pose, k: number, dx: number): Pose {
  const a = az(k) * DEG
  const t: V3 = [Math.cos(a) * dx, 0, -Math.sin(a) * dx]
  return { ...p, pos: add(p.pos, t), target: add(p.target, t) }
}

const FRAME_ASPECT = 16 / 9
function framedZone(p: Pose, z: readonly [number, number, number, number]): Pose {
  const cx = (z[0] + z[2] / 2) / 100
  const cy = (z[1] + z[3] / 2) / 100
  const v: V3 = [p.target[0] - p.pos[0], p.target[1] - p.pos[1], p.target[2] - p.pos[2]]
  const d = Math.hypot(v[0], v[1], v[2])
  const f = norm(v)
  const r = norm([f[1] * p.up[2] - f[2] * p.up[1], f[2] * p.up[0] - f[0] * p.up[2], f[0] * p.up[1] - f[1] * p.up[0]])
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const tv = Math.tan(lensToVFov(p.lens) / 2)
  const ax = (cx - 0.5) * 2 * tv * FRAME_ASPECT
  const ay = (0.5 - cy) * 2 * tv
  return { ...p, target: add(p.target, add(scale(r, -ax * d), scale(u, -ay * d))) }
}

function cyl(a: V3, b: V3, t: number): V3 {
  const ta = Math.atan2(a[0], a[2])
  const tb = Math.atan2(b[0], b[2])
  let dt = tb - ta
  while (dt > Math.PI) dt -= 2 * Math.PI
  while (dt < -Math.PI) dt += 2 * Math.PI
  const th = ta + dt * t
  const r = lerp(Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2]), t)
  return [r * Math.sin(th), lerp(a[1], b[1], t), r * Math.cos(th)]
}
function blend(a: Pose, b: Pose, t: number): Pose {
  return { pos: cyl(a.pos, b.pos, t), target: cyl(a.target, b.target, t), up: norm(lerpV(a.up, b.up, t)), lens: lerp(a.lens, b.lens, t) }
}
function straight(a: Pose, b: Pose, t: number): Pose {
  return { pos: lerpV(a.pos, b.pos, t), target: lerpV(a.target, b.target, t), up: norm(lerpV(a.up, b.up, t)), lens: lerp(a.lens, b.lens, t) }
}

type Segment = { p0: number; p1: number; at: (u: number) => Pose }

// ── Signature transition constants ────────────────────────────────────────────
export type FlatLogo = { centre: V3; axis: V3; width: number }
export const MATCH_AT = 0.45
export const TRACK_02 = 0.06
export const MATCH_09 = 0.35

/** Scene 05 -> 06 (Website vs Ads): hide S09 desk during S08, restore before match. */
export const station09Shown = (p: number) => {
  const a = WINDOWS[5], b = WINDOWS[6]
  return !(p > a.start && p < b.start + MATCH_09 * (b.tEnd - b.start))
}
export const hall09Level = (p: number) => {
  const a = WINDOWS[5], b = WINDOWS[6]
  return p <= a.start ? 1 : ease(seg(p, b.start, b.start + MATCH_09 * (b.tEnd - b.start)))
}

export const DEV_08 = {
  lid: 0.16, wire: 0.28, ui: 0.45, code: 0.54, resp: 0.82,
  acrylic: [0.12, 0.28], wipe: [0.28, 0.36], scroll: [0.38, 0.5], toCode: [0.5, 0.54], fromCode: [0.64, 0.69], tablet: [0.7, 0.78], phone: [0.78, 0.86],
  statement: [0.72, 0.95],
} as const

export const CLOSE_08 = (() => {
  const across = (d: number) => 2 * d * Math.tan(lensToVFov(50) / 2) * (16 / 9)
  const at = (share: number) => LAP.activeW / share / across(1)
  return { ui: at(0.58), code: at(0.7), uiShare: 0.58, codeShare: 0.7 } as const
})()

export const HANDOVER_0506 = { share: 0.3, closeUp: 0.6 } as const
export const PROOF4_TOP_DIST = 1.2
export const HANDOVER_0203 = { register: 0.3, reveal: 0.56, press: 0.9, settle: 0.95, type: 0.86 } as const

export function localPose(k: number, t: V3, yaw: number, elev: number, dist: number, lens: number): Pose {
  const hd = dist * Math.cos(elev * DEG)
  return {
    pos: toWorld(k, t[0] + hd * Math.sin(yaw * DEG), t[1] + dist * Math.sin(elev * DEG), t[2] + hd * Math.cos(yaw * DEG)),
    target: toWorld(k, t[0], t[1], t[2]),
    up: [0, 1, 0],
    lens,
  }
}

export function hermitePoses(pts: { t: number; pose: Pose; m?: number[] }[], p: number): Pose {
  const n = pts.length
  let k = 0
  while (k < n - 2 && p > pts[k + 1].t) k++
  const vec = (q: Pose) => [...q.pos, ...q.target, q.lens]
  const V = pts.map((x) => vec(x.pose))
  const tan = (i: number) =>
    pts[i].m ?? (i === 0 || i === n - 1 ? V[i].map(() => 0) : V[i].map((_, c) => (V[i + 1][c] - V[i - 1][c]) / (pts[i + 1].t - pts[i - 1].t)))
  const h = pts[k + 1].t - pts[k].t
  const s = Math.min(1, Math.max(0, (p - pts[k].t) / h))
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2
  const m0 = tan(k), m1 = tan(k + 1)
  const r = V[k].map((_, c) => h00 * V[k][c] + h10 * h * m0[c] + h01 * V[k + 1][c] + h11 * h * m1[c])
  return { pos: [r[0], r[1], r[2]], target: [r[3], r[4], r[5]], up: [0, 1, 0], lens: r[6] }
}

const GLIDE_LENS = 45
const GLIDE_LIFT = 0.25

/** S01 brand book lockup (k=1) -> S02 inlaid plinth lockup (k=2) match. */
export const LOGO_MATCH = (() => {
  const book = STATIONS[1].objects[1]
  const th = -book[6] * DEG
  const u = (0.528 + 0.915) / 2
  const v = (0.172 + 0.393) / 2
  const ox = (u - 0.5) * book[4]
  const oz = (v - 0.5) * book[5]
  const lx = book[2] + ox * Math.cos(th) + oz * Math.sin(th)
  const lz = book[3] - ox * Math.sin(th) + oz * Math.cos(th)
  const a1 = az(1) * DEG
  const axisBook: V3 = [Math.cos(th) * Math.cos(a1) - Math.sin(th) * Math.sin(a1), 0, -Math.cos(th) * Math.sin(a1) - Math.sin(th) * Math.cos(a1)]
  const a2 = az(2) * DEG
  return {
    book: { centre: toWorld(1, lx, 0.0282, lz), axis: norm(axisBook), width: (0.915 - 0.528) * book[4] } as FlatLogo,
    plinth: { centre: toWorld(2, 0, 0.42 + 0.0502, -0.04), axis: [Math.cos(a2), 0, -Math.sin(a2)] as V3, width: 0.18 } as FlatLogo,
  }
})()

export function projectNDC(p: Pose, P: V3): [number, number] {
  const f = norm([p.target[0] - p.pos[0], p.target[1] - p.pos[1], p.target[2] - p.pos[2]])
  const r = norm([f[1] * p.up[2] - f[2] * p.up[1], f[2] * p.up[0] - f[0] * p.up[2], f[0] * p.up[1] - f[1] * p.up[0]])
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const v: V3 = [P[0] - p.pos[0], P[1] - p.pos[1], P[2] - p.pos[2]]
  const z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]
  const t = Math.tan(lensToVFov(p.lens) / 2)
  return [(v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / z / (t * FRAME_ASPECT), (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / z / t]
}

export function logoOnScreen(p: Pose, L: FlatLogo) {
  const h = L.width / 2
  const a = projectNDC(p, [L.centre[0] - L.axis[0] * h, L.centre[1], L.centre[2] - L.axis[2] * h])
  const b = projectNDC(p, [L.centre[0] + L.axis[0] * h, L.centre[1], L.centre[2] + L.axis[2] * h])
  const c = projectNDC(p, L.centre)
  return { x: c[0], y: c[1], w: Math.hypot(b[0] - a[0], b[1] - a[1]) }
}

function matchPose(ref: Pose, from: FlatLogo, to: FlatLogo): Pose {
  const d = norm([ref.pos[0] - from.centre[0], ref.pos[1] - from.centre[1], ref.pos[2] - from.centre[2]])
  const fz: V3 = [-from.axis[2], 0, from.axis[0]]
  const lx = d[0] * from.axis[0] + d[2] * from.axis[2]
  const lz = d[0] * fz[0] + d[2] * fz[2]
  const tz: V3 = [-to.axis[2], 0, to.axis[0]]
  const dir = norm([lx * to.axis[0] + lz * tz[0], d[1], lx * to.axis[2] + lz * tz[2]])
  const want = logoOnScreen(ref, from)
  const at = (dist: number): Pose => {
    const pos = add(to.centre, scale(dir, dist))
    const base: Pose = { pos, target: to.centre, up: ref.up, lens: ref.lens }
    const f = norm([to.centre[0] - pos[0], to.centre[1] - pos[1], to.centre[2] - pos[2]])
    const r = norm([f[1] * base.up[2] - f[2] * base.up[1], f[2] * base.up[0] - f[0] * base.up[2], f[0] * base.up[1] - f[1] * base.up[0]])
    const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
    const t = Math.tan(lensToVFov(ref.lens) / 2)
    let ax = want.x * t * FRAME_ASPECT
    let ay = want.y * t
    let pose: Pose = base
    for (let k = 0; k < 12; k++) {
      pose = { ...base, target: add(to.centre, add(scale(r, -ax * dist), scale(u, -ay * dist))) }
      const c = logoOnScreen(pose, to)
      ax += (want.x - c.x) * t * FRAME_ASPECT
      ay += (want.y - c.y) * t
    }
    return pose
  }
  let lo = 0.05
  let hi = 5
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2
    if (logoOnScreen(at(mid), to).w > want.w) lo = mid
    else hi = mid
  }
  return at((lo + hi) / 2)
}

/** Key poses across all 9 physical exhibits & transitions. */
export const POSES = (() => {
  // Opening frame: signature Scene 09 wide hero angle looking across the foreground 3D table
  // straight toward the illuminated Studio We Do Effects Billboard, Shelter, and Display backdrop
  const frontLook: V3 = norm([TOWARD_BILLBOARD[0] * Math.cos(-7 * DEG), Math.sin(-7 * DEG), TOWARD_BILLBOARD[2] * Math.cos(-7 * DEG)])
  const frontPos = onAxis8(3.65, 0.96)
  const front: Pose = { pos: frontPos, target: add(frontPos, scale(frontLook, 12)), up: UP_Y, lens: 24 }
  const top: Pose = orbit([0, 0, 0], 180, 90, 5.4, 35)

  // Station holds (k = 1..9 in STATIONS order)
  const h1 = framedZone(holdStationPose(1), STATIONS[1].hero) // S01 Book
  const h2 = framedZone(holdStationPose(2), STATIONS[2].hero) // S02 Logo

  // k = 3: S04 Collaterals & Print
  const c3 = STATIONS[3].cam!
  const t3 = toWorld(3, c3.t[0], c3.t[1], c3.t[2])
  const proof3 = (e: number, dist = c3.dist): Pose => {
    const out = rhat(az(3))
    const pos: V3 = [t3[0] + out[0] * dist * Math.cos(e * DEG), t3[1] + dist * Math.sin(e * DEG), t3[2] + out[1] * dist * Math.cos(e * DEG)]
    const up: V3 = [-out[0] * Math.sin(e * DEG), Math.cos(e * DEG), -out[1] * Math.sin(e * DEG)]
    return { pos, target: t3, up, lens: c3.lens }
  }
  const top3 = proof3(90, PROOF4_TOP_DIST)
  const h3 = framedZone(proof3(c3.elev), STATIONS[3].hero)

  // k = 4: S03 Packaging
  const press4 = localPose(4, [-0.05, 0.04, 0.02], 18, 34, 1.45, 52)
  const h4 = framedZone(holdStationPose(4), STATIONS[4].hero)

  // k = 5: S05 Graphic Design
  const c5 = STATIONS[5].cam!
  const mid05 = framedZone(localPose(5, [c5.t[0], c5.t[1], c5.t[2]], 18, 20, 2.15, c5.lens), STATIONS[5].hero)
  const h5 = framedZone(holdStationPose(5), STATIONS[5].hero)

  // k = 6: S06 Social Media
  const d05 = POST_MATCH.print.width / (HANDOVER_0506.share * 2 * Math.tan(lensToVFov(50) / 2) * FRAME_ASPECT)
  const post05 = localPose(5, POST_MATCH.printLocal, 12, 6, d05, 50)
  const phone06 = matchPose(post05, POST_MATCH.print, POST_MATCH.screen)
  const back06 = localPose(6, [DOCK.x - 0.06, 0.1, DOCK.z - 0.05], -14, 9, 0.75, 60)
  const h6 = framedZone(holdStationPose(6), STATIONS[6].hero)

  // k = 7: S07 Digital Marketing & SEO ("Be Found.")
  const ring07 = localPose(7, [0.12, 0.02, -0.12], 70, 35, 2.0, 40)
  const wallStart07 = localPose(7, [0.18, 0.17, 0.36], 178, 36, 1.95, 50)
  const h7 = framedZone(holdStationPose(7), STATIONS[7].hero)

  // k = 8: S08 Website Design & Development
  const screen08: V3 = [0, LAP.aY, LAP.aZ]
  const over08 = localPose(8, [0.05, 0.1, 0.1], -30, 85, 1.4, 40)
  const lid08 = localPose(8, [-0.08, 0.18, 0.08], -2, 34, 1.25, 50)
  const wire08 = localPose(8, [-0.12, 0.16, 0.1], 2, 14, 1.1, 50)
  const ui08 = localPose(8, screen08, 0, 10, CLOSE_08.ui, 50)
  const code08 = localPose(8, screen08, 0, 10, CLOSE_08.code, 50)
  const resp08 = framedZone(localPose(8, [0.15, 0.15, 0.2], 4, 12, 1.35, 50), STATIONS[8].hero)
  const h8 = framedZone(holdStationPose(8), STATIONS[8].hero)

  // k = 9: S09 Ads & Campaigns
  const bbCentre: V3 = [BILLBOARD.pos[0], BILLBOARD.y, BILLBOARD.pos[2]]
  const match: Pose = { pos: onAxis8(MATCH.camR, MATCH.camY), target: bbCentre, up: UP_Y, lens: MATCH.lens }
  const pulled: Pose = { pos: onAxis8(MATCH.pullR, MATCH.pullY), target: bbCentre, up: UP_Y, lens: 30 }
  const c9pos = onAxis8(C9.r, C9.y)
  const look9: V3 = norm([TOWARD_BILLBOARD[0] * Math.cos(C9.pitch * DEG), Math.sin(C9.pitch * DEG), TOWARD_BILLBOARD[2] * Math.cos(C9.pitch * DEG)])
  const hold9: Pose = { pos: c9pos, target: add(c9pos, scale(look9, 12)), up: UP_Y, lens: C9.lens }
  const desk09 = localPose(9, [-0.12, 0.04, 0.09], 25, 38, 0.72, 35)

  // 01 -> 02 match over brand book
  const arrive02 = shiftLocalX(h2, 2, TRACK_02)
  const book01 = matchPose(arrive02, LOGO_MATCH.plinth, LOGO_MATCH.book)

  return {
    front,
    top,
    bbCentre,
    h1,
    book01,
    arrive02,
    h2,
    proof3,
    top3,
    h3,
    press4,
    h4,
    mid05,
    h5,
    post05,
    phone06,
    back06,
    h6,
    ring07,
    wallStart07,
    h7,
    over08,
    lid08,
    wire08,
    ui08,
    code08,
    resp08,
    h8,
    match,
    pulled,
    hold9,
    desk09,
    framedHolds: [null, h1, h3, h5, h7, h8, hold9, top] as const,
  }
})()

// ── Physical station timing windows inside chapters ───────────────────────────
const CH1 = WINDOWS[1]
const CH1_D = CH1.dEnd - CH1.tEnd
export const K1 = {
  bookEnd: CH1.tEnd + 0.22 * CH1_D,
  match0102: CH1.tEnd + 0.30 * CH1_D,
  arrive02: CH1.tEnd + 0.40 * CH1_D,
  hold02: CH1.tEnd + 0.56 * CH1_D,
  top3: CH1.tEnd + 0.72 * CH1_D,
}

const CH4 = WINDOWS[4]
const CH4_D = CH4.dEnd - CH4.tEnd
const K4 = {
  back06: CH4.tEnd + 0.18 * CH4_D,
  hold06: CH4.tEnd + 0.42 * CH4_D,
  ring07: CH4.tEnd + 0.58 * CH4_D,
  wall07: CH4.tEnd + 0.78 * CH4_D,
}

const SEGMENTS: Segment[] = (() => {
  const S: Segment[] = []
  const P = POSES
  const w = WINDOWS
  const hold = (p0: number, p1: number, pose: Pose) => S.push({ p0, p1, at: () => pose })
  const move = (p0: number, p1: number, fn: (t: number) => Pose) => S.push({ p0, p1, at: (u) => fn(ease(u)) })

  // Opening (p=0 rests at POSES.front) -> glides smoothly into Ch.01 S01 Book Hold
  move(w[0].start, w[1].tEnd, (t) => blend(P.front, P.h1, t))

  // Chapter 01 — Branding (S01 Book -> S02 Logo -> S04 Collaterals & Print)
  hold(w[1].tEnd, K1.bookEnd, P.h1)
  move(K1.bookEnd, K1.match0102, (t) => straight(P.h1, P.book01, t))
  move(K1.match0102, K1.arrive02, (t) => {
    const b = blend(P.book01, P.arrive02, t)
    const k = Math.sin(Math.PI * t)
    return { ...b, pos: [b.pos[0], b.pos[1] + GLIDE_LIFT * k, b.pos[2]], lens: b.lens - (b.lens - GLIDE_LENS) * k }
  })
  move(K1.arrive02, K1.hold02, (t) => straight(P.arrive02, P.h2, t))
  move(K1.hold02, K1.top3, (t) => blend(P.h2, P.top3, t))
  move(K1.top3, w[1].dEnd, (t) => {
    const c3 = STATIONS[3].cam!
    const e = P.proof3(lerp(90, c3.elev, t), lerp(PROOF4_TOP_DIST, c3.dist, t))
    const fr = framedZone(e, STATIONS[3].hero)
    return { ...e, target: lerpV(e.target, fr.target, t) }
  })
  hold(w[1].dEnd, w[1].end, P.h3)

  // Chapter 02 — Packaging (S03 at k=4)
  move(w[2].start, w[2].tEnd, (t) => blend(P.h3, P.press4, t))
  move(w[2].tEnd, w[2].dEnd, (t) => straight(P.press4, P.h4, t))
  hold(w[2].dEnd, w[2].end, P.h4)

  // Chapter 03 — Graphic Designing (S05 at k=5)
  {
    const pts = [
      { t: w[3].start, pose: P.h4 },
      { t: w[3].tEnd, pose: P.mid05 },
      { t: w[3].dEnd, pose: P.h5 },
    ]
    S.push({ p0: w[3].start, p1: w[3].dEnd, at: (u) => hermitePoses(pts, w[3].start + u * (w[3].dEnd - w[3].start)) })
    hold(w[3].dEnd, w[3].end, P.h5)
  }

  // Chapter 04 — Digital & Social Media Marketing (S06 Social -> S07 SEO)
  {
    const tClose = w[4].start + HANDOVER_0506.closeUp * (w[4].tEnd - w[4].start)
    const pts = [
      { t: w[4].start, pose: P.h5 },
      { t: tClose, pose: P.post05 },
      { t: w[4].tEnd, pose: P.phone06 },
      { t: K4.back06, pose: P.back06 },
      { t: K4.hold06, pose: P.h6 },
      { t: K4.ring07, pose: P.ring07 },
      { t: K4.wall07, pose: P.wallStart07 },
      { t: w[4].dEnd, pose: P.h7 },
    ]
    S.push({ p0: w[4].start, p1: w[4].dEnd, at: (u) => hermitePoses(pts, w[4].start + u * (w[4].dEnd - w[4].start)) })
    hold(w[4].dEnd, w[4].end, P.h7)
  }

  // Chapter 05 — Website Design & Development (S08 at k=8)
  {
    const { start, tEnd, dEnd, end } = w[5]
    const pts = [
      { t: start, pose: P.h7 },
      { t: start + 0.8 * (tEnd - start), pose: P.over08 },
      { t: tEnd + DEV_08.lid * (dEnd - tEnd), pose: P.lid08 },
      { t: tEnd + DEV_08.wire * (dEnd - tEnd), pose: P.wire08 },
      { t: tEnd + DEV_08.ui * (dEnd - tEnd), pose: P.ui08 },
      { t: tEnd + DEV_08.code * (dEnd - tEnd), pose: P.code08 },
      { t: tEnd + DEV_08.resp * (dEnd - tEnd), pose: P.resp08 },
      { t: dEnd, pose: P.h8 },
    ]
    S.push({ p0: start, p1: dEnd, at: (u) => hermitePoses(pts, start + u * (dEnd - start)) })
    hold(dEnd, end, P.h8)
  }

  // Chapter 06 — Ads & Campaigns (S09 at k=9 + Hall)
  {
    const { start, tEnd, dEnd, end } = w[6]
    const split = start + MATCH_09 * (tEnd - start)
    move(start, split, (t) => straight(P.h8, P.match, t))
    move(split, tEnd, (t) => straight(P.match, P.pulled, t))
    move(tEnd, dEnd, (t) => straight(P.pulled, P.hold9, t))
    hold(dEnd, end, P.hold9)
  }

  // Finale (7): rise and move inward over the table to the top view
  {
    const { start, tEnd, end } = w[FINALE]
    const h9 = P.hold9
    const a0 = Math.atan2(h9.pos[0], h9.pos[2]) / DEG
    const e0 = Math.atan2(h9.pos[1], Math.hypot(h9.pos[0], h9.pos[2])) / DEG
    const d0 = Math.hypot(h9.pos[0], h9.pos[1], h9.pos[2])
    move(start, tEnd, (t) => {
      const o = orbit([0, 0, 0], lerp(a0, 180, t), lerp(e0, 90, t), lerp(d0, 5.4, t), lerp(h9.lens, 35, t))
      return { ...o, target: lerpV(h9.target, [0, 0, 0], t) }
    })
    hold(tEnd, end, P.top)
  }

  return S
})()

export function cameraAt(p: number): Pose {
  const q = Math.min(Math.max(p, 0), TOTAL)
  for (const s of SEGMENTS) if (q <= s.p1) return s.at(s.p1 > s.p0 ? (q - s.p0) / (s.p1 - s.p0) : 1)
  return SEGMENTS[SEGMENTS.length - 1].at(1)
}

// ── Physical station progresses st[0..10] ────────────────────────────────────
function stationsAt(q: number): [number, number][] {
  const w = WINDOWS
  const f = w[FINALE]
  return [
    // 0: Opening (iris starts open T0=0, closes as scroll begins; lights D0=1 immediately)
    [seg(q, 0, w[0].end), 1],
    // 1: S01 Book
    [seg(q, w[1].start, w[1].tEnd), seg(q, w[1].tEnd, K1.bookEnd)],
    // 2: S02 Logo
    [seg(q, K1.bookEnd, K1.arrive02), seg(q, K1.arrive02, K1.hold02)],
    // 3: S04 Collaterals & Print (k=3 inside Branding)
    [seg(q, K1.hold02, K1.top3), seg(q, K1.top3 - 0.1, w[1].dEnd)],
    // 4: S03 Packaging (k=4 in Ch.02)
    [seg(q, w[2].start, w[2].tEnd), seg(q, w[2].tEnd, w[2].dEnd)],
    // 5: S05 Graphic Designing (Ch.03)
    [seg(q, w[3].start, w[3].tEnd), seg(q, w[3].tEnd, w[3].dEnd)],
    // 6: S06 Social Media (first half of Ch.04)
    [seg(q, w[4].start, w[4].tEnd), seg(q, w[4].tEnd, K4.hold06)],
    // 7: S07 SEO & Digital (second half of Ch.04)
    [seg(q, K4.hold06, K4.wall07), seg(q, K4.wall07 - 0.1, w[4].dEnd)],
    // 8: S08 Website (Ch.05)
    [seg(q, w[5].start, w[5].tEnd), seg(q, w[5].tEnd, w[5].dEnd)],
    // 9: S09 Ads & Campaigns (Ch.06)
    [seg(q, w[6].start, w[6].tEnd), seg(q, w[6].tEnd, w[6].dEnd)],
    // 10: Finale
    [seg(q, f.start, f.tEnd), seg(q, f.tEnd, f.dEnd)],
  ]
}

// ── Type state ────────────────────────────────────────────────────────────────
export type TypeState = {
  /** Opening/header lockup (1) -> Finale hub (0..1 -> toHub). */
  toHeader: number
  toHub: number
  scrollCue: number
  logoBeam: number
  ui: number
  disclosure: number
  lines: number[][]
  vis: number[]
}

/** Line count per chapter UI scene (`SCENES[0..7]`): 0, 2, 2, 3, 2, 2, 2, 2. */
export const LINE_COUNTS = [0, 2, 2, 3, 2, 2, 2, 2]

function typeAt(p: number): TypeState {
  const w = WINDOWS
  const lines: number[][] = []
  const vis: number[] = []
  for (let i = 0; i < SCENES.length; i++) {
    const n = LINE_COUNTS[i]
    const { start, tEnd, dEnd } = w[i]
    let a = start + 0.15 * (tEnd - start)
    let b = tEnd + 0.35 * (dEnd - tEnd)
    if (i === 2) {
      // Packaging: statement waits for press shot to finish
      a = start + HANDOVER_0203.type * (tEnd - start)
      b = tEnd + 0.75 * (dEnd - tEnd)
    } else if (i === 3) {
      // Graphic designing: layer / by / layer
      a = tEnd + 0.2 * (dEnd - tEnd)
      b = tEnd + 0.92 * (dEnd - tEnd)
    } else if (i === 4) {
      // Digital & Social: appears cleanly as S06 opens
      a = tEnd + 0.04 * (dEnd - tEnd)
      b = tEnd + 0.55 * (dEnd - tEnd)
    } else if (i === 5) {
      // Website: waits until close-ups finish
      a = tEnd + DEV_08.statement[0] * (dEnd - tEnd)
      b = tEnd + DEV_08.statement[1] * (dEnd - tEnd)
    } else if (i === FINALE) {
      a = tEnd + 0.2 * (dEnd - tEnd)
      b = dEnd
    }
    const r = seg(p, a, b)
    lines.push(Array.from({ length: n }, (_, j) => ease(clamp01(r * n - j))))
    const next = w[i + 1]
    const exit = next ? seg(p, next.start, next.start + 0.35 * (next.tEnd - next.start)) : 0
    vis.push(n ? clamp01(seg(p, a, a + 0.18)) * (1 - exit) : 0)
  }
  const f = w[FINALE]
  return {
    toHeader: 1, // stays cleanly in the header from opening throughout chapters 01..06
    toHub: ease(seg(p, f.tEnd, f.tEnd + 0.8 * (f.dEnd - f.tEnd))),
    scrollCue: 1 - seg(p, 0, 0.28),
    logoBeam: 1 - ease(seg(p, 0, 0.5)),
    ui: 1,
    disclosure: 0,
    lines,
    vis,
  }
}

// ── Portrait framing ──────────────────────────────────────────────────────────
export type Portrait = { w: number; c: number; kt: number; kp: number; y: number; sy: number; s: number }

export type JourneyState = {
  p: number
  /** Active chapter scene index (0..7). */
  scene: number
  /** Vertical-axis turntable rotation in radians around Y. */
  tableRot: number
  /** World-space camera Y rotation offset in radians (tracks tableRot at exhibits, lags in Opening/Finale so visible spin reads clearly). */
  camRot: number
  cam: Pose
  /** Per UI chapter index 0..7: [transform, develop]. */
  ph: [number, number][]
  /** Per physical 3D station index 0..10: [transform, develop]. */
  st: [number, number][]
  type: TypeState
  portrait: Portrait
  desk: number
}

export const PORTRAIT_0107 = {
  tablet: 1.3,
  phone: 1.0,
  screenY: 0.5,
  fit: { 2: [62, 66], 6: [38, 56] } as Partial<Record<number, readonly [number, number]>>,
  short: { below: 740, range: 172, grow: 0.55, screenY: 0.475 },
} as const

const heroPortrait = (k: number): Portrait => {
  const [x, y, w, h] = STATIONS[k].hero
  const [cx, fw] = PORTRAIT_0107.fit[k] ?? [x + w / 2, w]
  return { w: 1, c: cx / 100, kt: Math.min(1, (fw / 100) * PORTRAIT_0107.tablet), kp: (fw / 100) * PORTRAIT_0107.phone, y: (y + h / 2) / 100, sy: PORTRAIT_0107.screenY, s: 1 }
}

const mixPortrait = (a: Portrait, b: Portrait, t: number): Portrait => ({
  w: lerp(a.w, b.w, t),
  c: lerp(a.c, b.c, t),
  kt: lerp(a.kt, b.kt, t),
  kp: lerp(a.kp, b.kp, t),
  y: lerp(a.y, b.y, t),
  sy: lerp(a.sy, b.sy, t),
  s: lerp(a.s, b.s, t),
})

function portraitAt(q: number): Portrait {
  const w = WINDOWS
  const match = w[6].start + MATCH_09 * (w[6].tEnd - w[6].start)
  const f = w[FINALE]
  if (q < w[1].tEnd) {
    return mixPortrait({ ...heroPortrait(1), w: 0 }, heroPortrait(1), ease(seg(q, w[0].start + 0.15, w[1].tEnd)))
  }
  if (q < K1.arrive02) return heroPortrait(1)
  if (q < K1.hold02) return mixPortrait(heroPortrait(1), heroPortrait(2), ease(seg(q, K1.arrive02, K1.hold02)))
  if (q < K1.top3) return mixPortrait(heroPortrait(2), heroPortrait(3), ease(seg(q, K1.hold02, K1.top3)))
  if (q < w[2].start) return heroPortrait(3)
  if (q < w[2].tEnd) return mixPortrait(heroPortrait(3), heroPortrait(4), ease(seg(q, w[2].start, w[2].tEnd)))
  if (q < w[3].start) return heroPortrait(4)
  if (q < w[3].tEnd) return mixPortrait(heroPortrait(4), heroPortrait(5), ease(seg(q, w[3].start, w[3].tEnd)))
  if (q < w[4].start) return heroPortrait(5)
  if (q < w[4].tEnd) return mixPortrait(heroPortrait(5), heroPortrait(6), ease(seg(q, w[4].start, w[4].tEnd)))
  if (q < K4.ring07) return heroPortrait(6)
  if (q < K4.wall07) return mixPortrait(heroPortrait(6), heroPortrait(7), ease(seg(q, K4.ring07, K4.wall07)))
  if (q < w[5].start) return heroPortrait(7)
  if (q < match) {
    const a = w[5]
    const r = ease(seg(q, a.start, a.start + 0.5 * (a.tEnd - a.start)))
    const weight = 1 - ease(seg(q, w[6].start, w[6].start + 0.3 * (w[6].tEnd - w[6].start)))
    const D = seg(q, a.tEnd, a.dEnd)
    const { arrive, close, hold } = PORTRAIT_08.c
    const c = D < DEV_08.ui ? lerp(arrive, close, ease(seg(D, DEV_08.wire, DEV_08.ui))) : lerp(close, hold, ease(seg(D, DEV_08.fromCode[0], DEV_08.resp)))
    return { ...mixPortrait(heroPortrait(7), { w: 1, c, kt: PORTRAIT_08.k.tablet, kp: PORTRAIT_08.k.phone, y: 0.5, sy: 0.5, s: 0 }, r), w: weight }
  }
  const weight = ease(seg(q, match, w[6].tEnd)) * (1 - ease(seg(q, f.start, f.start + 0.5 * (f.tEnd - f.start))))
  return { w: weight, c: 0.5, kt: PORTRAIT_09.k.tablet, kp: PORTRAIT_09.k.phone, y: 0.5, sy: 0.5, s: 0 }
}

function deskAt(q: number): number {
  const D = seg(q, WINDOWS[6].tEnd, WINDOWS[6].dEnd)
  return ease(seg(D, 0, 0.18)) * (1 - ease(seg(D, 0.55, 0.85)))
}

export function sceneAt(p: number): number {
  for (let i = 0; i < WINDOWS.length; i++) if (p < WINDOWS[i].end) return i
  return WINDOWS.length - 1
}

function tableRotationAt(q: number): number {
  const w = WINDOWS
  const f = w[FINALE]
  const deg =
    60 * ease(seg(q, w[0].start, w[1].tEnd)) +
    45 * ease(seg(q, K1.bookEnd, w[1].dEnd)) +
    45 * ease(seg(q, w[2].start, w[2].dEnd)) +
    45 * ease(seg(q, w[3].start, w[3].dEnd)) +
    45 * ease(seg(q, w[4].start, w[4].dEnd)) +
    45 * ease(seg(q, w[5].start, w[5].dEnd)) +
    35 * ease(seg(q, w[6].start, w[6].dEnd)) +
    40 * ease(seg(q, f.start, f.dEnd))
  return deg * DEG
}

function camRotationAt(q: number): number {
  const w = WINDOWS
  const f = w[FINALE]
  const mid = w[1].tEnd * 0.45
  if (q <= w[1].tEnd) {
    const lag = 14 * ease(seg(q, 0, mid))
    const join = lerp(lag, 60, ease(seg(q, mid, w[1].tEnd)))
    return join * DEG
  }
  if (q >= f.start) return 320 * DEG
  return tableRotationAt(q)
}

export function journeyState(p: number): JourneyState {
  const q = Math.min(Math.max(p, 0), TOTAL)
  return {
    p: q,
    scene: sceneAt(q),
    tableRot: tableRotationAt(q),
    camRot: camRotationAt(q),
    cam: cameraAt(q),
    ph: WINDOWS.map((w) => [seg(q, w.start, w.tEnd), seg(q, w.tEnd, w.dEnd)] as [number, number]),
    st: stationsAt(q),
    type: typeAt(q),
    portrait: portraitAt(q),
    desk: deskAt(q),
  }
}

export function signature(s: JourneyState): string {
  const c = s.cam
  const nums = [
    s.tableRot,
    s.camRot,
    ...c.pos,
    ...c.target,
    ...c.up,
    c.lens,
    ...s.st.flat(),
    s.type.toHeader,
    s.type.toHub,
    s.type.scrollCue,
    s.type.logoBeam,
    s.type.ui,
    s.type.disclosure,
    ...s.type.lines.flat(),
    ...s.type.vis,
    s.portrait.w,
    s.portrait.c,
    s.portrait.kt,
    s.portrait.kp,
    s.portrait.y,
    s.portrait.sy,
    s.portrait.s,
    s.desk,
  ]
  return nums.map((v) => v.toFixed(5)).join(',')
}

export function reducedP(p: number): number {
  const i = sceneAt(p)
  if (i === 0) return 0
  const w = WINDOWS[i]
  const mid = w.start + (w.dEnd - w.start) / 2
  if (p >= mid) return i === FINALE ? TOTAL : w.dEnd
  return i - 1 === 0 ? 0 : WINDOWS[i - 1].dEnd
}

export const holdP = (i: number) => (i === 0 ? 0 : WINDOWS[i].dEnd + 0.02)
