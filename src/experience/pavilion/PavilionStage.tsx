/**
 * The Pavilion's 3D stage: one canvas, rendered on demand (a frame only when the scroll state changed), with the
 * studio, the table, the six exhibits and the lighting rig. No shadow maps anywhere: objects sit on small,
 * footprint-sized contact shadows (kit.tsx), and the spotlight only adds light.
 * Loaded lazily in the browser only; the page's text never depends on it.
 */
import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { NeutralToneMapping, PMREMGenerator, type DirectionalLight, type HemisphereLight, type PerspectiveCamera, type SpotLight } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { SceneCanvas } from '../../scenes/SceneCanvas'
import { journey } from '../store'
import { handover, journeyState } from '../data/journey.ts'
import { DEG } from './kit'
import { Room } from './Room'
import { Table } from './Table'
import { Exhibits } from './Exhibits'
import { pav } from './store'

// The approved exhibits are shown complete, with the old journey's hand-overs switched off.
handover.off = true
journey.state = { ...journeyState(0), st: Array.from({ length: 11 }, () => [0, 0]) as [number, number][] }
pav.set(pav.frame)

function Bridge() {
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    pav.invalidate = () => invalidate()
    journey.invalidate = () => invalidate()
    invalidate()
    return () => {
      pav.invalidate = null
      journey.invalidate = null
    }
  }, [invalidate])
  return null
}

/** Counts rendered frames (read by the automated checks: nothing should render while the scroll is still). */
function FrameCounter() {
  useFrame(() => {
    const w = window as unknown as { __pvFrames?: number }
    w.__pvFrames = (w.__pvFrames ?? 0) + 1
  })
  return null
}

function Rig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const spot = useRef<SpotLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const k1 = useRef<DirectionalLight>(null)
  const k2 = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)
  useLayoutEffect(() => {
    const pm = new PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    gl.toneMapping = NeutralToneMapping
    gl.transmissionResolutionScale = 0.5
    const targets = [spot.current!.target, fill.current!.target]
    targets.forEach((t) => scene.add(t))
    return () => {
      targets.forEach((t) => scene.remove(t))
      scene.environment = null
      env.dispose()
      pm.dispose()
    }
  }, [gl, scene])
  useFrame(() => {
    const shot = pav.frame.shot
    scene.environmentIntensity = 0.55 * shot.amb
    camera.position.set(...shot.pos)
    camera.up.set(...(shot.up ?? [0, 1, 0]))
    camera.lookAt(...shot.target)
    const fov = (2 * Math.atan(12 / shot.lens)) / DEG
    if (Math.abs(camera.fov - fov) > 1e-6 || camera.near !== 0.02) {
      camera.fov = fov
      camera.near = 0.02
      camera.far = 60
      camera.updateProjectionMatrix()
    }
    hemi.current!.intensity = 0.75 * shot.amb
    k1.current!.intensity = 1.25 * shot.amb
    k2.current!.intensity = 0.55 * shot.amb
    // a soft fill from just above the camera lifts the exhibits' fronts without a hotspot
    fill.current!.position.set(shot.pos[0], shot.pos[1] + 1.2, shot.pos[2])
    fill.current!.target.position.set(...shot.target)
    fill.current!.target.updateMatrixWorld()
    fill.current!.intensity = 0.7 * shot.amb
    const s = spot.current!
    s.intensity = shot.spot
    s.angle = shot.spotAngle
    s.position.set(...shot.spotFrom)
    s.target.position.set(...shot.spotAt)
    s.target.updateMatrixWorld()
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#f6f8fc', '#1a2a4f', 0.75]} />
      <directionalLight ref={k1} position={[3, 6, 4]} color="#ffffff" />
      <directionalLight ref={k2} position={[-4, 4, -3]} color="#dfe8ff" />
      <directionalLight ref={fill} color="#f4f7ff" />
      <spotLight ref={spot} penumbra={0.75} decay={1.4} distance={0} color="#fbfdff" />
    </>
  )
}

export default function PavilionStage() {
  return (
    <SceneCanvas className="pavilion__canvas" fallback={null} onDemand camera={{ fov: 40, near: 0.02, far: 60 }} onCreated={() => ((window as unknown as { __pvReady?: boolean }).__pvReady = true)}>
      <color attach="background" args={['#0d1d40']} />
      <Bridge />
      <FrameCounter />
      <Rig />
      <Room />
      <Table />
      <Exhibits />
    </SceneCanvas>
  )
}
