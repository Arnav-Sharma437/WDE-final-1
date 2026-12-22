/**
 * Concept 02 homepage: ONE continuous experience on a dark, cinematic stage.
 *
 *  1. Hook. The headline sits at the centre; the six services circle it at exactly equal spacing (60°), turning
 *     slowly and tilting with the pointer. No outline is drawn: the work itself makes the circle.
 *  2. Scroll. The headline fades out completely within the first moments of scrolling (before anything moves
 *     near it); the circle then unfolds into a curved 3D gallery, and each further scroll step turns the next
 *     service to the front.
 *  3. Click any service (in the circle or the gallery): its card grows, right here on the homepage, into the
 *     Service Explorer, an image accordion of that service's categories (content/c2/work.ts). Choosing a category
 *     opens its page (/services/<service>/<category>). "All services" or Escape folds the explorer back.
 *
 * The six sit on an ellipse spaced by ARC LENGTH, so the gaps between neighbours are equal: wide across a laptop
 * screen, a circle on tablets, taller than wide on phones.
 *
 * One requestAnimationFrame loop writes each card's transform directly (no React re-render per frame); React
 * only re-renders when the front service changes. Reduced motion: no drifting, tilting or smoothing.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { workFor } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'
import { Arrow } from './Arrow'
import { CategoryAccordion } from './CategoryAccordion'

const N = chapters.length
const items = chapters.map((c) => ({ chapter: c, service: getService(c.slug)!, cover: `/c2/covers/${c.slug}.webp` }))

const FADE_END = 0.025 // the headline is gone by here (about 100px of scrolling)…
const MORPH = [FADE_END, 0.17] as const // …before the orbit starts unfolding into the gallery (never both at once)
const GALLERY_END = 0.95
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Angles along an ellipse at equal arc-length steps: angleAt(u) for u in [0, 1). */
function arcTable(rx: number, ry: number, n = 720) {
  const len = [0]
  for (let k = 1; k <= n; k++) {
    const a0 = ((k - 1) / n) * Math.PI * 2
    const a1 = (k / n) * Math.PI * 2
    len.push(len[k - 1] + Math.hypot(rx * (Math.cos(a1) - Math.cos(a0)), ry * (Math.sin(a1) - Math.sin(a0))))
  }
  const total = len[n]
  return (u: number) => {
    const target = (((u % 1) + 1) % 1) * total
    let lo = 0
    let hi = n
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (len[mid] <= target) lo = mid
      else hi = mid
    }
    const f = (target - len[lo]) / (len[hi] - len[lo] || 1)
    return ((lo + f) / n) * Math.PI * 2
  }
}

export function OrbitExperience() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLLIElement | null)[]>([])
  const [active, setActive] = useState(0)
  const [phase, setPhase] = useState<'hook' | 'gallery'>('hook')
  const [explore, setExplore] = useState<number | null>(null)
  const st = useRef({ active: 0, phase: 'hook' as 'hook' | 'gallery' })

  useEffect(() => {
    const el = section.current
    const sg = stage.current
    const rg = ring.current
    if (!el || !sg || !rg) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let spin = 0 // idle rotation of the orbit (turns)
    let arc = { rx: 0, ry: 0, at: (u: number) => u * Math.PI * 2 }
    let last = performance.now()
    let cur = { b: 0, f: 0 }
    let tilt = { x: 0, y: 0 }
    let aim = { x: 0, y: 0 }
    let visible = true

    const progress = () => {
      // Measured from where the stage sticks (under the header), so the very first pixel of scrolling counts.
      const travel = el.offsetHeight - sg.offsetHeight
      return travel > 0 ? clamp((parseFloat(getComputedStyle(sg).top) - el.getBoundingClientRect().top) / travel) : 0
    }

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min(64, now - last)
      last = now
      const reduce = still.matches
      const p = progress()
      const tb = ease((p - MORPH[0]) / (MORPH[1] - MORPH[0]))
      const tf = clamp((p - MORPH[1]) / (GALLERY_END - MORPH[1])) * (N - 1)
      const k = reduce ? 1 : 0.12
      cur = { b: cur.b + (tb - cur.b) * k, f: cur.f + (tf - cur.f) * k }
      if (Math.abs(tb - cur.b) < 0.0005) cur.b = tb
      if (Math.abs(tf - cur.f) < 0.0005) cur.f = tf
      if (!reduce) spin += (dt / 1000 / 70) * (1 - cur.b) // one turn every 70 s, easing to a stop
      tilt = reduce ? { x: 0, y: 0 } : { x: tilt.x + (aim.x - tilt.x) * 0.06, y: tilt.y + (aim.y - tilt.y) * 0.06 }

      const W = sg.clientWidth
      const H = sg.clientHeight
      const wide = W >= 1024
      const cardW = wide ? Math.min(W * 0.26, H * 0.46) : Math.min(W * 0.62, H * 0.42)
      const orbitW = wide ? Math.min(H * 0.21, W * 0.13) : W * 0.17 // card width in the orbit
      const small = orbitW / cardW
      // Wide: an ellipse across the screen; narrow: a circle, or a tall ellipse on phones (portrait), so the
      // cards stay on screen and clear of the headline.
      const rx = wide ? Math.min(W * 0.37, W / 2 - orbitW * 0.75) : Math.min(W * 0.44, H * 0.34, W / 2 - orbitW / 2 - 6)
      const ry = wide ? H * 0.3 : Math.min(H * 0.34, rx * 1.5)
      if (rx !== arc.rx || ry !== arc.ry) arc = { rx, ry, at: arcTable(rx, ry) }
      const step = (wide ? 34 : 42) * (Math.PI / 180)
      const Rc = cardW * (wide ? 2.2 : 2)
      const gy = -H * (wide ? 0.05 : 0.07)

      cards.current.forEach((c, i) => {
        if (!c) return
        const a = arc.at(spin + i / N + 0.75) // starts with Branding at the top
        const depth = wide ? Math.sin(a) : 0 // −1 top (further away) … 1 bottom (nearer)
        const th = (i - cur.f) * step
        const x = lerp(Math.cos(a) * rx, Math.sin(th) * Rc, cur.b)
        const y = lerp(Math.sin(a) * ry, gy, cur.b)
        const z = lerp(0, -Rc * (1 - Math.cos(th)), cur.b)
        const rot = lerp(0, (-th * 180) / Math.PI, cur.b)
        const s = lerp(small * (1 + depth * 0.08), 1, cur.b)
        const front = Math.cos(th)
        c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`
        c.style.zIndex = String(Math.round(lerp(20 + depth * 10, 10 + front * 50, cur.b)))
        c.style.setProperty('--s', s.toFixed(4))
        c.style.opacity = String(lerp(1, clamp(0.25 + front * 0.9), cur.b).toFixed(3))
        c.style.setProperty('--w', `${cardW.toFixed(1)}px`)
      })
      rg.style.transform = `rotateX(${(tilt.y * 7 * (1 - cur.b)).toFixed(2)}deg) rotateY(${(tilt.x * -9 * (1 - cur.b)).toFixed(2)}deg)`
      sg.style.setProperty('--hook', String(clamp(1 - p / FADE_END).toFixed(3)))
      sg.style.setProperty('--b', cur.b.toFixed(4))

      const ph = cur.b > 0.6 ? 'gallery' : 'hook'
      if (ph !== st.current.phase) {
        st.current.phase = ph
        setPhase(ph)
      }
      const act = Math.round(cur.f)
      if (act !== st.current.active) {
        st.current.active = act
        setActive(act)
      }
      const settling = cur.b !== tb || cur.f !== tf || Math.abs(aim.x - tilt.x) > 0.001 || Math.abs(aim.y - tilt.y) > 0.001
      if (visible && (settling || (!reduce && cur.b < 1))) raf = requestAnimationFrame(frame)
    }
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = sg.getBoundingClientRect()
      aim = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
      tick()
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) tick()
    })
    io.observe(el)
    tick()
    window.addEventListener('scroll', tick, { passive: true })
    window.addEventListener('resize', tick)
    sg.addEventListener('pointermove', onPointer)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('scroll', tick)
      window.removeEventListener('resize', tick)
      sg.removeEventListener('pointermove', onPointer)
    }
  }, [])

  /** Scroll so that service i is at the front of the gallery. */
  const goTo = useCallback((i: number) => {
    const el = section.current
    const sg = stage.current
    if (!el || !sg) return
    const travel = el.offsetHeight - sg.offsetHeight
    const p = MORPH[1] + (clamp(i, 0, N - 1) / (N - 1)) * (GALLERY_END - MORPH[1]) + 0.002
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    window.scrollTo({ top: Math.round(el.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(sg).top) + travel * p), behavior })
  }, [])

  const fromRect = useCallback(() => (explore === null ? null : (cards.current[explore]?.querySelector('button')?.getBoundingClientRect() ?? null)), [explore])

  const cur = items[active]
  return (
    <section ref={section} className="ox" aria-label="Make your next big idea impossible to ignore">
      <div ref={stage} className={`ox__stage is-${phase}${explore !== null ? ' is-exploring' : ''}`}>
        <div className="ox__bg" aria-hidden="true">
          <img className="ox__ribbon" src="/c2/brand/ribbons-a.webp" width={1492} height={1054} alt="" />
          <span className="ox__glow" />
          <span className="ox__floor" />
        </div>

        <h1 className="ox__hook">
          <span className="ox__l1">Make your next</span>
          <span className="ox__l2">big idea</span>
          <span className="ox__l3">impossible</span>
          <span className="ox__l4">to ignore.</span>
        </h1>

        <div className="ox__scene">
          <div ref={ring} className="ox__ring">
            <ul className="ox__cards" role="list" aria-label="Our six services. Select one to explore its work.">
              {items.map((it, i) => (
                <li
                  key={it.chapter.slug}
                  ref={(n) => {
                    cards.current[i] = n
                  }}
                  className={`ox__card${phase === 'gallery' && i === active ? ' is-active' : ''}`}
                >
                  <button type="button" className="ox__cardbtn" onClick={() => setExplore(i)} aria-haspopup="dialog" data-slug={it.chapter.slug}>
                    <img src={it.cover} width={1200} height={1500} alt="" loading={i < 3 ? 'eager' : 'lazy'} decoding="async" />
                    <span className="ox__tag">
                      <span>{it.service.number}</span> {it.service.shortName}
                    </span>
                    <span className="visually-hidden">: explore the work</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="ox__caption" aria-live="polite" inert={phase !== 'gallery' ? true : undefined}>
          <p className="ox__count">
            {cur.service.number} <span>/ 0{N}</span>
          </p>
          <p className="ox__name" key={cur.chapter.slug}>
            {cur.service.name}
          </p>
          <p className="ox__hint">Select the image to explore</p>
        </div>

        <ol className="ox__dots" aria-label="Go to a service" inert={phase !== 'gallery' ? true : undefined}>
          {items.map((it, i) => (
            <li key={it.chapter.slug}>
              <button type="button" className={i === active ? 'is-active' : undefined} aria-current={i === active ? 'step' : undefined} aria-label={it.service.name} onClick={() => goTo(i)} />
            </li>
          ))}
        </ol>
        <p className="ox__scrollcue" aria-hidden="true">
          Scroll
        </p>
      </div>

      {explore !== null && (
        <ServiceExplorer
          index={explore}
          onSwitch={setExplore}
          onClose={() => {
            const i = explore
            setExplore(null)
            requestAnimationFrame(() => cards.current[i]?.querySelector('button')?.focus({ preventScroll: true }))
          }}
          fromRect={fromRect}
        />
      )}
    </section>
  )
}

/**
 * The Service Explorer: a full-screen dark chapter lit by the chosen service's own image, with an image accordion
 * of its categories on glass; each category leads to its own page. On open the chosen card grows into the first panel; Escape or "All services" closes.
 */
function ServiceExplorer({ index, onSwitch, onClose, fromRect }: { index: number; onSwitch: (i: number) => void; onClose: () => void; fromRect: () => DOMRect | null }) {
  const it = items[index]
  const projects = workFor(it.chapter.slug)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const first = useRef(true)
  const closing = useRef(false)

  useEffect(() => {
    document.documentElement.classList.add('explorer-open')
    return () => document.documentElement.classList.remove('explorer-open')
  }, [])

  // The morph: the chosen card becomes the open panel (first open only); the other panels cascade in.
  useLayoutEffect(() => {
    const ul = list.current
    const dlg = root.current
    if (!ul || !dlg) return
    dlg.querySelector<HTMLElement>('.sx__back')?.focus({ preventScroll: true })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const panels = [...ul.querySelectorAll<HTMLElement>('.cacc__panel')]
    const from = first.current ? fromRect() : null
    first.current = false
    dlg.querySelector('.sx__bg')?.animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    const p0 = panels[0]
    if (from && p0) {
      const to = p0.getBoundingClientRect()
      p0.animate(
        [
          { transformOrigin: 'top left', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transformOrigin: 'top left', transform: 'none' },
        ],
        { duration: 760, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }
    panels.slice(from ? 1 : 0).forEach((p, k) =>
      p.animate([{ opacity: 0, transform: 'translateX(80px) scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: (from ? 260 : 0) + k * 80, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }),
    )
    dlg.querySelectorAll<HTMLElement>('.sx__reveal').forEach((h, k) => h.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 160 + k * 70, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }))
  }, [index, fromRect])

  const close = useCallback(() => {
    if (closing.current) return
    const dlg = root.current
    if (!dlg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose()
    closing.current = true
    const p0 = list.current?.querySelector<HTMLElement>('.cacc__panel')
    const to = fromRect()
    if (p0 && to) {
      const r = p0.getBoundingClientRect()
      p0.animate([{ transformOrigin: 'top left', transform: 'none' }, { transformOrigin: 'top left', transform: `translate(${to.left - r.left}px, ${to.top - r.top}px) scale(${to.width / r.width}, ${to.height / r.height})` }], { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' })
    }
    dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.then(onClose)
  }, [onClose, fromRect])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (e.key === 'Tab' && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')].filter((x) => x.offsetParent !== null)
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <div ref={root} className="sx" role="dialog" aria-modal="true" aria-labelledby="sx-h">
      <div className="sx__bg" aria-hidden="true">
        <img key={it.cover} src={it.cover} width={1200} height={1500} alt="" />
      </div>
      <div className="sx__inner">
        <div className="sx__bar sx__reveal">
          <button type="button" className="sx__back" onClick={close}>
            <Arrow left /> All services
          </button>
          <nav className="sx__switch" aria-label="Other services">
            {items.map((x, i) => (
              <button key={x.chapter.slug} type="button" className={i === index ? 'is-active' : undefined} aria-current={i === index ? 'true' : undefined} onClick={() => onSwitch(i)}>
                {x.service.shortName}
              </button>
            ))}
          </nav>
        </div>
        <div className="sx__head">
          <p className="sx__count sx__reveal">
            {it.service.number} <span>/ 0{N}</span>
          </p>
          <h2 id="sx-h" className="sx__h sx__reveal" key={it.chapter.slug}>
            {it.service.name}
          </h2>
          <Link to={servicePath(it.chapter.slug)} className="sx__go sx__reveal">
            Customise &amp; price <Arrow />
          </Link>
        </div>
        <CategoryAccordion key={it.chapter.slug} ref={list} items={projects} idBase={`sx-${it.chapter.slug}`} className="sx__acc" />
      </div>
    </div>
  )
}
