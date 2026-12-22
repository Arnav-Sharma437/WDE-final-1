/**
 * Foundation for every React Three Fiber scene. Not a scene itself.
 *
 * - Caps the device pixel ratio (experience.maxDpr) to protect frame rate on high-density screens.
 * - Stops rendering while the canvas is off-screen or the tab is hidden.
 * - Renders only on demand when the visitor prefers reduced motion, or always when the scene asks
 *   for it (`onDemand`): scenes then call invalidate() whenever their state changes.
 * - Falls back to `fallback` (e.g. a pre-rendered still) when WebGL isn't available.
 * - The canvas is aria-hidden: a scene's meaning must also exist as real text in the page
 *   (DESIGN-SYSTEM.md §8).
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useThree, type CanvasProps } from '@react-three/fiber'
import { experience } from '../design-system/tokens'
import { useInViewport } from '../hooks/useInViewport'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery'
import { usePageVisible } from '../hooks/usePageVisible'
import { isWebGLAvailable } from '../utils/webgl'
import './scene-canvas.css'

type SceneCanvasProps = Omit<CanvasProps, 'dpr' | 'frameloop'> & {
  /** Shown instead of the canvas when WebGL is unavailable. */
  fallback: ReactNode
  /** Class for the sizing wrapper. The canvas fills it. */
  className?: string
  /** Render only when the scene calls invalidate() (scroll-driven scenes). */
  onDemand?: boolean
}

/** When rendering resumes (back in view, tab visible again), draw the current state once. */
function ResumeFrame({ frameloop }: { frameloop: CanvasProps['frameloop'] }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (frameloop !== 'never') invalidate()
  }, [frameloop, invalidate])
  return null
}

export function SceneCanvas({ fallback, className, children, gl, onDemand = false, ...canvasProps }: SceneCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inView = useInViewport(wrapperRef)
  const pageVisible = usePageVisible()
  const reducedMotion = usePrefersReducedMotion()

  const wrapperClass = className ? `scene-canvas ${className}` : 'scene-canvas'

  if (!isWebGLAvailable()) {
    return <div className={wrapperClass}>{fallback}</div>
  }

  const frameloop = !inView || !pageVisible ? 'never' : onDemand || reducedMotion ? 'demand' : 'always'

  return (
    <div ref={wrapperRef} className={wrapperClass} aria-hidden="true">
      <Canvas
        dpr={[1, experience.maxDpr]}
        frameloop={frameloop}
        gl={{ antialias: true, powerPreference: 'high-performance', ...(typeof gl === 'object' ? gl : {}) }}
        {...canvasProps}
      >
        <ResumeFrame frameloop={frameloop} />
        {children}
      </Canvas>
    </div>
  )
}
