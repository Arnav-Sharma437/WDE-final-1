/**
 * 05 Graphic & Creative Design · Tilt. WDE's own graphic design, exactly as supplied (approved
 * revised proposal, docs/scene-05-proposal/): three clear 6 mm acrylic layers, 660 × 480 mm, 40 mm
 * apart in a black plinth, each carrying face-mounted prints at true size:
 *   back layer   · the banner "We Don't Just Create. We Help Your Brand Grow." (300 × 169)
 *   middle layer · the A5 flyer and the square post "A logo isn't a brand." (148 × 210, 140 × 140)
 *   front layer  · the A3 poster "Be the Brand. They All Notice." (297 × 420), the hero
 * plus the pitch deck's cover (slide 1, 180 × 101) on a small acrylic stand, front right.
 *
 * Each layer is hinged at its foot and lies folded forward, face down, over the ones in front; the
 * back one is on top. Transform (Tilt, continuing 04's easel): everything lies folded. Develop: the
 * deck stands (0–0.2), then the layers rise back to front: banner 0.15–0.42, flyer and post
 * 0.37–0.66, poster 0.6–0.92. Each lifts away from the layers still lying below it. Hold: still.
 * Handover → 06: the camera moves in on the square post (completed with Scene 06).
 */
import { useMemo, useRef } from 'react'
import { BoxGeometry, MeshBasicMaterial, MeshStandardMaterial, Object3D, type Group, type SpotLight, type Texture } from 'three'
import { DEG } from '../data/world.ts'
import { ease, lerp, nextSt, seg } from '../data/journey.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, useJourneyFrame, type Vec } from '../three/kit'
import { useArtwork } from '../three/artwork'
import { PX_MM, shadowRect, usePrint } from '../three/print'

// ── True sizes (metres), sector-local: x right, y up, z out toward the camera ──
const WALL_Z = -0.05
const PLINTH = { w: 0.67, d: 0.12, h: 0.02 }
const SHEET = { w: 0.66, h: 0.48, t: 0.006 }
/** Layers back → front: hinge z (from the wall line) and hinge height (slot rails, so they stack folded). */
const LAYERS = [
  { z: -0.04, y: PLINTH.h + 0.012, folded: 89.3 },
  { z: 0, y: PLINTH.h + 0.006, folded: 90.6 },
  { z: 0.04, y: PLINTH.h, folded: 92 },
] as const
/** Prints in wall coordinates (x from the wall centre, y up from the plate), on their layer. */
const PRINTS = [
  { id: 's05.banner', layer: 0, x: 0.013, y: 0.301, w: 0.3, h: 0.169 },
  { id: 's05.flyer', layer: 1, x: 0.013, y: 0.05, w: 0.148, h: 0.21 },
  { id: 's05.post', layer: 1, x: 0.173, y: 0.085, w: 0.14, h: 0.14 },
  { id: 's05.poster', layer: 2, x: -0.31, y: 0.05, w: 0.297, h: 0.42 },
] as const
const RISE = [[0.15, 0.42], [0.37, 0.66], [0.6, 0.92]] as const
const DECK = { x: 0.43, z: 0.46, ry: 12, w: 0.18, h: 0.10125, t: 0.004, lean: 15, rise: [0, 0.2] as const }

/** Face-mount: the print behind the acrylic, facing out through it, on a black backing board. */
function Print({ tex, w, h, p, back }: { tex: Texture | null; w: number; h: number; p: Vec; back: MeshStandardMaterial }) {
  const front = useMemo(() => (tex ? new MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0 }) : null), [tex])
  if (!front) return null
  return (
    <group position={p}>
      <Pl w={w} h={h} m={front} />
      <Pl w={w} h={h} p={[0, 0, -0.0002]} r={[0, Math.PI, 0]} m={back} />
    </group>
  )
}

export function S05() {
  const layers = useRef<(Group | null)[]>([])
  const deck = useRef<Group>(null)
  const key = useRef<SpotLight>(null)
  const fill = useRef<SpotLight>(null)
  const keyTarget = useMemo(() => new Object3D(), [])

  const tex: Record<string, Texture | null> = {
    's05.banner': useArtwork('s05.banner'),
    's05.flyer': useArtwork('s05.flyer'),
    's05.post': useArtwork('s05.post'),
    's05.poster': useArtwork('s05.poster'),
  }
  const deckTex = useArtwork('s05.deck')

  const mats = useMemo(() => {
    // Clear cast acrylic: faces nearly invisible, polished edges catching the light.
    const face = new MeshStandardMaterial({ color: palette.pureWhite, transparent: true, opacity: 0.02, roughness: 0.04, metalness: 0, depthWrite: false })
    const edge = new MeshStandardMaterial({ color: palette.pureWhite, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0, depthWrite: false })
    return {
      acrylic: [edge, edge, edge, edge, face, face],
      // Face-mount backing board (black), seen while a layer lies folded face down.
      paperBack: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.6, metalness: 0.1 }),
      plinth: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.45, metalness: 0.3 }),
      rail: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.5, metalness: 0.4 }),
    }
  }, [])
  const sheetGeo = useMemo(() => new BoxGeometry(SHEET.w, SHEET.h, SHEET.t), [])
  const deckGeo = useMemo(() => new BoxGeometry(DECK.w + 0.01, DECK.h + 0.01, DECK.t), [])
  const deckMat = useMemo(() => (deckTex ? new MeshStandardMaterial({ map: deckTex, roughness: 0.45 }) : null), [deckTex])

  const shadowPlinth = usePrint('s05-shadow-plinth', 760, 220, (c, w, h) => shadowRect(c, w, h, 30 * PX_MM, 12 * PX_MM, 0.75), { data: true })
  const shadowDeck = usePrint('s05-shadow-deck', 230, 110, (c, w, h) => shadowRect(c, w, h, 22 * PX_MM, 9 * PX_MM, 0.6), { data: true })
  const shade = useMemo(() => ({
    plinth: new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, depthWrite: false, opacity: 0.7, alphaMap: shadowPlinth }),
    deck: new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, depthWrite: false, opacity: 0.6, alphaMap: shadowDeck }),
  }), [shadowPlinth, shadowDeck])

  useJourneyFrame((s) => {
    const [, D] = s.st[5]
    const [T6] = nextSt(s, 6)
    LAYERS.forEach((L, i) => {
      const g = layers.current[i]
      if (!g) return
      // Folded forward (top toward the camera, face down) → upright.
      g.rotation.x = lerp(L.folded, 0, ease(seg(D, RISE[i][0], RISE[i][1]))) * DEG
    })
    deck.current!.rotation.x = lerp(90, -DECK.lean, ease(seg(D, DECK.rise[0], DECK.rise[1]))) * DEG
    // Scene light: up as the work rises, out as 06 begins (like 03 and 04).
    const lit = ease(seg(D, 0, 0.3)) * (1 - ease(seg(T6, 0, 0.6)))
    key.current!.intensity = 3.2 * lit
    fill.current!.intensity = 1.1 * lit
  })

  return (
    <Sector k={5}>
      <primitive object={keyTarget} position={[0.05, 0.22, WALL_Z]} />
      {/* Key from camera-left and above, low enough to line each acrylic edge with light; dim fill right */}
      <spotLight ref={key} position={[-0.75, 1.0, 0.95]} target={keyTarget} angle={0.45} penumbra={0.85} intensity={0} distance={0} decay={2} color={palette.pureWhite} />
      <spotLight ref={fill} position={[0.9, 0.55, 0.9]} target={keyTarget} angle={0.5} penumbra={1} intensity={0} distance={0} decay={2} color={palette.pureWhite} />

      {/* Plinth with three slot rails (stepped, so the folded layers stack) */}
      <Pl w={0.76} h={0.22} p={[0, 0.0002, WALL_Z + 0.01]} r={FLAT} m={shade.plinth} />
      <Box s={[PLINTH.w, PLINTH.h, PLINTH.d]} p={[0, PLINTH.h / 2, WALL_Z - 0.0]} m={mats.plinth} />
      {LAYERS.map((L, i) => (
        L.y > PLINTH.h && <Box key={i} s={[SHEET.w, L.y - PLINTH.h, 0.012]} p={[0, (PLINTH.h + L.y) / 2, WALL_Z + L.z]} m={mats.rail} />
      ))}

      {/* The three acrylic layers, hinged at their feet */}
      {LAYERS.map((L, i) => (
        <group key={i} position={[0, L.y, WALL_Z + L.z]}>
          <group ref={(g) => { layers.current[i] = g }}>
            <mesh geometry={sheetGeo} material={mats.acrylic} position={[0, SHEET.h / 2, 0]} renderOrder={2} />
            {PRINTS.filter((p) => p.layer === i).map((p) => (
              <Print key={p.id} tex={tex[p.id]} w={p.w} h={p.h} back={mats.paperBack}
                p={[p.x + p.w / 2, p.y - L.y + p.h / 2, -SHEET.t / 2 - 0.0003]} />
            ))}
          </group>
        </group>
      ))}

      {/* Pitch deck cover on a small acrylic stand */}
      <group position={[DECK.x, 0, DECK.z]} rotation={[0, -DECK.ry * DEG, 0]}>
        <Pl w={0.23} h={0.11} p={[0, 0.0002, 0.005]} r={FLAT} m={shade.deck} />
        <Box s={[0.15, 0.012, 0.04]} p={[0, 0.006, 0]} m={mats.plinth} />
        <group ref={deck} position={[0, 0.012, 0.012]}>
          <mesh geometry={deckGeo} material={mats.acrylic} position={[0, DECK.h / 2 + 0.005, 0]} renderOrder={2} />
          {deckMat && <Pl w={DECK.w} h={DECK.h} p={[0, DECK.h / 2 + 0.005, -DECK.t / 2 - 0.0003]} m={deckMat} />}
          <Pl w={DECK.w} h={DECK.h} p={[0, DECK.h / 2 + 0.005, -DECK.t / 2 - 0.0005]} r={[0, Math.PI, 0]} m={mats.paperBack} />
        </group>
      </group>
    </Sector>
  )
}
