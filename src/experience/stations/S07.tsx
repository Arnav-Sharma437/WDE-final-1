/**
 * 07 Digital Marketing & SEO · Engrave. "Be Found.", an original demonstration campaign by We Do
 * Effects (approved proposal, docs/scene-07-proposal/; geometry in data/campaign.ts; creatives in
 * brand/source/campaign/creatives.html).
 *
 * Four slim display panels stand level on posts on one black rail rising 10°: the display suite
 * (Reach), the story ad and the feed ad (Engage), the search ad (Intent). The rail's top edge is the
 * growth line; past the last panel it bends up into the arrow, pointing to Scene 08.
 *
 * Transform: the plate's groove light arrives from Scene 06 along the hub ring (0–0.3, world/Plate),
 * runs out along the feeder groove to the rail's low end (0.3–0.7) and climbs its end (0.7–0.9).
 * Develop: the light runs up the rail; each panel switches on as it passes beneath (path shares in
 * data/campaign.ts); the arrow lights last. Hold: still. → 08: the light drops off the rail's high
 * end into the leaf groove (world/Mechanisms.tsx).
 *
 * No platform interfaces, "Sponsored" labels, metrics or client names. The rail carries the caption
 * "Be Found · a demonstration campaign by We Do Effects".
 */
import { useMemo, useRef } from 'react'
import { ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, type Group, type Mesh, type SpotLight, type Texture } from 'three'
import { DEG } from '../data/world.ts'
import { ease, seg } from '../data/journey.ts'
import { ARROW, FEED_FROM, FEED_TO, PANELS, PATH, WALL, railY } from '../data/campaign.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, useJourneyFrame } from '../three/kit'
import { glow } from '../three/materials'
import { useArtwork } from '../three/artwork'
import { FACE, PX_MM, font, usePrint } from '../three/print'

const LINE = { w: 0.003, d: 0.004 } // the lit edge: 3 mm high, 4 mm deep
const SLOPE = WALL.slope * DEG
const RISE = [0.3, 0.88] as const // Develop share over which the light runs the rail and the arrow (the camera reaches the wall at 0.4)

/** A lit bar from a to b (wall plane), revealed from a by `t` (0…1). */
function Bar({ a, b, z, m, refFn }: { a: [number, number]; b: [number, number]; z: number; m: MeshStandardMaterial; refFn: (g: Group | null) => void }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  return (
    <group position={[a[0], a[1], z]} rotation={[0, 0, ang]}>
      <group ref={refFn} scale={[0.0001, 1, 1]}>
        <Box s={[len, LINE.w, LINE.d]} p={[len / 2, 0, 0]} m={m} />
      </group>
    </group>
  )
}

export function S07() {
  const feeder = useRef<Group>(null)
  const climb = useRef<Group>(null)
  const rail = useRef<Group>(null)
  const shaft = useRef<Group>(null)
  const drop = useRef<Group>(null)
  const heads = useRef<(Group | null)[]>([])
  const key = useRef<SpotLight>(null)
  const screens = useRef<(Mesh | null)[]>([])
  const keyTarget = useMemo(() => new Object3D(), [])

  const tex: Record<string, Texture | null> = {
    's07.suite': useArtwork('s07.suite'),
    's07.story': useArtwork('s07.story'),
    's07.feed': useArtwork('s07.feed'),
    's07.search': useArtwork('s07.search'),
  }
  const caption = usePrint('s07-caption', 640, 16, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    font(c, FACE.caps, 9.5, 600, 0.26)
    c.fillStyle = palette.coolGrey
    c.textBaseline = 'middle'
    c.fillText('BE FOUND · A DEMONSTRATION CAMPAIGN BY WE DO EFFECTS', 2 * PX_MM, h / 2)
  })

  const mats = useMemo(() => ({
    rail: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.42, metalness: 0.35 }),
    bezel: new MeshStandardMaterial({ color: '#0B0E15', roughness: 0.38, metalness: 0.4 }),
    post: new MeshStandardMaterial({ color: palette.midnightBlack, roughness: 0.4, metalness: 0.5 }),
    line: glow(palette.cyanAccent, 0),
    groove: glow(palette.cyanAccent, 0),
    screens: PANELS.map((p) => new MeshBasicMaterial({ map: tex[p.id], color: palette.pureWhite })),
    caption: new MeshBasicMaterial({ map: caption, transparent: true, depthWrite: false, color: palette.pureWhite }),
    shadow: new MeshBasicMaterial({ color: palette.midnightBlack, transparent: true, opacity: 0.5, depthWrite: false }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [caption, ...Object.values(tex)])

  /** The rail: a solid from the dial up to its rising top edge, 30 mm deep. */
  const railGeo = useMemo(() => {
    const s = new Shape()
    s.moveTo(WALL.railStart, 0)
    s.lineTo(WALL.railStart, railY(WALL.railStart))
    s.lineTo(WALL.railEnd, railY(WALL.railEnd))
    s.lineTo(WALL.railEnd, 0)
    s.closePath()
    const g = new ExtrudeGeometry(s, { depth: WALL.railDepth, bevelEnabled: false })
    g.translate(0, 0, -WALL.railDepth / 2)
    return g
  }, [])

  const feed = useMemo(() => {
    const dx = FEED_TO[0] - FEED_FROM[0]
    const dz = FEED_TO[2] - FEED_FROM[2]
    return { len: Math.hypot(dx, dz), rot: Math.atan2(dx, dz) }
  }, [])

  useJourneyFrame((s) => {
    const [T, D] = s.st[7]
    const [T8] = s.st[8]
    // Light arriving from 06: out along the feeder groove, then up the rail's low end.
    const f = ease(seg(T, 0.3, 0.7))
    feeder.current!.scale.z = Math.max(f, 0.0001)
    const c = ease(seg(T, 0.7, 0.9))
    climb.current!.scale.x = Math.max(c, 0.0001)
    // Up the rail and into the arrow; panels switch on as the light passes beneath them.
    const u = seg(D, RISE[0], RISE[1])
    const onRail = Math.min(u / PATH.railShare, 1)
    rail.current!.scale.x = Math.max(onRail, 0.0001)
    const onArrow = seg(u, PATH.railShare, 1)
    shaft.current!.scale.x = Math.max(onArrow, 0.0001)
    const headOn = ease(seg(D, RISE[1], RISE[1] + 0.06))
    heads.current.forEach((h) => h && h.scale.set(Math.max(headOn, 0.0001), 1, 1))
    PANELS.forEach((_, i) => {
      const v = 0.06 + 0.94 * ease(seg(u, PATH.at[i] - 0.06, PATH.at[i] + 0.03))
      mats.screens[i].color.setScalar(v)
    })
    // The line glows bright while the light travels and settles a little behind it; dims as 08 begins.
    const out = 1 - 0.55 * ease(seg(T8, 0.15, 0.6))
    mats.groove.emissiveIntensity = 1.3 * (f > 0 ? 1 : 0) * out
    // → 08: the light leaves the arrow's foot and runs down the rail's high end to the leaf groove.
    drop.current!.scale.x = Math.max(ease(seg(T8, 0, 0.15)), 0.0001)
    mats.line.emissiveIntensity = 1.5 * out
    key.current!.intensity = 2.6 * ease(seg(T, 0.6, 1)) * (1 - ease(seg(T8, 0, 0.6)))
  })

  const zFront = WALL.railDepth / 2 + LINE.d / 2 // the lit edge sits on the rail's front top corner
  const arrowDir = ARROW.angle * DEG
  return (
    <Sector k={7}>
      {/* Feeder groove: from the hub ring out to the rail's low end, engraved in the dial */}
      <group position={FEED_FROM} rotation={[0, feed.rot, 0]}>
        <group ref={feeder} scale={[1, 1, 0.0001]}>
          <Box s={[LINE.d, 0.0006, feed.len]} p={[0, 0, feed.len / 2]} m={mats.groove} />
        </group>
      </group>

      {/* The wall group faces the hub (turned 180°): inside it, x runs left to right as the camera sees it. */}
      <group position={[0, 0, WALL.z]} rotation={[0, Math.PI, 0]}>
        <primitive object={keyTarget} position={[0, 0.22, 0]} />
        {/* A soft key from the camera's left and above grazes the rail and the bezels */}
        <spotLight ref={key} position={[-0.7, 0.95, 0.9]} target={keyTarget} angle={0.55} penumbra={0.9} intensity={0} distance={0} decay={2} color={palette.pureWhite} />

        <mesh geometry={railGeo} material={mats.rail} />
        {/* Caption engraved on the rail's face, following its slope */}
        <group position={[WALL.railStart + 0.03, railY(WALL.railStart + 0.03) - 0.02, WALL.railDepth / 2 + 0.0004]} rotation={[0, 0, SLOPE]}>
          <Pl w={0.64} h={0.016} p={[0.32, 0, 0]} m={mats.caption} />
        </group>
        {/* The growth line: up the rail's low end, along its top edge, then the arrow */}
        <group position={[WALL.railStart, 0, zFront]} rotation={[0, 0, Math.PI / 2]}>
          <group ref={climb} scale={[0.0001, 1, 1]}>
            <Box s={[railY(WALL.railStart), LINE.w, LINE.d]} p={[railY(WALL.railStart) / 2, 0, 0]} m={mats.line} />
          </group>
        </group>
        <Bar a={[WALL.railStart, railY(WALL.railStart)]} b={[WALL.railEnd, railY(WALL.railEnd)]} z={zFront} m={mats.line} refFn={(g) => { rail.current = g }} />
        <Bar a={ARROW.base} b={ARROW.tip} z={zFront} m={mats.line} refFn={(g) => { shaft.current = g }} />
        <Bar a={[WALL.railEnd, railY(WALL.railEnd)]} b={[WALL.railEnd, 0.001]} z={zFront} m={mats.line} refFn={(g) => { drop.current = g }} />
        {[-1, 1].map((sgn, i) => {
          const back = arrowDir + Math.PI - sgn * ARROW.spread * DEG
          const end: [number, number] = [ARROW.tip[0] + ARROW.head * Math.cos(back), ARROW.tip[1] + ARROW.head * Math.sin(back)]
          return <Bar key={sgn} a={ARROW.tip} b={end} z={zFront} m={mats.line} refFn={(g) => { heads.current[i] = g }} />
        })}

        {/* Panels: level on two posts each, the creative on a self-lit screen */}
        {PANELS.map((p, i) => (
          <group key={p.id}>
            {[-1, 1].map((sx) => {
              const x = p.cx + (sx * p.w) / 4
              const h = p.bottom - railY(x)
              return <Box key={sx} s={[0.008, h, 0.008]} p={[x, railY(x) + h / 2, 0]} m={mats.post} />
            })}
            <Box s={[p.w + 2 * WALL.bezel, p.h + 2 * WALL.bezel, WALL.thick]} p={[p.cx, p.bottom + p.h / 2, 0]} m={mats.bezel} />
            <mesh ref={(m) => { screens.current[i] = m }} position={[p.cx, p.bottom + p.h / 2, WALL.thick / 2 + 0.0003]} material={mats.screens[i]}>
              <planeGeometry args={[p.w, p.h]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Soft shadow line under the rail on the dial */}
      <Pl w={1.0} h={0.06} p={[0, 0.0002, WALL.z + 0.01]} r={FLAT} m={mats.shadow} />
    </Sector>
  )
}
