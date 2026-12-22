/**
 * Architectural Studio Human Figures (Opening & Finale presence):
 * Gives unmistakable physical scale (~1.74 m adult height standing beside the 0.75 m high,
 * 3.6 m diameter studio display table) and brings life to the showcase scene.
 * Smoothly clears out before close-up service chapters (01..06) so macro exhibits remain unobstructed.
 */
import { useMemo, useRef } from 'react'
import { MeshPhysicalMaterial, type Group } from 'three'
import { DEG, HALL } from '../data/world.ts'
import { FINALE, WINDOWS, ease, seg } from '../data/journey.ts'
import { useJourneyFrame } from '../three/kit'
import { glow } from '../three/materials'

type PoseVariant = 'present' | 'tablet' | 'observe' | 'discuss'

type PersonSpec = {
  /** Azimuth around table center (degrees clockwise from +Z front). */
  azDeg: number
  /** Radial distance from table center (outside 1.82 m tabletop rim). */
  r: number
  /** Height scale multiplier for natural human variety. */
  scale: number
  /** Facing offset relative to straight inward toward table center (degrees). */
  turnDeg: number
  pose: PoseVariant
}

const PEOPLE: readonly PersonSpec[] = [
  // Positioned along the left (-10°, -35°) and right (+170°, +195°) flanks of the AXIS8 Opening vista
  // so every figure frames the table cleanly without blocking the Billboard, Shelter, Display, or tabletop props.
  { azDeg: -10, r: 2.18, scale: 1.01, turnDeg: 14, pose: 'present' },
  { azDeg: -36, r: 2.24, scale: 0.98, turnDeg: 8, pose: 'observe' },
  { azDeg: 170, r: 2.18, scale: 1.03, turnDeg: -14, pose: 'tablet' },
  { azDeg: 196, r: 2.24, scale: 0.99, turnDeg: -8, pose: 'discuss' },
]

function Person({ spec, mats }: { spec: PersonSpec; mats: ReturnType<typeof makeMaterials> }) {
  const { pose, scale } = spec
  const a = spec.azDeg * DEG
  const x = Math.sin(a) * spec.r
  const z = Math.cos(a) * spec.r
  // Face inward toward table center (0, 0, 0) plus natural slight turn
  const yaw = Math.atan2(-x, -z) + spec.turnDeg * DEG

  return (
    <group position={[x, HALL.floorY, z]} rotation={[0, yaw, 0]} scale={[scale, scale, scale]}>
      {/* Grounded left & right architectural footwear */}
      <mesh position={[-0.088, 0.028, 0.025]} material={mats.shoe}>
        <capsuleGeometry args={[0.036, 0.09, 8, 16]} />
      </mesh>
      <mesh position={[0.088, 0.028, 0.015]} material={mats.shoe}>
        <capsuleGeometry args={[0.036, 0.09, 8, 16]} />
      </mesh>

      {/* Left & right trousers (shin + thigh) */}
      <mesh position={[-0.086, 0.44, 0.01]} rotation={[0.02, 0, -0.015]} material={mats.suit}>
        <cylinderGeometry args={[0.068, 0.048, 0.82, 20]} />
      </mesh>
      <mesh position={[0.086, 0.44, 0]} rotation={[-0.02, 0, 0.015]} material={mats.suit}>
        <cylinderGeometry args={[0.068, 0.048, 0.82, 20]} />
      </mesh>

      {/* Pelvis / hip joint */}
      <mesh position={[0, 0.86, 0]} scale={[1.15, 0.72, 0.78]} material={mats.suit}>
        <sphereGeometry args={[0.135, 20, 16]} />
      </mesh>

      {/* Upper torso leaning slightly forward in engagement toward the table */}
      <group position={[0, 0.9, 0]} rotation={[pose === 'present' ? 0.09 : 0.05, 0, 0]}>
        {/* Sculpted tailored jacket/torso tapering up to broad studio shoulders */}
        <mesh position={[0, 0.25, 0]} scale={[1.18, 1, 0.72]} material={mats.jacket}>
          <cylinderGeometry args={[0.165, 0.125, 0.48, 24]} />
        </mesh>
        {/* Collar / inner shirt V-accent catching overhead studio light */}
        <mesh position={[0, 0.47, 0.045]} rotation={[0.18, 0, 0]} material={mats.accent}>
          <cylinderGeometry args={[0.072, 0.065, 0.08, 18]} />
        </mesh>
        {/* Shoulder cap smoothing */}
        <mesh position={[0, 0.46, 0]} scale={[1.6, 0.52, 0.82]} material={mats.jacket}>
          <sphereGeometry args={[0.135, 22, 16]} />
        </mesh>

        {/* Neck + Sculpted Head gazing gently down at tabletop exhibits */}
        <group position={[0, 0.51, 0.01]} rotation={[0.16, pose === 'discuss' ? -0.14 : 0.06, 0]}>
          <mesh position={[0, 0.045, 0]} material={mats.skin}>
            <cylinderGeometry args={[0.042, 0.048, 0.1, 18]} />
          </mesh>
          <mesh position={[0, 0.165, 0.008]} scale={[0.88, 1.12, 0.96]} material={mats.skin}>
            <sphereGeometry args={[0.098, 24, 20]} />
          </mesh>
        </group>

        {/* Left & Right Articulated Arms */}
        {pose === 'present' && (
          <>
            {/* Left arm relaxed by side */}
            <group position={[-0.215, 0.45, 0]} rotation={[0.08, 0, 0.1]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacket}>
                <capsuleGeometry args={[0.042, 0.22, 8, 16]} />
              </mesh>
              <mesh position={[0.015, -0.34, 0.06]} rotation={[-0.38, 0, -0.05]} material={mats.skin}>
                <capsuleGeometry args={[0.032, 0.18, 8, 16]} />
              </mesh>
            </group>
            {/* Right arm reaching out smoothly in a studio presentation gesture toward the exhibits */}
            <group position={[0.215, 0.45, 0]} rotation={[-0.65, -0.15, -0.12]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacket}>
                <capsuleGeometry args={[0.042, 0.22, 8, 16]} />
              </mesh>
              <group position={[0, -0.28, 0]} rotation={[-0.45, 0, 0]}>
                <mesh position={[0, -0.11, 0]} material={mats.jacket}>
                  <capsuleGeometry args={[0.035, 0.19, 8, 16]} />
                </mesh>
                <mesh position={[0, -0.24, 0]} material={mats.skin}>
                  <sphereGeometry args={[0.032, 12, 12]} />
                </mesh>
              </group>
            </group>
          </>
        )}

        {pose === 'tablet' && (
          <>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.21, 0.45, 0]} rotation={[-0.48, side * -0.18, side * -0.12]}>
                <mesh position={[0, -0.13, 0]} material={mats.jacket}>
                  <capsuleGeometry args={[0.041, 0.21, 8, 16]} />
                </mesh>
                <group position={[0, -0.26, 0]} rotation={[-0.68, side * 0.36, 0]}>
                  <mesh position={[0, -0.1, 0]} material={mats.jacket}>
                    <capsuleGeometry args={[0.034, 0.18, 8, 16]} />
                  </mesh>
                </group>
              </group>
            ))}
            {/* Studio digital tablet held naturally in hands */}
            <group position={[0, 0.18, 0.29]} rotation={[-0.65, 0, 0]}>
              <mesh material={mats.shoe}>
                <boxGeometry args={[0.22, 0.15, 0.008]} />
              </mesh>
              <mesh position={[0, 0, 0.005]} material={mats.tabletGlow}>
                <planeGeometry args={[0.195, 0.13]} />
              </mesh>
            </group>
          </>
        )}

        {(pose === 'observe' || pose === 'discuss') && (
          <>
            <group position={[-0.215, 0.45, 0]} rotation={[0.1, 0, 0.1]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacket}>
                <capsuleGeometry args={[0.042, 0.22, 8, 16]} />
              </mesh>
              <mesh position={[0.02, -0.34, 0.05]} rotation={[-0.32, 0, -0.06]} material={mats.skin}>
                <capsuleGeometry args={[0.032, 0.18, 8, 16]} />
              </mesh>
            </group>
            <group position={[0.215, 0.45, 0]} rotation={[pose === 'discuss' ? -0.35 : -0.18, 0, -0.12]}>
              <mesh position={[0, -0.14, 0]} material={mats.jacket}>
                <capsuleGeometry args={[0.042, 0.22, 8, 16]} />
              </mesh>
              <mesh position={[-0.03, -0.33, 0.1]} rotation={[-0.55, 0.16, 0.08]} material={mats.skin}>
                <capsuleGeometry args={[0.032, 0.18, 8, 16]} />
              </mesh>
            </group>
          </>
        )}
      </group>
    </group>
  )
}

function makeMaterials() {
  return {
    jacket: new MeshPhysicalMaterial({ color: '#222a38', roughness: 0.62, metalness: 0.18, clearcoat: 0.12, clearcoatRoughness: 0.55 }),
    suit: new MeshPhysicalMaterial({ color: '#171c26', roughness: 0.68, metalness: 0.15 }),
    skin: new MeshPhysicalMaterial({ color: '#6b778c', roughness: 0.45, metalness: 0.28, clearcoat: 0.2, clearcoatRoughness: 0.4 }),
    accent: new MeshPhysicalMaterial({ color: '#9fb0c9', roughness: 0.38, metalness: 0.4 }),
    shoe: new MeshPhysicalMaterial({ color: '#0c0f14', roughness: 0.38, metalness: 0.35 }),
    tabletGlow: glow('#14e8ff', 0.85),
  }
}

export function StudioHumans() {
  const group = useRef<Group>(null)
  const mats = useMemo(makeMaterials, [])

  useJourneyFrame((s) => {
    if (!group.current) return
    const f = WINDOWS[FINALE]
    const openingVis = 1 - ease(seg(s.p, 0.22, 0.95))
    const finaleVis = ease(seg(s.p, f.start, f.dEnd))
    const vis = Math.max(openingVis, finaleVis)
    group.current.visible = vis > 0.01
    // Smooth subtle sink below floor line as macro stations approach so figures exit gracefully
    group.current.position.y = -(1 - vis) * 0.45
    const op = Math.max(0.01, vis)
    for (const m of [mats.jacket, mats.suit, mats.skin, mats.accent, mats.shoe]) {
      m.transparent = op < 0.99
      m.opacity = op
    }
    mats.tabletGlow.emissiveIntensity = 0.85 * op
  })

  return (
    <group ref={group}>
      {PEOPLE.map((spec) => (
        <Person key={spec.azDeg} spec={spec} mats={mats} />
      ))}
    </group>
  )
}
