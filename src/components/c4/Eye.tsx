/**
 * The drawing on the homepage's sheet: an eye with a camera aperture for a pupil ("impossible to ignore").
 * It opens on load, blinks, and looks at the pointer (or glances around by itself on touch screens).
 * Rendered only inside the moving sheet, which reduced-motion visitors never get.
 */
import { useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

const LASHES = [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86]

/** The eye's shapes when it is `o` open (0 shut, 1 wide open), in a 720 x 1000 drawing. */
function shapes(o: number) {
  const top = 690 - 530 * o // control heights of the two lids' curves; shut, both rest on the same low curve
  const low = 690 + 150 * o
  return {
    eye: `M50 500Q360 ${top} 670 500Q360 ${low} 50 500Z`,
    lashes: LASHES.map((t) => {
      const x = 50 + 620 * t
      const y = 500 + 2 * t * (1 - t) * (top - 500)
      const lean = (t - 0.5) * 150
      return `M${x.toFixed(1)} ${y.toFixed(1)}l${lean.toFixed(1)} ${(95 - 225 * o).toFixed(1)}`
    }).join(''),
  }
}
const OPEN = shapes(1)
/** Seven aperture blades: each edge runs from the rim to the next corner of the opening. */
const BLADES = Array.from({ length: 7 }, (_, k) => {
  const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  const a = (k * 2 * Math.PI) / 7
  return `M${p(44, a)}L${p(92, a + 1.15)}`
}).join('')

export function Eye() {
  const svg = useRef<SVGSVGElement>(null)
  useGSAP(
    () => {
      const el = svg.current!
      const iris = el.querySelector('.eye__iris')
      const state = { o: 0 }
      const draw = () => {
        const s = shapes(state.o)
        el.querySelectorAll('.eye__shape').forEach((p) => p.setAttribute('d', s.eye))
        el.querySelector('.eye__lashes')!.setAttribute('d', s.lashes)
      }
      draw()
      gsap.to(state, { o: 1, duration: 1.3, delay: 0.35, ease: 'power3.out', onUpdate: draw })
      gsap.to(state, { keyframes: [{ o: 0, duration: 0.11 }, { o: 1, duration: 0.28 }], delay: 4, repeat: -1, repeatDelay: 4.2, onUpdate: draw })

      const x = gsap.quickTo(iris, 'x', { duration: 0.7, ease: 'power3' })
      const y = gsap.quickTo(iris, 'y', { duration: 0.7, ease: 'power3' })
      if (matchMedia('(hover: hover)').matches) {
        const look = (e: PointerEvent) => {
          const r = el.getBoundingClientRect()
          const dx = (e.clientX - r.left - r.width / 2) / innerWidth
          const dy = (e.clientY - r.top - r.height / 2) / innerHeight
          x(gsap.utils.clamp(-1, 1, dx * 1.8) * 120)
          y(gsap.utils.clamp(-1, 1, dy * 1.8) * 45)
        }
        addEventListener('pointermove', look, { passive: true })
        return () => removeEventListener('pointermove', look)
      }
      gsap.timeline({ repeat: -1, delay: 2 }).call(() => void (x(-105), y(40))).call(() => void (x(100), y(10)), [], 1.8).call(() => void (x(0), y(0)), [], 3.4).to({}, { duration: 1.6 })
    },
    { scope: svg },
  )
  return (
    <svg ref={svg} className="eye" viewBox="0 0 720 1000" aria-hidden="true" focusable="false">
      <clipPath id="c4-eye">
        <path className="eye__shape" d={OPEN.eye} />
      </clipPath>
      {/* Printer's crop marks: this is a sheet about to be made into something. */}
      <path className="eye__marks" d="M40 90V40H90M630 40H680V90M680 910V960H630M90 960H40V910" />
      <path className="eye__lashes" d={OPEN.lashes} />
      <g clipPath="url(#c4-eye)">
        <rect x="0" y="0" width="720" height="1000" fill="#fff" />
        <g transform="translate(360 500)">
          <g className="eye__iris">
            <circle r="172" fill="#123fa8" />
            <circle r="142" fill="#087bee" />
            <circle r="92" fill="#050609" />
            <path d={BLADES} stroke="#087bee" strokeWidth="5" fill="none" />
            <circle r="44" fill="#050609" />
            <circle cx="58" cy="-66" r="27" fill="#fff" />
          </g>
        </g>
      </g>
      <path className="eye__shape eye__line" d={OPEN.eye} />
    </svg>
  )
}
