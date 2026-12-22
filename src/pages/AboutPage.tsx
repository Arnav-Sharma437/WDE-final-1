/**
 * /about (Concept 5, white): the studio statement fills in word by word as it is read, around a loose collage of work.
 * Only the client's official details are used (content/site.ts): no clients, testimonials or results are claimed.
 */
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Arrow } from '../components/c2/Arrow'
import { PageMeta } from '../components/seo/PageMeta'
import { workById } from '../content/c2/work'
import { contact, site } from '../content/site'

const STATEMENT = `${site.name} is a ${site.descriptor.toLowerCase()} in Southall, London, working with brands across the United Kingdom. Branding, design, print, digital and advertising under one roof, so a brand can be built, launched and grown with one team.`
const COLLAGE = ['wde-brand-book', 'wde-poster', 'food', 'wde-social-stories', 'wde-key-visual', 'wde-website']

export default function AboutPage() {
  const text = useRef<HTMLParagraphElement>(null)
  // Each word darkens as the statement passes the middle of the screen.
  useEffect(() => {
    const p = text.current!
    const words = [...p.querySelectorAll<HTMLElement>('span')]
    const onScroll = () => {
      const r = p.getBoundingClientRect()
      const t = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.2)))
      words.forEach((w, i) => w.classList.toggle('on', i / words.length < t))
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div className="c5-page c5-page--white">
      <PageMeta title="About" description={`${site.name} is a ${site.descriptor.toLowerCase()} in Southall, London. ${site.positioning}`} path="/about" />
      <header className="c5a-head container">
        <h1 className="c5-title">
          We do <em>effects</em>
        </h1>
      </header>
      <section className="c5a-body" aria-label="The studio">
        {COLLAGE.map((id, i) => (
          <img key={id} className={`c5a-pic c5a-pic--${i + 1}`} src={workById(id)!.image} width={1600} height={1600} alt="" loading="lazy" decoding="async" />
        ))}
        <p ref={text} className="c5a-statement container">
          {STATEMENT.split(' ').map((w, i) => (
            <span key={i}>{w} </span>
          ))}
        </p>
      </section>
      <section className="c5a-facts container" aria-label="Studio facts">
        <p>
          Led by <strong>{contact.founder}</strong>
        </p>
        <p>{contact.address.join(', ')}</p>
        <Link to="/services" className="c5-link">
          See the six services <Arrow />
        </Link>
      </section>
    </div>
  )
}
