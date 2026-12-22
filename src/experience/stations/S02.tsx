/**
 * 02 Logo Design · Lift. The column raises the 440 mm glass plinth to 0.42 m, carrying the WDE
 * lockup inlaid in its top: the same lockup the brand book's Logo Identity page ends on in 01 (the
 * camera pushes into that page, then glides to the plinth as it rises; see data/journey.ts).
 * Develop: the inlaid lockup lights up; the logo-system tiles rise 6 mm in turn; dimension lines draw
 * under the lockup and a 60 mm tile; the illuminated 400 mm signage plaque and the 16 mm favicon chip
 * light last (the scale test). The plinth lowers again during 03's Press, after the die registers on
 * the camera-symbol tile.
 *
 * Artwork (decision 14): only the original WDE logo masters, cropped and scaled uniformly, never
 * redrawn, recoloured or reconstructed (data/assets.ts, enforced by check:assets). The tiles are the
 * logo system as the brand book's p. 03 defines it:
 *   lockup on dark (130 mm) · lockup on light · camera symbol · "WE DO" wordmark · "EFFECTS" frame.
 * Until a texture has loaded, its surface shows plain (no placeholder art).
 */
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group, type Material, type Mesh, type Texture } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { ease, seg, type JourneyState } from '../data/journey.ts'
import { artwork } from '../data/assets.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, place, useJourneyFrame, type Vec } from '../three/kit'
import { M, glow } from '../three/materials'
import { useArtwork } from '../three/artwork'

const O = STATIONS[2].objects
const TILE_Y = 0.053 // tile centre on the plinth top (plinth glass top at 0.05; tiles 6 mm)
const TILE_TOP = TILE_Y + 0.003

/** Aspect (w / h) of a built artwork, from the manifest. */
const aspect = (id: string) => {
  const a = artwork(id)!
  return a.width / a.height
}

type Tile = { x: number; w: number; id: string; base: Material; art: string; artW?: number; artH?: number }
/** The logo system row (positions and sizes as validated in the plan). */
const TILES: readonly Tile[] = [
  { x: -0.14, w: 0.13, id: 'on-dark', base: M.navy, art: 's02.lockup.white', artW: 0.116 },
  { x: -0.035, w: 0.06, id: 'on-light', base: M.paper, art: 's02.lockup.black', artW: 0.052 },
  { x: 0.035, w: 0.06, id: 'camera-symbol', base: M.navy, art: 's02.mark', artH: 0.036 },
  { x: 0.105, w: 0.06, id: 'wordmark', base: M.navy, art: 's02.wordmark', artW: 0.05 },
  { x: 0.175, w: 0.06, id: 'effects-frame', base: M.navy, art: 's02.frame', artW: 0.05 },
]

/** Printed or inlaid logo artwork. `lit` adds a self-lit layer (illuminated sign, lit inlay). */
function logoMaterial(map: Texture, lit: boolean) {
  return new MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.55,
    ...(lit ? { emissive: palette.pureWhite, emissiveMap: map, emissiveIntensity: 0 } : {}),
  })
}

/**
 * One piece of logo artwork on a flat or standing surface, sized by width or height so the artwork
 * keeps its own proportions. `glowFn` drives the self-lit layer from the journey state.
 */
function LogoArt({ id, w, h, p, r, glowFn }: { id: string; w?: number; h?: number; p: Vec; r?: Vec; glowFn?: (s: JourneyState) => number }) {
  const tex = useArtwork(id)
  const mat = useMemo(() => (tex ? logoMaterial(tex, !!glowFn) : null), [tex, glowFn])
  useJourneyFrame((s) => {
    if (mat && glowFn) mat.emissiveIntensity = glowFn(s)
  })
  if (!mat) return null
  const k = aspect(id)
  const W = w ?? (h as number) * k
  const H = h ?? (w as number) / k
  return <Pl w={W} h={H} p={p} r={r} m={mat} />
}

// Develop beats, paced across the whole lateral track: the inlaid lockup lights 0–0.45,
// the tiles rise one by one 0.38–0.8, dimensions 0.78–0.92, chip 0.86–1.
const inlayGlow = (s: JourneyState) => 0.15 + 0.75 * ease(seg(s.st[2][1], 0, 0.45))
const plaqueGlow = (s: JourneyState) => 0.05 + 0.9 * ease(seg(s.st[2][1], 0.45, 0.85))
const chipGlow = (s: JourneyState) => 0.05 + 1.2 * ease(seg(s.st[2][1], 0.86, 1))

export function S02() {
  const column = useRef<Mesh>(null)
  const plinth = useRef<Group>(null)
  const tiles = useRef<(Group | null)[]>([])
  const dims = useRef<(Mesh | null)[]>([])
  const hair = useMemo(() => glow(palette.cyanAccent, 0.9), [])

  useJourneyFrame((s) => {
    const [T, D] = s.st[2]
    const h = 0.42 * ease(T)
    column.current!.scale.y = Math.max(h, 0.0001)
    column.current!.position.y = h / 2
    plinth.current!.position.y = h
    tiles.current.forEach((t, i) => t && (t.position.y = 0.006 * ease(seg(D, 0.38 + i * 0.08, 0.5 + i * 0.08))))
    dims.current.forEach((l) => {
      if (!l) return
      const g = ease(seg(D, 0.78, 0.92))
      l.visible = g > 0.001
      l.scale.x = Math.max(g, 0.001)
    })
  })

  const plaque = place(O[3])
  const fav = place(O[4])
  return (
    <Sector k={2}>
      <mesh ref={column} material={M.mech}>
        <cylinderGeometry args={[0.09, 0.09, 1, 48]} />
      </mesh>
      <group ref={plinth}>
        <Box s={[0.44, 0.05, 0.44]} p={[0, 0.025, 0]} m={M.glass} />
        <Box s={[0.44, 0.002, 0.44]} p={[0, 0.001, 0]} m={M.mechDark} />
        {/* The WDE lockup inlaid in the plinth top, 180 mm: lights up as the reveal */}
        <LogoArt id="s02.lockup.white" w={0.18} p={[0, 0.0502, -0.04]} r={FLAT} glowFn={inlayGlow} />
        {TILES.map((t, i) => (
          <group key={t.id} ref={(g) => { tiles.current[i] = g }}>
            <Box s={[t.w, 0.006, 0.06]} p={[t.x, TILE_Y, 0.18]} m={t.base} />
            <LogoArt id={t.art} w={t.artW} h={t.artH} p={[t.x, TILE_TOP + 0.0002, 0.18]} r={FLAT} />
          </group>
        ))}
        {/* Dimension lines under the 130 mm lockup tile and a 60 mm tile */}
        {[0, 1].map((i) => (
          <mesh key={i} ref={(m) => { dims.current[i] = m }} position={[i ? 0.035 : -0.14, 0.0505, 0.222]} material={hair} visible={false}>
            <boxGeometry args={[i ? 0.06 : 0.13, 0.0003, 0.0008]} />
          </mesh>
        ))}
      </group>
      {/* 400 × 400 signage plaque behind the plinth: the lockup, illuminated */}
      <group position={plaque.p}>
        <Box s={[0.4, 0.4, 0.02]} m={M.navy} />
        <LogoArt id="s02.lockup.white" w={0.32} p={[0, 0, 0.0102]} glowFn={plaqueGlow} />
      </group>
      {/* 16 mm favicon chip: the camera symbol */}
      <group position={fav.p}>
        <Box s={[0.016, 0.004, 0.016]} m={M.navy} />
        <LogoArt id="s02.mark" h={0.013} p={[0, 0.0021, 0]} r={FLAT} glowFn={chipGlow} />
      </group>
    </Sector>
  )
}
