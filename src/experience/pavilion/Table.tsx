/**
 * Hexagon Pavilion, integrated. One engineered piece of exhibition furniture, 4.8 m across:
 *  - a 90 mm Deep Navy lacquer slab with a brushed-aluminium edge band and a chamfered underside;
 *  - ONE continuous satin-white display field set into the slab (not six trays), divided into the six service
 *    areas by fine sapphire inlay lines that run out from the centre to the six corners, and framed by a sapphire
 *    pinstripe where it meets the navy border, in which each service's name is engraved;
 *  - the centre: a tapered Deep Navy lacquer drum rising out of a sapphire collar, a sapphire base band, a
 *    brushed-aluminium crown and the original logo on its navy top;
 *  - base: navy hexagonal core, six cantilevered sapphire brackets, aluminium plinth, one electric-blue shadow line.
 */
import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'
import { Art, DEG, FLAT, Label, MAT, Shadow } from './kit'

export const SERVICES = ['BRANDING', 'PACKAGING', 'GRAPHIC DESIGNING', 'DIGITAL & SOCIAL', 'WEBSITES', 'ADS & CAMPAIGNS'] as const
export const serviceAngle = (i: number) => -60 * i
export const TRAY_R = 1.44
export const trayCentre = (i: number): [number, number, number] => {
  const a = serviceAngle(i) * DEG
  return [Math.sin(a) * TRAY_R, 0, Math.cos(a) * TRAY_R]
}

const HEX = Math.PI / 6
const C = 1 / Math.cos(HEX) // apothem → circumradius
const R = 2.4
const AP = R * Math.cos(HEX)
const TOP = 0.09
const FIELD_IN = 0.95 // apothem of the field's inner edge
const FIELD_OUT = 1.93 // apothem of the field's outer edge
export const DRUM_H = 0.22
export const BACKDROP_H = DRUM_H

const hexRing = (a0: number, a1: number) => <ringGeometry args={[a0 * C, a1 * C, 6, 1, HEX + Math.PI / 2]} />

function bracket() {
  const s = new Shape()
  s.moveTo(0.6, -0.72)
  s.lineTo(0.95, -0.72)
  s.quadraticCurveTo(1.35, -0.42, 1.95, -0.13)
  s.lineTo(0.6, -0.13)
  s.closePath()
  return new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 })
}

function Drum() {
  const H = DRUM_H
  return (
    <group>
      {/* sapphire collar the drum rises out of */}
      <mesh rotation={FLAT} position={[0, 0.0022, 0]} material={MAT.sapphire}>
        {hexRing(0.9, FIELD_IN)}
      </mesh>
      {/* tapered navy lacquer body, sapphire base band */}
      <mesh position={[0, H / 2, 0]} material={MAT.navy}>
        <cylinderGeometry args={[0.86 * C, 0.9 * C, H, 6, 1, false, HEX]} />
      </mesh>
      <mesh position={[0, 0.02, 0]} material={MAT.sapphire}>
        <cylinderGeometry args={[0.896 * C + 0.002, 0.9 * C + 0.002, 0.04, 6, 1, true, HEX]} />
      </mesh>
      {/* brushed-aluminium crown and a navy top with an engraved aluminium line */}
      <mesh position={[0, H + 0.006, 0]} material={MAT.alu}>
        <cylinderGeometry args={[0.86 * C, 0.865 * C, 0.012, 6, 1, false, HEX]} />
      </mesh>
      <mesh position={[0, H + 0.0125, 0]} material={MAT.navySuede}>
        <cylinderGeometry args={[0.8 * C, 0.8 * C, 0.002, 6, 1, false, HEX]} />
      </mesh>
      <mesh rotation={FLAT} position={[0, H + 0.0137, 0]} material={MAT.alu}>
        {hexRing(0.74, 0.745)}
      </mesh>
      {SERVICES.map((_, i) => (
        <group key={i} rotation={[0, serviceAngle(i) * DEG, 0]}>
          <Label text={`0${i + 1}`} h={0.03} p={[0, H + 0.0137, 0.69]} r={[-Math.PI / 2, 0, Math.PI]} color="#dfe6f2" weight={500} spacing={0.12} />
        </group>
      ))}
      <Art id="s02.lockup.white" w={0.8} p={[0, H + 0.0142, 0]} r={[-Math.PI / 2, 0, 0]} />
    </group>
  )
}

export function Table() {
  const br = useMemo(bracket, [])
  return (
    <group>
      {/* the slab */}
      <mesh position={[0, -TOP / 2, 0]} material={MAT.navy}>
        <cylinderGeometry args={[R - 0.012, R - 0.012, TOP, 6, 1, false, HEX]} />
      </mesh>
      <mesh position={[0, -0.022, 0]} material={MAT.alu}>
        <cylinderGeometry args={[R, R, 0.03, 6, 1, true, HEX]} />
      </mesh>
      <mesh position={[0, -TOP - 0.02, 0]} material={MAT.navy}>
        <cylinderGeometry args={[R - 0.012, R - 0.16, 0.04, 6, 1, false, HEX]} />
      </mesh>
      {/* one continuous white field, a sapphire pinstripe at its outer edge */}
      <mesh rotation={FLAT} position={[0, 0.0015, 0]} material={MAT.white}>
        {hexRing(FIELD_IN, FIELD_OUT)}
      </mesh>
      <mesh rotation={FLAT} position={[0, 0.0018, 0]} material={MAT.sapphire}>
        {hexRing(FIELD_OUT, FIELD_OUT + 0.012)}
      </mesh>
      {/* sapphire inlay lines to the six corners: the boundaries between services */}
      {Array.from({ length: 6 }, (_, k) => {
        const a = (30 + 60 * k) * DEG
        const r0 = FIELD_IN * C
        const r1 = FIELD_OUT * C
        const rm = (r0 + r1) / 2
        return (
          <mesh key={k} position={[Math.sin(a) * rm, 0.0021, Math.cos(a) * rm]} rotation={[0, a, 0]} material={MAT.sapphire}>
            <boxGeometry args={[0.008, 0.0006, r1 - r0]} />
          </mesh>
        )
      })}
      {SERVICES.map((name, i) => (
        <group key={name} rotation={[0, serviceAngle(i) * DEG, 0]}>
          <Label text={`0${i + 1}   ${name}`} h={0.036} p={[0, 0.0005, AP - 0.07]} r={[-Math.PI / 2, 0, 0]} color="#e6ecf5" weight={600} spacing={0.32} />
        </group>
      ))}
      <Drum />
      {/* base */}
      <mesh position={[0, -TOP - 0.045, 0]} rotation={FLAT} material={MAT.line}>
        {hexRing(1.6, 1.606)}
      </mesh>
      <mesh position={[0, -0.42, 0]} material={MAT.navyMatte}>
        <cylinderGeometry args={[0.7, 0.62, 0.6, 6, 1, false, HEX]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} rotation={[0, (i * 60 + 30) * DEG + Math.PI / 2, 0]}>
          <mesh geometry={br} position={[0, 0, -0.03]} material={MAT.sapphire} />
        </group>
      ))}
      <mesh position={[0, -0.735, 0]} material={MAT.alu}>
        <cylinderGeometry args={[1.0, 1.04, 0.03, 6, 1, false, HEX]} />
      </mesh>
      <Shadow w={2.05} d={2.05} p={[0, -0.749, 0]} o={0.15} />
    </group>
  )
}
