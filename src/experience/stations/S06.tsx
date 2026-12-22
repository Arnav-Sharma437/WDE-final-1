/**
 * 06 Social Media Marketing · Carry. WDE's own social media artwork, exactly as supplied (approved
 * proposal, docs/scene-06-proposal/; geometry in data/social.ts).
 *
 * Transform: the camera moves in on "A logo isn't a brand." in Scene 05, while the dock rides in on
 * the bezel shuttle (0–0.45) with the phone dark; the screen wakes with the same post open full width
 * (0.7–0.95) and the camera arrives on the match (data/journey.ts). Develop: the post shrinks into its
 * place in WDE's profile grid as the profile appears (0–0.35); the three story panels switch on, left
 * to right (0.3–0.5, 0.48–0.68, 0.66–0.86). Hold: still. Handover → 07 (Engrave): the dock tilts the
 * phone back until it lies face up, the panels dim to a low glow, and the plate's groove light runs on.
 *
 * The screen shows only WDE's files: the logo as profile picture, the name, the five highlight covers
 * as the brand book labels them, and six square posts. No handle, counts, buttons or platform marks.
 * The phone is a plain black slab with true proportions (75 × 160 × 8 mm, 9 mm corners).
 */
import { useMemo, useRef, type ReactNode } from 'react'
import { AdditiveBlending, BufferGeometry, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Object3D, RingGeometry, Shape, ShapeGeometry, type Group, type Mesh, type SpotLight, type Texture } from 'three'
import { DEG } from '../data/world.ts'
import { ease, lerp, seg } from '../data/journey.ts'
import { artwork } from '../data/assets.ts'
import { DOCK, PANEL, PANELS, PHONE, SCREEN } from '../data/social.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, useJourneyFrame } from '../three/kit'
import { M, S } from '../three/materials'
import { useArtwork } from '../three/artwork'
import { FACE, PX_MM, font, shadowRect, usePrint } from '../three/print'

// ── Greybox phone, still used by the later scenes' placeholders (S08, S09) ──
const PH_W = 0.072
const PH_H = 0.15
const SCR_W = 0.066
const SCR_H = 0.14
/** A phone body with its screen group facing +z, pivoting on its bottom edge. */
export function Phone({ children }: { children?: ReactNode }) {
  return (
    <group position={[0, PH_H / 2, 0]}>
      <Box s={[PH_W, PH_H, 0.008]} m={M.device} />
      <Pl w={SCR_W} h={SCR_H} p={[0, 0, 0.0041]} m={S.bg} />
      <group position={[0, 0, 0.0042]}>{children}</group>
    </group>
  )
}

/** Rounded rectangle w × h, radius r, centred, in the x–y plane. */
function rounded(w: number, h: number, r: number) {
  const s = new Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false)
  s.lineTo(w / 2, h / 2 - r)
  s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false)
  s.lineTo(-w / 2 + r, h / 2)
  s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-w / 2, -h / 2 + r)
  s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

const FRONT = PHONE.t / 2 + 0.0004 // the screen content plane (data/social.ts phonePoint uses the same)
const GRID = ['s06.post.vision', 's06.post.parts', 's06.icon.branding', 's06.icon.marketing', 's06.icon.campaigns'] as const
const HIGHLIGHTS = [
  ['s06.icon.production', 'Production'],
  ['s06.icon.branding', 'Branding'],
  ['s06.icon.marketing', 'Digital Marketing'],
  ['s06.icon.bts', 'BTS'],
  ['s06.icon.campaigns', 'Campaigns'],
] as const
const PANEL_ON = [[0.3, 0.5], [0.48, 0.68], [0.66, 0.86]] as const

/** Unlit screen or light-box material (a display / a backlit print), with animated brightness. */
const lit = (map: Texture | null, alphaMap?: Texture) => new MeshBasicMaterial({ map, color: palette.pureWhite, transparent: true, depthWrite: false, alphaMap, opacity: 0 })

export function S06() {
  const dock = useRef<Group>(null)
  const pivot = useRef<Group>(null)
  const post = useRef<Mesh>(null)
  const key = useRef<SpotLight>(null)
  const keyTarget = useMemo(() => new Object3D(), [])

  // ── Artwork ──
  const tx: Record<string, Texture | null> = {
    's05.post': useArtwork('s05.post'),
    's02.lockup.white': useArtwork('s02.lockup.white'),
    's06.post.vision': useArtwork('s06.post.vision'),
    's06.post.parts': useArtwork('s06.post.parts'),
    's06.icon.branding': useArtwork('s06.icon.branding'),
    's06.icon.marketing': useArtwork('s06.icon.marketing'),
    's06.icon.campaigns': useArtwork('s06.icon.campaigns'),
    's06.icon.production': useArtwork('s06.icon.production'),
    's06.icon.bts': useArtwork('s06.icon.bts'),
    's06.story.ideas': useArtwork('s06.story.ideas'),
    's06.story.concept': useArtwork('s06.story.concept'),
    's06.story.frame': useArtwork('s06.story.frame'),
  }
  const circle = usePrint('s06-circle', 64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2)
    c.fill()
  }, { data: true })
  const name = usePrint('s06-name', 46, 6, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    font(c, FACE.body, 4.1, 700)
    c.fillStyle = palette.pureWhite
    c.textBaseline = 'middle'
    c.fillText('We Do Effects', 0, h / 2)
  })
  const labels = usePrint('s06-labels', PHONE.screenW * 1000, 5, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    font(c, FACE.body, 1.75, 500)
    c.fillStyle = palette.pureWhite
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const col = ((PHONE.screenW - 0.006) / 5) * 1000 * PX_MM - 0.6 * PX_MM
    const line = 1.95 * PX_MM
    HIGHLIGHTS.forEach(([, label], i) => {
      const x = (SCREEN.highlights[i].x + PHONE.screenW / 2) * 1000 * PX_MM
      // A label wider than its column wraps onto a second line (the brand book shows it in full).
      const words = label.split(' ')
      const lines = c.measureText(label).width <= col || words.length < 2 ? [label] : [words.slice(0, -1).join(' '), words[words.length - 1]]
      lines.forEach((l, j) => c.fillText(l, x, h * 0.32 + (j - (lines.length - 1) / 2) * line + (lines.length > 1 ? line / 2 : 0)))
    })
  })
  const shadowDock = usePrint('s06-shadow-dock', 130, 110, (c, w, h) => shadowRect(c, w, h, 18 * PX_MM, 8 * PX_MM, 0.75), { data: true })
  const glowMap = usePrint('s06-glow', 240, 160, (c, w, h) => shadowRect(c, w, h, 30 * PX_MM, 22 * PX_MM, 1), { data: true })

  const mats = useMemo(() => {
    const m = {
      body: new MeshStandardMaterial({ color: '#0B0D12', roughness: 0.32, metalness: 0.55 }),
      glass: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.12, metalness: 0.2 }),
      dock: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.45, metalness: 0.3 }),
      frame: new MeshStandardMaterial({ color: '#0B0E15', roughness: 0.5, metalness: 0.35 }),
      post: lit(tx['s05.post']),
      grid: GRID.map((id) => lit(tx[id])),
      hl: HIGHLIGHTS.map(([id]) => lit(tx[id], circle)),
      hlRing: lit(null),
      avatarBg: lit(null, circle),
      avatarRing: lit(null),
      logo: lit(tx['s02.lockup.white']),
      name: lit(name),
      labels: lit(labels),
      panels: PANELS.map((p) => new MeshBasicMaterial({ map: tx[p.id], color: palette.pureWhite })),
      glow: PANELS.map(() => new MeshBasicMaterial({ color: palette.electricBlue, transparent: true, depthWrite: false, blending: AdditiveBlending, alphaMap: glowMap, opacity: 0 })),
      shadow: new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, depthWrite: false, opacity: 0.7, alphaMap: shadowDock }),
    }
    m.hlRing.color.set(palette.coolGrey)
    m.avatarBg.color.set(palette.midnightBlack)
    m.avatarRing.color.set(palette.electricBlue)
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circle, name, labels, glowMap, shadowDock, ...Object.values(tx)])

  const geo = useMemo(() => {
    const body = new ExtrudeGeometry(rounded(PHONE.w, PHONE.h, PHONE.r), { depth: PHONE.t - 0.001, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 10 })
    body.translate(0, 0, -(PHONE.t - 0.001) / 2)
    const glass = new ShapeGeometry(rounded(PHONE.screenW, PHONE.screenH, PHONE.screenR), 10)
    const ring = (d: number, w: number): BufferGeometry => new RingGeometry(d / 2, d / 2 + w, 48)
    return { body, glass, hlRing: ring(SCREEN.hlD, 0.0004), avatarRing: ring(SCREEN.avatar.d, 0.0005) }
  }, [])

  const lockAspect = useMemo(() => { const a = artwork('s02.lockup.white')!; return a.width / a.height }, [])

  useJourneyFrame((s) => {
    const [T, D] = s.st[6]
    const [T7] = s.st[7]
    // Carry: the dock rides in on the bezel shuttle; Engrave (→ 07): it tilts the phone back, face up.
    dock.current!.position.z = lerp(DOCK.fromZ, DOCK.z, ease(seg(T, 0, 0.45)))
    pivot.current!.rotation.x = -lerp(DOCK.lean, 90, ease(seg(T7, 0, 0.5))) * DEG
    // Screen: wakes with the post open full width; the post then shrinks into its tile as the profile appears.
    const on = ease(seg(T, 0.7, 0.95))
    const u = ease(seg(D, 0, 0.35))
    const t0 = SCREEN.tiles[0]
    const size = lerp(SCREEN.open.size, SCREEN.tile, u)
    post.current!.position.set(lerp(SCREEN.open.x, t0.x, u), -lerp(SCREEN.open.y, t0.y, u), 0.0001)
    post.current!.scale.set(size, size, 1)
    mats.post.opacity = on
    const prof = on * ease(seg(D, 0.1, 0.35))
    for (const m of [...mats.grid, ...mats.hl, mats.hlRing, mats.avatarBg, mats.avatarRing, mats.logo, mats.name, mats.labels]) m.opacity = prof
    // Story panels switch on left to right; dim to a low glow as the light runs on to 07.
    const dim = 1 - 0.7 * ease(seg(T7, 0, 0.5))
    PANEL_ON.forEach(([a, b], i) => {
      const v = (0.05 + 0.95 * ease(seg(D, a, b))) * dim
      mats.panels[i].color.setScalar(v)
      mats.glow[i].opacity = 0.22 * ease(seg(D, a, b)) * dim
    })
    key.current!.intensity = 1.6 * ease(seg(T, 0.4, 1)) * (1 - ease(seg(T7, 0, 0.6)))
  })

  const logoW = SCREEN.avatar.d * 0.82
  return (
    <Sector k={6}>
      <primitive object={keyTarget} position={[DOCK.x, 0.1, DOCK.z]} />
      {/* A low key from camera-right separates the phone from the panels */}
      <spotLight ref={key} position={[0.9, 0.55, 0.7]} target={keyTarget} angle={0.4} penumbra={0.9} intensity={0} distance={0} decay={2} color={palette.pureWhite} />

      {/* Story panels: backlit light boxes, the story on a diffuser face */}
      {PANELS.map((p, i) => (
        <group key={p.id} position={[p.x, 0, p.z]} rotation={[0, p.ry * DEG, 0]}>
          <Pl w={0.24} h={0.16} p={[0, 0.0003, 0.07]} r={FLAT} m={mats.glow[i]} />
          {[-1, 1].map((sx) => <Box key={sx} s={[0.02, PANEL.foot, 0.04]} p={[sx * 0.06, PANEL.foot / 2, 0]} m={mats.frame} />)}
          <Box s={[PANEL.w + 0.008, PANEL.h + 0.008, PANEL.d]} p={[0, PANEL.foot + PANEL.h / 2, 0]} m={mats.frame} />
          <Pl w={PANEL.w} h={PANEL.h} p={[0, PANEL.foot + PANEL.h / 2, PANEL.d / 2 + 0.0004]} m={mats.panels[i]} />
        </group>
      ))}

      {/* The dock and the phone, pivoting on the phone's bottom edge */}
      <group ref={dock} position={[DOCK.x, 0, DOCK.fromZ]} rotation={[0, DOCK.ry * DEG, 0]}>
        <Pl w={0.13} h={0.11} p={[0, 0.0002, -0.01]} r={FLAT} m={mats.shadow} />
        <Box s={[0.09, DOCK.y, 0.07]} p={[0, DOCK.y / 2, -0.02]} m={mats.dock} />
        <Box s={[0.09, 0.006, 0.012]} p={[0, DOCK.y + 0.003, 0.012]} m={mats.dock} />
        <group ref={pivot} position={[0, DOCK.y, 0]} rotation={[-DOCK.lean * DEG, 0, 0]}>
          <group position={[0, PHONE.h / 2, 0]}>
            <mesh geometry={geo.body} material={mats.body} />
            <mesh geometry={geo.glass} material={mats.glass} position={[0, 0, PHONE.t / 2 + 0.0002]} />
            {/* Screen content: x right, y down from the screen's top edge */}
            <group position={[0, PHONE.screenH / 2, FRONT]}>
              {SCREEN.tiles.slice(1).map((t, i) => <Pl key={i} w={SCREEN.tile} h={SCREEN.tile} p={[t.x, -t.y, 0]} m={mats.grid[i]} />)}
              <mesh ref={post} material={mats.post}><planeGeometry args={[1, 1]} /></mesh>
              <Pl w={SCREEN.avatar.d} h={SCREEN.avatar.d} p={[SCREEN.avatar.x, -SCREEN.avatar.y, 0]} m={mats.avatarBg} />
              <mesh geometry={geo.avatarRing} material={mats.avatarRing} position={[SCREEN.avatar.x, -SCREEN.avatar.y, 0.00005]} />
              <Pl w={logoW} h={logoW / lockAspect} p={[SCREEN.avatar.x, -SCREEN.avatar.y, 0.0001]} m={mats.logo} />
              <Pl w={0.046} h={0.006} p={[SCREEN.name.x + 0.023, -SCREEN.name.y, 0]} m={mats.name} />
              {SCREEN.highlights.map((h, i) => (
                <group key={i} position={[h.x, -h.y, 0]}>
                  <Pl w={SCREEN.hlD} h={SCREEN.hlD} m={mats.hl[i]} />
                  <mesh geometry={geo.hlRing} material={mats.hlRing} position={[0, 0, 0.00005]} />
                </group>
              ))}
              <Pl w={PHONE.screenW} h={0.005} p={[0, -SCREEN.labelY - 0.0005, 0]} m={mats.labels} />
            </group>
          </group>
        </group>
      </group>
    </Sector>
  )
}
