# We Do Effects website: finishing phase report

23 November 2026 · `new-site/` only · nothing committed, pushed or deployed · live site, DNS and domain untouched.

## Progress log

| # | Phase | Result |
|---|---|---|
| 1 | Lock and baseline | `docs/baseline/`: desktop hold frames, the journey signature (`journey.json`, 477 samples), the check outputs and the Scene 07 checksums. `npm run check:baseline` now runs in every build. |
| 2 | Realism | Studio environment reflections (RoomEnvironment, intensity 0.22), soft shadows from the key light (2048 px PCF soft), clearcoat physical materials on metal, plate, bezels, devices, glass and acrylic (same colours). Self-lit screens and artwork are untouched, so every creative renders exactly as approved. Cameras, timing, positions and geometry are unchanged: the baseline matches. |
| 3 | Nine service pages | `/services/:slug`, the same nine sections on every page: hero (the service's own journey scene), overview, what's included, deliverables and formats, approach (3 steps), visual examples, pricing, related services, call to action. `/services` lists all nine. Homepage service links point to the pages. |
| 4 | Pricing | Audited: every price in the sources is marked provisional and "NOT approved We Do Effects prices", so **no figure is published**. Every page shows **Quotation based / Request a quote**, with what shapes the price and a VAT note. Approved prices can be added per service in `src/content/pricing.ts` and appear in the same section. |
| 5 | Service selection and enquiry | `/project`: choose services, then summary (remove or add), then details form (name, email, phone, company optional, selected services, brief, budget range, timeline, additional requirements), then review (edit any part), then send. The selection persists across pages (the header shows "Your project" with a count). No checkout and no payment. |
| 6 | Consultation booking | `/book`: consultation type (Discovery 30 min, Creative 45 min, Kickoff 60 min) and meeting option, then a preferred date (weekdays from tomorrow, 60 days ahead), then a preferred time (UK time), then details, then review and send. It is labelled throughout as a **request** that the studio confirms by email. No invented availability and no payment. |
| 7 | Site structure | Header navigation (Services, About, Contact, Book a consultation, Your project), full footer, `/about`, `/contact`, `/privacy` and `/terms` (**draft for legal review**, noindex), a 404 page, a sitemap of 15 URLs, and 18 prerendered pages with title, description, canonical, Open Graph and Twitter tags. |
| 8 | Responsive | Scenes 01–07 on portrait screens now frame each scene's objects between the statement and the label (details below). The desktop journey is unchanged. 08 and 09 holds are unchanged. |
| 9 | QA | All checks pass (below). |

## What is fully completed and functional

- The homepage journey (opening, nine scenes, finale), with realism, tested on desktop, tablet (834), and phones at 390, 375, 360 and 320 × 568.
- Nine service pages, a services index, and the About, Contact, Privacy (draft) and Terms (draft) pages.
- Project selection, summary, editing, validation, review and the enquiry outcome, tested end to end.
- Booking request: type, date, time, details, review and outcome, tested end to end.
- Every navigation link, button and call to action goes to a real page: 819 internal references across 18 pages, none broken.

## Responsive: what changed (Scenes 01–07, portrait screens only)

- **Framing.** Each scene's hero zone is centred and fitted to the screen width, so the objects sit in a band between the statement (under the stacked header) and the service label (above the bottom bar). Scenes 02 and 06 use wider fits because their objects (the logo strip and the four posters) extend past the hero zone.
- **Transitions.** The framing moves from scene to scene during each Transform. 07's framing hands over to 08's during the first half of 08's Transform.
- **Short screens (e.g. 320 × 568).** Objects are framed smaller and the statement is capped at 12% of the height. The label takes the full width, so long names wrap to two lines.
- **Statements.** On portrait screens, statements for Scenes 01–07 use the full width and also fit the zone's height, so they read larger and never reach the objects.
- **Unchanged.** Desktop (`check:baseline`: cameras and states identical), the opening and the finale (no portrait framing), and the 08/09 portrait holds.

Review images: `docs/finishing-review/` (390 before and after, 375, 360, 320 × 568, tablet, the full journey at 390, and the site pages at desktop and 375).

## What requires external integration

| Item | State | To connect |
|---|---|---|
| Sending enquiries | Integration-ready. With no endpoint connected, the page says plainly that nothing was sent and offers the enquiry as a ready-written email (mailto, to the studio's address) and as text to copy. | Set `VITE_ENQUIRY_ENDPOINT` at build time to a form, CRM or serverless URL that accepts JSON POST (`src/lib/requests.ts`). It then reports "sent" only on a 2xx response. |
| Sending booking requests | Same as enquiries. | `VITE_BOOKING_ENDPOINT`. For live availability, a calendar service (e.g. Cal.com or Calendly) would replace the preferred date and time steps. |
| Prices | None approved, so all services are quotation-based. | Add approved prices to `approvedPrices` in `src/content/pricing.ts`. |
| Privacy and Terms | Placeholders describing how the site works, marked "Draft for legal review" and noindex. | Replace with solicitor-approved text, add the company number, and remove noindex. |

## Remaining limitations

- The "Marketing Collaterals & Print" strapline is still a content gap (no source copy); its pages work without it.
- Visual examples are the WDE artwork already used in the journey. The Scene 07 "Be Found." set is labelled "Demonstration concept by WDE". No client work, testimonials or results are shown, because none were supplied.
- Budget ranges on the enquiry form are the visitor's own budget bands, not WDE prices.
- The 3D bundle (Three.js) is about 264 KB gzipped. It loads only on the homepage, after the prerendered text.
- Phone review frames were captured in software-rendered headless Chrome. Real-device checks on iOS Safari and Android Chrome are still recommended.

## Build and test results

```
npm run build        exit 0
Design tokens in sync · Contrast: 92 pairings WCAG 2.2 AA
Content check passed: 9 services, 11 story stages, no production services or prices
Journey check passed: 23.8 screens, 410 hold samples still, 4401 samples reversible; 08→09 match 0.5135 m, width ratio 1.0000
Artwork check passed: 43 textures, 4.73 MB of 14 MB
Website renders current (Scene 08 screens re-rendered from the current homepage)
Journey matches the baseline: 477 samples, cameras and states identical
Scene 07 "Be Found." creatives: all checksums match docs/baseline/scene07-be-found.sha256
TypeScript (tsc -b): no errors
Prerendered 18 pages (one h1 each, metadata complete) + sitemap.xml (15 URLs)
Links: 819 internal references, 0 broken · Console: no errors (production build)
Horizontal overflow: none at 1280 or 375 on any page
```

New scripts: `npm run services:render` renders the nine service scene images, 3D only, from the journey holds. `npm run check:baseline` compares the desktop journey against the locked baseline.
