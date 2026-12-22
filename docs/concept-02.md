# WDE Website: Concept 02

A second, independent design direction for We Do Effects UK. It lives on the **`concept-02`** branch of the
same repository and deploys to its **own Vercel project**. The original website (branch `main`, Vercel project
`wde-uk-website`, https://wde-uk-website.vercel.app/) is not changed by anything here.

| | Original website | Concept 02 |
|---|---|---|
| Branch | `main` | `concept-02` |
| Vercel project | `wde-uk-website` | `wde-uk-concept-02` |
| Database schemas (same Supabase project) | `public`, `wde_demo` | `wde_c2`, `wde_c2_demo` |

## Safeguards

- `server/db.ts` refuses the original site's schemas (`public`, `wde_demo`): Concept 02 can never read or write
  the original site's customers, bookings or payments.
- `vercel.json` → `ignoreCommand` (`scripts/vercel-ignore.mjs`): the original project skips builds of this branch.
- The Concept 02 project only builds the `concept-02` branch (its own "Ignored Build Step" setting), so pushes to
  `main` never replace Concept 02.

## What is new (redesign, 8 Dec 2026, aligned with the We Do Effects Brand Book)

- **Design system** `src/styles/c2.css`: Brand Book colours only, headlines in caps serif with gradient fills,
  widely tracked small-caps labels, Manrope body; light canvas alternating with cinematic navy chapters that use
  the Brand Book's own ribbon artwork and luminous edge (`public/c2/brand/`, extracted unmodified from the PDF).
- **Logo**: the original black logo on light backgrounds (header), the white master on dark (footer).
  `Logo tone="dark"` / `tone="light"`; files from `brand/originals/`, trimmed and scaled only.
- **Homepage experience** `components/c2/OrbitExperience.tsx`: the hook at the centre with six service cards
  orbiting it → scrolling fades the hook and turns the orbit into the service navigator → selecting a service
  grows its card into the **Service Explorer**, an image accordion of that service's categories
  (`components/c2/CategoryAccordion.tsx`). Then About (navy), Selected work, the studio gallery, the call to action.
- **Service pages** `src/pages/ServicePage.tsx`: six hero art directions (brand book, shelf, poster wall, feed,
  browser, billboard) set in `content/c2/chapters.ts`, the same category accordion, what's included, a navy
  process chapter, deliverables, the existing calculator, and other services.
- **Packaging concept boards** for categories without real images: `brand/source/c2/*.html`, rendered with
  `node scripts/c2-render.mjs` (labelled Concept Project, fictional product names).
- Calculator, project, booking, payment, quote and **demo mode** reuse the original site's working code and API.

## Replacing portfolio images

All projects are in **`src/content/c2/work.ts`** (title, client, service, label, image, alt text, summary).
Images are in `public/c2/work/` (1600 × 1600, work inside the central area so CSS can crop to any card shape),
built by `python scripts/c2-assets.py` from genuine WDE material. To use a final client image: add the file to
`public/c2/work/`, point the item's `image` at it, update its text and `label`. No component changes are needed.
The cover image of each service is chosen in `src/content/c2/chapters.ts`.

Labels: **Studio Exploration** (WDE's own brand work), **Creative Concept** (Bath Superstore UK concept work),
**Concept Project** (future speculative pieces). Items marked `needsClientApproval` (all Bath Superstore images)
need the client's permission before Concept 02 is made public.

## Database setup (already done)

```
node --env-file=<production env file> scripts/db-migrate.mjs wde_c2
node --env-file=<production env file> scripts/db-migrate.mjs wde_c2_demo
node --env-file=<production env file> scripts/demo-seed.mjs wde_c2_demo
```

Vercel environment variables for the Concept 02 project: the Supabase integration (connected), plus
`DB_SCHEMA=wde_c2`, `DEMO_SCHEMA=wde_c2_demo` and `SITE_URL`. Stripe and Resend stay pending, exactly as on the
original site: payments in demo mode are simulated and no email is sent.
