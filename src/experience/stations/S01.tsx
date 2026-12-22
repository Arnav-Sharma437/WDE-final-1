/**
 * 01 Branding & Brand Identity · Rotate. The Ø0.70 platen turns 90° while rising 18 mm; the brand
 * book turns four spreads; the swatch fan opens from −40° to +12°. The Hold (and the move into
 * scene 02) rests on the last spread.
 *
 * Artwork (decision 14, approved 22 Nov 2026): one continuous, real WDE brand book. Each open spread
 * is one landscape page of the brand book (data/assets.ts BOOK_SPREADS):
 *   p. 09 voice → p. 05 colour → p. 06 typography → p. 07 graphic elements → p. 03 logo identity
 *   (p. 03 with the outdated production wording removed: Treatment A, built by the asset pipeline).
 * The turning page shows the current spread's right half on top and the next spread's left half
 * underneath, so every page seen while opening, turning, holding and leaving belongs to the book.
 * No placeholder art: until a page's image has loaded, that page shows as plain paper.
 * The type specimen is a crop of p. 06. The swatch fan shows the brand palette (p. 05).
 * The pattern sheet is not shown: WDE has no pattern artwork, and the plan's placeholder was removed.
 */
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { DEG } from '../data/world.ts'
import { ease, lerp, seg } from '../data/journey.ts'
import { BOOK_SPREADS } from '../data/assets.ts'
import { Box, FLAT, Pl, Sector, place, useJourneyFrame, type Vec } from '../three/kit'
import { M } from '../three/materials'
import { half, useArtwork } from '../three/artwork'

const O = STATIONS[1].objects
const PAGE_W = 0.21
const PAGE_D = 0.297
const SPREADS = BOOK_SPREADS.length
const TURNS = SPREADS - 1

/** Printed paper: the artwork under the scene's light, slightly matte. */
const paperWith = (map: MeshStandardMaterial['map']) => new MeshStandardMaterial({ map, roughness: 0.85 })
/** Face-down page side that reads upright once the page has turned over (rotated 180° about the spine). */
const BACK: Vec = [Math.PI / 2, 0, Math.PI]

/**
 * One half of spread `i` (side 0 = left, 1 = right). `x` is the half's centre in the parent's frame;
 * `back` puts it on the underside of the turning page. Renders nothing until its image has loaded.
 */
function SpreadHalf({ i, side, x, y, back = false }: { i: number; side: 0 | 1; x: number; y: number; back?: boolean }) {
  const tex = useArtwork(BOOK_SPREADS[i])
  const mat = useMemo(() => (tex ? paperWith(half(tex, side)) : null), [tex, side])
  if (!mat) return null
  return <Pl w={PAGE_W} h={PAGE_D} p={[x, y, 0]} r={back ? BACK : FLAT} m={mat} />
}

function Specimen({ s }: { s: Vec }) {
  const tex = useArtwork('s01.specimen')
  const mat = useMemo(() => (tex ? paperWith(tex) : null), [tex])
  if (!mat) return null
  return <Pl w={s[0]} h={s[2]} p={[0, s[1] / 2 + 0.00005, 0]} r={FLAT} m={mat} />
}

export function S01() {
  const platen = useRef<Group>(null)
  const page = useRef<Group>(null)
  const left = useRef<(Group | null)[]>([])
  const right = useRef<(Group | null)[]>([])
  const front = useRef<(Group | null)[]>([])
  const back = useRef<(Group | null)[]>([])
  const fan = useRef<(Group | null)[]>([])
  const pc = [O[0][2], O[0][3]] as const // platen centre

  useJourneyFrame((s) => {
    const [T, D] = s.st[1]
    const t = ease(T)
    platen.current!.position.y = -0.018 * (1 - t)
    platen.current!.rotation.y = (1 - t) * 90 * DEG
    // Four page turns across Develop (unchanged timing).
    const tp = seg(D, 0.05, 0.85) * TURNS
    const j = Math.min(TURNS - 1, Math.floor(tp))
    const f = tp - j
    const li = f >= 0.5 ? j + 1 : j
    const ri = f > 0 ? j + 1 : j
    left.current.forEach((g, i) => g && (g.visible = i === li))
    right.current.forEach((g, i) => g && (g.visible = i === ri))
    // The turning page carries spread j's right half on top and spread j+1's left half underneath.
    front.current.forEach((g, i) => g && (g.visible = i === j))
    back.current.forEach((g, i) => g && (g.visible = i === j + 1))
    page.current!.visible = f > 0 && f < 1
    page.current!.rotation.z = Math.PI * ease(f)
    const open = ease(seg(D, 0.1, 0.6))
    fan.current.forEach((g, i) => g && (g.rotation.y = lerp(-40, -40 + (52 * i) / 4, open) * DEG))
  })

  const book = place(O[1])
  const spec = place(O[4])
  const rel = (p: number[]) => [p[0] - pc[0], p[1], p[2] - pc[1]] as [number, number, number]
  const idx = BOOK_SPREADS.map((_, i) => i)

  return (
    <Sector k={1}>
      <group ref={platen} position={[pc[0], 0, pc[1]]}>
        <mesh position={[0, 0.009, 0]} material={M.mech}>
          <cylinderGeometry args={[0.35, 0.35, 0.018, 96]} />
        </mesh>
        {/* Brand book, open: two halves, five spreads, one turning page */}
        <group position={rel([book.p[0], 0.02, book.p[2]])} rotation={[0, book.ry, 0]}>
          <Box s={[PAGE_W, 0.008, PAGE_D]} p={[-PAGE_W / 2, 0.004, 0]} m={M.paper} />
          <Box s={[PAGE_W, 0.008, PAGE_D]} p={[PAGE_W / 2, 0.004, 0]} m={M.paper} />
          <group position={[0, 0.0081, 0]}>
            {idx.map((i) => (
              <group key={`l${i}`} ref={(g) => { left.current[i] = g }} visible={i === 0}>
                <SpreadHalf i={i} side={0} x={-PAGE_W / 2} y={0.0001} />
              </group>
            ))}
            {idx.map((i) => (
              <group key={`r${i}`} ref={(g) => { right.current[i] = g }} visible={i === 0}>
                <SpreadHalf i={i} side={1} x={PAGE_W / 2} y={0.0001} />
              </group>
            ))}
            <group ref={page} visible={false}>
              <Box s={[PAGE_W, 0.0004, PAGE_D]} p={[PAGE_W / 2, 0.0003, 0]} m={M.paper} />
              {idx.map((i) => (
                <group key={`f${i}`} ref={(g) => { front.current[i] = g }} visible={false}>
                  <SpreadHalf i={i} side={1} x={PAGE_W / 2} y={0.00052} />
                </group>
              ))}
              {idx.map((i) => (
                <group key={`b${i}`} ref={(g) => { back.current[i] = g }} visible={false}>
                  <SpreadHalf i={i} side={0} x={PAGE_W / 2} y={0.00008} back />
                </group>
              ))}
            </group>
          </group>
        </group>
        {/* Swatch fan: five 50 × 150 blades on one pivot, in the brand palette (brand book p. 05) */}
        <group position={rel([-0.36, 0.019, 0.33])}>
          {[M.sapphire, M.electric, M.cyan, M.navy, M.paperGrey].map((m, i) => (
            <group key={i} ref={(g) => { fan.current[i] = g }} position={[0, i * 0.0009, 0]}>
              <Box s={[0.05, 0.0008, 0.15]} p={[0, 0, -0.07]} m={m} />
            </group>
          ))}
        </group>
        {/* Type specimen A5: crop of brand book p. 06 */}
        <group position={rel(spec.p)} rotation={[0, spec.ry, 0]}>
          <Box s={spec.s} m={M.paper} />
          <Specimen s={spec.s} />
        </group>
      </group>
    </Sector>
  )
}
