/**
 * Small building blocks for the greybox: sector frames, boxes and planes at true size, the
 * per-frame state hook, and the placeholder campaign artwork.
 */
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import type { Group, Material, Mesh, MeshStandardMaterial } from 'three'
import { DEG, WR, az } from '../data/world.ts'
import type { Obj } from '../data/scenes.ts'
import { ease, type JourneyState } from '../data/journey.ts'
import { journey } from '../store'
import { palette } from '../../design-system/tokens'
import { M, S, glow } from './materials'

export type Vec = [number, number, number]

/**
 * How lit the stage is: dark at rest (only the pool on the iris), lit as the raking key rises
 * during the opening swing. Screens and self-lit artwork follow it, so the rest frame is dark.
 */
export const stageLit = (s: JourneyState) => ease(s.ph[0][1])

/** Run `fn` with the current journey state on every rendered frame (render-on-demand). */
export function useJourneyFrame(fn: (s: JourneyState) => void) {
  useFrame(() => fn(journey.state))
}

/** Sector k's local frame: origin at the work centre, +x screen right, +z outward. */
export function Sector({ k, children }: { k: number; children: ReactNode }) {
  return (
    <group rotation={[0, az(k) * DEG, 0]}>
      <group position={[0, 0, WR]}>{children}</group>
    </group>
  )
}

/** Position, rotation and size of a validated scene object. */
export function place(o: Obj) {
  const [, , x, z, w, d, rot, y0, y1] = o
  return { p: [x, (y0 + y1) / 2, z] as Vec, ry: -rot * DEG, s: [w, Math.max(y1 - y0, 0.0004), d] as Vec }
}

type MeshRest = Omit<ThreeElements['mesh'], 'material' | 'position' | 'rotation' | 'args'>

/** A box of true size s = [w, h, d]. */
export function Box({ s, p, r, m, ...rest }: { s: Vec; p?: Vec; r?: Vec; m: Material } & MeshRest) {
  return (
    <mesh position={p} rotation={r} material={m} {...rest}>
      <boxGeometry args={s} />
    </mesh>
  )
}

/** A plane w × h facing +z (rotate it to lie flat). */
export function Pl({ w, h, p, r, m, ...rest }: { w: number; h: number; p?: Vec; r?: Vec; m: Material } & MeshRest) {
  return (
    <mesh position={p} rotation={r} material={m} {...rest}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

/** Flat on the plate: a plane lying face-up, its "up" pointing away from the camera (−z). */
export const FLAT: Vec = [-Math.PI / 2, 0, 0]

/** Rectangles as fractions of an artwork: [x0, y0, x1, y1] from bottom-left. */
type Block = readonly [x0: number, y0: number, x1: number, y1: number, tone: Tone]
type Tone = 'bg' | 'white' | 'grey' | 'cyan' | 'electric' | 'navy'

const LAYOUTS: Record<'landscape' | 'portrait', readonly Block[]> = {
  landscape: [
    [0, 0, 1, 1, 'bg'],
    [0.06, 0.62, 0.46, 0.74, 'white'],
    [0.06, 0.48, 0.36, 0.58, 'white'],
    [0.06, 0.2, 0.3, 0.24, 'cyan'],
    [0.58, 0.14, 0.88, 0.86, 'grey'],
  ],
  portrait: [
    [0, 0, 1, 1, 'bg'],
    [0.08, 0.82, 0.84, 0.9, 'white'],
    [0.08, 0.72, 0.62, 0.79, 'white'],
    [0.24, 0.22, 0.76, 0.62, 'grey'],
    [0.08, 0.1, 0.42, 0.13, 'cyan'],
  ],
}

const TONE: Record<Tone, string> = {
  bg: palette.sapphireBlue,
  white: palette.pureWhite,
  grey: palette.coolGrey,
  cyan: palette.cyanAccent,
  electric: palette.electricBlue,
  navy: palette.deepNavy,
}

/**
 * PLACEHOLDER campaign artwork for the demonstration brand (the identity itself is still to be
 * designed by WDE: plan §11). Abstract blocks only: no text, no claims. One layout family, so the
 * billboard, shelter, display, magazine, social ad and the website hero read as one campaign.
 * `glowFn` makes it self-lit (screens, backlit boxes) with an animated intensity.
 */
export function Campaign({ w, h, p, r, glowFn, print = false }: { w: number; h: number; p?: Vec; r?: Vec; glowFn?: (s: JourneyState) => number; print?: boolean }) {
  const layout = w >= h ? LAYOUTS.landscape : LAYOUTS.portrait
  const mats = useMemo(() => {
    const out = {} as Record<Tone, MeshStandardMaterial | Material>
    for (const t of Object.keys(TONE) as Tone[]) {
      out[t] = print ? ({ bg: M.sapphire, white: M.paper, grey: M.paperGrey, cyan: M.cyan, electric: M.electric, navy: M.navy } as const)[t] : glow(TONE[t], 1)
    }
    return out
  }, [print])
  useJourneyFrame((s) => {
    if (print) return
    const v = glowFn ? glowFn(s) : stageLit(s)
    for (const m of Object.values(mats)) (m as MeshStandardMaterial).emissiveIntensity = v
  })
  const dz = Math.max(w, h) * 0.002
  return (
    <group position={p} rotation={r}>
      {layout.map(([x0, y0, x1, y1, tone], i) => (
        <Pl key={i} w={(x1 - x0) * w} h={(y1 - y0) * h} p={[((x0 + x1) / 2 - 0.5) * w, ((y0 + y1) / 2 - 0.5) * h, i * dz]} m={mats[tone]} />
      ))}
    </group>
  )
}

/** Shows its children only while `when(state)` is true (no material changes). */
export function Shown({ when, children }: { when: (s: JourneyState) => boolean; children: ReactNode }) {
  const g = useRef<Group>(null)
  useJourneyFrame((s) => {
    g.current!.visible = when(s)
  })
  return <group ref={g}>{children}</group>
}

const SHARED = new Set<Material>([...Object.values(M), ...Object.values(S)] as Material[])
/**
 * Shows its children at opacity `level(state)` (0 hides them). Shared library materials are cloned for
 * this group only, so nothing else fades; at level 1 everything renders exactly as before.
 */
export function Presence({ level, children }: { level: (s: JourneyState) => number; children: ReactNode }) {
  const g = useRef<Group>(null)
  const list = useRef<{ m: Material; opacity: number; transparent: boolean }[]>([])
  useLayoutEffect(() => {
    const clones = new Map<Material, Material>()
    const out: { m: Material; opacity: number; transparent: boolean }[] = []
    g.current!.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      let m = mesh.material as Material
      if (SHARED.has(m)) {
        const c = clones.get(m) ?? m.clone()
        clones.set(m, c)
        mesh.material = c
        m = c
      }
      if (!out.some((e) => e.m === m)) out.push({ m, opacity: m.opacity, transparent: m.transparent })
    })
    list.current = out
  }, [])
  useJourneyFrame((s) => {
    const k = Math.min(1, Math.max(0, level(s)))
    g.current!.visible = k > 0.001
    for (const e of list.current) {
      const t = e.transparent || k < 0.999
      if (e.m.transparent !== t) {
        e.m.transparent = t
        e.m.needsUpdate = true
      }
      e.m.opacity = k < 0.999 ? e.opacity * k : e.opacity
    }
  })
  return <group ref={g}>{children}</group>
}
