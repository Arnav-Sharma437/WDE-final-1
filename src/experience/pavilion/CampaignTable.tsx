/**
 * Digital & Social Media Marketing · "The Campaign Table": ONE composition, TWO equal display areas that open toward
 * the viewer like a book, with nothing standing between them.
 *   SOCIAL MEDIA MARKETING (left)  STORIES (two) · a POST · HIGHLIGHT covers
 *   DIGITAL MARKETING (right)      PAID SOCIAL (story ad + "Be found." feed ad) · DISPLAY ADS · SEARCH & SEO
 * The two areas mirror each other piece for piece (tall pair at the seam, a mid piece, a low piece at the outer end),
 * so the composition is a balanced pyramid and neither discipline dominates. Each area has a standing placard; each
 * deliverable a standing tag.
 * Sequence (T 0 → 1): the lines run out into both areas · the tall pairs rise together,
 * mirrored · the mid pieces rise · the highlight covers and the search lightbox come up last.
 */
import { useMemo, type ReactNode } from 'react'
import { MeshBasicMaterial, MeshPhysicalMaterial } from 'three'
import { useArtwork } from '../three/artwork'
import { Art, DEG, Label, MAT, Shadow, aspect, ease, seg } from './kit'

const ZW = 0.86
const ZD = 0.5
const ZX = 0.5
// Matte sapphire for this chapter's tags: the glossy finish caught the spotlight near the seam and washed the text out.
const TAG = new MeshPhysicalMaterial({ color: '#1442a8', roughness: 0.78, specularIntensity: 0.25 })
const TURN = 8
const ZZ = 0.03

function Rise({ k, children }: { k: number; children: ReactNode }) {
  return (
    <group scale={[1, Math.max(k, 0.001), 1]} visible={k > 0.001}>
      {children}
    </group>
  )
}

function Print({ id, h, p, ry = 0, tilt = 6, frame = 'white' }: { id: string; h: number; p: [number, number, number]; ry?: number; tilt?: number; frame?: 'white' | 'alu' }) {
  const w = h * aspect(id)
  return (
    <group position={p} rotation={[0, ry * DEG, 0]}>
      <mesh position={[0, 0.012, 0]} material={MAT.alu}>
        <boxGeometry args={[Math.min(w * 0.7, 0.12), 0.024, 0.05]} />
      </mesh>
      <group position={[0, 0.024, 0]} rotation={[-tilt * DEG, 0, 0]}>
        <mesh position={[0, h / 2 + 0.008, 0]} material={frame === 'alu' ? MAT.alu : MAT.white}>
          <boxGeometry args={[w + 0.016, h + 0.016, frame === 'alu' ? 0.026 : 0.008]} />
        </mesh>
        <Art id={id} h={h} p={[0, h / 2 + 0.008, frame === 'alu' ? 0.0135 : 0.0042]} />
      </group>
      <Shadow w={w} d={0.06} o={0.2} />
    </group>
  )
}

/** A round highlight cover in an aluminium ring, standing on the highlights rail. */
function Highlight({ id, r, x, k }: { id: string; r: number; x: number; k: number }) {
  const tex = useArtwork(id)
  const mat = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), [])
  if (tex && mat.map !== tex) {
    mat.map = tex
    mat.needsUpdate = true
  }
  const s = Math.max(k, 0.001)
  return (
    <group position={[x, 0.024 + r + 0.006, 0]} rotation={[-8 * DEG, 0, 0]} scale={[s, s, s]} visible={k > 0.001}>
      <mesh rotation={[90 * DEG, 0, 0]} material={MAT.alu}>
        <cylinderGeometry args={[r + 0.007, r + 0.007, 0.012, 64]} />
      </mesh>
      <mesh position={[0, 0, 0.0062]} material={mat}>
        <circleGeometry args={[r, 64]} />
      </mesh>
    </group>
  )
}

function Placard({ title, sub, p, w = 0.44 }: { title: string; sub: string; p: [number, number, number]; w?: number }) {
  return (
    <group position={p}>
      <mesh position={[0, 0.01, -0.012]} material={MAT.alu}>
        <boxGeometry args={[w * 0.5, 0.02, 0.02]} />
      </mesh>
      <group position={[0, 0.03, 0]} rotation={[-55 * DEG, 0, 0]}>
        <mesh material={MAT.white}>
          <boxGeometry args={[w, 0.074, 0.004]} />
        </mesh>
        <mesh position={[0, -0.035, 0.0022]} material={MAT.sapphire}>
          <boxGeometry args={[w, 0.004, 0.001]} />
        </mesh>
        <Label text={title} h={0.024} p={[0, 0.012, 0.0025]} r={[0, 0, 0]} color="#07152e" weight={700} spacing={0.18} />
        <Label text={sub} h={0.013} p={[0, -0.016, 0.0025]} r={[0, 0, 0]} color="#123fa8" weight={700} spacing={0.24} />
      </group>
    </group>
  )
}

function Tag({ text, p, ry = 0, w = 0.16 }: { text: string; p: [number, number, number]; ry?: number; w?: number }) {
  return (
    <group position={p} rotation={[0, ry * DEG, 0]}>
      <mesh position={[0, 0.008, -0.01]} material={MAT.alu}>
        <boxGeometry args={[0.06, 0.016, 0.014]} />
      </mesh>
      <group position={[0, 0.026, 0]} rotation={[-50 * DEG, 0, 0]}>
        <mesh material={TAG}>
          <boxGeometry args={[w, 0.034, 0.003]} />
        </mesh>
        <Label text={text} h={0.017} p={[0, 0, 0.0018]} r={[0, 0, 0]} color="#ffffff" weight={700} spacing={0.22} />
      </group>
    </group>
  )
}

/** An inlaid line on the white area surface from a to b (area-local x/z), drawn up to fraction k. */
function Flow({ a, b, k }: { a: [number, number]; b: [number, number]; k: number }) {
  if (k < 0.01) return null
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz) * k
  return (
    <mesh position={[a[0] + (dx * k) / 2, 0.0305, a[1] + (dz * k) / 2]} rotation={[0, Math.atan2(dx, dz), 0]} material={MAT.line}>
      <boxGeometry args={[0.004, 0.0008, len]} />
    </mesh>
  )
}

/** One display area: a white tray on a navy base. side -1 = left (Social), +1 = right (Digital). */
function Area({ side, children }: { side: -1 | 1; children: ReactNode }) {
  return (
    <group position={[side * ZX, 0, ZZ]} rotation={[0, -side * TURN * DEG, 0]}>
      <mesh position={[0, 0.014, 0]} material={MAT.navy}>
        <boxGeometry args={[ZW, 0.028, ZD]} />
      </mesh>
      <mesh position={[0, 0.0285, 0]} material={MAT.white}>
        <boxGeometry args={[ZW - 0.03, 0.002, ZD - 0.03]} />
      </mesh>
      <Shadow w={ZW} d={ZD} o={0.2} />
      {children}
    </group>
  )
}

const BACK = -0.1
const FRONT = 0.075
const TAGZ = 0.185

export function CampaignTable({ t }: { t: number }) {
  const branch = ease(seg(t, 0.28, 0.5))
  const hero = ease(seg(t, 0.38, 0.64))
  const mid = ease(seg(t, 0.54, 0.78))
  const low = seg(t, 0.7, 1)
  const pop = (i: number) => ease(seg(low, i * 0.22, i * 0.22 + 0.56))

  // Both areas use the same slots, mirrored: the tall pair at the seam, the mid piece, the low piece at the outer end.
  // Social (left): +x is toward the seam. Digital (right): −x is toward the seam.
  const SOC: [number, number][] = [[0.31, BACK + 0.03], [0.1, BACK], [-0.1, BACK], [-0.29, FRONT]]
  const DIG: [number, number][] = SOC.map(([x, z]) => [-x, z])
  const fromSeam = (s: -1 | 1): [number, number] => [-s * (ZW / 2 - 0.02), -0.2]
  return (
    <group position={[0, 0, -0.1]}>

      <Area side={-1}>
        {SOC.map((b, i) => (
          <Flow key={i} a={fromSeam(-1)} b={b} k={branch} />
        ))}
        <Rise k={hero}>
          <Print id="s06.story.ideas" h={0.32} p={[SOC[0][0], 0.03, SOC[0][1]]} />
          <Print id="s06.story.concept" h={0.32} p={[SOC[1][0], 0.03, SOC[1][1]]} />
          <Tag text="STORIES" p={[0.21, 0.03, TAGZ]} />
        </Rise>
        <Rise k={mid}>
          <Print id="s06.post.vision" h={0.19} p={[SOC[2][0], 0.03, SOC[2][1]]} tilt={8} />
          <Tag text="POSTS" p={[SOC[2][0], 0.03, TAGZ]} />
        </Rise>
        <group position={[SOC[3][0], 0.03, SOC[3][1]]} rotation={[0, 6 * DEG, 0]}>
          <mesh position={[0, 0.012, 0]} material={MAT.alu} scale={[Math.max(pop(0), 0.001), 1, 1]} visible={low > 0.001}>
            <boxGeometry args={[0.27, 0.024, 0.04]} />
          </mesh>
          <Highlight id="s06.icon.branding" r={0.036} x={-0.086} k={pop(0)} />
          <Highlight id="s06.icon.marketing" r={0.036} x={0} k={pop(1)} />
          <Highlight id="s06.icon.bts" r={0.036} x={0.086} k={pop(2)} />
          <Shadow w={0.27} d={0.05} o={0.18} />
        </group>
        <Rise k={pop(1)}>
          <Tag text="HIGHLIGHTS" p={[SOC[3][0], 0.03, TAGZ]} ry={6} />
        </Rise>
      </Area>
      <Placard title="SOCIAL MEDIA MARKETING" sub="STORIES · POSTS · HIGHLIGHTS" p={[-ZX - 0.02, 0, 0.42]} />

      <Area side={1}>
        {DIG.map((b, i) => (
          <Flow key={i} a={fromSeam(1)} b={b} k={branch} />
        ))}
        <Rise k={hero}>
          <Print id="s07.story" h={0.32} p={[DIG[0][0], 0.03, DIG[0][1]]} />
          <Print id="s07.feed" h={0.27} p={[DIG[1][0] - 0.01, 0.03, DIG[1][1]]} />
          <Tag text="PAID SOCIAL" p={[-0.21, 0.03, TAGZ]} />
        </Rise>
        <Rise k={mid}>
          <Print id="s07.suite" h={0.19} p={[DIG[2][0], 0.03, DIG[2][1]]} tilt={8} />
          <Tag text="DISPLAY ADS" p={[DIG[2][0], 0.03, TAGZ]} />
        </Rise>
        <Rise k={pop(1)}>
          <Print id="s07.search" h={0.16} p={[DIG[3][0], 0.03, DIG[3][1]]} ry={-6} frame="alu" />
          <Tag text="SEARCH · SEO" p={[DIG[3][0], 0.03, TAGZ]} ry={-6} />
        </Rise>
      </Area>
      <Placard title="DIGITAL MARKETING" sub="SEARCH · SEO · DISPLAY · PAID SOCIAL" p={[ZX + 0.02, 0, 0.42]} />
    </group>
  )
}
