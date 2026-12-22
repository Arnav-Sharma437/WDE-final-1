/** Concept 02 closing call to action: the two ways to begin, with the studio's phone and email. */
import { Link } from 'react-router'
import { contact } from '../../content/site'
import { Arrow } from './Arrow'

export function Cta({ title = 'Have a project in mind?', text = 'Build and price it online, or talk to us first.' }: { title?: string; text?: string }) {
  return (
    <section className="c2-cta" aria-labelledby="cta-h">
      <div className="container c2-cta__inner">
        <img className="c2-cta__bg" src="/c2/brand/ribbons-a.webp" width={1492} height={1054} alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <div>
          <h2 id="cta-h" className="c2-cta__h">
            {title}
          </h2>
          <p className="c2-cta__sub">
            {text} Call <a href={contact.phoneHref}>{contact.phone}</a> or email <a href={`mailto:${contact.email}`}>{contact.email}</a>.
          </p>
        </div>
        <div className="c2-cta__btns">
          <Link to="/project" className="c2-btn c2-btn--light c2-btn--lg">
            Start a Project <Arrow />
          </Link>
          <Link to="/book" className="c2-btn c2-btn--outline-light c2-btn--lg">
            Book a consultation
          </Link>
        </div>
      </div>
    </section>
  )
}
