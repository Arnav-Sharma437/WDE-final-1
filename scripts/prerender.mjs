// Build-time static HTML generation (last step of `npm run build`).
// Renders every route with the SSR bundle (dist-ssr/entry-server.js) into the client build (dist/):
//   /                     → dist/index.html
//   /services/{slug}      → dist/services/{slug}.html   (Vercel cleanUrls serves it at /services/{slug})
//   /404                  → dist/404.html               (Vercel serves it, with status 404, for unknown URLs)
// plus dist/sitemap.xml. Fails the build if any page lacks its metadata.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'

const DIST = new URL('../dist/', import.meta.url)
const SSR = new URL('../dist-ssr/', import.meta.url)

const { render, prerenderPaths, site } = await import(new URL('entry-server.js', SSR).href)

const template = await readFile(new URL('index.html', DIST), 'utf8')
for (const marker of ['<!--app-head-->', '<div id="root"><!--app-html--></div>']) {
  if (!template.includes(marker)) throw new Error(`dist/index.html is missing ${marker}`)
}

const outputFile = (path) => (path === '/' ? 'index.html' : path === '/404' ? '404.html' : `${path.slice(1)}.html`)

// React 19 emits hoisted <title>/<meta>/<link> first; React Router's hydration data script last.
const HEAD = /^(?:<title>[\s\S]*?<\/title>|<meta\b[^>]*>|<link\b[^>]*>)*/
const HYDRATION = /<script>window\.__staticRouterHydrationData[\s\S]*?<\/script>$/

const count = (html, re) => (html.match(re) ?? []).length
const errors = []
const report = []

for (const path of prerenderPaths) {
  const { html, status } = await render(path)
  const head = html.match(HEAD)[0]
  const rest = html.slice(head.length)
  const hydration = rest.match(HYDRATION)?.[0] ?? ''
  const body = hydration ? rest.slice(0, -hydration.length) : rest

  const page = template
    .replace('<!--app-head-->', head)
    .replace('<div id="root"><!--app-html--></div>', `<div id="root" data-prerendered-path="${path}">${body}</div>${hydration}`)

  // Metadata gate (HTML comments ignored)
  const live = page.replace(/<!--[\s\S]*?-->/g, '')
  const checks = {
    title: count(live, /<title>/g) === 1,
    description: count(live, /<meta name="description"/g) === 1,
    canonical: count(live, /<link rel="canonical"/g) === 1,
    'og:title': count(live, /<meta property="og:title"/g) === 1,
    'og:image': count(live, /<meta property="og:image"/g) === 1,
    'twitter:card': count(live, /<meta name="twitter:card"/g) === 1,
    'one h1': count(body, /<h1[\s>]/g) === 1,
    'no head tags left in body': !/<(title|meta|link)\b/.test(body),
  }
  for (const [name, ok] of Object.entries(checks)) if (!ok) errors.push(`${path}: ${name}`)
  if (path.startsWith('/services/') && status !== 200) errors.push(`${path}: status ${status}`)

  const file = new URL(outputFile(path), DIST)
  await mkdir(new URL('.', file), { recursive: true })
  await writeFile(file, page)
  report.push(`${path.padEnd(38)} → dist/${outputFile(path)}  ${page.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''}`)
}

// Sitemap: every indexable page
const urls = prerenderPaths.filter((p) => !['/404', '/privacy', '/terms', '/book/deposit', '/book/payment', '/book/confirmation', '/pay/quote', '/demo', '/account', '/account/receipt', '/admin'].includes(p)).map((p) => `  <url><loc>${new URL(p, site.url).href}</loc></url>`)
await writeFile(
  new URL('sitemap.xml', DIST),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
)

await rm(SSR, { recursive: true, force: true })

if (errors.length) {
  console.error('Prerender failed metadata checks:\n  ' + errors.join('\n  '))
  process.exit(1)
}
console.log(`Prerendered ${prerenderPaths.length} pages with metadata, canonical and social tags:\n  ${report.join('\n  ')}\n  + dist/sitemap.xml (${urls.length} URLs)`)
