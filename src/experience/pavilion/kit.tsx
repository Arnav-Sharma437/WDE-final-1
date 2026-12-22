/** The Pavilion: shared materials, artwork planes, contact shadows and engraved labels. */
import { useMemo } from 'react'
import { CanvasTexture, Color, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, type Texture } from 'three'
import { useArtwork } from '../three/artwork'
import { artwork } from '../data/assets.ts'
import { M } from '../three/materials'

export const DEG = Math.PI / 180
export const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0]

const brushed = (M.mech as MeshPhysicalMaterial).roughnessMap
const phys = (color: string, o: ConstructorParameters<typeof MeshPhysicalMaterial>[0] = {}) => new MeshPhysicalMaterial({ color, ...o })

export const MAT = {
  navy: phys('#0b1d45', { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
  navyMatte: phys('#0d214d', { roughness: 0.6, clearcoat: 0.2 }),
  navySuede: phys('#0c1f4a', { roughness: 0.92, clearcoat: 0, specularIntensity: 0.15 }),
  sapphire: phys('#1442a8', { roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
  white: phys('#f2f4f7', { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
  whiteMatte: phys('#eceff3', { roughness: 0.8 }),
  alu: phys('#cfd4db', { metalness: 0.95, roughness: 0.24, roughnessMap: brushed, anisotropy: 0.7 }),
  aluDark: phys('#8e97a5', { metalness: 0.9, roughness: 0.3, roughnessMap: brushed, anisotropy: 0.6 }),
  glass: new MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 0.012, ior: 1.45, roughness: 0, specularIntensity: 0.7, envMapIntensity: 0.6, attenuationColor: new Color('#eef6ff'), attenuationDistance: 6 }),
  line: new MeshStandardMaterial({ color: '#05070b', emissive: new Color('#087bee'), emissiveIntensity: 1.1 }),
  cyan: new MeshStandardMaterial({ color: '#05070b', emissive: new Color('#00c8f0'), emissiveIntensity: 1.2 }),
  black: phys('#0a0d14', { roughness: 0.35, clearcoat: 0.6 }),
  paper: phys('#fbfbfc', { roughness: 0.85 }),
}

export const aspect = (id: string) => {
  const a = artwork(id)
  return a ? a.width / a.height : 1
}

/** A piece of original artwork, unlit and at its exact colours. Sized by width or height. */
export function Art({ id, w, h, p = [0, 0, 0], r = [0, 0, 0], opacity = 1 }: { id: string; w?: number; h?: number; p?: [number, number, number]; r?: [number, number, number]; opacity?: number }) {
  const tex = useArtwork(id)
  const a = aspect(id)
  const W = w ?? (h ?? 0.1) * a
  const H = h ?? W / a
  const mat = useMemo(() => new MeshBasicMaterial({ transparent: true, toneMapped: false, opacity }), [opacity])
  if (tex && mat.map !== tex) {
    mat.map = tex
    mat.needsUpdate = true
  }
  if (!tex) return null
  return (
    <mesh position={p} rotation={r} material={mat}>
      <planeGeometry args={[W, H]} />
    </mesh>
  )
}

/** Printed matter: a thin sheet with artwork on top (lit like paper, so it sits in the scene). */
export function Sheet({ id, w, p, ry = 0, t = 0.0008, lift = 0 }: { id: string; w: number; p: [number, number, number]; ry?: number; t?: number; lift?: number }) {
  const tex = useArtwork(id)
  const a = aspect(id)
  const d = w / a
  const mat = useMemo(() => new MeshStandardMaterial({ roughness: 0.7 }), [])
  if (tex && mat.map !== tex) {
    mat.map = tex
    mat.needsUpdate = true
  }
  return (
    <group position={p} rotation={[lift, ry, 0]}>
      <mesh position={[0, t / 2, 0]} material={MAT.paper}>
        <boxGeometry args={[w, t, d]} />
      </mesh>
      {tex && (
        <mesh position={[0, t + 0.0002, 0]} rotation={FLAT} material={mat}>
          <planeGeometry args={[w, d]} />
        </mesh>
      )}
      <Shadow w={w} d={d} p={[0, 0.0002, 0]} o={0.2} />
    </group>
  )
}

let shadowTex: Texture | null = null
function shadowTexture() {
  if (shadowTex) return shadowTex
  // A footprint-shaped contact shadow: a rounded rectangle softened by a short blur, so the shadow hugs the
  // object's base and fades within a few centimetres (no large blurred ellipse).
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.filter = 'blur(14px)'
  g.fillStyle = 'rgba(5,10,25,1)'
  const m = 30
  g.beginPath()
  g.roundRect(m, m, 256 - 2 * m, 256 - 2 * m, 24)
  g.fill()
  shadowTex = new CanvasTexture(c)
  return shadowTex
}
/**
 * Soft contact shadow under an object. w × d is the object's FOOTPRINT; the decal adds only a small margin around
 * it (about 6 cm at most). No shadow maps anywhere.
 */
export function Shadow({ w, d, p = [0, 0, 0], o = 0.3 }: { w: number; d: number; p?: [number, number, number]; o?: number }) {
  const mat = useMemo(() => new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: Math.min(o, 0.28), toneMapped: false }), [o])
  const mw = Math.min(0.06, w * 0.12)
  const md = Math.min(0.06, d * 0.12)
  // the texture's solid core spans 196/256 of it, so scale the plane to put the core on the footprint
  const k = 256 / 196
  return (
    <mesh position={[p[0], p[1] + 0.0004, p[2]]} rotation={FLAT} material={mat} renderOrder={-1}>
      <planeGeometry args={[(w + mw) * k, (d + md) * k]} />
    </mesh>
  )
}

/** Engraved text (labels and chapter numerals): a canvas texture, letter-spaced. */
export function Label({ text, h, p, r = FLAT, color = '#123fa8', weight = 600, serif = false, spacing = 0.22 }: { text: string; h: number; p: [number, number, number]; r?: [number, number, number]; color?: string; weight?: number; serif?: boolean; spacing?: number }) {
  const { tex, a } = useMemo(() => {
    const c = document.createElement('canvas')
    const fs = 96
    const g0 = c.getContext('2d')!
    const font = `${weight} ${fs}px ${serif ? "'Cormorant Garamond', Georgia, serif" : "'Manrope', 'Segoe UI', sans-serif"}`
    g0.font = font
    const sp = fs * spacing
    const w = Math.ceil([...text].reduce((s, ch) => s + g0.measureText(ch).width + sp, 0)) + 8
    c.width = w
    c.height = Math.ceil(fs * 1.3)
    const g = c.getContext('2d')!
    g.font = font
    g.fillStyle = color
    g.textBaseline = 'middle'
    let x = 4
    for (const ch of text) {
      g.fillText(ch, x, c.height / 2)
      x += g.measureText(ch).width + sp
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    return { tex: t, a: c.width / c.height }
  }, [text, color, weight, serif, spacing])
  const mat = useMemo(() => new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }), [tex])
  return (
    <mesh position={p} rotation={r} material={mat}>
      <planeGeometry args={[h * a, h]} />
    </mesh>
  )
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
