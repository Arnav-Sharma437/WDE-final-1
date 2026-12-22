/**
 * 04 Marketing Collaterals & Print · Slide. WDE's existing print, exactly as supplied (data/assets.ts,
 * s04.*): the UK acrylic business card, the letterhead, DL envelopes (front, UK back,
 * India back) and the tri-fold brochure. The original wording, descriptor and contact details are
 * kept (approved 22 Nov 2026).
 *
 * Transform: the 560 × 560 bed opens as two plate segments slide apart, and the A5 card from the
 * Obscura Box (03) lands on it (world/Mechanisms.tsx, Handover0304), where the letterhead will go.
 * Develop: the letterhead settles onto the card, which stays visible as its backing (0–0.18) ·
 * the envelopes come in one by one (0.16–0.38) · four business cards land on the letterhead as a
 * stack, spread into a 2 × 2 set and two turn over, showing the print from behind through the clear
 * acrylic (0.34–0.62) · the folded
 * tri-fold arrives on its easel, cover up (0.5–0.62), opens its cover panel (0.62–0.8) and then its
 * flap (0.8–0.97), at the real 99 mm creases, to the inside spread. Hold: the open brochure, hero.
 * Crop marks light as each piece lands. Handover → 05 · Tilt: the brochure's easel tilts 82° upright.
 */
import { useMemo, useRef } from 'react'
import { DoubleSide, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, ShapeGeometry, type Group, type Material, type Mesh, type SpotLight, type Texture } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { artwork } from '../data/assets.ts'
import { DEG } from '../data/world.ts'
import { ease, lerp, seg } from '../data/journey.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, place, useJourneyFrame, type Vec } from '../three/kit'
import { M, glow } from '../three/materials'
import { useArtwork } from '../three/artwork'
import { PX_MM, shadowRect, usePrint } from '../three/print'

const O = STATIONS[3].objects
const BED_Y = 0.0006

// ── True sizes (metres) ──
const CARD = { w: 0.09, d: 0.06, t: 0.001, r: 0.003 } // 90 × 60 clear acrylic, 1 mm, 3 mm corner radius
const A4 = { w: 0.21, d: 0.297, t: 0.0001 } // letterhead, 100 gsm
const DL = { w: 0.22, d: 0.11, t: 0.0006 } // envelope, closed
const PANEL = 0.099 // tri-fold panel (297 / 3)
const BRO = { d: 0.21, t: 0.00015 } // 150 gsm silk
const A5 = { w: 0.21, d: 0.148, t: 0.0006 }
/** Air between stacked sheets, so their printed faces never fight in depth at viewing distance. */
const GAP = 0.0007
/** A low arc for pieces slid onto the bed (they come in from outside the frame, never pop in). */
const arc = (e: number, h: number) => h * Math.sin(Math.PI * e)

/** The A5 card's resting pose in sector 04 (sector-local), under the letterhead. Handover0304 lands it here. */
export const CARD_04 = { p: [-0.135, BED_Y + A5.t / 2, -0.075] as Vec, ry: -6 * DEG }

/** A texture's k-th of n vertical slices; `under` maps it for the face that is turned over (Rz π). */
function slice(t: Texture, k: number, n: number, under = false): Texture {
  const c = t.clone()
  c.repeat.set(under ? -1 / n : 1 / n, under ? -1 : 1)
  c.offset.set(under ? (k + 1) / n : k / n, under ? 1 : 0)
  c.needsUpdate = true
  return c
}

/** A sheet of true size: printed top face, printed or plain underside, paper edges. */
function Sheet({ w, d, t, top, under, edge, p, r }: { w: number; d: number; t: number; top: Material; under: Material; edge: Material; p?: Vec; r?: Vec }) {
  return (
    <mesh position={p} rotation={r} material={[edge, edge, top, under, edge, edge]}>
      <boxGeometry args={[w, t, d]} />
    </mesh>
  )
}

/** Rounded rectangle w × d (corner radius r) in the x–y plane, centred. */
function roundedRect(w: number, d: number, r: number) {
  const s = new Shape()
  s.moveTo(-w / 2 + r, -d / 2)
  s.lineTo(w / 2 - r, -d / 2)
  s.absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0, false)
  s.lineTo(w / 2, d / 2 - r)
  s.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2, false)
  s.lineTo(-w / 2 + r, d / 2)
  s.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-w / 2, -d / 2 + r)
  s.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/**
 * The acrylic business card at true size: a clear 1 mm slab with rounded corners and polished edges,
 * the card artwork (with its transparent areas) printed on the top face. The print layer is double
 * sided, so a card turned over shows it from behind, mirrored, through the acrylic.
 */
function AcrylicCard({ body, edge, print }: { body: Material; edge: Material; print: Material | null }) {
  const geo = useMemo(() => {
    const g = new ExtrudeGeometry(roundedRect(CARD.w, CARD.d, CARD.r), { depth: CARD.t, bevelEnabled: false, curveSegments: 8 })
    g.rotateX(-Math.PI / 2)
    g.translate(0, -CARD.t / 2, 0)
    return g
  }, [])
  const face = useMemo(() => {
    const g = new ShapeGeometry(roundedRect(CARD.w, CARD.d, CARD.r), 8)
    const pos = g.getAttribute('position')
    const uv = g.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + CARD.w / 2) / CARD.w, (pos.getY(i) + CARD.d / 2) / CARD.d)
    uv.needsUpdate = true
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  return (
    <>
      <mesh geometry={geo} material={[body, edge]} />
      {print && <mesh geometry={face} material={print} position={[0, CARD.t / 2 + 0.00005, 0]} />}
    </>
  )
}

function CropMarks({ w, d, m }: { w: number; d: number; m: MeshStandardMaterial }) {
  const L = 0.012
  return (
    <>
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => (
        <group key={i} position={[(sx * (w / 2 + 0.006)), -0.0003, sz * (d / 2 + 0.006)]}>
          <Box s={[L, 0.0002, 0.0008]} p={[-sx * L / 2, 0, 0]} m={m} />
          <Box s={[0.0008, 0.0002, L]} p={[0, 0, -sz * L / 2]} m={m} />
        </group>
      ))}
    </>
  )
}

/** Printed stock: coated card and silk brochure a touch smoother than uncoated letter paper. */
const printMat = (map: Texture | null, roughness: number) => new MeshStandardMaterial({ map, color: palette.pureWhite, roughness, metalness: 0 })

// Business cards: [front artwork, back artwork, final local x, z, rotation (deg), turns over?]
// The UK acrylic card (We Do Effects Business Card UK.pdf); there is no India version of this card.
// Printed on one face of clear acrylic: a card turned over shows the same print from behind, mirrored
// through the acrylic, as it would in the hand.
const CARDS = [
  ['s04.card.uk', 's04.card.uk', -0.048, -0.034, -3, false],
  ['s04.card.uk', 's04.card.uk', 0.048, -0.032, 2, true],
  ['s04.card.uk', 's04.card.uk', -0.048, 0.036, 2, false],
  ['s04.card.uk', 's04.card.uk', 0.048, 0.038, -2, true],
] as const
// Envelopes, bottom to top: [artwork, local x, z, rotation (deg), window in Develop]
const ENVELOPES = [
  ['s04.envelope.back.uk', 0.0, 0.05, -2, 0.16, 0.3],
  ['s04.envelope.back.in', -0.006, -0.005, 3, 0.2, 0.34],
  ['s04.envelope.front', 0.004, -0.055, -1.5, 0.24, 0.38],
] as const

export function S04() {
  const covers = useRef<(Mesh | null)[]>([])
  const a5Card = useRef<Group>(null)
  const letter = useRef<Group>(null)
  const envs = useRef<(Group | null)[]>([])
  const cards = useRef<(Group | null)[]>([])
  const cardFlip = useRef<(Group | null)[]>([])
  const cardShadow = useRef<(Mesh | null)[]>([])
  const brochure = useRef<Group>(null)
  const hingeL = useRef<Group>(null)
  const hingeR = useRef<Group>(null)
  const easel = useRef<Group>(null)
  const marks = useMemo(() => [0, 1, 2, 3].map(() => glow(palette.cyanAccent, 0.1)), [])
  const key = useRef<SpotLight>(null)
  const keyTarget = useMemo(() => new Object3D(), [])

  // ── Artwork ──
  const tex = {
    lockBlack: useArtwork('s02.lockup.black'),
    card: useArtwork('s04.card.uk'),
    letter: useArtwork('s04.letterhead'),
    envF: useArtwork('s04.envelope.front'), envUK: useArtwork('s04.envelope.back.uk'), envIN: useArtwork('s04.envelope.back.in'),
    out: useArtwork('s04.brochure.outside'), ins: useArtwork('s04.brochure.inside'),
  }
  const byId: Record<string, Texture | null> = {
    's04.envelope.front': tex.envF, 's04.envelope.back.uk': tex.envUK, 's04.envelope.back.in': tex.envIN,
  }
  const mats = useMemo(() => {
    const paper = printMat(null, 0.92)
    const edge = new MeshStandardMaterial({ color: palette.pureWhite, roughness: 0.95 })
    return {
      paper, edge,
      a5Print: tex.lockBlack ? new MeshStandardMaterial({ map: tex.lockBlack, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }) : null,
      letter: printMat(tex.letter, 0.9),
      // Clear acrylic body (faces and polished edges) and the print on its top face, seen from both sides.
      acrylic: new MeshStandardMaterial({ color: palette.pureWhite, transparent: true, opacity: 0.08, roughness: 0.06, metalness: 0, depthWrite: false }),
      acrylicEdge: new MeshStandardMaterial({ color: palette.pureWhite, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0, depthWrite: false }),
      cardPrint: tex.card ? new MeshStandardMaterial({ map: tex.card, transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.35, metalness: 0 }) : null,
      envs: ENVELOPES.map(([id]) => printMat(byId[id], 0.88)),
      // Brochure panels L, M, R (open, inside up): inside thirds on top; outside thirds underneath
      // (inside left backs the cover, inside right backs the flap).
      bro: [0, 1, 2].map((k) => ({
        top: printMat(tex.ins ? slice(tex.ins, k, 3) : null, 0.55),
        under: printMat(tex.out ? slice(tex.out, 2 - k, 3, true) : null, 0.55),
      })),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex.lockBlack, tex.card, tex.letter, tex.envF, tex.envUK, tex.envIN, tex.out, tex.ins])

  // Soft contact shadows (alpha only)
  const shadowA4 = usePrint('s04-shadow-a4', 240, 330, (c, w, h) => shadowRect(c, w, h, 14 * PX_MM, 6 * PX_MM, 0.7), { data: true })
  const shadowBro = usePrint('s04-shadow-bro', 330, 245, (c, w, h) => shadowRect(c, w, h, 15 * PX_MM, 6 * PX_MM, 0.75), { data: true })
  const shadowCard = usePrint('s04-shadow-card', 110, 80, (c, w, h) => shadowRect(c, w, h, 9 * PX_MM, 4 * PX_MM, 0.8), { data: true })
  const shadowEnv = usePrint('s04-shadow-env', 250, 140, (c, w, h) => shadowRect(c, w, h, 13 * PX_MM, 5 * PX_MM, 0.6), { data: true })
  const shade = useMemo(() => {
    const mk = (a: Texture) => new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, depthWrite: false, opacity: 0, alphaMap: a })
    return { a4: mk(shadowA4), bro: mk(shadowBro), env: ENVELOPES.map(() => mk(shadowEnv)), card: CARDS.map(() => mk(shadowCard)) }
  }, [shadowA4, shadowBro, shadowEnv, shadowCard])

  useJourneyFrame((s) => {
    const [T, D] = s.st[3]
    const [T4] = s.st[4]
    // Bed opens.
    const open = ease(seg(T, 0, 0.5))
    covers.current.forEach((c, i) => {
      if (!c) return
      const w = 0.28 * (1 - open)
      c.visible = w > 0.001
      c.scale.x = Math.max(w, 0.001)
      c.position.x = (i ? 1 : -1) * (0.28 - w / 2)
    })
    marks[0].emissiveIntensity = 0.1 + 0.6 * open

    // A5 backing card settles onto the bed just before the letterhead.
    const a5 = ease(seg(T, 0.4, 1.0))
    if (a5Card.current) {
      a5Card.current.visible = a5 > 0
      a5Card.current.position.set(CARD_04.p[0], CARD_04.p[1] + arc(a5, 0.03), CARD_04.p[2] - 0.16 * (1 - a5))
    }

    // Letterhead: slid in from the left over the bed and laid down on the A5 card, settling like paper.
    const lh = ease(seg(D, 0, 0.18))
    const g = letter.current!
    g.visible = lh > 0
    g.position.set(-0.4 * (1 - lh), arc(lh, 0.03), 0.03 * (1 - lh))
    g.rotation.y = 0.12 * (1 - lh)
    g.rotation.z = -0.05 * Math.sin(Math.PI * lh)
    shade.a4.opacity = 0.45 * lh * lh
    marks[1].emissiveIntensity = 0.1 + 1.0 * ease(seg(D, 0.16, 0.24))

    // Envelopes come in from the right, one by one, and settle.
    ENVELOPES.forEach(([, , , , a, b], i) => {
      const e = ease(seg(D, a, b))
      const n = envs.current[i]
      if (!n) return
      n.visible = e > 0
      n.position.set(0.38 * (1 - e), arc(e, 0.025), -0.03 * (1 - e))
      n.rotation.y = -0.15 * (1 - e)
      shade.env[i].opacity = 0.35 * e * e
    })
    marks[2].emissiveIntensity = 0.1 + 1.0 * ease(seg(D, 0.36, 0.44))

    // Business cards: land as a stack, spread into a 2 × 2 set, two turn over.
    const land = ease(seg(D, 0.34, 0.46))
    const spread = ease(seg(D, 0.46, 0.58))
    CARDS.forEach(([, , x, z, rot, turns], i) => {
      const c = cards.current[i]
      const f = cardFlip.current[i]
      if (!c || !f) return
      c.visible = land > 0
      // The stack is slid in from the front (below the frame), then dealt out.
      c.position.set(lerp(0, x, spread), arc(land, 0.04) + (CARD.t + GAP) * (4 - i) * (1 - spread) + CARD.t / 2, lerp(0, z, spread) + 0.45 * (1 - land))
      c.rotation.y = lerp(i * 4 - 6, rot, spread) * DEG
      const fl = turns ? ease(seg(D, 0.52 + i * 0.01, 0.62)) : 0
      f.rotation.z = Math.PI * fl
      // Lifted by half its width as it turns, so its edge never dips into the letterhead.
      f.position.y = (CARD.w / 2 + 0.004) * Math.sin(Math.PI * fl)
      // Contact shadow on the paper: stays on the letterhead, fades while the card is in the air.
      const sh = cardShadow.current[i]
      if (sh) {
        sh.position.y = -c.position.y + 0.0002
        shade.card[i].opacity = 0.5 * land * land * (1 - Math.sin(Math.PI * fl) * 0.7)
      }
    })

    // Tri-fold: arrives folded (cover up), opens the cover, then the flap.
    const arrive = ease(seg(D, 0.5, 0.62))
    const oL = ease(seg(D, 0.62, 0.8))
    const oR = ease(seg(D, 0.8, 0.97))
    const b = brochure.current!
    b.visible = arrive > 0
    // Slid in from the front onto the easel, folded, cover up.
    b.position.set(0, arc(arrive, 0.05), 0.42 * (1 - arrive))
    hingeR.current!.rotation.z = Math.PI * (1 - oR)
    hingeR.current!.position.y = (BRO.t + GAP) * 2 * (1 - oR)
    hingeL.current!.rotation.z = -Math.PI * (1 - oL)
    hingeL.current!.position.y = (BRO.t + GAP) * 4 * (1 - oL)
    shade.bro.opacity = 0.55 * arrive * arrive * (0.55 + 0.45 * oR)
    marks[3].emissiveIntensity = 0.1 + 1.0 * oR

    // A soft print-room key over the bed: up as the bed opens, down as Packaging begins.
    key.current!.intensity = 2.4 * open * (1 - ease(seg(T4, 0, 0.6)))
  })

  const bro = place(O[1])
  const lhP = place(O[2])
  const envP = place(O[4])
  const cardsP = place(O[5])
  const a5Meta = artwork('s02.lockup.black')
  return (
    <Sector k={3}>
      <primitive object={keyTarget} position={[0, 0, 0.04]} />
      <spotLight ref={key} position={[-0.45, 1.1, 0.7]} target={keyTarget} angle={0.42} penumbra={0.9} intensity={0} distance={0} decay={2} color={palette.pureWhite} />
      {/* Recessed press bed and the two sliding plate segments */}
      <Box s={[0.56, 0.0006, 0.56]} p={[0, 0.0003, 0.04]} m={M.ink} />
      <group position={[0, 0, 0.04]}>
        <CropMarks w={0.56} d={0.56} m={marks[0]} />
      </group>
      {[0, 1].map((i) => (
        <mesh key={i} ref={(m) => { covers.current[i] = m }} position={[i ? 0.14 : -0.14, 0.0018, 0.04]} material={M.plate}>
          <boxGeometry args={[1, 0.0024, 0.56]} />
        </mesh>
      ))}
      {/* A5 card backing the letterhead */}
      <group ref={a5Card} position={CARD_04.p} rotation={[0, CARD_04.ry, 0]} visible={false}>
        <mesh material={mats.paper}><boxGeometry args={[A5.w, A5.t, A5.d]} /></mesh>
        {mats.a5Print && a5Meta && <Pl w={0.09} h={(0.09 * a5Meta.height) / a5Meta.width} p={[0, A5.t / 2 + 0.00005, 0]} r={FLAT} m={mats.a5Print} />}
      </group>

      {/* Letterhead (Letterhead.pdf), on the A5 card */}
      <group position={[lhP.p[0], BED_Y + A5.t + GAP, lhP.p[2]]} rotation={[0, lhP.ry, 0]}>
        <Pl w={0.24} h={0.33} p={[0.004, 0.0001, 0.006]} r={FLAT} m={shade.a4} />
        <group ref={letter} visible={false}>
          <Sheet w={A4.w} d={A4.d} t={A4.t} p={[0, A4.t / 2, 0]} top={mats.letter} under={mats.paper} edge={mats.edge} />
        </group>
        <group position={[0, -A5.t + 0.0003, 0]}>
          <CropMarks w={A4.w} d={A4.d} m={marks[1]} />
        </group>
      </group>

      {/* DL envelopes: UK back, India back, front (bottom to top) */}
      <group position={[envP.p[0], BED_Y, envP.p[2]]}>
        {ENVELOPES.map(([id, x, z, rot], i) => (
          <group key={id} position={[x, i * (DL.t + GAP), z]} rotation={[0, -rot * DEG, 0]}>
            <Pl w={0.25} h={0.14} p={[0.003, 0.0001 + i * 0.00002, 0.004]} r={FLAT} m={shade.env[i]} />
            <group ref={(n) => { envs.current[i] = n }} visible={false}>
              <Sheet w={DL.w} d={DL.d} t={DL.t} p={[0, DL.t / 2, 0]} top={mats.envs[i]} under={mats.paper} edge={mats.edge} />
            </group>
          </group>
        ))}
        <group position={[0, 0.0003, 0]}>
          <CropMarks w={0.235} d={0.215} m={marks[2]} />
        </group>
      </group>

      {/* Business cards on the letterhead */}
      <group position={[cardsP.p[0], BED_Y + A5.t + A4.t + 2 * GAP, cardsP.p[2]]} rotation={[0, cardsP.ry, 0]}>
        {CARDS.map((_, i) => (
          <group key={i} ref={(c) => { cards.current[i] = c }} visible={false}>
            <mesh ref={(m) => { cardShadow.current[i] = m }} rotation={FLAT} position={[0.0015, 0, 0.002]} material={shade.card[i]}>
              <planeGeometry args={[0.11, 0.08]} />
            </mesh>
            <group ref={(n) => { cardFlip.current[i] = n }}>
              <AcrylicCard body={mats.acrylic} edge={mats.acrylicEdge} print={mats.cardPrint} />
            </group>
          </group>
        ))}
      </group>

      {/* Tri-fold brochure (HERO) on its easel; the easel pivots on its front edge */}
      <group position={[bro.p[0], 0.0055, bro.p[2] + 0.105]}>
        <group ref={easel}>
          <group position={[0, 0, -0.105]}>
            <Box s={[0.31, 0.004, 0.22]} p={[0, -0.002, 0]} m={M.mechDark} />
            <Pl w={0.33} h={0.245} p={[0, 0.0001, 0.004]} r={FLAT} m={shade.bro} />
            <group position={[0, 0.0003, 0]}>
              <CropMarks w={0.297} d={0.21} m={marks[3]} />
            </group>
            <group ref={brochure} visible={false}>
              {/* Middle panel (back cover underneath) */}
              <Sheet w={PANEL} d={BRO.d} t={BRO.t} p={[0, BRO.t / 2, 0]} top={mats.bro[1].top} under={mats.bro[1].under} edge={mats.edge} />
              {/* Flap panel: folds in first, so it opens last */}
              <group ref={hingeR} position={[PANEL / 2, 0, 0]}>
                <Sheet w={PANEL} d={BRO.d} t={BRO.t} p={[PANEL / 2, BRO.t / 2, 0]} top={mats.bro[2].top} under={mats.bro[2].under} edge={mats.edge} />
              </group>
              {/* Cover panel: on top when folded */}
              <group ref={hingeL} position={[-PANEL / 2, 0, 0]}>
                <Sheet w={PANEL} d={BRO.d} t={BRO.t} p={[-PANEL / 2, BRO.t / 2, 0]} top={mats.bro[0].top} under={mats.bro[0].under} edge={mats.edge} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </Sector>
  )
}
