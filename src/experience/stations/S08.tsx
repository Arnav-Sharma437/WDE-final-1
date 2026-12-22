/**
 * 08 Website Design & Development · Unfold. The WDE website shown on its own desk: the current homepage, the
 * Pavilion (this project), captured from the running live site by scripts/render-web.mjs (re-rendered 2 Dec 2026;
 * data/website.ts).
 *
 * Transform: the light from Scene 07 runs down the leaf groove to the riser and up its side (0.4–0.55);
 * the lid opens to 100° about its hinge (0.3–1, Revision C) and the screen wakes to the wireframe.
 * Develop (DEV_08 in data/journey.ts): the acrylic sheet's engraving draws on (the same wireframe);
 * the screen wipes from the wireframe to the real opening (the original logo on the table's drum, the header,
 * the chapter rail and the scroll cue); the first scroll plays (the camera spirals out over the Hexagon Pavilion
 * to chapter 01); the code view (Pavilion.tsx beside the opening it renders); back to the opening as the tablet
 * and then the phone switch on with the same homepage at their sizes.
 * Hold: still. → 09: tablet, phone and acrylic dim.
 */
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DataTexture, ExtrudeGeometry, MeshBasicMaterial, Object3D, RGBAFormat, SRGBColorSpace, ShaderMaterial, Shape, type Group, type Mesh, type SpotLight, type Texture } from 'three'
import { STATIONS } from '../data/scenes.ts'
import { DEG, LAP } from '../data/world.ts'
import { DEV_08, ease, nextSt, seg } from '../data/journey.ts'
import { ATLAS, FRAMES, TABLET } from '../data/website.ts'
import { PHONE } from '../data/social.ts'
import { palette } from '../../design-system/tokens'
import { Box, Pl, Sector, useJourneyFrame } from '../three/kit'
import { M, glow } from '../three/materials'
import { useArtwork } from '../three/artwork'

const O = STATIONS[8].objects
const AW = LAP.activeW
const AH = LAP.activeH
const LAST = FRAMES.length - 1

/** A dark 1 × 1 texture until the real one arrives. */
const BLACK = (() => {
  const t = new DataTexture(new Uint8Array([5, 6, 9, 255]), 1, 1, RGBAFormat)
  t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
})()

/** Rounded rectangle w × h, radius r, centred, in the x–y plane (as Scene 06's phone). */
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
const body = (w: number, h: number, r: number, t: number) => {
  const g = new ExtrudeGeometry(rounded(w, h, r), { depth: t - 0.001, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 10 })
  g.translate(0, 0, -(t - 0.001) / 2)
  return g
}

/**
 * The laptop's screen: the wireframe wiping (top down) into the homepage frames, the frames
 * crossfading as the first scroll plays, and the code view over both. Textures are sRGB; output is
 * tone-mapped and encoded like the scene's other self-lit screens.
 */
function screenMaterial() {
  return new ShaderMaterial({
    uniforms: {
      tWire: { value: BLACK }, tAtlas: { value: BLACK }, tCode: { value: BLACK },
      wipe: { value: 0 }, fA: { value: 0 }, fB: { value: 0 }, fMix: { value: 0 }, code: { value: 0 }, bright: { value: 0.04 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tWire, tAtlas, tCode;
      uniform float wipe, fA, fB, fMix, code, bright;
      varying vec2 vUv;
      vec2 cell(float i, vec2 uv) {
        uv = clamp(uv, vec2(0.002), vec2(0.998));
        float c = mod(i, ${ATLAS.cols}.0), r = floor(i / ${ATLAS.cols}.0);
        return vec2((c + uv.x) / ${ATLAS.cols}.0, 1.0 - (r + 1.0 - uv.y) / ${ATLAS.rows}.0);
      }
      void main() {
        vec4 site = mix(texture2D(tAtlas, cell(fA, vUv)), texture2D(tAtlas, cell(fB, vUv)), fMix);
        float below = smoothstep(wipe - 0.04, wipe, 1.0 - vUv.y); // 1 below the wipe front
        vec4 col = mix(site, texture2D(tWire, vUv), below);
        col = mix(col, texture2D(tCode, vUv), code);
        gl_FragColor = vec4(col.rgb * bright, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function S08() {
  const lid = useRef<Group>(null)
  const climb = useRef<Group>(null)
  const engraving = useRef<Mesh>(null)
  const key = useRef<SpotLight>(null)
  const keyTarget = useMemo(() => new Object3D(), [])

  const wire = useArtwork('s08.wireframe')
  const atlas = useArtwork('s08.desktop')
  const code = useArtwork('s08.code')
  const tabTex = useArtwork('s08.tablet')
  const phoTex = useArtwork('s08.phone')

  const mats = useMemo(() => {
    // The acrylic's engraving: the same wireframe, its own copy so it can be revealed by texture offset.
    const engr: Texture | null = wire ? wire.clone() : null
    if (engr) engr.needsUpdate = true
    return {
      screen: screenMaterial(),
      engraving: new MeshBasicMaterial({ map: engr, color: palette.pureWhite, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false }),
      tablet: new MeshBasicMaterial({ map: tabTex, color: palette.pureWhite }),
      phone: new MeshBasicMaterial({ map: phoTex, color: palette.pureWhite }),
      riser: M.mechDark,
      stand: M.device,
      light: glow(palette.cyanAccent, 0),
    }
  }, [wire, tabTex, phoTex])

  const geo = useMemo(() => ({ tablet: body(TABLET.w, TABLET.h, TABLET.r, TABLET.t), phone: body(PHONE.w, PHONE.h, PHONE.r, PHONE.t) }), [])

  useJourneyFrame((s) => {
    const [T, D] = s.st[8]
    const [T9] = nextSt(s, 9)
    const dim9 = 1 - 0.7 * ease(seg(T9, 0, 0.3)) // → 09: everything but the laptop steps back
    lid.current!.rotation.x = -LAP.lidDeg * DEG * ease(seg(T, 0.3, 1))
    // The groove light climbs the riser's side, then the screen wakes.
    climb.current!.scale.y = Math.max(ease(seg(T, 0.4, 0.55)), 0.0001)
    mats.light.emissiveIntensity = T > 0.4 ? 1.3 * (1 - 0.5 * ease(seg(T9, 0, 0.4))) : 0
    const u = mats.screen.uniforms
    u.tWire.value = wire ?? BLACK
    u.tAtlas.value = atlas ?? BLACK
    u.tCode.value = code ?? BLACK
    u.bright.value = 0.04 + 0.96 * ease(seg(T, 0.72, 0.95))
    u.wipe.value = 1.06 * ease(seg(D, DEV_08.wipe[0], DEV_08.wipe[1]))
    // The first scroll plays through the frames; under the code view it returns to the opening.
    const f = D >= DEV_08.fromCode[0] ? 0 : LAST * seg(D, DEV_08.scroll[0], DEV_08.scroll[1])
    const a = Math.min(Math.floor(f), LAST)
    u.fA.value = a
    u.fB.value = Math.min(a + 1, LAST)
    u.fMix.value = f - a
    u.code.value = ease(seg(D, DEV_08.toCode[0], DEV_08.toCode[1])) * (1 - ease(seg(D, DEV_08.fromCode[0], DEV_08.fromCode[1])))
    // The acrylic's engraving draws on from the top, in step with the wireframe on the screen.
    const r = ease(seg(D, DEV_08.acrylic[0], DEV_08.acrylic[1]))
    const e = engraving.current!
    e.scale.y = Math.max(r, 0.0001)
    e.position.y = ACR.panelH - (ACR.panelH * r) / 2
    const em = mats.engraving.map
    if (em) {
      em.repeat.set(1, Math.max(r, 0.0001))
      em.offset.set(0, 1 - r)
    }
    mats.engraving.opacity = 0.9 * dim9
    // Tablet, then phone: the same homepage at their sizes.
    mats.tablet.color.setScalar(0.03 + 0.97 * ease(seg(D, DEV_08.tablet[0], DEV_08.tablet[1])) * dim9)
    mats.phone.color.setScalar(0.03 + 0.97 * ease(seg(D, DEV_08.phone[0], DEV_08.phone[1])) * dim9)
    key.current!.intensity = 2.2 * ease(seg(T, 0.5, 1)) * (1 - ease(seg(T9, 0.2, 0.8)))
  })

  const tab = O[3]
  const pho = O[4]
  const acr = O[2]
  return (
    <Sector k={8}>
      <primitive object={keyTarget} position={[0, 0.15, 0.05]} />
      <spotLight ref={key} position={[-0.7, 0.95, 1.0]} target={keyTarget} angle={0.6} penumbra={0.9} intensity={0} distance={0} decay={2} color={palette.pureWhite} />

      {/* Riser, and the groove light climbing its right side to the laptop */}
      <Box s={[0.3, LAP.riserH, 0.24]} p={[0, LAP.riserH / 2, 0]} m={mats.riser} />
      <group position={[0.1515, 0, 0.02]}>
        <group ref={climb} scale={[1, 0.0001, 1]}>
          <Box s={[0.003, LAP.riserH, 0.004]} p={[0, LAP.riserH / 2, 0]} m={mats.light} />
        </group>
      </group>

      {/* Laptop base and keyboard deck */}
      <Box s={[0.31, LAP.baseT, 0.22]} p={[0, LAP.riserH + LAP.baseT / 2, 0]} m={M.device} />
      <Box s={[0.27, 0.0004, 0.1]} p={[0, LAP.hingeY + 0.0002, -0.035]} m={M.navy} />
      {/* Lid on its hinge: closed it lies forward over the base; it opens to 100° (Revision C) */}
      <group position={[0, LAP.hingeY, LAP.hingeZ]}>
        <group ref={lid}>
          <Box s={[0.31, LAP.lidT, LAP.lidH]} p={[0, LAP.lidT / 2, LAP.lidH / 2]} m={M.device} />
          {/* The display on the lid's inner face: 302 × 189 mm, the homepage at 1280 × 800 */}
          <mesh position={[0, -0.0004, LAP.bezelBottom + AH / 2]} rotation={[Math.PI / 2, 0, 0]} material={mats.screen}>
            <planeGeometry args={[AW, AH]} />
          </mesh>
        </group>
      </group>

      {/* Wireframe acrylic on its foot, turned to the camera */}
      <group position={[acr[2], 0, acr[3]]} rotation={[0, -acr[6] * DEG, 0]}>
        <Box s={[0.25, ACR.foot, 0.04]} p={[0, ACR.foot / 2, 0]} m={mats.stand} />
        <group position={[0, ACR.foot, 0]} rotation={[-4 * DEG, 0, 0]}>
          <Box s={[0.24, ACR.panelH, 0.006]} p={[0, ACR.panelH / 2, 0]} m={M.acrylic} />
          <mesh ref={engraving} position={[0, ACR.panelH / 2, 0.0034]} material={mats.engraving}>
            <planeGeometry args={[0.24, ACR.panelH]} />
          </mesh>
        </group>
      </group>

      {/* Tablet on its stand, leaning back */}
      <group position={[tab[2], 0, tab[3]]} rotation={[0, -tab[6] * DEG, 0]}>
        <Box s={[0.13, TABLET.foot, 0.07]} p={[0, TABLET.foot / 2, -0.01]} m={mats.stand} />
        <Box s={[0.13, 0.008, 0.008]} p={[0, TABLET.foot + 0.004, 0.022]} m={mats.stand} />
        <group position={[0, TABLET.foot, 0.014]} rotation={[-TABLET.lean * DEG, 0, 0]}>
          <group position={[0, TABLET.h / 2, 0]}>
            <mesh geometry={geo.tablet} material={M.device} />
            <Pl w={TABLET.screenW} h={TABLET.screenH} p={[0, 0, TABLET.t / 2 + 0.0004]} m={mats.tablet} />
          </group>
        </group>
      </group>

      {/* Phone (Scene 06's model, 75 × 160 mm) on a slim stand: a 60 × 24 mm base with a front lip and a
          30 mm strut meeting the phone's back. Kept this small so no part of it reaches Scene 07's hold
          frame from the neighbouring sector (the nearest corner projects 12 px outside it). */}
      <group position={[pho[2], 0, pho[3]]} rotation={[0, -pho[6] * DEG, 0]}>
        <Box s={[0.06, 0.018, 0.024]} p={[0, 0.009, 0.006]} m={mats.stand} />
        <Box s={[0.06, 0.006, 0.006]} p={[0, 0.021, 0.015]} m={mats.stand} />
        <Box s={[0.03, 0.07, 0.008]} p={[0, 0.035, -0.02]} m={mats.stand} />
        <group position={[0, 0.018, 0]} rotation={[-12 * DEG, 0, 0]}>
          <group position={[0, PHONE.h / 2, 0]}>
            <mesh geometry={geo.phone} material={M.device} />
            <Pl w={PHONE.screenW} h={PHONE.screenH} p={[0, 0, PHONE.t / 2 + 0.0004]} m={mats.phone} />
          </group>
        </group>
      </group>
    </Sector>
  )
}

/** Acrylic sheet: 240 × 150 mm on a 14 mm black foot. */
const ACR = { panelH: 0.15, foot: 0.014 } as const
