/**
 * Concept 3 homepage services: the six services orbit the section title in 3D, passing in front of it and behind it.
 * - The orbit turns by itself; visitors turn it too: drag or swipe left/right (with a little momentum) or scroll
 *   sideways on a trackpad. Up/down page scrolling is never captured.
 * - Choosing a card swings it to the front and drops its categories down from it, inside the orbit; the other cards
 *   dim behind. Close, Escape or a click outside folds it back and the orbit carries on. Each category opens its page.
 * One rAF loop writes the card transforms; it stops when the section is off screen. Reduced motion: no drift.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { categoryPath, workFor } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'
import { Arrow } from '../c2/Arrow'

const N = chapters.length
const STEP = 360 / N
const ITEMS = chapters.map((c) => ({ chapter: c, service: getService(c.slug)!, cover: `/c2/covers/${c.slug}.webp` }))

export function ServiceOrbit() {
  const stage = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const closeBtn = useRef<HTMLButtonElement>(null)
  const motion = useRef({ angle: 0, target: null as number | null, hold: 0, vel: 0, dragged: false })
  const [open, setOpen] = useState<number | null>(null)
  const openRef = useRef<number | null>(null)
  openRef.current = open

  useEffect(() => {
    const sg = stage.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const m = motion.current
    let raf = 0
    let last = performance.now()
    let lastY = scrollY
    let visible = false
    let hover = false
    let drag: { x: number; start: number } | null = null

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min(64, now - last)
      last = now
      const dy = scrollY - lastY
      lastY = scrollY
      if (m.target !== null) {
        const d = m.target - m.angle
        m.angle += reduce ? d : d * 0.12
        if (Math.abs(d) < 0.05) {
          m.angle = m.target
          m.target = null
        }
      } else if (!drag && Math.abs(m.vel) > 0.01) {
        m.angle += m.vel // momentum after a drag or swipe
        m.vel *= 0.93
      } else if (!reduce && !hover && !drag && openRef.current === null && now > m.hold) {
        m.angle -= (dt / 1000) * 6 + dy * 0.06 // a full turn a minute, faster while the page scrolls
      }
      const w = sg.clientWidth
      const rx = Math.min(w * 0.4, 560)
      const rz = Math.min(w * 0.25, 220)
      const ry = sg.clientHeight * 0.16 // front cards swing below the title, back cards pass behind it
      cards.current.forEach((c, i) => {
        if (!c) return
        const a = ((i * STEP + m.angle) * Math.PI) / 180
        const depth = Math.cos(a) // 1 front … -1 back
        c.style.transform = `translate3d(${(Math.sin(a) * rx).toFixed(1)}px, ${(-depth * ry).toFixed(1)}px, ${(depth * rz).toFixed(1)}px)`
        c.style.zIndex = String(depth > -0.15 ? 30 + Math.round(depth * 10) : 5 + Math.round((depth + 1) * 5))
        c.style.opacity = (0.4 + 0.6 * ((depth + 1) / 2)).toFixed(3)
      })
      if (visible) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      kick()
    })
    io.observe(sg)

    // Turning the orbit by hand: drag/swipe sideways, or a sideways trackpad scroll.
    const down = (e: PointerEvent) => {
      if (openRef.current !== null || e.button > 0) return
      drag = { x: e.clientX, start: e.clientX }
      m.dragged = false
      m.vel = 0
      m.target = null
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      drag.x = e.clientX
      if (Math.abs(e.clientX - drag.start) > 6) m.dragged = true
      m.angle += dx * 0.3
      m.vel = dx * 0.3
      m.hold = performance.now() + 2500
    }
    const up = () => {
      drag = null
    }
    const wheel = (e: WheelEvent) => {
      if (openRef.current !== null || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      m.target = null
      m.angle -= e.deltaX * 0.2
      m.hold = performance.now() + 2500
    }
    // A drag that moved is not a click on the card under the pointer.
    const swallowClick = (e: MouseEvent) => {
      if (m.dragged) {
        e.stopPropagation()
        e.preventDefault()
        m.dragged = false
      }
    }
    const on = () => (hover = true)
    const off = () => (hover = false)
    sg.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    sg.addEventListener('wheel', wheel, { passive: false })
    sg.addEventListener('click', swallowClick, true)
    sg.addEventListener('pointerenter', on)
    sg.addEventListener('pointerleave', off)
    frame(performance.now())
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      sg.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      sg.removeEventListener('wheel', wheel)
      sg.removeEventListener('click', swallowClick, true)
      sg.removeEventListener('pointerenter', on)
      sg.removeEventListener('pointerleave', off)
    }
  }, [])

  /** Swing card i to the front (shortest way round) and drop its categories down. */
  const choose = useCallback((i: number) => {
    const m = motion.current
    const diff = ((((-i * STEP - m.angle) % 360) + 540) % 360) - 180
    m.target = m.angle + diff
    m.vel = 0
    setOpen(i)
  }, [])

  const close = useCallback(() => {
    const i = openRef.current
    setOpen(null)
    motion.current.hold = performance.now() + 1500
    if (i !== null) requestAnimationFrame(() => cards.current[i]?.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    if (open === null) return
    closeBtn.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, close])

  const it = open === null ? null : ITEMS[open]
  return (
    <section id="services" className="c3-orbit" aria-labelledby="c3-orbit-h">
      <div
        ref={stage}
        className={`c3-orbit__stage${it ? ' is-open' : ''}`}
        onClick={(e) => {
          if (it && !(e.target as HTMLElement).closest('.c3-drop, .c3-orb')) close()
        }}
      >
        <h2 id="c3-orbit-h" className="c3-orbit__h">
          Six services, <em>one</em> studio.
        </h2>
        <ul className="c3-orbit__ring" role="list" aria-label="Choose a service (drag or swipe to turn)">
          {ITEMS.map((x, i) => (
            <li key={x.chapter.slug}>
              <button
                ref={(n) => {
                  cards.current[i] = n
                }}
                type="button"
                className={`c3-orb${i === open ? ' is-on' : ''}`}
                aria-expanded={i === open}
                aria-controls="c3-drop"
                onClick={() => (i === open ? close() : choose(i))}
              >
                <img src={x.cover} width={1200} height={1500} alt="" loading="lazy" decoding="async" draggable={false} />
                <span>{x.service.shortName}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="c3-orbit__hint" aria-hidden="true">
          Drag to turn · tap a service
        </p>

        {it && (
          <div id="c3-drop" className="c3-drop" role="region" aria-label={`${it.service.name}: categories`} key={it.chapter.slug}>
            <div className="c3-drop__head">
              <h3>{it.service.name}</h3>
              <button ref={closeBtn} type="button" className="c3-drop__close" onClick={close} aria-label="Close">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <ul className="c3-drop__list" role="list">
              {workFor(it.chapter.slug).map((w, k) => (
                <li key={w.id} style={{ '--k': k } as React.CSSProperties}>
                  <Link to={categoryPath(w)} className="c3-drop__item">
                    <img src={w.image} width={1600} height={1600} alt="" decoding="async" style={w.focus ? { objectPosition: w.focus } : undefined} />
                    <span className="c3-drop__name">{w.category}</span>
                    <span className="c3-drop__label">{w.label}</span>
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to={servicePath(it.chapter.slug)} className="c3-btn c3-drop__go">
              Customise &amp; price {it.service.shortName} <Arrow />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
