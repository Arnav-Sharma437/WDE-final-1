/**
 * Scene materials. Brand palette discipline paired with tactile architectural surfaces
 * (matte smoked-slate tabletop, brushed steel/titanium trim, matte floor) generated procedurally.
 */
import { CanvasTexture, Color, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, type MeshPhysicalMaterialParameters, type MeshStandardMaterialParameters, type Texture } from 'three'
import { palette } from '../../design-system/tokens'

function surface(kind: 'brushed' | 'grain' | 'walnut'): Texture | null {
  if (typeof document === 'undefined') return null
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const img = g.createImageData(size, size)
  let seed = kind === 'brushed' ? 7 : kind === 'walnut' ? 29 : 13
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const rows = Array.from({ length: size }, () => rnd())
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 170
      if (kind === 'brushed') {
        v = 168 + rows[y] * 24 + (rnd() - 0.5) * 8
      } else if (kind === 'walnut') {
        // Organic architectural timber / honed basalt grain striations
        const wave = Math.sin(y * 0.14 + Math.sin(x * 0.04) * 2.4) * 14
        v = 162 + wave + (rows[y] - 0.5) * 16 + (rnd() - 0.5) * 10
      } else {
        v = 172 + (rnd() - 0.5) * 22
      }
      const clamped = Math.max(0, Math.min(255, v))
      const i = (y * size + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = clamped
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(kind === 'brushed' ? 6 : kind === 'walnut' ? 4 : 8, kind === 'brushed' ? 6 : kind === 'walnut' ? 4 : 8)
  t.anisotropy = 8
  return t
}
const brushed = surface('brushed')
const grain = surface('grain')
// (the walnut grain was used by the old graphite plate; kept available for other surfaces)
export const walnut = surface('walnut')

const std = (color: string, o: MeshStandardMaterialParameters = {}) => new MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o })
const phys = (color: string, o: MeshPhysicalMaterialParameters = {}) => new MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, ...o })

export const M = {
  paper: std(palette.pureWhite, { roughness: 0.9 }),
  paperGrey: std(palette.coolGrey, { roughness: 0.9 }),
  ink: std('#0c1d42', { roughness: 0.8 }), // Pavilion: deep navy, not black
  navy: std(palette.deepNavy, { roughness: 0.75 }),
  sapphire: std(palette.sapphireBlue, { roughness: 0.75 }),
  electric: std(palette.electricBlue, { roughness: 0.7 }),
  cyan: std(palette.cyanAccent, { roughness: 0.6 }),
  mech: phys(palette.coolGrey, { metalness: 0.9, roughness: 0.34, roughnessMap: brushed, anisotropy: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.28 }),
  mechDark: phys('#9aa1ad', { metalness: 0.85, roughness: 0.32, roughnessMap: brushed, anisotropy: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3 }), // Pavilion: light brushed aluminium
  // Satin dark brushed-graphite tabletop surface catching smooth overhead & rim sheen
  plate: phys('#e3e7ed', { metalness: 0, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3 }), // Pavilion: satin-white composite
  // Dark anodized brushed graphite-metal for tabletop thick fascia belt
  tableEdge: phys('#181d26', { metalness: 0.84, roughness: 0.3, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.001, anisotropy: 0.6, clearcoat: 0.28, clearcoatRoughness: 0.24 }),
  // Satin brushed gunmetal for the signature flared conical pedestal catching vertical & cyan highlights
  pedestal: phys('#2a313e', { metalness: 0.88, roughness: 0.26, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.0014, anisotropy: 0.72, clearcoat: 0.26, clearcoatRoughness: 0.24 }),
  bezel: phys('#121a28', { metalness: 0.72, roughness: 0.38, roughnessMap: brushed, clearcoat: 0.28, clearcoatRoughness: 0.26 }),
  // Precision-machined titanium/steel chamfer edges catching crisp specular rim lines
  edge: phys('#b6c0d0', { metalness: 0.94, roughness: 0.18, roughnessMap: brushed, anisotropy: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.16 }),
  // Dark satin architectural studio floor: catches crisp shadows and subtle cyan under-ring reflections
  floor: std('#05070b', { metalness: 0.22, roughness: 0.58, roughnessMap: grain }),
  wall: std('#04050a', { roughness: 1, metalness: 0 }),
  device: phys(palette.midnightBlack, { metalness: 0.65, roughness: 0.3, roughnessMap: grain, clearcoat: 0.6, clearcoatRoughness: 0.18 }),
  glass: new MeshPhysicalMaterial({ color: palette.pureWhite, transmission: 1, thickness: 0.01, ior: 1.45, roughness: 0, metalness: 0, clearcoat: 0, specularIntensity: 0.6, envMapIntensity: 0.5, attenuationColor: new Color('#eef6ff'), attenuationDistance: 8 }), // Pavilion: clear glass
  acrylic: new MeshPhysicalMaterial({ color: palette.pureWhite, transmission: 1, thickness: 0.006, ior: 1.49, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, attenuationColor: new Color(palette.electricBlue), attenuationDistance: 0.9 }),
} as const

export const glow = (color: string, intensity = 1, transparent = false) =>
  new MeshStandardMaterial({
    color: palette.midnightBlack,
    emissive: new Color(color),
    emissiveIntensity: intensity,
    roughness: 0.6,
    transparent,
  })

export const S = {
  bg: glow(palette.deepNavy, 1),
  white: glow(palette.pureWhite, 0.85),
  grey: glow(palette.coolGrey, 0.55),
  sapphire: glow(palette.sapphireBlue, 1),
  electric: glow(palette.electricBlue, 0.9),
  cyan: glow(palette.cyanAccent, 0.9),
} as const
