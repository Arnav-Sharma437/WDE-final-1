/**
 * Browser entry.
 * - Production pages arrive as prerendered HTML (scripts/prerender.mjs) and are hydrated.
 * - In development, or when the host serves 404.html for an unknown path, the root has no markup
 *   for this exact path, so the app renders from scratch instead.
 */
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter, matchRoutes } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './styles/index.css'
import { App } from './app/App'
import { routes } from './app/routes'
import { isStaleBuildError, recoverFromStaleBuild } from './lib/staleBuild'

async function start() {
  const container = document.getElementById('root')!
  const prerendered = container.dataset.prerenderedPath === window.location.pathname

  if (prerendered) {
    // Load the matched lazy routes first, so the first client render matches the server HTML.
    const lazyMatches = matchRoutes(routes, window.location)?.filter((m) => m.route.lazy) ?? []
    await Promise.all(
      lazyMatches.map(async (m) => {
        const routeModule = await (m.route.lazy as () => Promise<object>)()
        Object.assign(m.route, { ...routeModule, lazy: undefined })
      }),
    )
  } else {
    // The HTML belongs to another path (e.g. 404.html served for an unknown URL): drop its markup
    // and its page metadata, which PageMeta renders afresh for this path.
    container.replaceChildren()
    document.head
      .querySelectorAll(
        'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]',
      )
      .forEach((el) => el.remove())
  }

  // Reads window.__staticRouterHydrationData (written by the prerenderer) when present.
  const router = createBrowserRouter(routes)
  const app = (
    <StrictMode>
      <App>
        <RouterProvider router={router} />
      </App>
    </StrictMode>
  )

  if (prerendered) hydrateRoot(container, app)
  else createRoot(container).render(app)
}

// Vite reports a code file that failed to preload (stale tab after a rebuild): load the page afresh.
window.addEventListener('vite:preloadError', (e) => {
  if (recoverFromStaleBuild()) e.preventDefault()
})

start().catch((e) => {
  // Start-up could not load this page's code (stale tab after a rebuild): load the page afresh.
  if (!(isStaleBuildError(e) && recoverFromStaleBuild())) console.error('Start-up error:', e)
})
