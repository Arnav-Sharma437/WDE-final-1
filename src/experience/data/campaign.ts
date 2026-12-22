/**
 * Scene 07 · "Be Found." campaign wall: geometry shared by the 3D station (stations/S07.tsx), the camera
 * (data/journey.ts) and the 07 → 08 leaf groove (world/Mechanisms.tsx). Pure data, metres.
 *
 * The wall stands near the outer edge of sector 07 and faces the hub; the camera looks at it from
 * inside the dial, so Scene 06 is on the viewer's left and Scene 08 on the right. Wall coordinates
 * (x, y) are as the camera sees them: x to the right, y up from the dial. The wall group is turned
 * 180° in the sector, so sector-local x = −x and z = WALL.z.
 *
 * Layout rules (checked by check:journey): four panels with equal 30 mm gaps; each stands level on
 * two posts on one straight rail rising 10°; the rail's lit top edge carries on past the last panel
 * as the arrow, which points up and to the right, towards Scene 08.
 */
import { DEG } from './world.ts'

export const WALL = { z: 0.36, slope: 10, railStart: -0.505, railEnd: 0.455, railY0: 0.04, railDepth: 0.03, post: 0.015, gap: 0.03, bezel: 0.004, thick: 0.012 } as const

/** Height of the rail's top edge at wall x. */
export const railY = (x: number) => WALL.railY0 + (x - WALL.railStart) * Math.tan(WALL.slope * DEG)

/** The panels left to right: artwork, size, and where they stand. */
export const PANELS = (() => {
  const spec = [
    { id: 's07.suite', stage: 'Reach', w: 0.25, h: 0.25 },
    { id: 's07.story', stage: 'Engage', w: 0.15, h: 0.15 * (1920 / 1080) },
    { id: 's07.feed', stage: 'Engage', w: 0.24, h: 0.3 },
    { id: 's07.search', stage: 'Intent', w: 0.22, h: 0.15 },
  ] as const
  let x = WALL.railStart + 0.01
  return spec.map((p) => {
    const cx = x + p.w / 2
    x += p.w + WALL.gap
    const bottom = railY(cx) + WALL.post
    return { ...p, cx, bottom, top: bottom + p.h }
  })
})()

/** The arrow: the rail's lit edge bends up at the rail's end and ends in a chevron. */
export const ARROW = (() => {
  const base: [number, number] = [WALL.railEnd, railY(WALL.railEnd)]
  const angle = 56 // degrees above horizontal, up and to the right
  const len = 0.062
  const tip: [number, number] = [base[0] + len * Math.cos(angle * DEG), base[1] + len * Math.sin(angle * DEG)]
  return { base, tip, angle, len, head: 0.022, spread: 34 }
})()

/** Light path, as shares of its length: the rail from its start to its end, then the arrow. */
export const PATH = (() => {
  const rail = Math.hypot(WALL.railEnd - WALL.railStart, railY(WALL.railEnd) - railY(WALL.railStart))
  const total = rail + ARROW.len
  /** Share of the path where the light passes under the middle of each panel. */
  const at = PANELS.map((p) => Math.hypot(p.cx - WALL.railStart, railY(p.cx) - railY(WALL.railStart)) / total)
  return { rail, total, railShare: rail / total, at }
})()

/** Sector-local points: the rail's low end at the dial (the feeder groove arrives here) and its high end. */
export const local = (x: number, y = 0): [number, number, number] => [-x, y, WALL.z]
export const FEED_FROM: [number, number, number] = [0, 0.0008, -0.24] // just outside the hub-ring groove, sector 07's centre line
export const FEED_TO: [number, number, number] = [0.5, 0.0008, 0.355] // the rail's low end (wall x −0.505 → local x 0.505), just in front of it
export const LEAF_FROM = local(WALL.railEnd + 0.004, 0.0008)
