import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Minimal, high-end 3D ambient background for Studio We Do Effects (London Creative Marketing Agency).
 * Features subtle volumetric studio lighting auras and ultra-fine microscopic dust particles
 * with organic 3D parallax. No wireframe grids or sci-fi circles — pure minimal luxury aesthetic.
 */
export function Services3DBackground() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // WebGL availability check
    try {
      const testCanvas = document.createElement('canvas')
      if (!window.WebGLRenderingContext || (!testCanvas.getContext('webgl') && !testCanvas.getContext('experimental-webgl'))) {
        return
      }
    } catch {
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000)
    camera.position.set(0, 0, 24)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    container.appendChild(renderer.domElement)

    // ── 1. Soft Volumetric Studio Lighting Auras (No Grids, No Lines) ──
    const auraGroup = new THREE.Group()

    // Helper to generate soft radial gradient texture for pure ambient light
    const createAuraTexture = (r: number, g: number, b: number, intensity: number) => {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext('2d')
      if (ctx) {
        const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${intensity})`)
        grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${intensity * 0.45})`)
        grad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${intensity * 0.12})`)
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 128, 128)
      }
      return new THREE.CanvasTexture(canvas)
    }

    // Aura 1: Deep Royal Sapphire glow (top-left studio light)
    const texSapphire = createAuraTexture(0, 75, 220, 0.28)
    const matSapphire = new THREE.MeshBasicMaterial({
      map: texSapphire,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const auraSapphire = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), matSapphire)
    auraSapphire.position.set(-9, 5, -6)
    auraGroup.add(auraSapphire)

    // Aura 2: Refined Cyan / Teal specular glow (right ambient fill)
    const texCyan = createAuraTexture(0, 195, 235, 0.22)
    const matCyan = new THREE.MeshBasicMaterial({
      map: texCyan,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const auraCyan = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), matCyan)
    auraCyan.position.set(11, -4, -8)
    auraGroup.add(auraCyan)

    // Aura 3: Deep Navy base bloom (lower center depth)
    const texNavy = createAuraTexture(20, 45, 110, 0.25)
    const matNavy = new THREE.MeshBasicMaterial({
      map: texNavy,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const auraNavy = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), matNavy)
    auraNavy.position.set(0, -8, -12)
    auraGroup.add(auraNavy)

    scene.add(auraGroup)

    // ── 2. Delicate Microscopic Studio Light Dust (Small, Minimal, Elegant) ──
    const dustCount = 180
    const dustPos = new Float32Array(dustCount * 3)
    const dustColors = new Float32Array(dustCount * 3)

    const colorCyan = new THREE.Color(0x00d4ff)
    const colorWhite = new THREE.Color(0xffffff)
    const colorSapphire = new THREE.Color(0x38bdf8)

    for (let i = 0; i < dustCount; i++) {
      const i3 = i * 3
      dustPos[i3] = (Math.random() - 0.5) * 45
      dustPos[i3 + 1] = (Math.random() - 0.5) * 35
      dustPos[i3 + 2] = (Math.random() - 0.5) * 20

      const rand = Math.random()
      const c = rand < 0.45 ? colorCyan : rand < 0.8 ? colorSapphire : colorWhite
      dustColors[i3] = c.r
      dustColors[i3 + 1] = c.g
      dustColors[i3 + 2] = c.b
    }

    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3))

    // Tiny micro-dot texture
    const dCanvas = document.createElement('canvas')
    dCanvas.width = 16
    dCanvas.height = 16
    const dCtx = dCanvas.getContext('2d')
    if (dCtx) {
      const grad = dCtx.createRadialGradient(8, 8, 0, 8, 8, 8)
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
      grad.addColorStop(0.4, 'rgba(0, 212, 255, 0.45)')
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      dCtx.fillStyle = grad
      dCtx.fillRect(0, 0, 16, 16)
    }
    const dustTex = new THREE.CanvasTexture(dCanvas)

    const dustMat = new THREE.PointsMaterial({
      size: 0.38, // Small, subtle, elegant micro-dust
      map: dustTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const dust = new THREE.Points(dustGeo, dustMat)
    scene.add(dust)

    // ── 3. Smooth Mouse Parallax Tracking ──
    let targetMouseX = 0
    let targetMouseY = 0
    let currentMouseX = 0
    let currentMouseY = 0

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    // ── 4. Resize Handling ──
    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    const ro = new ResizeObserver(handleResize)
    ro.observe(container)

    // ── 5. Visibility Gating ──
    let isVisible = false
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false
      },
      { threshold: 0.01 },
    )
    io.observe(container)

    // ── 6. Animation Loop ──
    let animId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      if (!isVisible) return

      const elapsed = clock.getElapsedTime()

      // Smooth inertia lerp for organic agency feel
      currentMouseX += (targetMouseX - currentMouseX) * 0.035
      currentMouseY += (targetMouseY - currentMouseY) * 0.035

      // Gentle floating animation of studio auras
      auraSapphire.position.x = -9 + Math.sin(elapsed * 0.25) * 1.5 + currentMouseX * 1.8
      auraSapphire.position.y = 5 + Math.cos(elapsed * 0.3) * 1.2 - currentMouseY * 1.4

      auraCyan.position.x = 11 + Math.cos(elapsed * 0.2) * 1.6 + currentMouseX * 2.2
      auraCyan.position.y = -4 + Math.sin(elapsed * 0.28) * 1.4 - currentMouseY * 1.6

      auraNavy.position.y = -8 + Math.sin(elapsed * 0.18) * 0.8

      // Slow drift of tiny dust particles
      dust.rotation.y = elapsed * 0.008 + currentMouseX * 0.15
      dust.rotation.x = Math.sin(elapsed * 0.006) * 0.04 - currentMouseY * 0.1

      // Camera parallax
      camera.position.x = currentMouseX * 1.6
      camera.position.y = -currentMouseY * 1.2
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', handleMouseMove)
      ro.disconnect()
      io.disconnect()
      texSapphire.dispose()
      matSapphire.dispose()
      texCyan.dispose()
      matCyan.dispose()
      texNavy.dispose()
      matNavy.dispose()
      dustGeo.dispose()
      dustMat.dispose()
      dustTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="services-index__canvas-wrap"
      aria-hidden="true"
    />
  )
}
