/**
 * Scene 06 geometry shared by the 3D station (stations/S06.tsx) and the camera (data/journey.ts):
 * the phone on its dock, its screen layout, the story panels, and the two ends of the matched
 * 05 → 06 transition (the printed post on Scene 05's middle layer, the same post open on the phone).
 * Pure data, true size in metres, sector-local unless noted (x right, y up, z out toward the camera).
 */
import { DEG, toWorld, type V3 } from './world.ts'
import type { FlatLogo } from './journey.ts'

/** Phone: a plain black slab, 75 × 160 × 8 mm, 9 mm corner radius; screen 69 × 150 mm, 7 mm radius. */
export const PHONE = { w: 0.075, h: 0.16, t: 0.008, r: 0.009, screenW: 0.069, screenH: 0.15, screenR: 0.007 } as const
/** Dock in sector 06 (at the hold) and where it starts on the bezel shuttle; the phone leans back 12°. */
export const DOCK = { x: 0.25, z: 0.28, ry: -10, fromZ: 0.48, y: 0.018, lean: 12 } as const

/** Screen layout (metres, screen-local: x right from the centre, y down from the top edge). */
const S = PHONE.screenW
export const SCREEN = (() => {
  const top = 0.014 // status area
  const avatar = { d: 0.0166, x: -S / 2 + 0.004 + 0.0083, y: top + 0.0083 }
  const name = { x: avatar.x + 0.0083 + 0.004, y: avatar.y }
  const hlY = avatar.y + 0.0083 + 0.0085
  const hlD = 0.011
  const highlights = [0, 1, 2, 3, 4].map((i) => ({ x: -S / 2 + 0.003 + (i + 0.5) * ((S - 0.006) / 5), y: hlY }))
  const labelY = hlY + hlD / 2 + 0.0022
  const gap = 0.0006
  const tile = (S - 2 * gap) / 3
  const feedY = labelY + 0.0055
  const tiles = [0, 1, 2, 3, 4, 5].map((i) => ({ x: -S / 2 + tile / 2 + (i % 3) * (tile + gap), y: feedY + tile / 2 + Math.floor(i / 3) * (tile + gap) }))
  /** The matched post open full width, centred on the screen. */
  const open = { x: 0, y: PHONE.screenH / 2, size: S }
  return { avatar, name, hlD, highlights, labelY, tile, tiles, open }
})()

/** Story panels, left to right (light boxes 180 × 320 × 20 mm on 20 mm feet). */
export const PANEL = { w: 0.18, h: 0.32, d: 0.02, foot: 0.02 } as const
export const PANELS = [
  { id: 's06.story.ideas', x: -0.27, z: 0.0, ry: -8 },
  { id: 's06.story.concept', x: -0.075, z: -0.05, ry: -8 },
  { id: 's06.story.frame', x: 0.12, z: -0.1, ry: -8 },
] as const

/** Sector-local point of the phone's front face: s = screen-local x (right), v = height up the phone from its bottom edge. */
export function phonePoint(s: number, v: number, lean: number = DOCK.lean, dz = 0): V3 {
  const l = lean * DEG
  const r = DOCK.ry * DEG
  // Phone frame before the yaw: up = (0, cos l, −sin l), normal = (0, sin l, cos l).
  const front = PHONE.t / 2 + 0.0004
  const lx = s
  const ly = DOCK.y + v * Math.cos(l) + front * Math.sin(l)
  const lz = -v * Math.sin(l) + front * Math.cos(l)
  return [DOCK.x + lx * Math.cos(r) + lz * Math.sin(r), ly, DOCK.z + dz - lx * Math.sin(r) + lz * Math.cos(r)]
}

/** The phone's bottom edge to the screen's top edge (the screen is centred on the 160 mm body). */
export const SCREEN_TOP = (PHONE.h + PHONE.screenH) / 2

/** World-space flat logo for a sector-local centre and horizontal width axis at yaw `ry` (degrees). */
function flat(k: number, c: V3, ry: number, width: number): FlatLogo {
  const o = toWorld(k, 0, 0, 0)
  const a = toWorld(k, Math.cos(ry * DEG), 0, -Math.sin(ry * DEG))
  return { centre: toWorld(k, c[0], c[1], c[2]), axis: [a[0] - o[0], 0, a[2] - o[2]], width }
}

/** 05 → 06 match: "A logo isn't a brand." on Scene 05's middle layer, and the same post open on the phone. */
const PRINT_LOCAL: V3 = [0.243, 0.155, -0.05 - 0.003 - 0.0003]
export const POST_MATCH = {
  // S05: middle layer at the wall line (z −0.05), print 140 mm at wall x 0.173…0.313, y 0.085…0.225, behind 6 mm acrylic.
  printLocal: PRINT_LOCAL,
  print: flat(5, PRINT_LOCAL, 0, 0.14),
  screen: flat(6, phonePoint(SCREEN.open.x, SCREEN_TOP - SCREEN.open.y), DOCK.ry, SCREEN.open.size),
}
