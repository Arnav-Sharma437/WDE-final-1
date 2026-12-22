/**
 * The hall (20 × 20 m, dark) and the campaign formats of scene 09 (plan §2, §7), with WDE’s own artwork: the 48-sheet
 * billboard 9.0 m out on sector 08's inward axis, the 6-sheet shelter and the 55" display beside it.
 * 09 Reveal: the four billboard lamps come up one by one during the pull-back; the shelter and the
 * display switch on during Develop; the finale dims the hall to 20%.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { MeshBasicMaterial, type Group, type MeshStandardMaterial, type SpotLight, type HemisphereLight, type Object3D } from 'three'
import { AXIS8_DEG, BILLBOARD, DEG, DISPLAY, HALL, SHELTER, TOWARD_BILLBOARD } from '../data/world.ts'
import { ease, hall09Level, seg, type JourneyState } from '../data/journey.ts'
import { palette } from '../../design-system/tokens'
import { Box, Pl, Presence, useJourneyFrame } from '../three/kit'
import { useArtwork } from '../three/artwork'
import { M, glow } from '../three/materials'

/** Hall lighting as a pure function of the journey state. */
export function hallLevels(s: JourneyState) {
  const [T9, D9] = s.st[9]
  const [TF] = s.st[10]
  const openHall = 1 - ease(seg(s.p, 0.15, 0.95))
  const pull = seg(T9, 0.35, 1)
  const lamps = [0, 1, 2, 3].map((i) => Math.max(openHall, ease(seg(pull, i * 0.22, i * 0.22 + 0.34))))
  const dim = 1 - 0.8 * ease(TF)
  const level = Math.max(openHall, (lamps[0] + lamps[1] + lamps[2] + lamps[3]) / 4) * dim
  return {
    lamps,
    level,
    dim,
    shelter: Math.max(openHall, ease(seg(D9, 0, 0.3))) * dim,
    display: Math.max(openHall, ease(seg(D9, 0.3, 0.5))) * dim,
  }
}

const FACE = AXIS8_DEG * DEG // formats face the plate (+r80)

export function Hall() {
  const lampMats = useMemo(() => [0, 1, 2, 3].map(() => glow(palette.pureWhite, 0)), [])
  const spot = useRef<SpotLight>(null)
  const fill = useRef<HemisphereLight>(null)
  const target = useRef<Object3D>(null)
  const campaign = useRef<Group>(null)
  // Scene 09's campaign: the billboard carries the website's opening (the 08 → 09 match), the shelter WDE's
  // A3 poster and the display WDE's banner. Materials are made once (the Presence fade tracks them) and
  // receive their maps when the textures arrive.
  const art = useMemo(() => ({
    billboard: new MeshBasicMaterial({ color: palette.pureWhite }),
    shelter: new MeshBasicMaterial({ color: palette.pureWhite }),
    shelterBack: new MeshBasicMaterial({ color: palette.deepNavy }),
    display: new MeshBasicMaterial({ color: palette.pureWhite }),
  }), [])
  const tBillboard = useArtwork('s09.billboard')
  const tPoster = useArtwork('s05.poster')
  const tBanner = useArtwork('s05.banner')
  useEffect(() => {
    for (const [m, t] of [[art.billboard, tBillboard], [art.shelter, tPoster], [art.display, tBanner]] as const) {
      if (t && m.map !== t) {
        m.map = t
        m.needsUpdate = true
      }
    }
  }, [art, tBillboard, tPoster, tBanner])
  const bb = BILLBOARD.pos
  const postH = BILLBOARD.y - BILLBOARD.h / 2 - HALL.floorY

  useJourneyFrame((s) => {
    if (campaign.current) campaign.current.rotation.y = s.tableRot
    const h = hallLevels(s)
    lampMats.forEach((m: MeshStandardMaterial, i) => (m.emissiveIntensity = 2.2 * h.lamps[i] * h.dim))
    spot.current!.intensity = 900 * h.level
    fill.current!.intensity = 0.5 * h.level
    if (target.current) target.current.updateMatrixWorld()
    // Lit like the light boxes they are: dark until the hall's lamps (billboard) and Develop (shelter, display).
    art.billboard.color.setScalar(Math.min(1, 0.03 + 1.0 * h.level))
    art.shelter.color.setScalar(Math.min(1, 0.03 + 1.0 * h.shelter))
    art.shelterBack.color.set(palette.deepNavy).multiplyScalar(0.2 + 0.8 * h.shelter)
    art.display.color.setScalar(Math.min(1, 0.03 + 1.0 * h.display))
  })
  useLayoutEffect(() => {
    if (spot.current && target.current) spot.current.target = target.current
  }, [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, HALL.floorY, 0]} material={M.floor}>
        <planeGeometry args={[HALL.size, HALL.size]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
          <Pl w={HALL.size} h={HALL.wallH} p={[0, HALL.floorY + HALL.wallH / 2, -HALL.size / 2]} m={M.wall} />
        </group>
      ))}

      {/* Scene 09's campaign formats: anchored to the turntable's angular frame so 08 -> 09 stays exact */}
      <group ref={campaign}>
        <Presence level={(s) => hall09Level(s.p)}>
        {/* Billboard: 6.10 × 3.05 face, centre 2.20 m above the plate, facing the plate */}
        <group position={[bb[0], 0, bb[2]]} rotation={[0, FACE, 0]}>
          <Box s={[BILLBOARD.w + 0.2, BILLBOARD.h + 0.2, 0.18]} p={[0, BILLBOARD.y, -0.1]} m={M.mechDark} />
          <Pl w={BILLBOARD.w} h={BILLBOARD.h} p={[0, BILLBOARD.y, 0.002]} m={art.billboard} />
          {[-1.8, 1.8].map((x) => (
            <Box key={x} s={[0.24, postH, 0.24]} p={[x, HALL.floorY + postH / 2, -0.2]} m={M.mechDark} />
          ))}
          {[-2.3, -0.77, 0.77, 2.3].map((x, i) => (
            <group key={x} position={[x, BILLBOARD.y + BILLBOARD.h / 2 + 0.12, 0.45]}>
              <Box s={[0.04, 0.04, 0.6]} p={[0, 0, -0.3]} m={M.mechDark} />
              <Box s={[0.3, 0.08, 0.14]} r={[0.5, 0, 0]} m={lampMats[i]} />
            </group>
          ))}
          <object3D ref={target} position={[0, BILLBOARD.y, 0]} />
        </group>
        <spotLight
          ref={spot}
          position={[bb[0] - TOWARD_BILLBOARD[0] * 4, BILLBOARD.y + 4.5, bb[2] - TOWARD_BILLBOARD[2] * 4]}
          angle={0.75}
          penumbra={0.7}
          intensity={0}
          decay={2}
          distance={0}
          color={palette.pureWhite}
        />
        <hemisphereLight ref={fill} args={[palette.deepNavy, palette.midnightBlack, 0]} />

        {/* Shelter: 6-sheet light box 1.2 × 1.8 */}
        <group position={[SHELTER.pos[0], 0, SHELTER.pos[2]]} rotation={[0, FACE, 0]}>
          <Box s={[SHELTER.w + 0.12, SHELTER.h + 0.12, 0.1]} p={[0, SHELTER.cy, -0.06]} m={M.mech} />
          {/* WDE's A3 poster, full width in the 6-sheet light box (A3 is 1:1.41, the box 2:3) */}
          <Pl w={SHELTER.w} h={SHELTER.h} p={[0, SHELTER.cy, 0.001]} m={art.shelterBack} />
          <Pl w={SHELTER.w} h={SHELTER.w * (420 / 297)} p={[0, SHELTER.cy, 0.002]} m={art.shelter} />
          {[-0.68, 0.68].map((x) => (
            <Box key={x} s={[0.05, SHELTER.cy + SHELTER.h / 2 + 0.3 - HALL.floorY, 0.05]} p={[x, (HALL.floorY + SHELTER.cy + SHELTER.h / 2 + 0.3) / 2, -0.06]} m={M.mech} />
          ))}
          <Box s={[1.5, 0.04, 0.9]} p={[0, SHELTER.cy + SHELTER.h / 2 + 0.3, 0.3]} m={M.mech} />
        </group>

        {/* 55" display on a stand */}
        <group position={[DISPLAY.pos[0], 0, DISPLAY.pos[2]]} rotation={[0, FACE, 0]}>
          <Box s={[DISPLAY.w + 0.03, DISPLAY.h + 0.03, 0.05]} p={[0, DISPLAY.cy, -0.03]} m={M.device} />
          <Pl w={DISPLAY.w} h={DISPLAY.h} p={[0, DISPLAY.cy, 0.001]} m={art.display} />
          <Box s={[0.08, DISPLAY.cy - DISPLAY.h / 2 - HALL.floorY, 0.08]} p={[0, (HALL.floorY + DISPLAY.cy - DISPLAY.h / 2) / 2, -0.05]} m={M.device} />
          <Box s={[0.5, 0.03, 0.4]} p={[0, HALL.floorY + 0.015, -0.05]} m={M.device} />
        </group>
        </Presence>
      </group>
    </group>
  )
}
