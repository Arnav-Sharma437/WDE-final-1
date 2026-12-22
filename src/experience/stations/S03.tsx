/**
 * 03 Packaging Design · Press. The Obscura Box: We Do Effects' own presentation box (approved concept,
 * docs/scene-03-packaging-concept.html). Black outside, the brand gradient inside, the camera symbol
 * as a blind deboss inside the lid, and a thumb notch that shows the gradient on a closed box.
 *
 * Structure (true size, metres): a one-piece rolled-edge box from 1.2 mm board, inside 220 × 160 × 50.
 * The blank lies inner face up (the face the 02 → 03 press strikes, at the centre of the lid). Every
 * panel turns about its real crease: front and side walls rise and roll inward over the dust ears
 * (double walls), the inner walls' lugs drop into slots in the base, the back wall lifts the lid,
 * the lid closes with its dust flaps and tuck inside the front wall, then opens to rest at 105°.
 *
 * Transform: the press (approved transition; the deboss forms as the die bottoms, 0.93–0.97).
 * Develop (1.2 screens): walls and lugs 0–0.42 (the lid stands, its gradient and fresh deboss to
 * the camera) · lid closes 0.46–0.62 · closed 0.62–0.70 · opens 0.70–0.92 · the family is lit
 * 0.78–1. Hold (0.8 screens): open box, still. 04 Transform: the A5 card lifts out and travels on
 * into 04 (world/Mechanisms.tsx, Handover0304); the lid stays open.
 *
 * Family: No. 03 archive box standing behind, No. 02 card case at the side, both closed.
 * Artwork: only the original WDE logo masters (s02.*), scaled uniformly; type in the brand faces'
 * documented stand-ins (src/styles/fonts.css); colours from the approved palette only.
 */
import { useMemo, useRef } from 'react'
import { BoxGeometry, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, type BufferGeometry, type Group, type Material, type SpotLight, type Texture } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { DEG } from '../data/world.ts'
import { ease, nextSt, seg } from '../data/journey.ts'
import { artwork } from '../data/assets.ts'
import { palette } from '../../design-system/tokens'
import { FLAT, Pl, Sector, place, useJourneyFrame, type Vec } from '../three/kit'
import { useArtwork } from '../three/artwork'
import { FACE, PX_MM, brandGradient, debossNormals, font, shadowRect, usePrint } from '../three/print'

const O = STATIONS[4].objects

// ── No. 01 dimensions (metres) ────────────────────────────────────────────────────────────────
const T = 0.0012 // board
const L = 0.22 // inside width (x)
const W = 0.16 // inside depth (z)
const H = 0.05 // inside height
const LID = 0.1555 // back crease to tuck crease: the tuck drops just inside the rolled front wall
const TUCK = 0.04
const FLAP = 0.034 // lid dust flap, folded height
const FLAP_LEN = 0.13
const EAR = 0.044 // dust ears on the front and back walls, tucked inside the double side walls
const EAR_H = 0.046
const FI_W = L - 8 * T // inner front wall, clear of the rolled side walls
const SI_D = W - 5 * T // inner side walls
const NOTCH_R = 0.015
/** The base's centre, placed so the lid's centre is the press point (local −0.05, 0, 0). */
const ROOT: Vec = [-0.05, 0, W / 2 + H + T + LID / 2]
/** The A5 card's resting pose in sector 03 (the 03 → 04 handover starts from it). */
export const CARD_03: Vec = [ROOT[0], T + 0.0006, ROOT[2] - 0.001]

/** A board panel w × d, inner face up (+y) and outer face down (−y), or notched at one edge. */
function panelGeometry(w: number, d: number, notch?: 'far' | 'near'): BufferGeometry {
  if (!notch) return new BoxGeometry(w, T, d)
  // Shape in the panel plane: shape y ↔ −z. 'far' = the +z edge, 'near' = the −z edge.
  const s = new Shape()
  const r = NOTCH_R
  if (notch === 'far') {
    s.moveTo(-w / 2, -d / 2)
    s.lineTo(-r, -d / 2)
    s.absarc(0, -d / 2, r, Math.PI, 0, true)
    s.lineTo(w / 2, -d / 2)
    s.lineTo(w / 2, d / 2)
    s.lineTo(-w / 2, d / 2)
  } else {
    s.moveTo(-w / 2, -d / 2)
    s.lineTo(w / 2, -d / 2)
    s.lineTo(w / 2, d / 2)
    s.lineTo(r, d / 2)
    s.absarc(0, d / 2, r, 0, Math.PI, true)
    s.lineTo(-w / 2, d / 2)
  }
  s.closePath()
  const g = new ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 24 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, -T / 2, 0)
  // Caps: bottom (outer face) first, then top (inner face). UVs as on a box face: +y has v = 1 at −z,
  // −y has v = 1 at +z, u along +x.
  const caps = g.groups[0]
  const sides = g.groups[1]
  const half = caps.count / 2
  const pos = g.getAttribute('position')
  const uv = g.getAttribute('uv')
  for (let i = caps.start; i < caps.start + caps.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const top = i >= caps.start + half
    uv.setXY(i, (x + w / 2) / w, top ? (-z + d / 2) / d : (z + d / 2) / d)
  }
  uv.needsUpdate = true
  g.clearGroups()
  g.addGroup(caps.start, half, 0)
  g.addGroup(caps.start + half, half, 1)
  g.addGroup(sides.start, sides.count, 2)
  return g
}

function Panel({ w, d, p, inner, outer, edge, notch }: { w: number; d: number; p?: Vec; inner: Material; outer: Material; edge: Material; notch?: 'far' | 'near' }) {
  const geo = useMemo(() => panelGeometry(w, d, notch), [w, d, notch])
  const mats = notch ? [outer, inner, edge] : [edge, edge, inner, outer, edge, edge]
  return <mesh geometry={geo} material={mats} position={p} />
}

/** Original logo artwork on a surface, scaled uniformly (by w or h). */
function Art({ id, w, h, p, r, m }: { id: string; w?: number; h?: number; p: Vec; r: Vec; m: MeshStandardMaterial | null }) {
  if (!m) return null
  const a = artwork(id)!
  const k = a.width / a.height
  return <Pl w={w ?? (h as number) * k} h={h ?? (w as number) / k} p={p} r={r} m={m} />
}

/** Matte white hot foil: the lockup artwork with a restrained sheen. */
const foil = (map: Texture | null) =>
  map ? new MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.42, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: -2 }) : null

// Develop beats (shares of 03 Develop)
const BEAT = {
  frontUp: [0.0, 0.12], frontEars: [0.02, 0.1], frontRoll: [0.1, 0.22],
  backUp: [0.06, 0.2], backEars: [0.14, 0.22],
  sidesUp: [0.2, 0.32], sidesRoll: [0.3, 0.42],
  lidFlaps: [0.46, 0.54], lidClose: [0.46, 0.62], tuck: [0.52, 0.62],
  lidOpen: [0.7, 0.92], family: [0.78, 1.0], light: [0.0, 0.25],
} as const
const b = (D: number, k: keyof typeof BEAT) => ease(seg(D, BEAT[k][0], BEAT[k][1]))

export function S03() {
  const r = {
    bw: useRef<Group>(null), lid: useRef<Group>(null), tuck: useRef<Group>(null), flL: useRef<Group>(null), flR: useRef<Group>(null),
    ebL: useRef<Group>(null), ebR: useRef<Group>(null), fo: useRef<Group>(null), fi: useRef<Group>(null), efL: useRef<Group>(null), efR: useRef<Group>(null),
    soL: useRef<Group>(null), siL: useRef<Group>(null), soR: useRef<Group>(null), siR: useRef<Group>(null),
    card: useRef<Group>(null), key: useRef<SpotLight>(null), fam: useRef<SpotLight>(null),
  }

  // ── Materials ──
  const mats = useMemo(() => {
    const std = (color: string, roughness: number) => new MeshStandardMaterial({ color, roughness, metalness: 0 })
    const alpha = (opacity: number) => new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, depthWrite: false, opacity })
    return {
      black: std(palette.midnightBlack, 0.5), // soft-touch exterior
      edge: std(palette.midnightBlack, 0.9),
      navy: std(palette.deepNavy, 0.82), // inner face flood (matt aqueous)
      inner: std(palette.midnightBlack, 0.8), // exterior print seen on the rolled inner walls
      card: std(palette.pureWhite, 0.95),
      slot: new MeshBasicMaterial({ color: palette.midnightBlack }),
      shadow: alpha(0),
      ao: alpha(0),
      famShadow: alpha(0.7),
    }
  }, [])

  // ── Print ──
  const lidInMap = usePrint('lid-in', 220, LID * 1000, (ctx, w, h) => {
    brandGradient(ctx, 0, 0, w, h)
    font(ctx, FACE.display, 7.4)
    ctx.fillStyle = palette.pureWhite
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    const y = h * 0.74
    ctx.fillText('Bold ideas.', w / 2, y)
    ctx.fillText('Thoughtful execution.', w / 2, y + 7.4 * PX_MM * 1.15)
  })
  const tuckMap = usePrint('tuck-out', 208, TUCK * 1000, (ctx, w, h) => brandGradient(ctx, 0, 0, w, h, 0.7, 1))
  const frontMap = usePrint('front-out', 220, 50, (ctx, w, h) => {
    ctx.fillStyle = palette.midnightBlack
    ctx.fillRect(0, 0, w, h)
    font(ctx, FACE.caps, 3.4, 500, 0.2)
    ctx.fillStyle = palette.coolGrey
    ctx.textAlign = 'right'
    ctx.fillText('NO. 01', w - 12 * PX_MM, h - 7 * PX_MM)
  })
  const backMap = usePrint('back-out', 220, 50, (ctx, w, h) => {
    ctx.fillStyle = palette.midnightBlack
    ctx.fillRect(0, 0, w, h)
    const x = 14 * PX_MM
    ctx.textAlign = 'left'
    font(ctx, FACE.caps, 3.6, 500, 0.3)
    ctx.fillStyle = palette.pureWhite
    ctx.fillText('STUDIO WE DO EFFECTS', x, h * 0.36)
    font(ctx, FACE.body, 3.1, 400)
    ctx.fillStyle = palette.coolGrey
    ctx.fillText('Creative marketing agency', x, h * 0.36 + 6 * PX_MM)
    ctx.fillText('Presentation box No. 01 · A5 · 220 × 160 × 50 mm · Board printed both sides. No film lamination.', x, h * 0.36 + 11 * PX_MM)
  }, { rotation: Math.PI })
  const side = (text: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = palette.midnightBlack
    ctx.fillRect(0, 0, w, h)
    font(ctx, FACE.caps, 4.2, 500, 0.34)
    ctx.fillStyle = palette.coolGrey
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 14 * PX_MM, h / 2)
  }
  const sideLMap = usePrint('side-l', 160, 50, side('CREATIVE MARKETING AGENCY'), { rotation: Math.PI / 2 })
  const sideRMap = usePrint('side-r', 160, 50, side('STUDIO WE DO EFFECTS'), { rotation: -Math.PI / 2 })
  const shadowMap = usePrint('shadow', 300, 240, (ctx, w, h) => shadowRect(ctx, w, h, 22 * PX_MM, 10 * PX_MM, 0.8), { data: true })
  const aoMap = usePrint('ao', 220, 160, (ctx, w, h) => {
    // Darkening along the tray's walls and into its corners (alpha only).
    ctx.clearRect(0, 0, w, h)
    const e = 14 * PX_MM
    for (const [x0, y0, x1, y1] of [[0, 0, 0, e], [0, h, 0, h - e], [0, 0, e, 0], [w, 0, w - e, 0]] as const) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, 'rgba(0,0,0,0.75)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
  }, { data: true })
  const famShadowMap = usePrint('fam-shadow', 360, 140, (ctx, w, h) => shadowRect(ctx, w, h, 18 * PX_MM, 8 * PX_MM, 0.8), { data: true })

  const markTex = useArtwork('s02.mark')
  const lockWhite = useArtwork('s02.lockup.white')
  const lockBlack = useArtwork('s02.lockup.black')

  const lidIn = useMemo(() => {
    const m = new MeshStandardMaterial({ map: lidInMap, roughness: 0.7 })
    const img = markTex?.image as (HTMLImageElement & { width: number; height: number }) | undefined
    if (img && img.width) {
      const c = lidInMap.image as HTMLCanvasElement
      // The deboss at the centre of the lid, 36 mm tall (the die in the 02 → 03 transition).
      m.normalMap = debossNormals(img, c.width, c.height, c.width / 2, c.height / 2, 36 * PX_MM, 2.2, 3.2)
      m.normalScale.set(0, 0)
    }
    return m
  }, [lidInMap, markTex])
  const deboss = useMemo(() => (markTex ? new MeshStandardMaterial({ map: markTex, color: palette.midnightBlack, transparent: true, depthWrite: false, opacity: 0, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }) : null), [markTex])
  const markW = useMemo(() => { const a = artwork('s02.mark')!; return (0.036 * a.width) / a.height }, [])
  const outer = useMemo(() => {
    const mk = (map: Texture) => new MeshStandardMaterial({ map, roughness: 0.58 })
    return { front: mk(frontMap), back: mk(backMap), sideL: mk(sideLMap), sideR: mk(sideRMap), tuck: new MeshStandardMaterial({ map: tuckMap, roughness: 0.7 }) }
  }, [frontMap, backMap, sideLMap, sideRMap, tuckMap])
  useMemo(() => {
    mats.shadow.alphaMap = shadowMap
    mats.ao.alphaMap = aoMap
    mats.famShadow.alphaMap = famShadowMap
  }, [mats, shadowMap, aoMap, famShadowMap])
  const foilWhite = useMemo(() => foil(lockWhite), [lockWhite])
  const printBlack = useMemo(() => (lockBlack ? new MeshStandardMaterial({ map: lockBlack, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }) : null), [lockBlack])
  const keyTarget = useMemo(() => new Object3D(), [])
  const famTarget = useMemo(() => new Object3D(), [])

  useJourneyFrame((s) => {
    const [T3, D] = s.st[4]
    const [T5] = nextSt(s, 5)
    // The deboss forms as the die bottoms in the board.
    const press = ease(seg(T3, 0.72, 0.95))
    if (deboss) deboss.opacity = 0.32 * press
    lidIn.normalScale.set(press, press)
    r.fo.current!.rotation.x = -90 * DEG * b(D, 'frontUp')
    r.fi.current!.rotation.x = -180 * DEG * b(D, 'frontRoll')
    const ef = b(D, 'frontEars')
    r.efL.current!.rotation.z = -90 * DEG * ef
    r.efR.current!.rotation.z = 90 * DEG * ef
    r.efL.current!.children[0].position.y = T * ef
    r.efR.current!.children[0].position.y = T * ef
    r.bw.current!.rotation.x = 90 * DEG * b(D, 'backUp')
    const eb = b(D, 'backEars')
    r.ebL.current!.rotation.z = -90 * DEG * eb
    r.ebR.current!.rotation.z = 90 * DEG * eb
    r.ebL.current!.children[0].position.y = T * eb
    r.ebR.current!.children[0].position.y = T * eb
    const so = b(D, 'sidesUp')
    const si = b(D, 'sidesRoll')
    r.soL.current!.rotation.z = -90 * DEG * so
    r.soR.current!.rotation.z = 90 * DEG * so
    r.siL.current!.rotation.z = -180 * DEG * si
    r.siR.current!.rotation.z = 180 * DEG * si
    // Lid: standing (0°) → closed (90° over the box) → open, resting 105° from closed (−15°).
    r.lid.current!.rotation.x = (90 * b(D, 'lidClose') - 105 * b(D, 'lidOpen')) * DEG
    r.tuck.current!.rotation.x = (90 * b(D, 'tuck') - 12 * b(D, 'lidOpen')) * DEG
    const fl = b(D, 'lidFlaps')
    r.flL.current!.rotation.z = -90 * DEG * fl
    r.flR.current!.rotation.z = 90 * DEG * fl
    r.flL.current!.position.x = -L / 2 + 3 * T * fl
    r.flR.current!.position.x = L / 2 - 3 * T * fl
    // Contact shadow and tray occlusion grow with the walls.
    const walls = Math.min(b(D, 'frontUp'), b(D, 'sidesUp'), b(D, 'backUp'))
    mats.shadow.opacity = 0.75 * walls
    mats.ao.opacity = 0.55 * walls
    // Card stays nested neatly inside the open tray.
    r.card.current!.visible = true
    // Scene light: in with Develop, out as Graphic Designing begins.
    const out = 1 - ease(seg(T5, 0, 0.6))
    r.key.current!.intensity = 3 * b(D, 'light') * out
    r.fam.current!.intensity = 1.6 * b(D, 'family') * out
  })

  const n3 = place(O[1])
  const n2 = place(O[2])
  return (
    <Sector k={4}>
      <primitive object={keyTarget} position={[ROOT[0], 0.06, ROOT[2] - 0.03]} />
      <primitive object={famTarget} position={[0.1, 0.08, 0.0]} />
      <spotLight ref={r.key} position={[0.55, 0.95, 0.75]} target={keyTarget} angle={0.38} penumbra={0.85} intensity={0} distance={0} decay={2} color={palette.pureWhite} />
      <spotLight ref={r.fam} position={[-0.35, 0.8, 0.55]} target={famTarget} angle={0.32} penumbra={0.9} intensity={0} distance={0} decay={2} color={palette.pureWhite} />

      <group position={ROOT}>
        {/* Contact shadow under the formed box, and occlusion in the tray */}
        <Pl w={0.3} h={0.24} p={[0, 0.0002, 0]} r={FLAT} m={mats.shadow} />
        {/* Base: inner face Deep Navy, with the six lug slots */}
        <Panel w={L} d={W} p={[0, T / 2, 0]} inner={mats.navy} outer={mats.black} edge={mats.edge} />
        <Pl w={L - 4 * T} h={W - 4 * T} p={[0, T + 0.0002, 0]} r={FLAT} m={mats.ao} />
        {([-1, 1] as const).flatMap((sx) => [-0.043, 0.043].map((z) => (
          <Pl key={`s${sx}${z}`} w={0.0025} h={0.018} p={[sx * (L / 2 - 2 * T - 0.002), T + 0.0003, z]} r={FLAT} m={mats.slot} />
        )))}
        {[-0.05, 0.05].map((x) => <Pl key={`f${x}`} w={0.02} h={0.0025} p={[x, T + 0.0003, W / 2 - 2 * T - 0.002]} r={FLAT} m={mats.slot} />)}
        {/* A5 card (210 × 148), Pure White, with the black lockup (original artwork) */}
        <group ref={r.card} position={[0, CARD_03[1], -0.001]}>
          <mesh material={mats.card}><boxGeometry args={[0.21, 0.0006, 0.148]} /></mesh>
          <Art id="s02.lockup.black" w={0.09} p={[0, 0.00032, 0]} r={FLAT} m={printBlack} />
        </group>

        {/* Back wall → lid → tuck; dust ears and lid dust flaps */}
        <group ref={r.bw} position={[0, T / 2, -W / 2]}>
          <Panel w={L} d={H} p={[0, 0, -H / 2]} inner={mats.navy} outer={outer.back} edge={mats.edge} />
          <group ref={r.ebL} position={[-L / 2, 0, -H / 2]}><Panel w={EAR} d={EAR_H} p={[-EAR / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
          <group ref={r.ebR} position={[L / 2, 0, -H / 2]}><Panel w={EAR} d={EAR_H} p={[EAR / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
          <group ref={r.lid} position={[0, 0, -H - T]}>
            <Panel w={L} d={LID} p={[0, 0, -LID / 2]} inner={lidIn} outer={mats.black} edge={mats.edge} />
            {/* Blind deboss: the camera symbol (original master), 36 mm, at the press point */}
            {deboss && <Pl w={markW} h={0.036} p={[0, T / 2 + 0.0001, -LID / 2]} r={FLAT} m={deboss} />}
            {/* Matte white foil lockup, 56 mm, 14 mm from the front-left corner (outer face) */}
            <Art id="s02.lockup.white" w={0.056} p={[-L / 2 + 0.014 + 0.028, -T / 2 - 0.0001, -LID + 0.014 + 0.0118]} r={[Math.PI / 2, 0, 0]} m={foilWhite} />
            <group ref={r.flL} position={[-L / 2, 0, -LID / 2]}><Panel w={FLAP} d={FLAP_LEN} p={[-FLAP / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
            <group ref={r.flR} position={[L / 2, 0, -LID / 2]}><Panel w={FLAP} d={FLAP_LEN} p={[FLAP / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
            <group ref={r.tuck} position={[0, 0, -LID]}>
              <Panel w={0.208} d={TUCK} p={[0, 0, -TUCK / 2]} inner={mats.navy} outer={outer.tuck} edge={mats.edge} />
            </group>
          </group>
        </group>

        {/* Front wall (notched) → rolled inner front wall with two lugs; dust ears */}
        <group ref={r.fo} position={[0, T / 2, W / 2]}>
          <Panel w={L} d={H} p={[0, 0, H / 2]} notch="far" inner={mats.navy} outer={outer.front} edge={mats.edge} />
          <group ref={r.efL} position={[-L / 2, 0, H / 2]}><Panel w={EAR} d={EAR_H} p={[-EAR / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
          <group ref={r.efR} position={[L / 2, 0, H / 2]}><Panel w={EAR} d={EAR_H} p={[EAR / 2, 0, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} /></group>
          <group ref={r.fi} position={[0, T, H]}>
            <Panel w={FI_W} d={H} p={[0, -T, H / 2]} notch="near" inner={mats.navy} outer={mats.inner} edge={mats.edge} />
            {[-0.05, 0.05].map((x) => <Panel key={x} w={0.02} d={0.008} p={[x, -T, H + 0.004]} inner={mats.navy} outer={mats.inner} edge={mats.edge} />)}
          </group>
        </group>

        {/* Side walls → rolled inner side walls, two lugs each */}
        {([-1, 1] as const).map((sx) => (
          <group key={sx} ref={sx < 0 ? r.soL : r.soR} position={[(sx * L) / 2, T / 2, 0]}>
            <Panel w={H} d={W} p={[(sx * H) / 2, 0, 0]} inner={mats.navy} outer={sx < 0 ? outer.sideL : outer.sideR} edge={mats.edge} />
            <group ref={sx < 0 ? r.siL : r.siR} position={[sx * H, T, 0]}>
              <Panel w={H} d={SI_D} p={[(sx * H) / 2, -T, 0]} inner={mats.navy} outer={mats.inner} edge={mats.edge} />
              {[-0.043, 0.043].map((z) => <Panel key={z} w={0.008} d={0.018} p={[sx * (H + 0.004), -T, z]} inner={mats.navy} outer={mats.inner} edge={mats.edge} />)}
            </group>
          </group>
        ))}
      </group>

      {/* No. 03 archive box (A4), closed, standing on its front wall, lid to the camera */}
      <group position={[n3.p[0], 0, n3.p[2]]} rotation={[0, n3.ry, 0]}>
        <Pl w={0.36} h={0.14} p={[0, 0.0002, 0]} r={FLAT} m={mats.famShadow} />
        <mesh position={[0, 0.1155, 0]} material={mats.black}><boxGeometry args={[0.316, 0.231, 0.066]} /></mesh>
        <Art id="s02.lockup.white" w={0.08} p={[-0.158 + 0.02 + 0.04, 0.02 + 0.0169, 0.0331]} r={[0, 0, 0]} m={foilWhite} />
      </group>
      {/* No. 02 card case, closed: sleeve with a push notch at each end showing the gradient drawer */}
      <group position={[n2.p[0], 0, n2.p[2]]} rotation={[0, n2.ry, 0]}>
        <Pl w={0.13} h={0.1} p={[0, 0.0002, 0]} r={FLAT} m={mats.famShadow} />
        <mesh position={[0, 0.013, 0]} material={mats.black}><boxGeometry args={[0.094, 0.026, 0.064]} /></mesh>
        <Art id="s02.lockup.white" w={0.04} p={[-0.047 + 0.009 + 0.02, 0.0262, 0.032 - 0.009 - 0.0084]} r={FLAT} m={foilWhite} />
        {([-1, 1] as const).map((sx) => (
          <mesh key={sx} position={[sx * 0.0471, 0.026, 0]} rotation={[0, (sx * Math.PI) / 2, 0]} material={outer.tuck}>
            <circleGeometry args={[0.009, 24, Math.PI, Math.PI]} />
          </mesh>
        ))}
      </group>
    </Sector>
  )
}
