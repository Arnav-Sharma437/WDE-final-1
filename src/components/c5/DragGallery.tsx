/**
 * Concept 5 Work page: every project laid out on an endless sheet you drag in any direction (mouse, finger or the
 * trackpad's scroll). The grid repeats in both directions, so there is no edge. A click without a drag opens the
 * project; arrow keys pan, and tabbing to a project brings it into view.
 */
import { useEffect, useRef } from 'react'
import type { WorkItem } from '../../content/c2/work'

const COLS = 5

export function DragGallery({ items, onOpen }: { items: readonly WorkItem[]; onOpen: (w: WorkItem) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current!
    const tiles = [...el.querySelectorAll<HTMLElement>('.c5g-tile')]
    const rows = Math.ceil(items.length / COLS)
    let x = 0
    let y = 0
    let vx = 0
    let vy = 0
    let raf = 0
    let drag: { px: number; py: number; moved: number } | null = null
    const step = () => {
      const w = el.clientWidth < 700 ? 200 : 300 // tile pitch, in pixels
      const h = w * 1.25
      const W = COLS * w
      const H = rows * h
      tiles.forEach((t, i) => {
        const col = i % COLS
        const row = Math.floor(i / COLS)
        // Wrap each tile into the band around the screen, so the sheet never ends.
        const tx = ((((col * w + x) % W) + W) % W) - w
        const ty = ((((row * h + y + (col % 2) * h * 0.35) % H) + H) % H) - h
        t.style.transform = `translate3d(${tx}px, ${ty}px, 0)`
        t.style.width = `${w - 24}px`
      })
    }
    const loop = () => {
      if (!drag) {
        x += vx
        y += vy
        vx *= 0.93
        vy *= 0.93
      }
      step()
      raf = Math.abs(vx) + Math.abs(vy) > 0.05 || drag ? requestAnimationFrame(loop) : 0
    }
    const kick = () => void (raf ||= requestAnimationFrame(loop))
    const down = (e: PointerEvent) => {
      drag = { px: e.clientX, py: e.clientY, moved: 0 }
      el.setPointerCapture(e.pointerId)
      kick()
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.px
      const dy = e.clientY - drag.py
      drag = { px: e.clientX, py: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
      x += dx
      y += dy
      vx = dx
      vy = dy
    }
    const up = () => {
      el.dataset.dragged = drag && drag.moved > 6 ? 'yes' : ''
      drag = null
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      vx -= e.deltaX * 0.08
      vy -= e.deltaY * 0.08
      kick()
    }
    const key = (e: KeyboardEvent) => {
      const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (!k) return
      e.preventDefault()
      vx += k[0] * 14
      vy += k[1] * 14
      kick()
    }
    step()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('keydown', key)
    addEventListener('resize', step)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('keydown', key)
      removeEventListener('resize', step)
    }
  }, [items])

  return (
    <div ref={box} className="c5g" role="region" aria-label="Projects. Drag, scroll or use the arrow keys to explore." tabIndex={0}>
      {items.map((w) => (
        <button
          key={w.id}
          type="button"
          className="c5g-tile"
          // A drag that ends on a tile is not a click.
          onClick={() => box.current!.dataset.dragged !== 'yes' && onOpen(w)}
          onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}
        >
          <img src={w.image} width={1600} height={1600} alt="" draggable={false} loading="lazy" decoding="async" />
          <span className="c5g-cap">
            <span>{w.title}</span>
            <small>
              {w.category} · {w.label}
            </small>
          </span>
        </button>
      ))}
    </div>
  )
}
