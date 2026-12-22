/**
 * The studio, 11.2 m square and 4.4 m high, scaled to the 4.8 m table.
 * Floor: polished deep navy with a white stone hexagon inlaid around the table.
 * Walls: architecture in three layers. A Deep Navy structural frame (piers 0.5 m wide standing 0.42 m proud, a navy
 * cornice tying them at the top, a navy wainscot) holds four recessed bays per wall. Each bay is a satin cool-white
 * panel set back behind a sapphire reveal; a concealed cove at the top of each bay washes the panel with light, and a
 * slim light slot runs up the face of every pier. A brushed-aluminium shadow line caps the wainscot.
 * Ceiling: navy, with a hexagonal light coffer echoing the table.
 * Campaign wall: freestanding navy wall with a sapphire frame, backlit 48-sheet and two light boxes, behind Ads.
 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { Art, DEG, FLAT, MAT, ease, seg } from './kit'
import { pav } from './store'

const Y0 = -0.75
const HALF = 5.6
const H = 4.4
const HEX = Math.PI / 6
const PIER_W = 0.5
const PIER_D = 0.42
const BAYS = 4
const BAY_W = (HALF * 2 - (BAYS + 1) * PIER_W) / BAYS
const PIERS = Array.from({ length: BAYS + 1 }, (_, i) => -HALF + PIER_W / 2 + i * (BAY_W + PIER_W))
const BAY_X = Array.from({ length: BAYS }, (_, i) => -HALF + PIER_W + BAY_W / 2 + i * (BAY_W + PIER_W))
const WAINSCOT = 0.9
const CORNICE = 0.42

function Wall({ light, wash }: { light: MeshStandardMaterial; wash: MeshStandardMaterial }) {
  const z0 = -HALF
  const panelH = H - WAINSCOT - CORNICE
  const panelY = Y0 + WAINSCOT + panelH / 2
  return (
    <group>
      {/* the deep wall behind everything */}
      <mesh position={[0, Y0 + H / 2, z0]} material={MAT.navyMatte}>
        <planeGeometry args={[HALF * 2, H]} />
      </mesh>
      {BAY_X.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {/* satin white panel, set back 0.3 m from the pier faces */}
          <mesh position={[0, panelY, z0 + 0.12]} material={MAT.whiteMatte}>
            <boxGeometry args={[BAY_W - 0.16, panelH - 0.12, 0.04]} />
          </mesh>
          {/* sapphire reveal around it */}
          {[
            [0, panelY + panelH / 2 - 0.03, BAY_W, 0.06],
            [0, panelY - panelH / 2 + 0.03, BAY_W, 0.06],
            [-BAY_W / 2 + 0.04, panelY, 0.08, panelH],
            [BAY_W / 2 - 0.04, panelY, 0.08, panelH],
          ].map(([rx, ry, rw, rh], i) => (
            <mesh key={i} position={[rx, ry, z0 + 0.1]} material={MAT.sapphire}>
              <boxGeometry args={[rw, rh, 0.08]} />
            </mesh>
          ))}
          {/* concealed cove: a light strip under the cornice, washing the panel */}
          <mesh position={[0, panelY + panelH / 2 - 0.075, z0 + 0.2]} rotation={[Math.PI / 2, 0, 0]} material={wash}>
            <planeGeometry args={[BAY_W - 0.2, 0.05]} />
          </mesh>
        </group>
      ))}
      {/* navy piers, each with a light slot up its face */}
      {PIERS.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, Y0 + H / 2, z0 + PIER_D / 2]} material={MAT.navy}>
            <boxGeometry args={[PIER_W, H, PIER_D]} />
          </mesh>
          <mesh position={[0, Y0 + WAINSCOT + (H - WAINSCOT - CORNICE) / 2, z0 + PIER_D + 0.002]} material={light}>
            <planeGeometry args={[0.03, H - WAINSCOT - CORNICE - 0.3]} />
          </mesh>
        </group>
      ))}
      {/* cornice and wainscot tie the piers together */}
      <mesh position={[0, Y0 + H - CORNICE / 2, z0 + PIER_D / 2]} material={MAT.navy}>
        <boxGeometry args={[HALF * 2, CORNICE, PIER_D]} />
      </mesh>
      <mesh position={[0, Y0 + WAINSCOT / 2, z0 + PIER_D / 2 - 0.06]} material={MAT.navyMatte}>
        <boxGeometry args={[HALF * 2, WAINSCOT, PIER_D - 0.12]} />
      </mesh>
      <mesh position={[0, Y0 + WAINSCOT + 0.006, z0 + PIER_D / 2 - 0.05]} material={MAT.alu}>
        <boxGeometry args={[HALF * 2, 0.012, PIER_D - 0.1]} />
      </mesh>
    </group>
  )
}

export function Room() {
  const floor = useMemo(() => new MeshPhysicalMaterial({ color: '#17274c', roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.2 }), [])
  const ceiling = useMemo(() => new MeshStandardMaterial({ color: '#0b1a3a', roughness: 0.9 }), [])
  const light = useMemo(() => new MeshStandardMaterial({ color: '#ffffff', emissive: '#f2f6ff', emissiveIntensity: 1.4 }), [])
  const wash = useMemo(() => new MeshStandardMaterial({ color: '#ffffff', emissive: '#eef4ff', emissiveIntensity: 1.1 }), [])
  // the room's lights come up with the scene (dim in the opening)
  useFrame(() => {
    const amb = pav.frame.shot.amb
    light.emissiveIntensity = 1.4 * amb
    wash.emissiveIntensity = 1.1 * amb
    const t = pav.frame.adsT
    const lit = [ease(seg(t, 0.35, 0.6)), ease(seg(t, 0.55, 0.75)), ease(seg(t, 0.7, 0.9))]
    shut.forEach((m, i) => {
      m.opacity = 0.9 * (1 - lit[i])
      m.visible = lit[i] < 0.999
    })
  })
  const box = useMemo(() => new MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.15 }), [])
  // Ads & Campaigns: the campaign wall's 48-sheet and two light boxes are dark until the chapter lights them
  const shut = useMemo(() => [0, 1, 2].map(() => new MeshBasicMaterial({ color: '#040a18', transparent: true, depthWrite: false, toneMapped: false })), [])
  return (
    <group>
      <mesh rotation={FLAT} position={[0, Y0, 0]} material={floor}>
        <planeGeometry args={[HALF * 2, HALF * 2]} />
      </mesh>
      <mesh rotation={FLAT} position={[0, Y0 + 0.002, 0]} material={MAT.whiteMatte}>
        <ringGeometry args={[3.25, 3.36, 6, 1, HEX + Math.PI / 2]} />
      </mesh>
      <mesh rotation={FLAT} position={[0, Y0 + 0.002, 0]} material={MAT.whiteMatte}>
        <ringGeometry args={[3.08, 3.095, 6, 1, HEX + Math.PI / 2]} />
      </mesh>

      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
          <Wall light={light} wash={wash} />
        </group>
      ))}

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, Y0 + H, 0]} material={ceiling}>
        <planeGeometry args={[HALF * 2, HALF * 2]} />
      </mesh>
      <mesh position={[0, Y0 + H - 0.12, 0]} material={MAT.navyMatte}>
        <cylinderGeometry args={[2.9, 2.9, 0.24, 6, 1, true, HEX]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, Y0 + H - 0.24, 0]} material={light}>
        <ringGeometry args={[2.62, 2.72, 6, 1, HEX + Math.PI / 2]} />
      </mesh>

      <group rotation={[0, 240 * DEG, 0]}>
        <group position={[0, 0, 4.4]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, Y0 + 1.75, -0.12]} material={MAT.navy}>
            <boxGeometry args={[5.4, 3.5, 0.24]} />
          </mesh>
          <mesh position={[0, Y0 + 2.1, 0.005]} material={MAT.sapphire}>
            <boxGeometry args={[3.46, 1.78, 0.02]} />
          </mesh>
          <mesh position={[0, Y0 + 2.1, 0.016]} material={box}>
            <planeGeometry args={[3.34, 1.67]} />
          </mesh>
          <Art id="s09.billboard" w={3.34} p={[0, Y0 + 2.1, 0.018]} />
          <mesh position={[0, Y0 + 2.1, 0.022]} material={shut[0]}>
            <planeGeometry args={[3.36, 1.69]} />
          </mesh>
          {[-2.15, 2.15].map((x, k) => (
            <group key={x} position={[x, Y0 + 1.55, 0.02]}>
              <mesh material={MAT.alu}>
                <boxGeometry args={[0.66, 0.92, 0.03]} />
              </mesh>
              <Art id={k ? 's05.banner' : 's05.poster'} {...(k ? { w: 0.6 } : { h: 0.86 })} p={[0, 0, 0.0155]} />
              <mesh position={[0, 0, 0.02]} material={shut[1 + k]}>
                <planeGeometry args={[0.66, 0.92]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}
