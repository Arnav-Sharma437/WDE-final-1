/**
 * The homepage journey, "The Movement" (6 core disciplines).
 *
 * Loads directly into the 3D website opening (no video loader curtain): full architectural table
 * with the WDE header logo casting a volumetric light beam onto the table, progress rail (01..06),
 * and a centered "Scroll to Explore Services" cue.
 */
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Services3DBackground } from './Services3DBackground'
import { SCENES, type Zone } from './data/scenes.ts'
import { FINALE, TOTAL, holdP } from './data/journey.ts'
import { journey } from './store'
import { ARTWORK } from './data/assets.ts'
import { services, servicePath, type Service } from '../content/services'
import { homepage, statements } from '../content/homepage'
import { site } from '../content/site'
import { Logo } from '../components/brand/Logo'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery'
import { isWebGLAvailable } from '../utils/webgl'
import './journey.css'

const Stage = lazy(() => import('./Stage'))

const zoneStyle = (z: Zone, pz?: Zone): CSSProperties =>
  ({ '--zl': `${z[0]}%`, '--zt': `${z[1]}%`, '--zw': `${z[2]}%`, ...(pz ? { '--pzl': `${pz[0]}%`, '--pzt': `${pz[1]}%`, '--pzw': `${pz[2]}%`, ...PORTRAIT_CLEAR } : {}) }) as CSSProperties
const PORTRAIT_CLEAR = { '--pzmin': 'calc(24px + var(--header-logo, 216px) / 2.433 + 40px)', '--pzmax': 'calc(100% - 15rem)' }
const serviceOf = (slug: string) => services.find((s) => s.slug === slug) as Service

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((l, j) => (
        <span key={j} className="jl">
          <span className="jl__in text-luminous" data-j-line="">
            {l}
          </span>{' '}
        </span>
      ))}
    </>
  )
}

export function Journey() {
  const root = useRef<HTMLElement>(null)
  const [client, setClient] = useState(false)
  const [webgl, setWebgl] = useState(true)
  const [debug, setDebug] = useState(false)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    setClient(true)
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
      if (!window.location.hash) {
        window.scrollTo(0, 0)
      }
    }
    const gl = isWebGLAvailable()
    setWebgl(gl)
    setDebug(new URLSearchParams(window.location.search).has('debug'))
    if (gl) {
      for (const a of ARTWORK) {
        if (a.scene > 2 || !a.approved) continue
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.decoding = 'async'
        img.src = `/${a.out}`
      }
    }
  }, [])

  useEffect(() => {
    journey.reduced = reduced
    journey.refresh?.()
  }, [reduced])

  useEffect(() => {
    let stop: (() => void) | undefined
    let alive = true
    void import('./driver').then((m) => {
      if (alive && root.current) stop = m.startDriver(root.current)
    })
    return () => {
      alive = false
      stop?.()
    }
  }, [])

  const goTo = (i: number) => {
    const el = root.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const range = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (holdP(i) / TOTAL) * range, behavior: reduced ? 'instant' : 'smooth' })
  }

  const finale = SCENES[FINALE]
  return (
    <section ref={root} id="journey" className="journey" aria-label={homepage.journeyLabel} style={{ '--journey-screens': TOTAL + 1 } as CSSProperties}>
      <div className="journey__stage" data-j="stage">
        {client && webgl && (
          <Suspense fallback={null}>
            <Stage />
          </Suspense>
        )}
        <div className="journey__scrim" data-j="scrim" aria-hidden="true" />
        <div className="journey__scrim journey__scrim--top" data-j="scrim-top" aria-hidden="true" />

        {/* Volumetric light beam projecting from the top-left WDE logo onto the 3D table */}
        <div className="journey__logo-beam" data-j="logo-beam" aria-hidden="true">
          <span className="journey__logo-beam-source" />
          <span className="journey__logo-beam-cone" />
          <span className="journey__logo-beam-core" />
        </div>

        {/* Header lockup: WDE logo sitting in the top-left header, travelling to the hub at Finale */}
        <div className="journey__lockup" aria-hidden="true">
          <Logo className="journey__logo" data-j="logo" width={360} sizes="360px" alt="" fetchPriority="high" />
          <p className="journey__descriptor" data-j="desc">
            {site.descriptor}
          </p>
          <p className="journey__tagline" data-j="tagline">
            {homepage.tagline}
          </p>
        </div>
        <span className="journey__slot journey__slot--logo" data-j="slot-logo" aria-hidden="true" />
        <span className="journey__slot journey__slot--desc" data-j="slot-desc" aria-hidden="true">
          {site.descriptor}
        </span>

        {/* Opening cue: "Scroll to Explore Services" */}
        <div className="journey__cue" data-j="cue" aria-hidden="true">
          <div className="journey__curtain-explore-pill">
            <span className="journey__curtain-explore-dot" />
            <span className="journey__curtain-explore-text">{homepage.scrollCue}</span>
            <span className="journey__curtain-explore-arrow">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <polyline points="19 12 12 19 5 12" />
              </svg>
            </span>
          </div>
          <div className="journey__curtain-explore-line">
            <span className="journey__curtain-explore-glow" />
          </div>
        </div>

        {/* One layer per service chapter (01–06) */}
        {SCENES.map((sc, i) => {
          if (!sc.slug || !sc.type || !sc.plate) return null
          const svc = serviceOf(sc.slug)
          return (
            <div key={sc.id} className="journey__layer" data-j-scene={i} id={`scene-${sc.id}`} inert aria-hidden="true">
              <div className="journey__plate" style={zoneStyle(sc.plate, sc.portrait?.plate)}>
                <h2 className="journey__plate-name">
                  <span className="journey__plate-num">{svc.number}</span> {svc.name}
                </h2>
                <Link to={servicePath(svc.slug)} className="journey__plate-link">
                  {homepage.plateLink}
                  <span className="visually-hidden">: {svc.name}</span>
                </Link>
              </div>
              <p className={`journey__statement${sc.type.inline ? ' journey__statement--inline' : ''}`} style={{ ...zoneStyle(sc.type.zone, sc.portrait?.type), ...(sc.portrait?.fitHeight ? { '--pzh': sc.portrait.type[3] } : {}), fontSize: sc.type.size } as CSSProperties}>
                <Lines lines={statements[sc.slug]} />
              </p>
            </div>
          )
        })}
        {/* Finale CTA */}
        <div className="journey__layer journey__layer--finale" data-j-scene={FINALE} inert aria-hidden="true">
          <h2 className="journey__statement journey__statement--cta" style={{ ...zoneStyle(finale.type!.zone, finale.portrait?.type), fontSize: finale.type!.size }}>
            <Lines lines={homepage.cta} />
          </h2>
        </div>

        <nav className="journey__rail" data-j="rail" aria-label={homepage.railLabel}>
          <ol className="journey__ticks">
            {SCENES.map((sc, i) => {
              if (!sc.slug) return null
              const svc = serviceOf(sc.slug)
              return (
                <li key={sc.id}>
                  <button type="button" className="journey__tick" data-j-tick={i} aria-label={`${svc.number} ${svc.name}`} onClick={() => goTo(i)}>
                    <span className="journey__tick-num" aria-hidden="true">
                      {svc.number}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
        <div className="journey__fade" data-j="fade" aria-hidden="true" />
        {debug && <output className="journey__debug" data-j="debug" />}
      </div>
    </section>
  )
}

const SERVICE_METAS: Record<
  string,
  {
    image: string
    discipline: string
    tags: string[]
    category: 'brand' | 'print' | 'digital' | 'campaign'
  }
> = {
  branding: {
    image: '/journey/s01/brand-book-03-logo-identity.webp',
    discipline: 'BRANDING • LOGO • PRINT',
    tags: ['Logo & Marks', 'Brand Book', 'Stationery & Print', 'Guidelines'],
    category: 'brand',
  },
  'packaging-design': {
    image: '/journey/s01/brand-book-07-graphic-elements.webp',
    discipline: 'STRUCTURAL PACKAGING',
    tags: ['Dieline Artworking', 'Box Architecture', 'Luxury Finishes', 'Unboxing UX'],
    category: 'print',
  },
  'graphic-creative-design': {
    image: '/journey/s05/poster.webp',
    discipline: 'KEY VISUALS & ARTEFACTS',
    tags: ['Creative Direction', 'Key Visual Suites', 'Campaign Posters', 'Pitch Decks'],
    category: 'print',
  },
  'digital-social-media-marketing': {
    image: '/journey/s07/feed-ad.webp',
    discipline: 'SOCIAL • SEO • DIGITAL',
    tags: ['Social Media Growth', 'Technical SEO Audits', 'Paid Digital Ads', 'Analytics'],
    category: 'digital',
  },
  'website-design-development': {
    image: '/journey/s08/site-desktop-frames.webp',
    discipline: 'DIGITAL & WEB EXPERIENCE',
    tags: ['Bespoke UI/UX', 'WebGL & Three.js', 'React Architectures', 'High-Speed Performance'],
    category: 'digital',
  },
  'advertising-campaigns': {
    image: '/journey/s09/billboard.webp',
    discipline: 'OMNICHANNEL CAMPAIGNS',
    tags: ['Master Concept Visuals', 'Digital OOH / Billboard', 'Cross-Platform Rollout', 'Media Strategy'],
    category: 'campaign',
  },
}

/** The services section below the stage (structure preserved as requested). */
export function ServicesIndex() {
  const [activeSlug, setActiveSlug] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<'all' | 'brand' | 'print' | 'digital' | 'campaign'>('all')
  const [portalTarget, setPortalTarget] = useState({ x: 0, y: 0 })
  const sectionRef = useRef<HTMLElement>(null)

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!sectionRef.current) return
    const rect = sectionRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setPortalTarget({
      x: Math.min(rect.width - 340, Math.max(20, x + 35)),
      y: Math.min(rect.height - 240, Math.max(20, y - 110)),
    })
  }

  const activeMeta = activeSlug ? SERVICE_METAS[activeSlug] : null
  const activeService = activeSlug ? services.find((s) => s.slug === activeSlug) : null

  const filteredServices = services.filter((s) => {
    if (activeCategory === 'all') return true
    return SERVICE_METAS[s.slug]?.category === activeCategory
  })

  return (
    <section
      ref={sectionRef}
      id="after-journey"
      className="services-index"
      aria-labelledby="services-index-h"
      tabIndex={-1}
      onMouseMove={handleMouseMove}
    >
      <Services3DBackground />

      {/* Floating 3D Cursor Hover Preview Portal */}
      <div
        className={`services-portal${activeSlug ? ' services-portal--active' : ''}`}
        style={{
          transform: `translate3d(${portalTarget.x}px, ${portalTarget.y}px, 0)`,
        }}
        aria-hidden="true"
      >
        {activeMeta && activeService && (
          <div className="services-portal__card">
            <div className="services-portal__media">
              <img
                src={activeMeta.image}
                alt=""
                className="services-portal__img"
                loading="eager"
              />
              <div className="services-portal__overlay" />
            </div>
            <div className="services-portal__info">
              <div className="services-portal__header">
                <span className="services-portal__badge">
                  <span className="services-portal__dot" />
                  {activeService.number} • {activeMeta.discipline}
                </span>
                <span className="services-portal__status">STUDIO SPEC</span>
              </div>
              <h4 className="services-portal__title">{activeService.name}</h4>
              <div className="services-portal__tags">
                {activeMeta.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="services-portal__tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="container services-index__container">
        <div className="services-index__header">
          {/* Top UK Creative Agency Studio Bar */}
          <div className="services-index__hud-bar">
            <div className="services-index__hud-tag">
              <span className="services-index__hud-pulse" />
              <span>STUDIO WE DO EFFECTS • LONDON, UK</span>
            </div>
            <div className="services-index__hud-specs">
              <span>BRAND ARCHITECTURE</span>
              <span className="services-index__hud-sep">•</span>
              <span>CREATIVE PRODUCTION</span>
              <span className="services-index__hud-sep">•</span>
              <span className="services-index__hud-live">06 DISCIPLINES</span>
            </div>
          </div>

          <div className="services-index__headline-group">
            <div className="services-index__badge">
              <span className="services-index__badge-dot" />
              <span className="services-index__badge-text">CREATIVE MARKETING &amp; BRAND PRODUCTION</span>
            </div>
            <h2 id="services-index-h" className="type-section-headline services-index__heading">
              {homepage.servicesHeading}
            </h2>
            <p className="type-lead services-index__intro">
              {homepage.servicesIntro}
            </p>
          </div>

          {/* Interactive Category Filter Pills */}
          <div className="services-index__filters" role="tablist" aria-label="Filter services by category">
            {[
              { id: 'all', label: 'All Capabilities (06)' },
              { id: 'brand', label: 'Brand & Identity' },
              { id: 'print', label: 'Packaging & Graphic' },
              { id: 'digital', label: 'Digital, Social & Web' },
              { id: 'campaign', label: 'Campaigns' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === f.id}
                onClick={() => setActiveCategory(f.id as typeof activeCategory)}
                className={`services-index__filter-btn${activeCategory === f.id ? ' services-index__filter-btn--active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <ol
          className="services-index__list"
          role="list"
          data-has-active={activeSlug ? 'true' : undefined}
          onMouseLeave={() => setActiveSlug(null)}
        >
          {filteredServices.map((s) => {
            const meta = SERVICE_METAS[s.slug]
            const isActive = activeSlug === s.slug
            return (
              <li
                key={s.slug}
                className={`services-index__item${isActive ? ' services-index__item--active' : ''}`}
                data-slug={s.slug}
                onMouseEnter={() => setActiveSlug(s.slug)}
              >
                <Link to={servicePath(s.slug)} className="services-index__link">
                  <div className="services-index__main">
                    <div className="services-index__num-wrap">
                      <span className="services-index__num tabular-nums">{s.number}</span>
                      <span className="services-index__num-dot" />
                    </div>
                    <div className="services-index__body">
                      <div className="services-index__title-row">
                        <span className="services-index__name">{s.name}</span>
                        {meta && (
                          <span className="services-index__discipline-chip">
                            {meta.discipline}
                          </span>
                        )}
                      </div>
                      {s.strapline && <p className="services-index__strap">{s.strapline}</p>}
                      {meta && (
                        <div className="services-index__tags-row">
                          {meta.tags.map((t) => (
                            <span key={t} className="services-index__tag-pill">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="services-index__action" aria-hidden="true">
                    <div className="services-index__action-inner">
                      <span className="services-index__explore">View Discipline</span>
                      <div className="services-index__arrow-badge">
                        <svg className="services-index__arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="7" y1="17" x2="17" y2="7" />
                          <polyline points="7 7 17 7 17 17" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
