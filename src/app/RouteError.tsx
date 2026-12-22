/**
 * Error boundary for every route. 404s (unknown service slugs) show the not-found page; a page whose code could
 * not be loaded because the site was rebuilt or redeployed while the tab was open reloads (lib/staleBuild.ts);
 * anything else shows a plain recovery message with a reload button, inside the normal header and footer.
 */
import { useEffect, useState } from 'react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { isStaleBuildError, recoverFromStaleBuild } from '../lib/staleBuild'
import NotFoundPage from '../pages/NotFoundPage'

export function RouteError() {
  const error = useRouteError()
  const stale = isStaleBuildError(error)
  const [recovering, setRecovering] = useState(stale)

  useEffect(() => {
    if (stale && !recoverFromStaleBuild()) setRecovering(false)
  }, [stale])

  if (recovering) {
    return (
      <div className="page-stub container" role="status">
        <p className="type-body">Loading the latest version of this page…</p>
      </div>
    )
  }

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />
  }

  // Always logged, so a real fault is visible in the browser console and can be diagnosed.
  console.error('Page error:', error)

  return (
    <div className="page-stub container" role="alert">
      <title>Something went wrong | We Do Effects</title>
      <h1 className="type-section-headline">Something went wrong</h1>
      <p className="type-body">This page could not be shown. Reloading usually fixes it; if it doesn’t, please let the studio know.</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => location.reload()}>
          Reload this page
        </button>
        <Link to="/services" className="btn btn--ghost">
          All services
        </Link>
      </div>
    </div>
  )
}
