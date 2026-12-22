/**
 * Mechanisms and pieces that cross sector boundaries:
 * - the press tower (Chapter 02 Packaging, k=4): rises from the inner ring at the k=3/4 boundary,
 *   extends over the Obscura Box lid, and presses the camera symbol deboss into the board;
 * - the 07 → 08 leaf groove that carries light to the closed laptop.
 */
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group, type Mesh } from 'three'
import { DEG, toWorld, type V3 } from '../data/world.ts'
import { ease, lerp, seg } from '../data/journey.ts'
import { artwork } from '../data/assets.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, useJourneyFrame } from '../three/kit'
import { M, glow } from '../three/materials'
import { useArtwork } from '../three/artwork'
import { LEAF_FROM } from '../data/campaign.ts'

export const TOWER = { a: -100, r: 0.6 }
const TOWER_XZ: [number, number] = [TOWER.r * Math.sin(TOWER.a * DEG), TOWER.r * Math.cos(TOWER.a * DEG)]
const fromTower = (p: V3) => ({ b: Math.atan2(p[0] - TOWER_XZ[0], p[2] - TOWER_XZ[1]) / DEG, d: Math.hypot(p[0] - TOWER_XZ[0], p[2] - TOWER_XZ[1]) })
const LID = fromTower(toWorld(4, -0.05, 0, 0.0)) // carton lid panel in S03 (sector k=4)
const RETRACTED = 0.1
const PARK = TOWER.a
const TOWER_H = 0.84
const BEAM_Y = 0.8
const UP = 0.62
const CARRY = 0.18
const DIE_FACE = 0.013

function towerAt(T3: number, D3: number) {
  const rise = ease(seg(T3, 0, 0.18)) * (1 - ease(seg(D3, 0.2, 0.34)))
  const head = -120
  let b = PARK
  let d = RETRACTED
  let y = UP
  if (D3 <= 0) {
    const out = ease(seg(T3, 0.18, 0.55))
    b = lerp(PARK, LID.b, out)
    d = lerp(RETRACTED, LID.d, out)
    y = lerp(lerp(UP, CARRY, out), DIE_FACE, ease(seg(T3, 0.55, 0.92)))
  } else {
    const back = ease(seg(D3, 0.08, 0.2))
    b = lerp(LID.b, PARK, back)
    d = lerp(LID.d, RETRACTED, back)
    y = lerp(DIE_FACE, CARRY, ease(seg(D3, 0, 0.1)))
  }
  return { rise, b, d, y, head }
}

export function Gantry() {
  const lift = useRef<Group>(null)
  const arm = useRef<Group>(null)
  const beam = useRef<Mesh>(null)
  const carriage = useRef<Group>(null)
  const rod = useRef<Mesh>(null)
  const die = useRef<Group>(null)
  useJourneyFrame((s) => {
    const [T3, D3] = s.st[4]
    const g = towerAt(T3, D3)
    lift.current!.position.y = (g.rise - 1) * (TOWER_H + 0.02)
    lift.current!.visible = g.rise > 0
    arm.current!.rotation.y = g.b * DEG
    const len = g.d + 0.06
    beam.current!.scale.z = len
    beam.current!.position.z = len / 2 - 0.03
    carriage.current!.position.z = g.d
    const rodLen = BEAM_Y - 0.03 - (g.y + 0.01)
    rod.current!.scale.y = Math.max(rodLen, 0.001)
    rod.current!.position.y = g.y + 0.01 + rodLen / 2
    die.current!.position.y = g.y
    die.current!.rotation.y = (g.head - g.b) * DEG
  })
  return (
    <group position={[TOWER_XZ[0], 0, TOWER_XZ[1]]}>
      <group ref={lift} visible={false}>
        <Box s={[0.045, TOWER_H, 0.045]} p={[0, TOWER_H / 2, 0]} m={M.mech} />
        <group ref={arm}>
          <mesh ref={beam} position={[0, BEAM_Y, 0]} material={M.mech}>
            <boxGeometry args={[0.05, 0.05, 1]} />
          </mesh>
          <group ref={carriage}>
            <Box s={[0.09, 0.07, 0.09]} p={[0, BEAM_Y, 0]} m={M.mechDark} />
            <mesh ref={rod} material={M.mech}>
              <boxGeometry args={[0.014, 1, 0.014]} />
            </mesh>
            <group ref={die}>
              <Box s={[0.06, 0.02, 0.06]} m={M.mech} />
              <Box s={[0.036, 0.003, 0.036]} p={[0, -0.0115, 0]} m={M.mechDark} />
              <DieMark />
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

function DieMark() {
  const tex = useArtwork('s02.mark')
  const mat = useMemo(() => (tex ? new MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.5, metalness: 0.3 }) : null), [tex])
  if (!mat) return null
  const a = artwork('s02.mark')!
  const h = 0.036
  return <Pl w={(h * a.width) / a.height} h={h} p={[0, 0.0102, 0]} r={FLAT} m={mat} />
}

/** 07 → 08 Unfold: a leaf groove crosses into sector 08 and carries light to the closed laptop. */
export function LeafGroove() {
  const mat = useMemo(() => glow(palette.cyanAccent, 0.04), [])
  const a = toWorld(7, LEAF_FROM[0], LEAF_FROM[1], LEAF_FROM[2])
  const b = toWorld(8, 0.16, 0.0008, 0.02)
  const len = Math.hypot(b[0] - a[0], b[2] - a[2])
  const rot = Math.atan2(b[0] - a[0], b[2] - a[2])
  useJourneyFrame((s) => {
    const [T8] = s.st[8]
    mat.emissiveIntensity = 0.04 + 1.1 * ease(seg(T8, 0.12, 0.4))
  })
  return <Box s={[0.004, 0.0006, len]} p={[(a[0] + b[0]) / 2, 0.0008, (a[2] + b[2]) / 2]} r={[0, rot, 0]} m={mat} />
}
