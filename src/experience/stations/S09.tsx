/**
 * 09 Advertising & Campaigns · Reveal (the billboard, shelter and display are in world/Hall.tsx).
 * On the plate, WDE's own campaign in print and social, all approved artwork (no placeholders):
 * the magazine lies open to WDE's ads (the A5 flyer and the A3 poster as full pages), and phone 3
 * (Scene 06's phone model) shows WDE's "Your vision. Our execution." post as the social ad. The phone
 * switches on early in Develop (portrait screens close in on both before the billboard hold).
 */
import { useMemo } from 'react'
import { ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Shape } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { DEG } from '../data/world.ts'
import { ease, seg } from '../data/journey.ts'
import { PHONE } from '../data/social.ts'
import { palette } from '../../design-system/tokens'
import { Box, FLAT, Pl, Sector, place, useJourneyFrame } from '../three/kit'
import { M } from '../three/materials'
import { useArtwork } from '../three/artwork'

const O = STATIONS[9].objects
const PW = 0.21 // A4 page, 210 × 297 mm
const PD = 0.297

/** Rounded rectangle w × h, radius r, centred (as Scene 06's phone). */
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

export function S09() {
  const flyer = useArtwork('s05.flyer')
  const poster = useArtwork('s05.poster')
  const post = useArtwork('s06.post.vision')

  const mats = useMemo(
    () => ({
      left: new MeshStandardMaterial({ map: flyer, color: palette.pureWhite, roughness: 0.75 }),
      right: new MeshStandardMaterial({ map: poster, color: palette.pureWhite, roughness: 0.75 }),
      screen: new MeshBasicMaterial({ color: palette.midnightBlack }),
      post: new MeshBasicMaterial({ map: post, color: palette.pureWhite }),
    }),
    [flyer, poster, post],
  )
  const body = useMemo(() => {
    const g = new ExtrudeGeometry(rounded(PHONE.w, PHONE.h, PHONE.r), { depth: PHONE.t - 0.001, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 10 })
    g.translate(0, 0, -(PHONE.t - 0.001) / 2)
    return g
  }, [])

  useJourneyFrame((s) => {
    const [T] = s.st[9]
    // The phone's screen wakes as the camera pulls back from the match; full brightness by Develop.
    mats.post.color.setScalar(0.04 + 0.96 * ease(seg(T, 0.5, 1)))
  })

  const mag = place(O[0])
  const ph = place(O[1])
  return (
    <Sector k={9}>
      {/* Magazine, open (A4 spread): the flyer and the poster as full-page ads */}
      <group position={[mag.p[0], 0, mag.p[2]]} rotation={[0, mag.ry, 0]}>
        <Box s={[PW, 0.004, PD]} p={[-PW / 2, 0.002, 0]} m={M.paper} />
        <Box s={[PW, 0.004, PD]} p={[PW / 2, 0.002, 0]} m={M.paper} />
        <Pl w={PW - 0.012} h={PD - 0.012} p={[-PW / 2, 0.0041, 0]} r={FLAT} m={mats.left} />
        <Pl w={PW - 0.012} h={PD - 0.012} p={[PW / 2, 0.0041, 0]} r={FLAT} m={mats.right} />
        {/* the gutter */}
        <Box s={[0.002, 0.0008, PD]} p={[0, 0.0044, 0]} m={M.paperGrey} />
      </group>
      {/* Phone 3 (Scene 06's 75 × 160 mm model) on a low stand: WDE's social ad */}
      <group position={[ph.p[0], 0, ph.p[2]]} rotation={[0, ph.ry, 0]}>
        <Box s={[0.06, 0.016, 0.024]} p={[0, 0.008, 0.006]} m={M.device} />
        <Box s={[0.03, 0.068, 0.008]} p={[0, 0.034, -0.02]} m={M.device} />
        <group position={[0, 0.016, 0]} rotation={[-12 * DEG, 0, 0]}>
          <group position={[0, PHONE.h / 2, 0]}>
            <mesh geometry={body} material={M.device} />
            <Pl w={PHONE.screenW} h={PHONE.screenH} p={[0, 0, PHONE.t / 2 + 0.0003]} m={mats.screen} />
            <Pl w={PHONE.screenW} h={PHONE.screenW} p={[0, 0.01, PHONE.t / 2 + 0.0005]} m={mats.post} />
          </group>
        </group>
      </group>
    </Sector>
  )
}
