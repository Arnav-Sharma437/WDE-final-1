import { useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { RouteAnnouncer } from '../components/a11y/RouteAnnouncer'
import { SkipLink } from '../components/a11y/SkipLink'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { CartToast } from '../components/site/CartToast'
import { DemoBanner } from '../components/site/DemoMode'
import { FloatingBookCTA } from '../components/site/FloatingBookCTA'
import { ProjectProvider } from '../project/ProjectContext'
import { SiteProvider } from '../project/SiteContext'
import './layout.css'
import '../styles/site.css'
import '../styles/c2.css'
import '../styles/c3.css'
import '../styles/c4.css'
import '../styles/c5.css'

/** Shell shared by every page: skip link → header → main → footer, with the site settings and the visitor's project (cart). */
export function RootLayout() {
  const mainRef = useRef<HTMLElement>(null)
  // Every page, the homepage included, uses the standard site header (logo, navigation, project).
  const isHome = useLocation().pathname === '/'

  return (
    <SiteProvider>
    <ProjectProvider>
      <SkipLink />
      <SiteHeader />
      {/* Only in demo mode (/demo): labels every page as a demonstration with test data. */}
      <DemoBanner />
      <main id="main" ref={mainRef} tabIndex={-1} className="site-main">
        <Outlet />
      </main>
      <SiteFooter />
      {/* Add-to-cart confirmations (not on the homepage, which has no cart). */}
      {!isHome && <CartToast />}
      <FloatingBookCTA />
      <RouteAnnouncer mainRef={mainRef} />
      {/* Scroll to top on new pages, restore position on back/forward. */}
      <ScrollRestoration />
    </ProjectProvider>
    </SiteProvider>
  )
}
