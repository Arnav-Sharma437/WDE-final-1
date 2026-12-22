/**
 * Concept 02 site footer: the studio, the six services, studio pages, contact details and social profiles
 * (all from content/site.ts: nothing invented), and legal links.
 */
import { Link } from 'react-router'
import { servicePath, services } from '../../content/services'
import { contact, site } from '../../content/site'
import { Logo } from '../brand/Logo'

export function SiteFooter() {
  return (
    <footer className="c2-foot">
      <img className="c2-foot__bg" src="/c2/brand/ribbons-b.webp" width={1492} height={1054} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <img className="c2-foot__beam" src="/c2/brand/beam.webp" width={2000} height={73} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <div className="container c2-foot__grid">
        <div className="c2-foot__brand">
          <Link to="/" aria-label={`${site.name} home`} className="c2-foot__logo">
            <Logo width={480} sizes="11rem" alt="" loading="lazy" />
          </Link>
          <p className="c2-foot__desc">{site.descriptor}</p>
          <p className="c2-foot__pos">{site.positioning}</p>
          <Link to="/project" className="c2-btn c2-btn--light">
            Start a Project
          </Link>
        </div>

        <nav aria-labelledby="f-services" className="c2-foot__col">
          <h2 id="f-services" className="c2-foot__h">
            Services
          </h2>
          <ul role="list">
            {services.map((s) => (
              <li key={s.slug}>
                <Link to={servicePath(s.slug)}>{s.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="f-studio" className="c2-foot__col">
          <h2 id="f-studio" className="c2-foot__h">
            Studio
          </h2>
          <ul role="list">
            <li>
              <Link to="/work">Our Work</Link>
            </li>
            <li>
              <Link to="/about">About</Link>
            </li>
            <li>
              <Link to="/project">Your project</Link>
            </li>
            <li>
              <Link to="/book">Book a consultation</Link>
            </li>
            <li>
              <Link to="/account">Account</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
          </ul>
        </nav>

        <div className="c2-foot__col">
          <h2 className="c2-foot__h">Contact</h2>
          <ul role="list" className="c2-foot__contact">
            <li>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
            <li>
              <a href={contact.phoneHref}>{contact.phone}</a>
            </li>
            <li>
              <address>{contact.address.join(', ')}</address>
            </li>
          </ul>
          <ul role="list" className="c2-foot__social">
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
      </div>

      <div className="container c2-foot__legal">
        <p suppressHydrationWarning>
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </p>
        <ul role="list">
          <li>
            <Link to="/privacy">Privacy</Link>
          </li>
          <li>
            <Link to="/terms">Terms</Link>
          </li>
          <li>
            <Link to="/demo">Demo mode</Link>
          </li>
        </ul>
      </div>
    </footer>
  )
}
