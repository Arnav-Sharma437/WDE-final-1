/**
 * Reference-Matched 3D Studio Display Table & World Studio Lighting Rig:
 * - Satin dark brushed-graphite tabletop (y = 0 flush top surface for all S01..S09 exhibits)
 * - Subtle concentric cyan-teal surface inlay hairline + fine machined titanium outer chamfer rim
 * - Thick dark brushed-metal outer fascia featuring a continuous 360° cyan-teal LED edge light ring
 * - Wide, smooth flared conical brushed-gunmetal pedestal widening gracefully to y = -0.75 m
 * - Continuous cyan-teal base LED ring right above the dark steel floor footing, casting soft teal
 *   ambient bounce light and brushed reflections onto the satin studio floor directly beneath the table
 * - World-fixed <StudioLights /> kept outside <Turntable> so overhead spotlights and shadows
 *   sweep dynamically as the complete table + props rotate smoothly on scroll.
 */
import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { BackSide, type DirectionalLight, type Group, type HemisphereLight, type PointLight, type SpotLight } from 'three'
import { DEG, HUB_R, PEDESTAL_H, PLATE_R, BEZEL_R, az } from '../data/world.ts'
import { ease, rotateY, seg } from '../data/journey.ts'
import { palette } from '../../design-system/tokens'
import { Box, useJourneyFrame } from '../three/kit'
import { M, S, glow } from '../three/materials'

const SECTORS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const RIM_LIGHTS = [0, 90, 180, 270]
const BASE_LIGHTS = [0, 60, 120, 180, 240, 300]
const BLADES = 8
const FLAT_ROT: [number, number, number] = [-Math.PI / 2, 0, 0]
const thetaOf = (azDeg: number) => (azDeg - 90) * DEG

function SpotTarget({ light }: { light: RefObject<{ target: import('three').Object3D } | null> }) {
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const t = light.current?.target
    if (!t) return
    scene.add(t)
    return () => {
      scene.remove(t)
    }
  }, [light, scene])
  return null
}

/**
 * Physical turntable geometry & mechanisms (child of <Turntable> so table, cyan LED strips,
 * flared pedestal, and all S01..S09 objects rotate together around Y).
 */
export function Plate() {
  const blades = useRef<(Group | null)[]>([])
  const inner = useRef<Group>(null)
  const movement = useRef<Group>(null)
  const rimLights = useRef<(PointLight | null)[]>([])
  const baseLights = useRef<(PointLight | null)[]>([])

  const pointer = useMemo(() => glow(palette.cyanAccent, 0.55), [])
  const cutout = useMemo(() => glow('#0ce8ff', 0.35), [])
  // Fine surface hairline accents + crisp cyan-teal perimeter and base LED strips
  const deckHairline = useMemo(() => glow('#10e8ff', 0.72), [])
  const rimLed = useMemo(() => glow('#18f0ff', 1.65), [])
  const baseLed = useMemo(() => glow('#14e8ff', 1.55), [])
  // 06 -> 07 hub-ring groove light (quiet hairline at rest, illuminates during 06->07 light travel)
  const arcMats = useMemo(() => Array.from({ length: 10 }, () => glow(palette.cyanAccent, 0.02)), [])

  useJourneyFrame((s) => {
    const [T0] = s.st[0]
    const [TF, DF] = s.st[10]
    const stationLit = ease(seg(s.p, 0.25, 0.9))

    // Iris blades: open cleanly in Opening & Finale, closed during stations
    const open = Math.min(1, 1 - ease(T0) + ease(DF))
    blades.current.forEach((b, i) => {
      if (!b) return
      const a = ((i + 0.5) * 2 * Math.PI) / BLADES
      b.position.set(Math.sin(a) * 0.43 * open, 0.001 - 0.006 * open, Math.cos(a) * 0.43 * open)
    })

    inner.current!.rotation.y = 40 * DEG * (1 - ease(TF))

    let steps = 0
    for (let i = 1; i <= 9; i++) steps += ease(s.st[i][0])
    movement.current!.rotation.y = -steps * 40 * DEG

    const [T7] = s.st[7]
    arcMats.forEach((m, j) => (m.emissiveIntensity = 0.02 + 1.2 * clampStep(seg(T7, 0, 0.3) * 10 - j)))

    const activeGlow = Math.max(stationLit, ease(DF))
    rimLed.emissiveIntensity = 1.55 + 0.35 * activeGlow
    baseLed.emissiveIntensity = 1.45 + 0.35 * activeGlow
    deckHairline.emissiveIntensity = 0.62 + 0.35 * activeGlow
    cutout.emissiveIntensity = 0.32 * (1 - ease(T0)) + 0.68 * activeGlow

    const rimI = 0.55 + 0.22 * activeGlow
    const baseI = 0.24 + 0.14 * activeGlow
    rimLights.current.forEach((l) => {
      if (l) l.intensity = rimI
    })
    baseLights.current.forEach((l) => {
      if (l) l.intensity = baseI
    })
  })

  return (
    <group>
      {/* ── 1. Satin Dark Brushed-Graphite Tabletop Slab (y = 0 flush top for S01..S09) ── */}
      <mesh rotation={FLAT_ROT} material={M.plate}>
        <ringGeometry args={[0.42, BEZEL_R + 0.12, 180, 1]} />
      </mesh>
      {/* Beveled outer brushed-graphite shoulder */}
      <mesh rotation={FLAT_ROT} position={[0, 0.0003, 0]} material={M.tableEdge}>
        <ringGeometry args={[BEZEL_R + 0.055, PLATE_R + 0.024, 180, 1]} />
      </mesh>
      {/* Delicate outer cyan surface hairline inlay matching reference tabletop */}
      <mesh rotation={FLAT_ROT} position={[0, 0.0007, 0]} material={deckHairline}>
        <ringGeometry args={[BEZEL_R + 0.005, BEZEL_R + 0.011, 220, 1]} />
      </mesh>
      {/* Crisp machined titanium upper chamfer edge */}
      <mesh rotation={FLAT_ROT} position={[0, -0.001, 0]} material={M.edge}>
        <torusGeometry args={[PLATE_R + 0.024, 0.0045, 14, 192]} />
      </mesh>

      {/* ── 2. Thick Brushed Fascia & Signature 360° Glowing Cyan-Teal Rim LED Belt ── */}
      {/* Upper thick brushed dark-steel tabletop fascia */}
      <mesh position={[0, -0.026, 0]} material={M.tableEdge}>
        <cylinderGeometry args={[PLATE_R + 0.024, PLATE_R + 0.022, 0.05, 180]} />
      </mesh>
      {/* Recessed continuous 360° cyan-teal LED edge channel */}
      <mesh rotation={FLAT_ROT} position={[0, -0.055, 0]} material={rimLed}>
        <torusGeometry args={[PLATE_R + 0.021, 0.0068, 14, 220]} />
      </mesh>
      {/* Lower beveled dark metal lip framing the LED strip */}
      <mesh position={[0, -0.074, 0]} material={M.mechDark}>
        <cylinderGeometry args={[PLATE_R + 0.018, PLATE_R - 0.09, 0.028, 180]} />
      </mesh>
      <mesh rotation={FLAT_ROT} position={[0, -0.088, 0]} material={M.tableEdge}>
        <torusGeometry args={[PLATE_R - 0.09, 0.005, 12, 180]} />
      </mesh>
      {/* Swept cantilevered dark soffit curving cleanly into the pedestal neck */}
      <mesh position={[0, -0.106, 0]} material={M.ink}>
        <cylinderGeometry args={[PLATE_R - 0.095, 0.9, 0.036, 160]} />
      </mesh>

      {/* ── 3. Wide Flared Brushed-Metal Conical Pedestal & Glowing Base LED Ring ── */}
      {/* Sleek recessed upper neck collar tucked under the soffit */}
      <mesh position={[0, -0.132, 0]} material={M.mechDark}>
        <cylinderGeometry args={[0.88, 0.85, 0.032, 120]} />
      </mesh>
      {/* Main smooth flared conical brushed-gunmetal pedestal widening gracefully toward floor */}
      <mesh position={[0, -0.431, 0]} material={M.pedestal}>
        <cylinderGeometry args={[0.85, 1.12, 0.568, 180]} />
      </mesh>
      {/* Ultra-fine 90° brushed panel joints for subtle angular cue during scroll rotation */}
      {RIM_LIGHTS.map((deg) => (
        <group key={deg} rotation={[0, deg * DEG, 0]}>
          <Box s={[0.004, 0.585, 0.005]} p={[0, -0.431, 0.985]} r={[-0.442, 0, 0]} m={M.ink} />
        </group>
      ))}
      {/* Continuous glowing cyan-teal LED ring encircling the bottom of the flared pedestal */}
      <mesh rotation={FLAT_ROT} position={[0, -0.716, 0]} material={baseLed}>
        <torusGeometry args={[1.123, 0.0065, 14, 192]} />
      </mesh>
      {/* Heavy dark brushed-steel floor footing resting flush on y = -PEDESTAL_H (-0.75 m) */}
      <mesh position={[0, -(PEDESTAL_H - 0.017), 0]} material={M.tableEdge}>
        <cylinderGeometry args={[1.122, 1.138, 0.034, 160]} />
      </mesh>

      {/* Soft cyan-teal bounce lighting beneath tabletop overhang & smooth radial aura around pedestal */}
      {RIM_LIGHTS.map((deg, idx) => {
        const a = (deg + 45) * DEG
        return (
          <pointLight
            key={deg}
            ref={(el) => {
              rimLights.current[idx] = el
            }}
            position={[Math.sin(a) * 1.46, -0.14, Math.cos(a) * 1.46]}
            intensity={0.55}
            distance={2.1}
            decay={2}
            color="#0ee8ff"
          />
        )
      })}
      {BASE_LIGHTS.map((deg, idx) => {
        const a = (deg + 30) * DEG
        return (
          <pointLight
            key={deg}
            ref={(el) => {
              baseLights.current[idx] = el
            }}
            position={[Math.sin(a) * 1.24, -0.44, Math.cos(a) * 1.24]}
            intensity={0.24}
            distance={2.35}
            decay={1.6}
            color="#0ee8ff"
          />
        )
      })}

      {/* ── 4. Subtle Surface Markings & Flush Center Hub (y = 0 preserved for S01..S09) ── */}
      <mesh rotation={FLAT_ROT} position={[0, 0.0005, 0]} material={cutout}>
        <ringGeometry args={[0.796, 0.803, 256, 1]} />
      </mesh>
      {arcMats.map((m, j) => (
        <mesh key={j} rotation={FLAT_ROT} position={[0, 0.0009, 0]} material={m}>
          <ringGeometry args={[0.794, 0.806, 8, 1, thetaOf(az(6) - 4 * (j + 1)), 4 * DEG]} />
        </mesh>
      ))}
      {SECTORS.map((k) => (
        <group key={k} rotation={[0, az(k) * DEG, 0]}>
          <group rotation={[0, 20 * DEG, 0]}>
            <Box s={[0.0025, 0.0004, 0.88]} p={[0, 0.0003, 1.24]} m={M.ink} />
          </group>
        </group>
      ))}

      {/* Flush center inset ring */}
      <group ref={inner}>
        <mesh rotation={FLAT_ROT} position={[0, 0.0008, 0]} material={M.tableEdge}>
          <ringGeometry args={[0.42, 0.79, 128, 1]} />
        </mesh>
        <group rotation={[0, az(1) * DEG, 0]}>
          <Box s={[0.012, 0.001, 0.055]} p={[0, 0.0018, 0.73]} m={pointer} />
        </group>
        <group rotation={[0, -140 * DEG, 0]}>
          <Box s={[0.1, 0.001, 0.21]} p={[0, 0.0016, 0.645]} m={M.ink} />
        </group>
      </group>

      {/* Flush iris blades & center movement well */}
      {Array.from({ length: BLADES }, (_, i) => (
        <group
          key={i}
          ref={(g) => {
            blades.current[i] = g
          }}
        >
          <mesh rotation={FLAT_ROT} material={M.mechDark}>
            <circleGeometry args={[HUB_R + 0.005, 16, thetaOf(((i - 0.08) * 360) / BLADES), (1.16 * 2 * Math.PI) / BLADES]} />
          </mesh>
        </group>
      ))}
      <mesh rotation={FLAT_ROT} position={[0, -0.0005, 0]} material={cutout}>
        <ringGeometry args={[0.4, 0.42, 96, 1]} />
      </mesh>

      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.12, 64, 1, true]} />
        <meshStandardMaterial color={palette.midnightBlack} side={BackSide} roughness={0.9} />
      </mesh>
      <group ref={movement} position={[0, -0.055, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Box key={i} s={[0.018, 0.01, 0.36]} r={[0, (i * Math.PI) / 6, 0]} m={M.mechDark} />
        ))}
        <mesh rotation={FLAT_ROT} material={M.bezel}>
          <torusGeometry args={[0.2, 0.01, 10, 64]} />
        </mesh>
      </group>
      <mesh position={[0, -0.115, 0]} rotation={FLAT_ROT} material={M.ink}>
        <circleGeometry args={[0.42, 48]} />
      </mesh>
    </group>
  )
}

/**
 * World-fixed Studio Lighting Rig (kept outside <Turntable> so spotlights, shadows,
 * and reflections sweep dynamically over the rotating table and flared conical pedestal).
 */
export function StudioLights() {
  const key = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const pool = useRef<SpotLight>(null)
  const logoSpot = useRef<SpotLight>(null)
  const rim = useRef<DirectionalLight>(null)

  useJourneyFrame((s) => {
    const [T0] = s.st[0]
    const [, DF] = s.st[10]
    const beam = s.type.logoBeam
    const stationLit = ease(seg(s.p, 0.25, 0.9))

    const posW = rotateY(s.cam.pos, s.camRot)
    const targetW = rotateY(s.cam.target, s.camRot)
    const upW = rotateY(s.cam.up, s.camRot)

    const f = norm3([targetW[0] - posW[0], targetW[1] - posW[1], targetW[2] - posW[2]])
    const r = norm3([f[1] * upW[2] - f[2] * upW[1], f[2] * upW[0] - f[0] * upW[2], f[0] * upW[1] - f[1] * upW[0]])

    key.current!.position.set(targetW[0] - f[0] * 1.2 - r[0] * 2.2, targetW[1] + 2.6, targetW[2] - f[2] * 1.2 - r[2] * 2.2)
    key.current!.target.position.set(targetW[0], targetW[1], targetW[2])
    key.current!.target.updateMatrixWorld()
    key.current!.intensity = 0.95 * (1 - stationLit) + 2.4 * stationLit

    // Keep right-side rim off in Opening (p = 0) so no stray blue floor wash hits the right floor
    rim.current!.position.set(targetW[0] + f[0] * 2.6 + r[0] * 1.8, targetW[1] + 1.4, targetW[2] + f[2] * 2.6 + r[2] * 1.8)
    rim.current!.target.position.set(targetW[0], targetW[1], targetW[2])
    rim.current!.target.updateMatrixWorld()
    rim.current!.intensity = 1.15 * stationLit

    hemi.current!.intensity = 0.3 + 0.52 * stationLit
    for (const [name, base] of SCREEN_BASE) S[name].emissiveIntensity = base * Math.max(0.85, stationLit)

    pool.current!.intensity = 3.4 * (1 - ease(T0)) + 4.0 * ease(DF)

    if (logoSpot.current) {
      const lp = rotateY([-2.8, 3.1, 3.1], 80 * DEG * (1 - stationLit))
      logoSpot.current.position.set(lp[0], lp[1], lp[2])
      logoSpot.current.target.position.set(0, -0.15, 0)
      logoSpot.current.target.updateMatrixWorld()
      logoSpot.current.intensity = 42 * beam + 8 * (1 - stationLit)
    }
  })

  return (
    <group>
      <hemisphereLight ref={hemi} args={[palette.sapphireBlue, palette.midnightBlack, 0.3]} />
      <directionalLight
        ref={key}
        position={[-2.6, 4.4, 3.2]}
        intensity={0.95}
        color={palette.pureWhite}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.012}
        shadow-radius={4}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
        shadow-camera-near={0.5}
        shadow-camera-far={9.5}
      />
      <SpotTarget light={key} />
      <directionalLight ref={rim} position={[2.4, 1.6, -3.2]} intensity={0} color={palette.electricBlue} />
      <spotLight ref={pool} position={[0, 3.4, 0]} angle={0.44} penumbra={0.7} intensity={3.4} distance={0} decay={1.6} color={palette.pureWhite} />

      {/* Focused Spotlight streaming from Top-Left WDE Logo direction onto the display table */}
      <spotLight
        ref={logoSpot}
        position={[-2.8, 3.1, 3.1]}
        angle={0.38}
        penumbra={0.85}
        intensity={42}
        distance={0}
        decay={1.4}
        color="#d4f3ff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
      />
      <SpotTarget light={logoSpot} />
    </group>
  )
}

const clampStep = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const norm3 = (v: [number, number, number]): [number, number, number] => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
const SCREEN_BASE = (Object.keys(S) as (keyof typeof S)[]).map((k) => [k, S[k].emissiveIntensity] as const)
