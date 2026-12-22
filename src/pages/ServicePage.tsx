/**
 * Concept 02 service page, short and conversion-led:
 *   /services/:slug             a service
 *   /services/:slug/:category   one of its categories (opened from the homepage accordion), e.g.
 *                               /services/packaging-design/skincare-and-cosmetics
 *
 *   1. A short visual introduction on a dark stage: name, one line, and a small collage of relevant work
 *      (the category's own piece first; each opens the project viewer, with its honest label).
 *   2. Customise and price: the existing ServiceBuilder, opened on the calculator groups that fit the category
 *      (content/c2/work.ts → PRICING_FOCUS), with everything else one click away.
 * Discovery (the orbit and the category accordion) lives on the homepage only.
 */
import { useState } from 'react'
import { Link, data, redirect, useLoaderData, type LoaderFunctionArgs } from 'react-router'
import { Arrow } from '../components/c2/Arrow'
import { ProjectViewer } from '../components/c2/WorkGrid'
import { ServiceBuilder } from '../components/pricing/ServiceBuilder'
import { PageMeta } from '../components/seo/PageMeta'
import { chapterFor } from '../content/c2/chapters'
import { categoryOf, categoryPath, pricingFocus, workById, workFor, type WorkItem } from '../content/c2/work'
import { getService, serviceDescription, servicePath, type Service, type ServiceSlug } from '../content/services'

const LEGACY_REDIRECTS: Record<string, string> = {
  'logo-design': 'branding',
  'marketing-collaterals-print': 'branding',
  'social-media-marketing': 'digital-social-media-marketing',
  'digital-marketing-seo': 'digital-social-media-marketing',
}

export function loader({ params }: LoaderFunctionArgs): { service: Service; item: WorkItem | null } {
  const raw = params.slug ?? ''
  const service = getService(raw)
  if (service) {
    if (!params.category) return { service, item: null }
    const item = categoryOf(service.slug as ServiceSlug, params.category.toLowerCase())
    if (item) return { service, item }
    throw data('Category not found', { status: 404 })
  }
  // Hosts and shared links can vary the URL (/services/branding.html, capitals, or legacy slugs): send those to the clean URL.
  const clean = raw.toLowerCase().replace(/\.html?$/, '')
  if (LEGACY_REDIRECTS[clean]) throw redirect(servicePath(LEGACY_REDIRECTS[clean]), 301)
  if (getService(clean)) throw redirect(servicePath(clean) + (params.category ? `/${params.category.toLowerCase()}` : ''), 301)
  throw data('Service not found', { status: 404 })
}

export default function ServicePage() {
  const { service, item } = useLoaderData<typeof loader>()
  const slug = service.slug as ServiceSlug
  const chapter = chapterFor(slug)!
  const all = workFor(slug)
  const lead = item ?? workById(chapter.cover) ?? all[0]
  const collage = [lead, ...all.filter((w) => w.id !== lead.id)].slice(0, 4)
  const [viewing, setViewing] = useState<WorkItem | null>(null)
  const title = item ? item.category : service.name
  const path = item ? categoryPath(item) : servicePath(slug)

  return (
    <article className="sp spx">
      <PageMeta title={item ? `${item.category} · ${service.name}` : service.name} description={serviceDescription(service)} path={path} />

      <header className="spx__hero" data-service={service.slug}>
        <div className="spx__bg" aria-hidden="true">
          <img src={lead.image} width={1600} height={1600} alt="" />
        </div>
        <div className="container spx__grid">
          <div className="spx__copy">
            <nav className="spx__crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link> <span aria-hidden="true">/</span>{' '}
              {item ? (
                <>
                  <Link to={servicePath(slug)}>{service.name}</Link> <span aria-hidden="true">/</span> <span aria-current="page">{item.category}</span>
                </>
              ) : (
                <span aria-current="page">{service.name}</span>
              )}
            </nav>
            <h1 className="spx__title">{title}</h1>
            <p className="spx__lead">{chapter.promise}</p>
            <div className="spx__ctas">
              <a href="#configure" className="c2-btn c2-btn--light c2-btn--lg">
                Customise &amp; price <Arrow />
              </a>
              <Link to="/book" className="spx__ghost">
                Book a consultation
              </Link>
            </div>
            <nav className="spx__cats" aria-label={`${service.shortName} categories`}>
              {all.map((w) => (
                <Link key={w.id} to={categoryPath(w)} aria-current={w.id === item?.id ? 'page' : undefined}>
                  {w.category}
                </Link>
              ))}
            </nav>
          </div>
          <ul className="spx__collage" role="list" aria-label="Selected work">
            {collage.map((w, i) => (
              <li key={w.id} className={`spx__tile spx__tile--${i + 1}`}>
                <button type="button" onClick={() => setViewing(w)} aria-haspopup="dialog" aria-label={`View ${w.title} (${w.label})`}>
                  <img src={w.image} width={1600} height={1600} alt="" fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async" style={w.focus ? { objectPosition: w.focus } : undefined} />
                  <span className="spx__label">{w.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <ServiceBuilder slug={slug} name={service.name} focus={pricingFocus(item)} />
      <ProjectViewer item={viewing} onClose={() => setViewing(null)} />
    </article>
  )
}
