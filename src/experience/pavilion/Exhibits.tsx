/**
 * The six services on their display areas, each at its own display scale so every composition reads from its
 * chapter camera. Packaging, Graphic Designing, Website and Ads reuse the approved exhibits (stations S03, S05,
 * S08, S09) with their own animations, driven by the scroll (store.ts); Branding is the Identity Case and
 * Digital & Social the Campaign Table.
 */
import type { ReactNode } from 'react'
import { az, WR } from '../data/world.ts'
import { S03 } from '../stations/S03'
import { S05 } from '../stations/S05'
import { S08 } from '../stations/S08'
import { S09 } from '../stations/S09'
import { Art, DEG, MAT, Shadow, ease, seg } from './kit'
import { serviceAngle, trayCentre } from './Table'
import { IdentityCase } from './IdentityCase'
import { CampaignTable } from './CampaignTable'
import { useExhibitT } from './store'

function OnTray({ i, children, off = [0, 0], s = 1 }: { i: number; children: ReactNode; off?: [number, number]; s?: number }) {
  const [x, , z] = trayCentre(i)
  return (
    <group position={[x, 0.0022, z]} rotation={[0, serviceAngle(i) * DEG, 0]}>
      <group position={[off[0], 0, off[1]]} scale={s}>
        {children}
      </group>
    </group>
  )
}

/** Undoes the old journey's sector placement so an approved exhibit sits at the local origin. */
function Unsector({ k, children }: { k: number; children: ReactNode }) {
  return (
    <group position={[0, 0, -WR]}>
      <group rotation={[0, -az(k) * DEG, 0]}>{children}</group>
    </group>
  )
}

/**
 * 06 Ads & Campaigns reveal (adsT 0 → 1): the 48-sheet maquette stands up on its posts (0–0.35), the 6-sheet poster
 * stand follows (0.15–0.45), the social-ad phone wakes (S09, 0.5–1), and the campaign wall behind lights section by
 * section (Room.tsx).
 */
function Ads() {
  const t = useExhibitT('adsT')
  const bb = ease(seg(t, 0, 0.35))
  const ps = ease(seg(t, 0.15, 0.45))
  return (
    <group>
      <Unsector k={9}>
        <S09 />
      </Unsector>
      <group position={[0.02, 0, -0.27]}>
        {/* hinged at its foot: lies flat, then stands */}
        <group position={[0, 0, -0.02]} rotation={[-(1 - bb) * 88 * DEG, 0, 0]}>
          <group position={[0, 0, 0.02]}>
            {[-0.22, 0.22].map((x) => (
              <mesh key={x} position={[x, 0.09, -0.02]} material={MAT.alu}>
                <boxGeometry args={[0.018, 0.18, 0.018]} />
              </mesh>
            ))}
            <mesh position={[0, 0.33, -0.03]} material={MAT.alu}>
              <boxGeometry args={[0.63, 0.32, 0.02]} />
            </mesh>
            <Art id="s09.billboard" w={0.6} p={[0, 0.33, -0.0195]} />
          </group>
        </group>
        <Shadow w={0.7 * Math.max(bb, 0.15)} d={0.12} p={[0, 0, -0.02]} o={0.3} />
      </group>
      <group position={[0.42, 0, -0.05]} rotation={[0, -25 * DEG, 0]}>
        <group rotation={[-(1 - ps) * 88 * DEG, 0, 0]}>
          <mesh position={[0, 0.13, 0]} material={MAT.alu}>
            <boxGeometry args={[0.14, 0.26, 0.02]} />
          </mesh>
          <Art id="s05.poster" w={0.12} p={[0, 0.13, 0.0105]} />
        </group>
        <Shadow w={0.18} d={0.07} o={0.3} />
      </group>
    </group>
  )
}

function Branding() {
  return <IdentityCase t={useExhibitT('caseT')} />
}
function Digital() {
  return <CampaignTable t={useExhibitT('ecoT')} />
}

export function Exhibits() {
  return (
    <group>
      <OnTray i={0} off={[0, -0.02]}>
        <Branding />
      </OnTray>
      <OnTray i={1} off={[0.02, -0.12]} s={1.55}>
        <Unsector k={4}>
          <S03 />
        </Unsector>
        <Shadow w={0.24} d={0.18} p={[-0.05, 0, 0.14]} o={0.22} />
        <Shadow w={0.32} d={0.07} p={[0.08, 0, -0.18]} o={0.22} />
        <Shadow w={0.1} d={0.07} p={[0.235, 0, 0.03]} o={0.2} />
      </OnTray>
      <OnTray i={2} off={[-0.06, -0.16]} s={1.2}>
        <Unsector k={5}>
          <S05 />
        </Unsector>
        <Shadow w={0.68} d={0.12} p={[0, 0, -0.05]} o={0.24} />
      </OnTray>
      <OnTray i={3} off={[0, -0.02]}>
        <Digital />
      </OnTray>
      <OnTray i={4} off={[-0.06, -0.2]} s={1.45}>
        <Unsector k={8}>
          <S08 />
        </Unsector>
        <Shadow w={0.3} d={0.24} p={[0, 0, 0]} o={0.22} />
      </OnTray>
      <OnTray i={5} off={[0, -0.02]} s={1.2}>
        <Ads />
      </OnTray>
    </group>
  )
}
