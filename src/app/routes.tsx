/**
 * Route table, shared by the browser (src/main.tsx) and the build-time prerenderer
 * (src/entry-server.tsx). Keep it free of browser-only code.
 *
 *   /                  HomePage     (lazy: will carry the 3D experience)
 *   /services          ServicesPage (all six)
 *   /work              WorkPage     (Concept 02 portfolio, filterable)
 *   /services/:slug    ServicePage  (lazy; 404 for unknown slugs)
 *   /services/:slug/:category  ServicePage for one category (opened from the homepage accordion)
 *   /project           ProjectPage  (project review: the cart of configured services)
 *   /book              BookPage     (schedule a consultation for the project)
 *   /book/payment      PaymentPage  (?ref=: review and pay a fixed-price project with Stripe Checkout)
 *   /book/deposit      PaymentPage  (old links)
 *   /book/confirmation ConfirmationPage (?ref=: booking status, next steps)
 *   /pay/quote         QuotePayPage (?q=&t=: a custom quote from its secure link, paid with Stripe)
 *   /account           AccountPage  (sign in; profile and your projects, bookings and payments)
 *   /account/receipt   ReceiptPage  (?ref=: printable payment confirmation)
 *   /demo              DemoPage     (start/leave demo mode: test data kept apart from real records)
 *   /admin             AdminPage    (studio only: projects, quotes, prices, availability, emails)
 *   /about, /contact   AboutPage, ContactPage
 *   /privacy, /terms   LegalPage    (placeholders, draft for legal review)
 *   *                  NotFoundPage
 *
 * Every route is prerendered to static HTML at build time (scripts/prerender.mjs) and hydrated in
 * the browser. Pages are lazy-loaded, so each route only downloads its own code.
 */
import type { RouteObject } from 'react-router'
import HomePage from '../pages/HomePage'
import NotFoundPage from '../pages/NotFoundPage'
import { RootLayout } from './RootLayout'
import { RouteError } from './RouteError'

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    // Only used if the browser ever has to render before route code loads; prerendered pages hydrate directly.
    HydrateFallback: () => null,
    children: [
      {
        // Pathless boundary: errors render inside the header/footer shell.
        ErrorBoundary: RouteError,
        children: [
          {
            index: true,
            Component: HomePage,
          },
          {
            path: 'services/:slug',
            lazy: async () => {
              const page = await import('../pages/ServicePage')
              return { Component: page.default, loader: page.loader }
            },
          },
          {
            path: 'services/:slug/:category',
            lazy: async () => {
              const page = await import('../pages/ServicePage')
              return { Component: page.default, loader: page.loader }
            },
          },
          { path: 'work', lazy: async () => ({ Component: (await import('../pages/WorkPage')).default }) },
          { path: 'services', lazy: async () => ({ Component: (await import('../pages/ServicesPage')).default }) },
          { path: 'project', lazy: async () => ({ Component: (await import('../pages/ProjectPage')).default }) },
          { path: 'book', lazy: async () => ({ Component: (await import('../pages/BookPage')).default }) },
          { path: 'book/payment', lazy: async () => ({ Component: (await import('../pages/BookingPages')).PaymentPage }) },
          { path: 'book/deposit', lazy: async () => ({ Component: (await import('../pages/BookingPages')).DepositPage }) },
          { path: 'demo', lazy: async () => ({ Component: (await import('../pages/DemoPage')).default }) },
          { path: 'pay/quote', lazy: async () => ({ Component: (await import('../pages/BookingPages')).QuotePayPage }) },
          { path: 'book/confirmation', lazy: async () => ({ Component: (await import('../pages/BookingPages')).ConfirmationPage }) },
          { path: 'account', lazy: async () => ({ Component: (await import('../pages/AccountPage')).default }) },
          { path: 'account/receipt', lazy: async () => ({ Component: (await import('../pages/AccountPage')).ReceiptPage }) },
          { path: 'admin', lazy: async () => ({ Component: (await import('../pages/AdminPage')).default }) },
          { path: 'about', lazy: async () => ({ Component: (await import('../pages/AboutPage')).default }) },
          { path: 'contact', lazy: async () => ({ Component: (await import('../pages/ContactPage')).default }) },
          { path: 'privacy', lazy: async () => ({ Component: (await import('../pages/LegalPage')).PrivacyPage }) },
          { path: 'terms', lazy: async () => ({ Component: (await import('../pages/LegalPage')).TermsPage }) },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]
