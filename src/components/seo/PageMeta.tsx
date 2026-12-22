/**
 * Per-page <title>, description, canonical URL and social sharing preview (Open Graph + Twitter).
 * React 19 hoists these into <head>, both in the browser and in the build-time prerender, so
 * every page's metadata lives in one place. Every page renders exactly one PageMeta.
 */
import { site } from '../../content/site'

/** Default sharing image: the unmodified WDE logo on Midnight Black (scripts/brand-assets.mjs). */
const SHARE_IMAGE = {
  path: '/brand/social/wde-share-1200x630.png',
  width: 1200,
  height: 630,
  alt: 'Studio We Do Effects logo',
}

type PageMetaProps = {
  /** Page name, e.g. "Logo Design". Omit on the homepage. */
  title?: string
  description: string
  /** Path for the canonical URL, e.g. "/services/logo-design". */
  path: string
  /** Pages that must not appear in search results (e.g. 404). */
  noindex?: boolean
}

export function PageMeta({ title, description, path, noindex = false }: PageMetaProps) {
  const fullTitle = title ? `${title} | ${site.shortName}` : `${site.name} | ${site.descriptor}`
  const url = new URL(path, site.url).href
  const image = new URL(SHARE_IMAGE.path, site.url).href
  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:locale" content="en_GB" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content={String(SHARE_IMAGE.width)} />
      <meta property="og:image:height" content={String(SHARE_IMAGE.height)} />
      <meta property="og:image:alt" content={SHARE_IMAGE.alt} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={SHARE_IMAGE.alt} />
    </>
  )
}
