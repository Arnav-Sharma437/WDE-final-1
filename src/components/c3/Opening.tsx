/**
 * Concept 3 opening: a camera iris (the studio's mark is a camera) over the homepage hero.
 * The seven blades start almost closed around a small window onto the work; about one screen of scrolling turns
 * and opens them until the hero stands clear, then the page scrolls on. "Skip intro" or tabbing into the hero
 * jumps straight to the open state. No script or reduced motion: no iris at all (CSS needs html.js), hero visible.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { workById } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'

const BLADES = 7
const REEL = chapters.map((c) => ({ slug: c.slug, service: getService(c.slug)!, cover: `/c2/covers/${c.slug}.webp`, work: workById(c.cover)! }))
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function Opening() {
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(0)
  const [open, setOpen] = useState(false)

  // The reel behind the headline: one piece of work at a time.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => !document.hidden && setNow((i) => (i + 1) % REEL.length), 5000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const el = box.current!
    const sg = stage.current!
    const ln = lens.current!
    let raf = 0
    let wasOpen = false
    const update = () => {
      raf = 0
      const travel = el.offsetHeight - sg.offsetHeight
      const p = travel > 0 ? clamp01((parseFloat(getComputedStyle(sg).top) - el.getBoundingClientRect().top) / travel) : 1
      const e = p ** 1.6 // the aperture opens slowly, then floods
      const r0 = Math.min(sg.clientWidth, sg.clientHeight) * 0.09
      const r1 = Math.hypot(sg.clientWidth, sg.clientHeight) * 0.62
      ln.style.setProperty('--r', `${(r0 + (r1 - r0) * e).toFixed(1)}px`)
      ln.style.setProperty('--spin', `${(e * 52).toFixed(2)}deg`)
      ln.style.setProperty('--p', p.toFixed(3))
      const isOpen = p > 0.995
      if (isOpen !== wasOpen) {
        wasOpen = isOpen
        setOpen(isOpen)
      }
    }
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', tick, { passive: true })
    addEventListener('resize', tick)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', tick)
      removeEventListener('resize', tick)
    }
  }, [])

  /** Jump to the end of the opening (the hero fully revealed). */
  const skip = () => {
    const el = box.current!
    const sg = stage.current!
    const top = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(sg).top) + (el.offsetHeight - sg.offsetHeight)
    scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const cur = REEL[now]
  return (
    <div ref={box} className="c3-open">
      <div ref={stage} className="c3-open__stage">
        <section className="c3-hero" aria-labelledby="c3-hero-h" onFocus={() => !open && skip()}>
          <div className="c3-hero__reel" aria-hidden="true">
            {REEL.map((r, i) => (
              <img key={r.slug} src={r.cover} width={1200} height={1500} alt="" className={i === now ? 'is-on' : undefined} fetchPriority={i === 0 ? 'high' : 'low'} decoding="async" />
            ))}
          </div>
          <p className="c3-hero__now">
            {cur.service.shortName} <small>{cur.work.label}</small>
          </p>
          <div className="c3-hero__copy">
            <h1 id="c3-hero-h" className="c3-hero__h">
              <span className="c3-hero__small">Make your next big idea</span> <em>impossible</em> <span className="c3-hero__end">to ignore.</span>
            </h1>
            <nav className="c3-pick" aria-labelledby="c3-pick-h">
              <p id="c3-pick-h" className="c3-pick__q">
                What do you need?
              </p>
              <ul role="list">
                {REEL.map((r) => (
                  <li key={r.slug}>
                    <Link to={servicePath(r.slug)}>{r.service.shortName}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </section>

        <div ref={lens} className="lens" aria-hidden="true" data-open={open || undefined}>
          {Array.from({ length: BLADES }, (_, k) => (
            <span key={k} className="lens__blade" style={{ '--a': `${(k * 360) / BLADES}deg` } as React.CSSProperties} />
          ))}
          <span className="lens__rim" />
          <p className="lens__cue">Scroll to open</p>
        </div>
        {!open && (
          <button type="button" className="lens__skip" onClick={skip}>
            Skip intro
          </button>
        )}
      </div>
    </div>
  )
}
