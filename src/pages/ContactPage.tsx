/** /contact (Concept 5, black): "WE DO / TALK" set huge, the email large beneath it, then the details. */
import { Link } from 'react-router'
import { Arrow } from '../components/c2/Arrow'
import { PageMeta } from '../components/seo/PageMeta'
import { contact, site } from '../content/site'

export default function ContactPage() {
  return (
    <div className="c5-page c5-page--black">
      <PageMeta title="Contact" description={`Contact ${site.name}: email ${contact.email}, call ${contact.phone}, or visit the studio in Southall, London.`} path="/contact" />
      <section className="c5c-stage" aria-labelledby="c5c-h">
        <div className="c5c-copy container">
          <h1 id="c5c-h" className="c5-title">
            We do <em>talk</em>
          </h1>
          <a className="c5c-mail" href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </div>
      </section>
      <section className="c5c-details container" aria-label="Contact details">
        <div>
          <h2>Call</h2>
          <a href={contact.phoneHref}>{contact.phone}</a>
        </div>
        <div>
          <h2>Visit</h2>
          <address>{contact.address.join(', ')}</address>
        </div>
        <div>
          <h2>Follow</h2>
          <ul role="list">
            {contact.social.map((s) => (
              <li key={s.name}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.name}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Start</h2>
          <Link to="/project" className="c5-link">
            Start a project <Arrow />
          </Link>
          <Link to="/book" className="c5-link">
            Book a consultation <Arrow />
          </Link>
        </div>
      </section>
    </div>
  )
}
