/**
 * Concept 4 homepage journey: one blank sheet stays on screen while the page scrolls, and becomes each service in
 * turn: printed (Branding), folded into a box (Packaging), opened as a poster (Graphic), shrunk to a phone (Digital &
 * Social), widened to a browser (Websites), raised as a billboard (Ads) and finally the "Start a project" button.
 *
 * The services are ordinary sections in normal page flow, their text alternating left and right. The sheet is a
 * decorative sticky layer that crosses to the opposite side each time, driven by one scrubbed GSAP timeline. Without script or with reduced motion
 * there is no sheet: every section shows a still picture instead.
 *
 * Timeline time = scroll distance in screens. Sections are STEP screens tall; section i settles at i × STEP and stays
 * put for STEP - 1 screens, so every stage can be read before the next change.
 */
import { useRef } from 'react'
import { Link } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { getService, servicePath } from '../../content/services'
import { gsap, useGSAP } from '../../lib/gsap'
import { Arrow } from '../c2/Arrow'
import { Logo } from '../brand/Logo'
import { Eye } from './Eye'

/** Screens of scrolling per section. Keep in step with --c4-step in c4.css. */
const STEP = 2.8
/** How much slower the changes run than they are written below: each one takes about a screen and a half of scrolling. */
const SLOW = 1.9
/** Screens before a section settles that its change begins. */
const LEAD = 1.85
/** Height of the closing section in screens (.c4-end in c4.css). */
const END = 1.4
/** Phones and upright tablets: sheet on top, name and text below it (the same query as c4.css). */
const STACKED = '(max-aspect-ratio: 5/6)'
const GROUNDS = ['#087bee', '#d3d7df', '#ffffff', '#087bee', '#123fa8', '#07152e', '#050609', '#087bee']

export function SheetJourney() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(root)
        const one = (sel: string) => root.current!.querySelector<HTMLElement>(sel)!
        const vw = () => document.documentElement.clientWidth
        const vh = () => one('.c4-stage').offsetHeight
        const stacked = () => matchMedia(STACKED).matches

        const barBottom = () => parseFloat(getComputedStyle(one('.c4-copy')).paddingTop)
        /** The half of the screen the sheet works in. Side by side it takes the column beside the text (on the right for
         *  odd sections, on the left for even ones); stacked, it takes the space above the highest of the names. */
        const area = () => {
          const top = barBottom()
          if (stacked()) {
            const bottom = Math.min(...q('.c4-text').map((t) => (t as HTMLElement).offsetTop)) - 16
            return { mid: (top + bottom) / 2 - vh() / 2, height: bottom - top, width: vw() * 0.72, shift: vw() * 0.07 }
          }
          const text = one('.c4-text')
          const copy = text.parentElement!
          const content = copy.clientWidth - 2 * parseFloat(getComputedStyle(copy).paddingLeft)
          return { mid: top / 2 - 8, height: vh() - top - 16, width: text.offsetWidth * 0.94, shift: (content - text.offsetWidth) / 2 }
        }
        /** Zigzag: where the sheet stands for section i. */
        const side = (i: number) => () => (i % 2 ? 1 : -1) * area().shift
        /** Largest size of this shape that fits the area; `room` is the share of its width the shape may take. */
        const fit = (aspect: number, scale = 1, room = 1) => {
          const h = Math.min(area().height * 0.78 * scale, (area().width * room) / aspect)
          return { width: h * aspect, height: h }
        }
        const size = (aspect: number, scale?: number, room?: number) => ({ width: () => fit(aspect, scale, room).width, height: () => fit(aspect, scale, room).height })
        /** First screen: the sheet takes the space the headline leaves, so the two never touch. */
        const hook = () => {
          const h = one('.c4-hook__text')
          const copy = one('.c4-copy--hook')
          const edge = parseFloat(getComputedStyle(copy).paddingRight)
          const top = barBottom()
          // The tilt makes the sheet about a quarter wider and a sixth taller than its size.
          const free = stacked() ? { l: 0, r: vw(), t: top, b: h.offsetTop } : { l: copy.offsetLeft + h.offsetLeft + h.offsetWidth, r: vw() - edge * 0.5, t: top, b: vh() }
          const height = Math.min(((free.b - free.t) * 0.86) / 1.17, ((free.r - free.l) * 0.9) / 1.25 / 0.72)
          // Beside the headline it stands at the far right; above it, in the middle.
          const x = stacked() ? 0 : free.r - (height * 0.72 * 1.25) / 2 - vw() / 2
          return { height, width: height * 0.72, x, y: (free.t + free.b) / 2 - vh() / 2 }
        }

        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 1.1, invalidateOnRefresh: true },
        })
        const sheet = q('.sheet')
        /** The change into section i, written at its natural speed and stretched by SLOW. */
        const change = (i: number, build: (t: gsap.core.Timeline) => void) => {
          const t = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: 0.9 } })
          build(t)
          tl.add(t.timeScale(1 / SLOW), i * STEP - LEAD)
        }
        const show = (t: gsap.core.Timeline, sel: string, when: number, duration = 0.5) => t.to(q(sel), { clipPath: 'inset(0% 0% 0% 0%)', duration, ease: 'sine.inOut' }, when)

        gsap.set(sheet, { visibility: 'visible', width: () => hook().width, height: () => hook().height, xPercent: -50, yPercent: -50, x: () => hook().x, y: () => hook().y, rotationX: 10, rotationY: -20, rotationZ: 7, borderRadius: 4 })
        gsap.set(q('.sheet__face > :not(.sheet__paper)'), { clipPath: 'inset(0% 0% 100% 0%)' })
        gsap.set(q('.flap--l, .flap--r'), { scaleX: 0 })
        gsap.set(q('.flap--t, .flap--b'), { scaleY: 0 })
        gsap.set(q('.sheet__leg'), { scaleY: 0 })

        // Ground colour. Each text clears before the sheet sets off, and the next one slides in from its own side once
        // the sheet has crossed, so nothing ever passes over the words.
        GROUNDS.forEach((c, i) => i && tl.to(root.current, { backgroundColor: c, duration: 0.9, ease: 'none' }, i * STEP - 1.3))
        q('.c4-text, .c4-hook__text').forEach((el, i) => {
          if (i) tl.fromTo(el, { opacity: 0, x: () => (stacked() ? 0 : side(i)() * -0.12) }, { opacity: 1, x: 0, duration: 0.5, ease: 'power2.out' }, i * STEP - (i === 2 ? 0.2 : 0.65)) // the box needs its flaps folded first
          tl.to(el, { opacity: 0, duration: 0.35, ease: 'none' }, (i + 1) * STEP - LEAD + (i === 2 ? -0.1 : 0.1))
        })

        // 1 Branding: the sheet squares up and the logo prints onto it.
        change(1, (t) => {
          t.to(sheet, { ...size(1.5), x: side(1), y: () => area().mid, rotationX: 0, rotationY: 0, rotationZ: -4 }, 0.1)
          show(t, '.f-logo', 0.5, 0.45)
        })
        // 2 Packaging: colour floods in, flaps unfold from the sheet, and it folds into a box.
        change(2, (t) => {
          t.to(sheet, { ...size(0.84, 0.72, stacked() ? 1 : 0.6), rotationZ: 0, duration: 0.6 }, 0)
          t.to(sheet, { x: side(2), duration: 0.9 }, 0.05)
          show(t, '.f-box', 0, 0.3)
          t.to(q('.flap--l, .flap--r'), { scaleX: 1, duration: 0.28 }, 0.25)
          t.to(q('.flap--t, .flap--b'), { scaleY: 1, duration: 0.28 }, 0.25)
          t.to(sheet, { rotationX: -20, rotationY: -34, boxShadow: '0 0 0 rgb(5 6 9 / 0)', duration: 0.5 }, 0.48)
          t.to(q('.flap--r'), { rotationY: 90, duration: 0.45 }, 0.52)
          t.to(q('.flap--l'), { rotationY: -90, duration: 0.45 }, 0.52)
          t.to(q('.flap--t'), { rotationX: 90, duration: 0.45 }, 0.52)
          t.to(q('.flap--b'), { rotationX: -90, duration: 0.45 }, 0.52)
          t.to(sheet, { rotationY: -22, duration: 0.45, ease: 'none' }, 0.98)
        })
        // 3 Graphic: the box opens flat again and turns into a poster.
        change(3, (t) => {
          t.to(q('.flap'), { rotationX: 0, rotationY: 0, duration: 0.4 }, 0)
          t.to(q('.flap--l, .flap--r'), { scaleX: 0, duration: 0.28 }, 0.35)
          t.to(q('.flap--t, .flap--b'), { scaleY: 0, duration: 0.28 }, 0.35)
          t.to(sheet, { ...size(0.707, 1.12), x: side(3), rotationX: 0, rotationY: 0, rotationZ: 3, boxShadow: '0 40px 80px -30px rgb(5 6 9 / 0.55)' }, 0.05)
          show(t, '.f-poster', 0.4, 0.5)
        })
        // 4 Digital & Social: the poster shrinks into a phone.
        change(4, (t) => {
          t.to(sheet, { ...size(0.52, 1.1), x: side(4), rotationZ: -5, borderRadius: 34 }, 0)
          show(t, '.f-phone', 0.35)
        })
        // 5 Websites: the phone widens into a browser.
        change(5, (t) => {
          t.to(sheet, { ...size(1.5), x: side(5), rotationZ: 0, borderRadius: 12 }, 0)
          show(t, '.f-site', 0.35)
        })
        // 6 Ads: the browser becomes a billboard on its legs.
        change(6, (t) => {
          t.to(sheet, { ...size(1.79), x: side(6), y: () => area().mid - (stacked() ? 0 : area().height * 0.06), rotationY: 14, borderRadius: 3 }, 0)
          show(t, '.f-billboard', 0.3)
          t.to(q('.sheet__leg'), { scaleY: 1, duration: 0.4 }, 0.5)
        })
        // 7 Start a project: everything folds down into the button (the real link sits exactly on top of it).
        change(7, (t) => {
          t.to(q('.sheet__leg'), { scaleY: 0, duration: 0.25 }, 0)
          t.to(sheet, { width: 248, height: 64, x: 0, y: 0, rotationY: 0, borderRadius: 32, boxShadow: '0 18px 40px -18px rgb(5 6 9 / 0.6)' }, 0.05)
          show(t, '.f-go', 0.5, 0.35)
        })
        // Keep the timeline exactly as long as the scroll, so its time stays equal to screens scrolled.
        tl.to({}, { duration: 0.001 }, 7 * STEP + END - 1.001)
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className="c4">
      <div className="c4-stagewrap" aria-hidden="true">
        <div className="c4-stage">
          <div className="sheet">
            <span className="flap flap--l" />
            <span className="flap flap--r" />
            <span className="flap flap--t" />
            <span className="flap flap--b" />
            <span className="sheet__leg sheet__leg--l" />
            <span className="sheet__leg sheet__leg--r" />
            <div className="sheet__face">
              <span className="sheet__paper">
                <Eye />
              </span>
              <span className="f-logo">
                <Logo tone="dark" width={960} sizes="40rem" alt="" decoding="sync" />
              </span>
              <span className="f-box">
                <Logo width={960} sizes="30rem" alt="" decoding="sync" />
              </span>
              <img className="f-poster" src="/c4/poster.webp" width={900} height={1273} alt="" decoding="async" />
              <span className="f-phone">
                <img src="/journey/s06/story-ideas-that-move-brands.webp" width={720} height={1279} alt="" decoding="async" />
              </span>
              <span className="f-site">
                <span className="f-site__bar" />
                <img src="/c4/website.webp" width={1440} height={900} alt="" decoding="async" />
              </span>
              <img className="f-billboard" src="/c4/billboard.webp" width={1224} height={684} alt="" decoding="async" />
              <span className="f-go">Start a project</span>
            </div>
          </div>
        </div>
      </div>

      <section className="c4-step c4-hook" aria-labelledby="c4-h">
        <div className="c4-copy c4-copy--hook container">
          <div className="c4-hook__text">
            <h1 id="c4-h" className="c4-h1">
              Make your next&nbsp;big&nbsp;idea <em>impossible to&nbsp;ignore.</em>
            </h1>
            <p className="c4-line">Branding, packaging, design, social, websites and ads.</p>
          </div>
        </div>
      </section>

      {chapters.map((c, i) => {
        const s = getService(c.slug)!
        return (
          <section key={c.slug} className={`c4-step${i < 3 ? '' : ' c4-step--light'}${i % 2 ? ' c4-step--flip' : ''}`} style={{ '--ground': GROUNDS[i + 1] } as React.CSSProperties} aria-labelledby={`c4-${c.slug}`}>
            <div className="c4-copy container">
              <img className="c4-still" src={`/c2/covers/${c.slug}.webp`} width={1200} height={1500} alt="" loading="lazy" decoding="async" />
              <div className="c4-text">
                {/* A two-word name takes two lines; "&" stays on the first. */}
                <h2 id={`c4-${c.slug}`} className="c4-word">
                  {s.shortName.replace(' &', '\u00a0&')}
                </h2>
                <p className="c4-line">{c.promise}</p>
                <Link to={servicePath(c.slug)} className="c4-link c4-link--pill">
                  Explore {s.shortName} <Arrow />
                </Link>
              </div>
            </div>
          </section>
        )
      })}

      <section className="c4-step c4-end" aria-labelledby="c4-end-h">
        <div className="c4-copy c4-copy--end container">
          <h2 id="c4-end-h" className="c4-h1">
            What will yours become?
          </h2>
          <Link to="/services" className="c4-go">
            Start a project
          </Link>
          <Link to="/book" className="c4-link">
            Book a consultation <Arrow />
          </Link>
        </div>
      </section>
    </div>
  )
}
