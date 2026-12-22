/**
 * Concept 5 homepage: "WE DO" through the six services, each in its own layout (components/c5/HomeJourney).
 */
import { HomeJourney } from '../components/c5/HomeJourney'
import { PageMeta } from '../components/seo/PageMeta'
import { site } from '../content/site'

export default function HomePage() {
  return (
    <>
      <PageMeta description={`${site.name}: a ${site.descriptor.toLowerCase()} in the United Kingdom. Branding, packaging, graphic design, digital and social media marketing, websites, and ads and campaigns.`} path="/" />
      <HomeJourney />
    </>
  )
}
