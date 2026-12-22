/**
 * Concept 5 homepage (storyboard: docs/c5-storyboard, plan: docs/concept-05-plan.md).
 * "WE DO" is the one constant: it opens like two doors on studio footage (the logo animation), then drops onto each
 * service, and every service borrows one layout from the references (mandelo collage, madetodisrupt turning cards,
 * olyablack polaroids, mandelo carousel, iverson reveal, duo-studio framed stack).
 *
 * Motion: one scroll listener writes each [data-p] section's progress (0 to 1) to its --p custom property; all the
 * animation is CSS reading --p (styles/c5.css), so the page works and reads in order without script.
 */
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { workById } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'
import { contact } from '../../content/site'
import { Logo } from '../brand/Logo'

/** The word each service adds to "WE DO". */
export const WORD: Record<string, string> = {
  branding: 'Branding',
  'packaging-design': 'Packaging',
  'graphic-creative-design': 'Design',
  'digital-social-media-marketing': 'Social',
  'website-design-development': 'Websites',
  'advertising-campaigns': 'Campaigns',
}
const WORDS = Object.values(WORD)
/** Section ids for the service bar (#branding, #packaging…). */
const IDS = WORDS.map((w) => w.toLowerCase())
const FILM = ['soundstage', 'film-set-night', 'lens-zoom', 'lettering', 'studio-lights'].map((n) => `/c5/mood/${n}.webp`)
const w = (id: string) => workById(id)!
const v = (o: Record<string, string | number>) => o as CSSProperties

function Title({ word, id }: { word: string; id: string }) {
  return (
    <h2 id={id} className="c5-t">
      <span className="c5-t__we">We do</span>
      <span className="c5-t__word">{word}</span>
    </h2>
  )
}

function Chip({ id }: { id: string }) {
  const it = w(id)
  return (
    <span className="c5-chip">
      {it.title} · {it.label}
    </span>
  )
}

function Opening() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 1900)
    return () => clearInterval(t)
  }, [])
  return (
    <section className="c5d" data-p="pin" aria-labelledby="c5-h">
      <div className="c5d__stage">
        <p className="c5d__line">A London creative marketing studio</p>
        <h1 id="c5-h" className="c5d__title">
          <span className="c5d__we">We</span> <span className="c5d__do">Do</span>
          <span className="visually-hidden"> effects</span>
          <span className="c5d__words" aria-hidden="true">
            {WORDS.map((x, n) => (
              <span key={x} className={n === i ? 'is-on' : undefined}>
                {x}
              </span>
            ))}
          </span>
        </h1>
        <div className="c5d__win" aria-hidden="true">
          {FILM.map((src, n) => (
            <img key={src} src={src} alt="" style={v({ '--n': n })} decoding="async" />
          ))}
          <p className="c5d__fx">
            <span className="c5-label">Studio</span>
            Effects
          </p>
        </div>
      </div>
    </section>
  )
}

// Pictures stay in the side lanes so they never pass under the title, text or link in the middle.
const COLLAGE = [
  { id: 'wde-brand-book', x: 2, y: 6, s: 18, d: 0.5 },
  { id: 'wde-stationery', x: 5, y: 58, s: 15, d: 1.1 },
  { mood: 'lettering', x: 14, y: 34, s: 10, d: 1.4 },
  { id: 'bath-brand-kit', x: 79, y: 4, s: 18, d: 0.9 },
  { id: 'wde-colour-system', x: 81, y: 56, s: 15, d: 0.6 },
  { id: 'bath-stationery', x: 76, y: 32, s: 10, d: 1.3 },
]
const BOXES = ['bath-packaging-games', 'skincare', 'food', 'labels', 'wde-presentation-box']
const PRINTS = [
  { id: 'wde-poster', x: 6, y: 12, r: -7, t: 0.05 },
  { id: 'wde-pitch-deck', x: 73, y: 8, r: 5, t: 0.18 },
  { id: 'bath-print-collaterals', x: 72, y: 54, r: -4, t: 0.31 },
  { id: 'wde-brochure', x: 10, y: 56, r: 6, t: 0.44 },
  { id: 'wde-print-social', x: 80, y: 30, r: -2, t: 0.57 },
]
const POSTS = ['wde-social-stories', 'bath-social-posts', 'wde-social-grid', 'wde-social-posts']
const RING = [...POSTS, ...POSTS]
const ADS = ['wde-key-visual', 'wde-ad-suite', 'wde-billboard']

/** Where a jump lands in each service: far enough in that "WE DO" has settled and the layout is under way. */
const LAND = 0.35

export function HomeJourney() {
  const root = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const [here, setHere] = useState(-1)

  useEffect(() => {
    const els = [...root.current!.querySelectorAll<HTMLElement>('[data-p]')]
    let raf = 0
    const update = () => {
      raf = 0
      const h = innerHeight
      for (const el of els) {
        const r = el.getBoundingClientRect()
        const p = el.dataset.p === 'pin' ? -r.top / Math.max(1, r.height - h) : (h - r.top) / (h + r.height)
        el.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4))
      }
      // The index shows from the first service to the last, marking the one on screen.
      let n = -1
      IDS.forEach((id, k) => {
        const r = document.getElementById(id)!.getBoundingClientRect()
        if (r.top <= h * 0.5 && r.bottom > h * 0.5) n = k
      })
      setHere(n)
    }
    const onScroll = () => {
      raf ||= requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    // Weighted, smooth scrolling as on the references; skipped for people who ask for less motion.
    const lenis = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : new Lenis({ lerp: 0.1 })
    let loop = 0
    const tick = (t: number) => {
      lenis!.raf(t)
      loop = requestAnimationFrame(tick)
    }
    if (lenis) loop = requestAnimationFrame(tick)
    lenisRef.current = lenis
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(loop)
      lenis?.destroy()
    }
  }, [])

  const jump = (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    const el = document.getElementById(id)!
    const top = el.getBoundingClientRect().top + scrollY + (el.dataset.p === 'pin' ? LAND * (el.offsetHeight - innerHeight) : 0)
    if (lenisRef.current) lenisRef.current.scrollTo(top, { duration: 1.8 })
    else scrollTo(0, top)
    history.replaceState(null, '', `#${id}`)
  }

  const link = (slug: string) => (
    <Link to={servicePath(slug)} className="c5-more">
      {getService(slug)!.name} <span aria-hidden="true">→</span>
    </Link>
  )
  const promise = (slug: string) => chapters.find((c) => c.slug === slug)!.promise

  return (
    <div ref={root} className="c5">
      <nav className="c5-jump is-on" aria-label="Jump to a service">
        <ol role="list">
          {IDS.map((id, k) => (
            <li key={id}>
              <a href={`#${id}`} onClick={(e) => jump(e, id)} aria-current={k === here ? 'true' : undefined}>
                {id}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <Opening />

      {/* Branding: mandelo's floating collage */}
      <section id="branding" className="c5b c5-paper" data-p="pin" aria-labelledby="c5-branding">
        <div className="c5-stage">
          <div className="c5b__title">
            <Title word="Branding" id="c5-branding" />
            <p className="c5-lead">{promise('branding')}</p>
            {link('branding')}
          </div>
          {COLLAGE.map((c) => {
            const src = c.id ? w(c.id).image : `/c5/mood/${c.mood}.webp`
            return (
              <figure key={src} className="c5b__item" style={v({ left: `${c.x}%`, top: `${c.y}%`, width: `${c.s}vw`, '--d': c.d })}>
                <img src={src} alt={c.id ? w(c.id).alt : ''} loading="lazy" decoding="async" />
              </figure>
            )
          })}
        </div>
      </section>

      {/* Packaging: madetodisrupt's cards turning in space */}
      <section id="packaging" className="c5k c5-ink" data-p="pin" aria-labelledby="c5-packaging" style={v({ '--n': BOXES.length - 1 })}>
        <div className="c5-stage c5k__stage">
          <div className="c5k__title">
            <Title word="Packaging" id="c5-packaging" />
            <p className="c5-lead">{promise('packaging-design')}</p>
            {link('packaging-design')}
          </div>
          <div className="c5k__deck">
            {BOXES.map((id, i) => (
              <figure key={id} className="c5k__card" style={v({ '--i': i })}>
                <img src={w(id).image} alt={w(id).alt} loading="lazy" decoding="async" />
                <figcaption>
                  <Chip id={id} />
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Design: olyablack's prints dropped like polaroids */}
      <section id="design" className="c5hg c5-paper" data-p="pin" aria-labelledby="c5-design">
        <div className="c5-stage">
          <div className="c5hg__title">
            <Title word="Design" id="c5-design" />
            <p className="c5-lead">{promise('graphic-creative-design')}</p>
            {link('graphic-creative-design')}
          </div>
          {PRINTS.map((c) => (
            <figure key={c.id} className="c5hg__print" style={v({ left: `${c.x}%`, top: `${c.y}%`, '--r': `${c.r}deg`, '--t': c.t })}>
              <img src={w(c.id).image} alt={w(c.id).alt} loading="lazy" decoding="async" />
              <figcaption className="c5-label">{w(c.id).category}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Social: mandelo's turning carousel */}
      <section id="social" className="c5r c5-ink" data-p="pin" aria-labelledby="c5-social">
        <div className="c5-stage c5r__stage">
          <div className="c5r__title">
            <Title word="Social" id="c5-social" />
          </div>
          <div className="c5r__ring">
            {RING.map((id, i) => (
              <figure key={i} className="c5r__card" style={v({ '--i': i })} aria-hidden={i >= POSTS.length}>
                <img src={w(id).image} alt={i < POSTS.length ? w(id).alt : ''} loading="lazy" decoding="async" />
              </figure>
            ))}
          </div>
          <div className="c5-foot">
            <p className="c5-lead">{promise('digital-social-media-marketing')}</p>
            {link('digital-social-media-marketing')}
          </div>
        </div>
      </section>

      {/* Websites: iverson's name alone, then the picture opens */}
      <section id="websites" className="c5hw c5-ink" data-p="pin" aria-labelledby="c5-websites">
        <div className="c5-stage c5hw__stage">
          <Title word="Websites" id="c5-websites" />
          <figure className="c5hw__shot">
            {/* A laptop mockup; the website inside it scrolls as you scroll the page. */}
            <div className="c5lap">
              <div className="c5lap__body">
                <div className="c5lap__screen">
                  <img src="/c6/site-scroll.webp" width={1200} height={3167} alt="The We Do Effects website on a laptop: the homepage, then the Branding service page." loading="lazy" decoding="async" />
                </div>
                <div className="c5lap__base" />
              </div>
            </div>
            <figcaption>
              <span className="c5-chip">This website · We Do Effects</span>
            </figcaption>
          </figure>
          <div className="c5-foot">
            <p className="c5-lead">{promise('website-design-development')}</p>
            {link('website-design-development')}
          </div>
        </div>
      </section>

      {/* Campaigns: duo-studio's framed pictures stacking */}
      <section id="campaigns" className="c5ha c5-paper" data-p="pass" aria-labelledby="c5-campaigns">
        <div className="c5ha__pin" data-p="pin">
          <div className="c5ha__head">
            <Title word="Campaigns" id="c5-campaigns" />
            <div>
              <p className="c5-lead">{promise('advertising-campaigns')}</p>
              {link('advertising-campaigns')}
            </div>
          </div>
        </div>
        {ADS.map((id) => (
          <figure key={id} className="c5ha__frame">
            <img src={w(id).image} alt={w(id).alt} loading="lazy" decoding="async" />
            <figcaption>
              <Chip id={id} />
            </figcaption>
          </figure>
        ))}
      </section>

      {/* Statement: duo-studio's paragraph, olyablack's highlighter */}
      <section className="c5hs c5-paper" data-p="pin" aria-label="What we believe">
        <div className="c5hs__stage">
        <p className="c5hs__big">
          A brand should be <mark style={v({ '--t': 0.06 })}>easy to understand</mark> and <mark style={v({ '--t': 0.2 })}>hard to forget</mark>. We design what sets a business apart, so
          people have <mark style={v({ '--t': 0.34 })}>a reason to notice</mark>.
        </p>
        <div className="c5hs__cols">
          <div>
            <p className="c5-label c5-dot">What we make</p>
            <p>Brand identities, packaging, print, social content, websites and campaigns.</p>
          </div>
          <div>
            <p className="c5-label c5-dot">How we work</p>
            <p>One studio from first idea to final file, so everything looks like it belongs together.</p>
            <Link to="/about" className="c5-more">
              About the studio <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        </div>
      </section>

      {/* Close: duo-studio's footer, aerukart's huge name */}
      <section className="c5z c5-ink" aria-labelledby="c5-close">
        <div className="c5z__mid">
          <Logo tone="light" width={480} sizes="12rem" alt="" loading="lazy" />
          <h2 id="c5-close">Let’s make something people notice.</h2>
          <div className="c5z__ctas">
            <Link to="/project" className="c5-btn">
              Start a project
            </Link>
            <Link to="/book" className="c5-more">
              Book a consultation <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className="c5z__info">
          <div>
            <p className="c5-label">Write</p>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
          <div>
            <p className="c5-label">Call</p>
            <a href={contact.phoneHref}>{contact.phone}</a>
          </div>
          <div>
            <p className="c5-label">Visit</p>
            <p>{contact.address.slice(0, 2).join(', ')}</p>
          </div>
          <div>
            <p className="c5-label">Follow</p>
            <p>
              {contact.social.map((x, n) => (
                <span key={x.name}>
                  {n > 0 && ' · '}
                  <a href={x.url} target="_blank" rel="noreferrer">
                    {x.name}
                  </a>
                </span>
              ))}
            </p>
          </div>
        </div>
        <p className="c5z__name" aria-hidden="true">
          We Do Effects
        </p>
        <p className="c5z__fine">
          Images marked “Placeholder image” are free stock photographs from Unsplash, shown until the studio’s own work is added. They are not We Do Effects client work.
        </p>
      </section>
    </div>
  )
}
