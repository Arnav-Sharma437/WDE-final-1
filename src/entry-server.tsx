/**
 * Build-time renderer, used only by scripts/prerender.mjs (never shipped to browsers).
 * Renders one URL to static HTML using the same routes, loaders and components as the browser.
 */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { App } from './app/App'
import { routes } from './app/routes'
import { site } from './content/site'
import { servicePath, services } from './content/services'
import { categoryPath, work } from './content/c2/work'

/** Every URL that becomes a static file. `/404` renders the not-found page for 404.html. */
export const prerenderPaths = ['/', '/work', '/services', ...services.map((s) => servicePath(s.slug)), ...work.map(categoryPath), '/project', '/book', '/book/payment', '/book/deposit', '/book/confirmation', '/pay/quote', '/demo', '/account', '/account/receipt', '/admin', '/about', '/contact', '/privacy', '/terms', '/404']
export { site }

export async function render(path: string) {
  const handler = createStaticHandler(routes)
  const context = await handler.query(new Request(new URL(path, site.url)))
  if (context instanceof Response) throw new Error(`Route ${path} returned a redirect; nothing to prerender`)

  const router = createStaticRouter(handler.dataRoutes, context)
  const html = renderToString(
    <StrictMode>
      <App>
        <StaticRouterProvider router={router} context={context} />
      </App>
    </StrictMode>,
  )
  return { html, status: context.statusCode }
}
