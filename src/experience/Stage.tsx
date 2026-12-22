/**
 * The 3D stage: one canvas, one scene graph, one camera path (DESIGN-SYSTEM.md §8).
 * Loaded lazily in the browser only; the page's text never depends on it.
 *
 * frameloop="demand": a frame renders only when the driver reports a changed journey state, so
 * Holds, a stopped scroll, an off-screen canvas and a hidden tab render nothing.
 */
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BackSide, BoxGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFSoftShadowMap, PlaneGeometry, PMREMGenerator, Scene, type PerspectiveCamera } from 'three'
import { SceneCanvas } from '../scenes/SceneCanvas'
import { palette } from '../design-system/tokens'
import { DEG, lensToVFov } from './data/world.ts'
import { PORTRAIT_08 } from './data/website.ts'

/** The desktop frame the camera poses are composed for (16:9). */
const FRAME_ASPECT = 16 / 9
import { journey } from './store'
import { PORTRAIT_0107, POSES, rotateY, station09Shown } from './data/journey.ts'
import { Shown, useJourneyFrame } from './three/kit'
import { Plate, StudioLights } from './world/Plate'
import { Hall } from './world/Hall'
import { StudioHumans } from './world/Humans'
import { Gantry, LeafGroove } from './world/Mechanisms'
import { S01 } from './stations/S01'
import { S02 } from './stations/S02'
import { S03 } from './stations/S03'
import { S04 } from './stations/S04'
import { S05 } from './stations/S05'
import { S06 } from './stations/S06'
import { S07 } from './stations/S07'
import { S08 } from './stations/S08'
import { S09 } from './stations/S09'

/** Gives the driver a way to request frames, and renders the current state once on mount. */
function Bridge() {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    journey.invalidate = () => invalidate()
    invalidate()
    return () => {
      journey.invalidate = null
    }
  }, [invalidate])
  return null
}

/** The camera follows the journey's pose: position, target, up vector and vertical-fit lens. */
function Director() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  useFrame(() => {
    let c = journey.state.cam
    const aspect = size.width / size.height
    // Scene 09 on portrait screens: Develop first closes in on the desk formats (plan §7).
    const dw = journey.state.desk
    if (dw > 0 && aspect < 1) {
      const d = POSES.desk09
      const mix = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v + (b[i] - v) * dw) as [number, number, number]
      c = { pos: mix(c.pos, d.pos), target: mix(c.target, d.target), up: mix(c.up, d.up), lens: c.lens + (d.lens - c.lens) * dw }
    }
    camera.position.set(...rotateY(c.pos, journey.state.camRot))
    camera.up.set(...rotateY(c.up, journey.state.camRot))
    camera.lookAt(...rotateY(c.target, journey.state.camRot))
    let fov = lensToVFov(c.lens) / DEG
    // Portrait screens (Scenes 01–09; data/journey.ts portraitAt): keep a share of the desktop frame's
    // horizontal view instead of the vertical-fit crop, centred on the scene's objects. The weight is 0 in the
    // opening and the finale, and this never runs on desktop (aspect ≥ 1).
    const pr = journey.state.portrait
    if (pr.w > 0 && aspect < 1) {
      const t = Math.min(1, Math.max(0, (PORTRAIT_08.aspect.tablet - aspect) / (PORTRAIT_08.aspect.tablet - PORTRAIT_08.aspect.phone)))
      // Short screens (Scenes 01–07 only, weight pr.s): frame the objects smaller and a little higher.
      const sh = PORTRAIT_0107.short
      const f = pr.s * Math.min(1, Math.max(0, (sh.below - size.height) / sh.range))
      const k = (pr.kt + (pr.kp - pr.kt) * t) * (1 + sh.grow * f)
      const sy = pr.sy + (sh.screenY - pr.sy) * f
      const tv = Math.tan((fov * DEG) / 2)
      const th = tv * FRAME_ASPECT
      const tn = tv + ((k * th) / aspect - tv) * pr.w
      fov = (2 * Math.atan(tn)) / DEG
      camera.rotateY(-Math.atan((2 * pr.c - 1) * th) * pr.w)
      // Scenes 01–07: bring the objects' centre (desktop y) to the band between statement and plate.
      camera.rotateX((Math.atan((1 - 2 * pr.y) * tv) - Math.atan((1 - 2 * sy) * tn)) * pr.w)
    }
    if (Math.abs(camera.fov - fov) > 1e-6) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })
  return null
}

/**
 * Realism pass (24 Nov 2026), rendering only: a soft studio environment for reflections on metal, glass
 * and acrylic, and soft contact shadows from the key light. Self-lit screens and artwork (MeshBasic) neither
 * cast nor receive shadows and ignore the environment, so every creative renders exactly as before.
 */
function Realism() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const pmrem = new PMREMGenerator(gl)
    // Art direction (23 Nov 2026): a WDE studio environment for reflections, instead of a generic grey room.
    const env = pmrem.fromScene(studioEnvironment(), 0.035).texture
    scene.environment = env
    scene.environmentIntensity = 0.14
    const flag = () => {
      scene.traverse((o) => {
        const m = o as Mesh
        if (!m.isMesh) return
        const mats = Array.isArray(m.material) ? m.material : [m.material]
        const selfLit = mats.some((x) => x instanceof MeshBasicMaterial)
        // Clear materials (transparent or refracting) let light through, so they cast no shadow.
        const clear = !selfLit && !mats.some((x) => x.transparent || ((x as { transmission?: number }).transmission ?? 0) > 0)
        m.castShadow = clear
        m.receiveShadow = !selfLit
      })
      invalidate()
    }
    flag()
    // Late-mounting meshes (stations add parts as textures arrive) get their flags too.
    const t = [600, 2500].map((ms) => window.setTimeout(flag, ms))
    return () => {
      t.forEach(window.clearTimeout)
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene, invalidate])
  return null
}

/**
 * The studio the metals and glass reflect: a dark navy room with a soft cool-white key above, a large sapphire
 * panel at camera-left, an electric-blue strip behind for edge highlights and a small cyan accent. Only used to
 * light reflections (PMREM); it is never drawn.
 */
function studioEnvironment() {
  const room = new Scene()
  const box = new Mesh(new BoxGeometry(12, 7, 12), new MeshBasicMaterial({ color: new Color(palette.midnightBlack).lerp(new Color(palette.deepNavy), 0.5), side: BackSide }))
  room.add(box)
  const panel = (w: number, h: number, color: string, strength: number, pos: [number, number, number], rot: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }))
    m.position.set(...pos)
    m.rotation.set(...rot)
    room.add(m)
  }
  panel(5, 3, palette.pureWhite, 3.2, [0, 3.3, 0], [Math.PI / 2, 0, 0]) // overhead softbox (key)
  panel(4, 3, palette.sapphireBlue, 1.2, [-5.8, 1.6, 0], [0, Math.PI / 2, 0]) // sapphire wall panel
  panel(0.35, 4, palette.electricBlue, 2.6, [4.5, 1.8, -5.5], [0, -0.6, 0]) // electric-blue edge strip
  panel(0.25, 1.6, palette.cyanAccent, 2.5, [5.8, 1.2, 3], [0, -Math.PI / 2, 0]) // cyan accent
  return room
}

/** Counts frames actually rendered (for the ?debug overlay and the hold checks). */
function FrameCounter() {
  useFrame(() => {
    journey.frames++
  })
  return null
}

/** Rotates the entire display table and all tabletop props synchronously around the vertical Y axis. */
function Turntable({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null)
  useJourneyFrame((s) => {
    if (group.current) group.current.rotation.y = s.tableRot
  })
  return <group ref={group}>{children}</group>
}

export default function Stage() {
  return (
    <SceneCanvas
      className="journey__canvas"
      fallback={null}
      onDemand
      camera={{ fov: 73.7, near: 0.02, far: 80, position: [0, 4.2, 0] }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping
        gl.shadowMap.enabled = true
        gl.shadowMap.type = PCFSoftShadowMap
        // The refraction of the thin acrylic and glass is rendered at half resolution: half the cost of that
        // extra pass, with no visible difference on such thin, clear materials.
        gl.transmissionResolutionScale = 0.5
      }}
    >
      <color attach="background" args={[palette.midnightBlack]} />
      <Bridge />
      <Director />
      <Realism />
      <FrameCounter />
      <StudioLights />
      <Hall />
      <StudioHumans />
      <Turntable>
        <Plate />
        <Gantry />
        <LeafGroove />
        <S01 />
        <S02 />
        <S03 />
        <S04 />
        <S05 />
        <S06 />
        <S07 />
        <S08 />
        {/* Scene 09's desk formats stay out of Scene 08's composition (data/journey.ts station09Shown) */}
        <Shown when={(s) => station09Shown(s.p)}>
          <S09 />
        </Shown>
      </Turntable>
    </SceneCanvas>
  )
}
