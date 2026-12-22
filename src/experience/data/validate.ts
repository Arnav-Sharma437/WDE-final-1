/**
 * Sector validation (production plan §1), run on every build by scripts/check-journey.mjs.
 *
 * Every footprint corner must lie within its 40° sector (|θ| ≤ 20°) and between r 0.80 and 1.65 m.
 * Two footprints may overlap only if their heights don't intersect (an intentional stack, such as
 * paper resting on paper). Fixtures beneath a deliverable (platen, bed, riser, column) are allowed.
 */
import { STATIONS, type Obj } from './scenes.ts'
import { DEG, HALF, RMAX, RMIN, WR } from './world.ts'

type P2 = [number, number]

export function corners(o: Obj): P2[] {
  const [, , x, z, w, d, rot, , , shape] = o
  if (shape === 'circle') return Array.from({ length: 24 }, (_, i) => [x + (w / 2) * Math.cos((i * Math.PI) / 12), z + (w / 2) * Math.sin((i * Math.PI) / 12)])
  const c = Math.cos(rot * DEG)
  const s = Math.sin(rot * DEG)
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
}

function overlap(A: P2[], B: P2[]): boolean {
  const axes = (P: P2[]) => P.map((p, i) => { const q = P[(i + 1) % P.length]; return [-(q[1] - p[1]), q[0] - p[0]] as P2 })
  for (const ax of [...axes(A), ...axes(B)]) {
    const pa = A.map((p) => p[0] * ax[0] + p[1] * ax[1])
    const pb = B.map((p) => p[0] * ax[0] + p[1] * ax[1])
    if (Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6) return false
  }
  return true
}

export type Finding = { scene: string; index: number; label: string; problems: string[]; stacks: number }

export function validateSectors(): { checked: number; conflicts: number; stacks: number; findings: Finding[] } {
  const findings: Finding[] = []
  let checked = 0
  let conflicts = 0
  let stacks = 0
  for (const sc of STATIONS) {
    sc.objects.forEach((o, i) => {
      const P = corners(o)
      const rs = P.map(([x, z]) => Math.hypot(x, WR + z))
      const th = P.map(([x, z]) => Math.abs(Math.atan2(x, WR + z) / DEG))
      const problems: string[] = []
      let st = 0
      if (Math.min(...rs) < RMIN - 1e-6) problems.push(`inside the hub clear zone (r ${Math.min(...rs).toFixed(2)})`)
      if (Math.max(...rs) > RMAX + 1e-6) problems.push(`beyond the usable edge (r ${Math.max(...rs).toFixed(2)})`)
      if (Math.max(...th) > HALF + 1e-6) problems.push(`crosses the sector boundary (${Math.max(...th).toFixed(1)}°)`)
      sc.objects.forEach((p, j) => {
        if (j === i || !overlap(P, corners(p))) return
        const yi = Math.min(o[8], p[8]) - Math.max(o[7], p[7])
        if (yi > 0.0005) {
          if (j > i) problems.push(`collides with #${j + 1}`)
        } else if (j > i && o[1] !== 'mech' && p[1] !== 'mech' && o[1] !== 'engr' && p[1] !== 'engr') st++
      })
      checked++
      if (problems.length) conflicts++
      stacks += st
      findings.push({ scene: sc.id, index: i + 1, label: o[0], problems, stacks: st })
    })
  }
  return { checked, conflicts, stacks, findings }
}
