/** Shared building blocks for the site pages (service pages, services index, project, booking). */
import { Link } from 'react-router'
import { servicePath, type Service, type ServiceSlug } from '../../content/services'
import { serviceVisuals } from '../../content/serviceVisuals'

/** A service as a card: its scene, number, name and strapline, with a link to configure it. */
export function ServiceCard({ service, showAdd = true }: { service: Service; showAdd?: boolean }) {
  const slug = service.slug as ServiceSlug
  const v = serviceVisuals[slug].scene
  return (
    <article className="svc-card">
      <Link to={servicePath(service.slug)} className="svc-card__media" tabIndex={-1} aria-hidden="true">
        <img src={v.src} width={v.width} height={v.height} alt="" loading="lazy" decoding="async" />
      </Link>
      <div className="svc-card__body">
        <p className="eyebrow">{service.number}</p>
        <h3 className="svc-card__name">
          <Link to={servicePath(service.slug)}>{service.name}</Link>
        </h3>
        {service.strapline && <p className="svc-card__strap">{service.strapline}</p>}
        <div className="svc-card__actions">
          <Link to={servicePath(service.slug)} className="text-link">
            View service<span className="visually-hidden">: {service.name}</span>
          </Link>
          {showAdd && (
            <Link to={`${servicePath(slug)}#configure`} className="btn btn--small">
              Choose offerings<span className="visually-hidden">: {service.name}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

/** The closing call to action used across the site. */
export function CtaBand({ title = "Let's create something that moves.", text = 'Tell us what you need: choose your services, share a few details and we will come back with a quotation.' }: { title?: string; text?: string }) {
  return (
    <section className="cta-band" aria-labelledby="cta-band-h">
      <div className="container cta-band__inner">
        <h2 id="cta-band-h" className="type-section-headline">
          <span className="text-luminous">{title}</span>
        </h2>
        <p className="type-lead">{text}</p>
        <div className="btn-row">
          <Link to="/project" className="btn">
            Start a project
          </Link>
          <Link to="/book" className="btn btn--ghost">
            Book a consultation
          </Link>
        </div>
      </div>
    </section>
  )
}
