/** /services (Concept 5, white): "WE DO ___" with the word turning through the six services, then one line each. */
import { Link } from 'react-router'
import { Arrow } from '../components/c2/Arrow'
import { PageMeta } from '../components/seo/PageMeta'
import { chapters } from '../content/c2/chapters'
import { workById } from '../content/c2/work'
import { getService, servicePath } from '../content/services'
import { site } from '../content/site'
import { WORD } from '../components/c5/HomeJourney'

export default function ServicesPage() {
  return (
    <div className="c5-page c5-page--white">
      <PageMeta title="Services" description={`The six services of ${site.name}, a ${site.descriptor.toLowerCase()}: branding, packaging, graphic designing, digital and social media marketing, website design and development, and ads and campaigns.`} path="/services" />
      <header className="c5s-head container">
        <h1 className="c5s-big">
          <span>We do</span>
          {/* The word turns through all six; screen readers hear the list once. */}
          <span className="c5s-turn" aria-hidden="true">
            <span className="c5s-reel">
              {[...chapters, chapters[0]].map((c, i) => (
                <em key={i}>{WORD[c.slug]}</em>
              ))}
            </span>
          </span>
          <span className="visually-hidden">branding, packaging, design, social, websites and campaigns.</span>
        </h1>
        <p className="c5s-lead">{site.positioning} Choose one service or combine several into a single project, and see the price as you build it.</p>
      </header>
      <ol className="c5s-list container" role="list">
        {chapters.map((c) => {
          const s = getService(c.slug)!
          return (
            <li key={c.slug}>
              <Link to={servicePath(c.slug)} className="c5s-row">
                <em className="c5s-word">{WORD[c.slug]}</em>
                <span className="c5s-copy">
                  <strong>{s.name}</strong>
                  <span>{c.promise}</span>
                </span>
                <Arrow />
                <img className="c5s-peek" src={workById(c.cover)!.image} width={1600} height={1600} alt="" loading="lazy" decoding="async" />
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
