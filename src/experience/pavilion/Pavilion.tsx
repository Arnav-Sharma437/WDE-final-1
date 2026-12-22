/**
 * The homepage experience, "The Pavilion": one continuous scroll through the WDE studio. The Hexagon Pavilion table
 * stands in a navy-and-sapphire gallery; the camera rises from the original logo on the central drum, reveals the
 * studio and visits the six services in turn. Each chapter shows its name, description and a link on a solid,
 * readable panel. Scrolling down advances, scrolling up reverses, stopping holds.
 *
 * The text (panels, rail) is real HTML and is prerendered; Three.js loads in the browser only.
 */
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { services, servicePath } from '../../content/services'
import { homepage } from '../../content/homepage'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { isWebGLAvailable } from '../../utils/webgl'
import { TOTAL } from './timeline'
import './pavilion.css'

const PavilionStage = lazy(() => import('./PavilionStage'))

export function Pavilion() {
  const root = useRef<HTMLElement>(null)
  const [client, setClient] = useState(false)
  const [webgl, setWebgl] = useState(true)
  const reduced = usePrefersReducedMotion()
  const reducedRef = useRef(reduced)
  reducedRef.current = reduced

  useEffect(() => {
    setClient(true)
    setWebgl(isWebGLAvailable())
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
      if (!window.location.hash) window.scrollTo(0, 0)
    }
  }, [])

  useEffect(() => {
    let stop: (() => void) | undefined
    let alive = true
    void import('./driver').then((m) => {
      if (alive && root.current) stop = m.startPavilion(root.current, { reduced: () => reducedRef.current })
    })
    return () => {
      alive = false
      stop?.()
    }
  }, [])

  return (
    <section ref={root} id="pavilion" className="pavilion" aria-label={homepage.journeyLabel} style={{ '--pv-screens': TOTAL + 1 } as CSSProperties}>
      <a className="pavilion__skip" href="#after-journey">
        Skip the studio tour
      </a>
      <div className="pavilion__stage" data-pv="stage">
        {client && webgl && (
          <Suspense fallback={null}>
            <PavilionStage />
          </Suspense>
        )}
        <div className="pavilion__fade" data-pv="fade" aria-hidden="true" />

        <nav className="pavilion__rail" aria-label="Services in the studio">
          <ol>
            {services.map((s, i) => (
              <li key={s.slug}>
                <button type="button" className="pavilion__tick" data-pv-tick={i} aria-label={`${s.number} ${s.name}`}>
                  {s.number}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {services.map((s, i) => (
          <article key={s.slug} className="pavilion__panel" data-pv-panel={i} aria-hidden="true" inert>
            <p className="pavilion__num">
              {s.number} <span aria-hidden="true">/</span> 06
            </p>
            <h2 className="pavilion__name">{s.name}</h2>
            <p className="pavilion__desc">{s.strapline}</p>
            <Link to={servicePath(s.slug)} className="pavilion__cta">
              Explore the service
              <span className="visually-hidden">: {s.name}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </article>
        ))}

        <button type="button" className="pavilion__cue" data-pv="cue">
          {homepage.scrollCue}
        </button>
      </div>
    </section>
  )
}
