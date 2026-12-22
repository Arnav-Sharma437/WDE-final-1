# WDE UK website: homepage redesign, six-chapter 3D story and service builder

**Audit and proposal, 1 December 2026.** This document is for review only. I have made no code changes.

It audits the developer's latest version, which is on GitHub `main` at commit `219ab37`. My local copy matches that commit exactly, and there are no newer updates on GitHub.

---

## 0. Audit: what exists today

### Homepage 3D experience

| Area | What is there now | Files |
|---|---|---|
| Table | A round 3.6 m "turntable":<br>• dark brushed-graphite top<br>• a thick dark fascia with a glowing cyan LED belt<br>• a wide conical gunmetal pedestal with a second LED ring at the floor<br>• an iris mechanism in a 0.8 m hub at the centre<br>• 10 cyan point lights under the top | `src/experience/world/Plate.tsx` |
| Table rotation | The whole table and every exhibit rotate as you scroll: 60° in the opening, then 35–45° per chapter, 400° in total. The camera rotates with them. | `journey.ts` (`tableRotationAt`, `camRotationAt`), `Stage.tsx` (`Turntable`) |
| Lighting | • A directional key light and a rim light that follow the camera<br>• a hemisphere fill<br>• an overhead "pool" spot<br>• the **top-left spotlight** (`logoSpot`, about 42 intensity, aimed from the upper left at the table)<br>• a reflection environment built from navy panels<br>• background: Midnight Black | `Plate.tsx` (`StudioLights`), `Stage.tsx` |
| Environment | A dark 20 × 20 m hall holding the Ads billboard, the bus shelter and the digital display | `world/Hall.tsx` |
| Human figures | Four stylised people around the table, shown in the opening and the finale | `world/Humans.tsx`, mounted in `Stage.tsx` |
| Opening frame | A wide, low angle across the table towards the billboard, with the HTML logo in the header at top-left | `journey.ts` (`POSES.front`) |
| Finale frame | Directly top-down over the table centre, with the logo in the hub. This is very close to the new opening you want. | `journey.ts` (`POSES.top`) |
| Scroll engine | The whole journey is a pure function of scroll position, so reverse scrolling works naturally and nothing moves when you stop. It has 8 windows (the opening, 6 chapters and the finale), 19.5 screens in total, with Lenis smooth scrolling. | `journey.ts`, `driver.ts` |

### How the nine exhibits map onto today's six chapters

The developer already regrouped the nine original exhibits into six chapters. The exhibits themselves are still the original nine, placed around the table.

| Chapter | Exhibits used today | Length |
|---|---|---|
| 01 Branding | S01 brand book → S02 logo glass plinth → S04 collaterals and print | 3.8 screens |
| 02 Packaging | S03 "Obscura Box": a flat dieline folds into a box, and a press tower debosses it | 2.6 |
| 03 Graphic Designing | S05 acrylic layers (banner, flyer, post, A3 poster) and the pitch deck | 2.2 |
| 04 Digital & Social | S06 phone and story panels → S07 "Be Found." campaign rail | 3.5 |
| 05 Website | S08 laptop → wireframe → UI → code → tablet and phone | 2.3 |
| 06 Ads & Campaigns | S09 magazine and phone, plus the hall billboard, shelter and display | 2.5 |

The chapters are already one continuous camera journey. Their lengths and quality are uneven, though, and each one still reads as separate exhibits rather than one story.

### Problems found that the brief doesn't mention

1. **Made-up performance figures.** The developer added invented results to the Digital & Social creatives: "+284% Organic Reach", "4.6x Search Lift", "+310% GROWTH", "1st Page" and growth bar charts (commit `d7a6a31`, `brand/source/campaign/creatives.html`). These break your "no fabricated statistics" rule, and I'll remove them in Stage 6.
2. **The safety checks are off.** The developer removed the design checks and the homepage-protection check from `npm run build`. I'll run them by hand and turn them back on once the new baseline is approved.
3. **Old service web addresses now show "page not found".** These are `/services/logo-design`, `/services/marketing-collaterals-print`, `/services/social-media-marketing` and `/services/digital-marketing-seo`. They need redirects to the merged pages.
4. **Logo animation file.** `public/brand/logo-animation.mp4` was added by the developer, used as a loader and then removed again. I need you to confirm it's an approved WDE asset before I use it.

### Service pages, pricing, cart and server (unchanged by the developer)

- **Service page** (`src/pages/ServicePage.tsx`): a hero, then overview, a work gallery with tilting cards and a lightbox, includes, approach, the pricing configurator, and "Explore other services". The styles are in `src/styles/service-editorial.css`.
- **Configurator** (`src/components/pricing/Configurator.tsx`): category tabs and one row per offering, with a "Your project" summary panel alongside. The developer replaced the "Price pending approval" badge with "✦ Bespoke Scope".
- **Catalogue** (`src/pricing/catalog.ts`): 6 services with 77 offerings, 9 add-ons and 29 packages. Branding alone has 32 offerings in 10 categories. The catalogue has **no logo animation** and **no printing** (only "Print ready artwork"). It also has **no conditional options**: everything is a flat list.
- **Prices:** none are set or approved. The engine shows only prices approved in `/admin`, in GBP. Prices are saved in the site's storage, but no storage is connected on Vercel, so prices can't be saved or shown on the preview link at the moment.
- **Cart** (`src/project/ProjectContext.tsx`): kept in the browser (`wde.cart.v2`). Each line is one offering, add-on or package with quantity, months or scope. Lines for removed services are dropped safely.
- **Server** (`server/`): the quote calculation (`POST /api/quote`, using the same engine), accounts, bookings with slot holds, and the deposit flow (Razorpay plus a simulator). Payments are **off**, and nothing here will be changed without your approval.

Current frames I captured for this audit are in the scratchpad folder `C:\Users\yuvik\AppData\Local\Temp\claude\745800b87bf7a939\4e7e703c-f1b9-40e8-a6e9-a8df6e75f384\scratchpad\audit-dec01\`. They're named `d-p0.png` (opening), `d-p1.6.png` (Branding), `d-p5.png` (Packaging), `d-p8.5.png` (Graphic), `d-p12.png` (Digital), `d-p16.8.png` (Ads) and `d-p19.4.png` (finale).

---

## A. Homepage visual redesign

### A1. The table: my recommendation is "Gallery White", a hybrid of A and B

I evaluated both directions against the work that has to sit on the table.

- **Direction A (white table):** strongest contrast and the most "premium exhibition" feel. Its one problem is the logo: you supplied it for **dark backgrounds only**, so it can't sit directly on a white top.
- **Direction B (blue table):** almost all of WDE's real artwork is navy, sapphire and electric blue: the brand book, posters, social posts, ads and website. On a blue table it blends in. That is exactly why today's scene looks like a "dark storage room".

**Recommendation: a cool-white table with a Deep Navy centre medallion.**

| Part | Material and colour | Why |
|---|---|---|
| Tabletop | Cool-white mineral composite (Pure White tinted towards Cool Grey). Satin, slightly translucent at the edge, with soft real reflections and no glossy glare. | Navy and blue deliverables stand out against it. Spotlight pools read clearly on it. From directly above it looks like a gallery plinth. |
| Centre medallion (about 0.9 m) | A recessed Deep Navy `#07152E` inlay with a fine Sapphire `#123FA8` bevel and a hairline Electric Blue `#087BEE` ring | This is where the original logo sits, on the dark background it was made for. The strong white-and-navy ring composition reads like a watch dial from above. |
| Edge profile | A slim 45 mm top. Its underside chamfers back to a knife edge, so it reads as a thin, precise slab rather than a drum. A single Electric Blue light line runs in the shadow gap under the edge, replacing the two thick cyan LED belts. | It's recognisable as a table and elegant from every angle. The light line is a brand accent, not a neon effect. |
| Structure | A recessed Sapphire apron ring and six tapered legs in brushed aluminium (Cool Grey `#B8BCC5`), joined by a low ring stretcher just above the floor. This replaces the conical pedestal. | It's clearly a table, not a stage or turntable. Light passes between the legs, so the scene feels open rather than heavy. |
| Sector markers | Very fine Cool Grey engraved lines and small chapter numerals (01–06) on the top surface. Cyan appears only as a small accent at the active chapter. | They quietly organise the six chapters around the table. |

- **Cyan Accent** `#00C8F0` is kept for small "active" signals only: the active chapter marker and the follow-spot's edge glint.
- **Shape:** I recommend keeping the round 3.6 m top. Every exhibit is positioned in sectors around that circle, so changing its shape would mean re-laying out all six chapters.

### A2. The environment: brighter and richer, not all navy

- The hall becomes a **graded studio**:
  - floor: polished Deep Navy, with a soft reflection of the white table;
  - walls: fade from Deep Navy into Midnight Black at the top, with one large, soft Sapphire wash behind the billboard side;
  - background colour: Deep Navy at the horizon, not pure black.
- **Fill light** goes up noticeably. The key light becomes a large overhead softbox (cool white) over the whole table.
- The **reflection environment** is rebuilt to be lighter: white softboxes and Cool Grey panels, with sapphire used sparingly.
- **Inactive exhibits are not hidden.** They sit in a soft, lower light level, so the active chapter reads through contrast, not darkness.

### A3. Lighting composition and the new spotlight system

1. **Remove:** the top-left spotlight (`logoSpot`) and its "beam" logic, plus the 10 cyan point lights under the table.
2. **Overhead lighting ring:** a slim, architectural brushed-aluminium ring hangs about 2.4 m above the table, centred on it. It carries the follow spot and explains where the light comes from, like a real exhibition rig. It sits mostly out of frame, and you see its edge in wide shots.
3. **One follow spot, driven purely by scroll:**
   - it travels along the ring and always aims at the active chapter's focal point;
   - its width, softness and brightness are set per moment in the journey: tight on the logo, wider for the overview, matched to each chapter's hero object;
   - it moves with the same eased camera path as the camera, so the light and the camera arrive together, and it reverses exactly when you scroll up;
   - a very faint visible light cone (about 4–6% opacity) gives it presence without haze;
   - it casts the main shadows, so exhibits get real, directional shadows on the white top.
4. **Soft key and fill:** large and low-contrast, so nothing falls into black.

### A4. Opening camera angle

- **The first frame** looks straight down at the table centre. The camera sits about 1.6 m above the medallion. It is tight enough that the logo is the hero (about 34% of the screen width on desktop), with the white table and its ring lines around it.
- **The logo** is the **original master file**, `brand/originals/WDE_Logo_Master.webp`, served from the same asset pipeline the 3D scenes already use. It is applied to the centre medallion as a flat inlay at its exact proportions: never recoloured, cropped or redrawn. The asset checksum check enforces this.
- **The spotlight** at first is a tight, crisp pool on the logo, with the rest of the table falling to soft light.
- **The header logo** stays hidden in the first frame, so the table logo is the only logo on screen. It fades into the header as the camera pulls away. The "scroll to explore" cue stays.
- **On scroll:**
  1. the camera rises and pulls back, still top-down;
  2. the spot opens to reveal the whole table;
  3. the camera tilts down from vertical to about 50° while travelling towards sector 01;
  4. the spot glides along the ring to Branding's first object;
  5. Branding's heading comes in.

  This is one continuous move with no cuts.
- **The finale** ends on the same top-down view of the logo, so the journey begins and ends on the logo. The finale already does this today.

### A5. Six-scene layout on the table

- The table stops rotating. The camera travels around a fixed table, as the brief describes. The compositions stay the same, because the camera currently rotates with the table anyway.
- **The six chapters take six 60° sectors**, clockwise from the front: 01 Branding, 02 Packaging, 03 Graphic, 04 Digital & Social, 05 Website, 06 Ads.
- Today there are nine 40° sectors holding the nine exhibits. Branding (three exhibits) and Digital & Social (two) get one wider sector each, with their exhibits arranged as one composition instead of side by side.
- Ads & Campaigns keeps the hall billboard, shelter and display behind sector 06, so the final chapter opens out from the table into the room.

---

## B. Six-chapter animation mapping

| Chapter | Keep | Combine | Redesign | Effort |
|---|---|---|---|---|
| **01 Branding** | The real brand book with page turns, the logo glass plinth with its logo-system tiles, the swatch fan and type specimen, and all the real stationery and print (business cards, letterhead, envelopes, tri-fold brochure) | S02 + S01 + S04 become one sequence in one sector | The order and the connections between pieces | High |
| **02 Packaging** | The Obscura Box with its real dieline, true folding mechanics, deboss, and the box family (No. 01, 02, 03) | Not applicable | Materials and lighting, the press (see below), and a final presentation | Medium |
| **03 Graphic** | Everything (the acrylic layers rising "layer by layer", and the pitch deck) | Not applicable | Only refitting to the new table, lighting and sector | Low |
| **04 Digital & Social** | The phone with WDE's real profile and posts, the story panels, and the "Be Found." campaign creatives | S06 + S07 become one ecosystem | The connections, and remove all made-up figures | Medium–high |
| **05 Website** | The laptop sequence (wireframe → UI → code → tablet and phone) | Not applicable | Refitting, plus a stronger design-to-build moment | Low–medium |
| **06 Ads & Campaigns** | The magazine, phone, billboard, shelter and display | Callbacks to every earlier chapter | The "everything comes together" climax | Medium |

### 01 Branding: one brand-building sequence

1. **The logo:** the follow spot lands on the glass plinth as it rises. The original logo is lit in the glass.
2. **The identity system:**
   - the logo-system tiles slide out from under the lockup (lockup, symbol, wordmark, frame);
   - the swatch fan opens beside it in the brand palette;
   - the type specimen slides in.

   All three are arranged on one shared grid line, so they read as one system.
3. **The brand book:** the camera moves to the book on the same grid line. The book opens and turns from the logo page to colour, typography, graphic elements and voice. Each swatch and the specimen "dock" against the matching page as it turns: the fan on colour, the specimen on typography.
4. **Applications:** the book's final spread ("applications") hands over to the stationery. The letterhead, envelopes and business cards slide out from under the book's right page onto the press bed.
5. **Print:** the brochure stands and unfolds on its easel.
6. **The system shot:** the camera rises to a three-quarter view of everything in one composed layout (plinth, book, swatches, stationery and brochure), like a professionally art-directed identity presentation.

**Logo animation (needs your confirmation):** if `logo-animation.mp4` is an approved WDE asset, it can play on the standing signage plaque in step 1, the way a client sees their animated logo.

### 02 Packaging: from concept to finished presentation

Your six steps already match the existing structure. The work is making it look and feel premium:

1. **Concept:** a structural line drawing of the box draws onto the table as a thin engraved line.
2. **Dieline:** the flat blank, with its WDE gradient inside face, settles exactly onto that drawing. The press bed lights it from below so the crease lines read.
3. **Folding:** the existing true-crease folding. Walls rise and roll over, the lugs lock and the lid lifts.
4. **Assembly:** the box closes.
5. **Finishing:** this replaces today's glowing cyan column, which reads as a light beam rather than a machine:
   - a real **brushed-steel deboss press head** comes down;
   - the camera symbol forms in the lid;
   - a soft-touch black board texture, foil edge glints and the gradient interior are shown in a close-up.
6. **Presentation:** the box opens to 105°. The family of three (presentation box, archive box and card case) rotates gently into a lit trio under the follow spot.

I'll only use WDE's own packaging artwork. I won't invent client products or labels.

### 03 Graphic Designing

Keep the animation and its timing. Refit it to the new sector, the white table (the plinth stays black, which looks very good on white) and the new lighting.

### 04 Digital & Social Media Marketing: one ecosystem

1. **Content:** the phone wakes with WDE's real post and profile grid.
2. **Formats:** the same creative unfolds into its placements. The story panels (9:16) stand up, then a feed (4:5) and a square, all as clear acrylic panels at true ratios.
3. **Touchpoints:** a fine engraved light line runs from the phone across the table to the "Be Found." wall, which holds the search ad (search visibility/SEO), the display suite (paid digital) and the feed ad.
4. **Analytics:** a single illustrative analytics panel with **no numbers at all**, only labelled stages ("Reach → Engage → Intent → Visit"), clearly decorative.
5. **Ecosystem shot:** a wide view where the phone, formats and wall read as one connected network of light lines.

I'll remove "+284%", "4.6x", "+310%", "1st Page" and the bar charts from the creatives.

### 05 Website Design & Development

- **Keep:** the full sequence: the lid opens, the wireframe on acrylic, the wipe to the real UI, the scroll, the code view, then the tablet and phone.
- **Add:** an explicit design-to-development moment. The acrylic wireframe slides across into the laptop screen and becomes the live page.
- **Refit:** the new sector and lighting.

### 06 Ads & Campaigns: the culmination

1. The magazine ad and the social ad phone light up on the table.
2. The camera rises, and the follow spot and the hall lights bring up the billboard, shelter and display one by one. This is the existing reveal.
3. **New:** for a beat, each earlier chapter's hero piece catches a small light at its sector: the logo plinth, the box, the poster, the phone and the laptop. The whole table reads as one campaign ecosystem behind the billboard.
4. The camera continues up into the finale's top-down view of the logo. That leads into the next homepage section.

### Transitions and pacing

- **Everything stays a pure function of scroll,** so it reverses naturally, has no independent animation, uses no scroll-jacking (Lenis smoothing only), and keeps spatial relationships consistent.
- **Chapter lengths are rebalanced** to roughly equal "visual time":
  - Branding about 3.4 screens;
  - Packaging, Graphic, Website and Ads about 2.6–2.8 each;
  - Digital & Social about 3.0;
  - the total stays at about 20 screens.
- **Moving between chapters:** the camera follows a smooth curved path around the table perimeter (Hermite curves, which the code already uses), and the follow spot leads by a fraction of a second.

---

## C. Service pages and the service builder

### C1. How the customisation works for visitors

- **Page order:**
  1. a short premium hero (name, one-line promise, a real WDE visual);
  2. **"Build your [service] package"**: the builder, immediately below;
  3. the work gallery (real WDE work, rendered from the new 3D scenes where useful);
  4. the approach;
  5. "Explore other services".

  The overview and "includes" content moves into the builder modules.
- **The builder is a short list of modules**, each a calm card. For example, Branding:
  - Logo design
  - Logo animation (only if confirmed)
  - Brand identity
  - Brand book
  - Collaterals & stationery
  - Printing (only if offered)
- **Each module has one clear "Include" toggle.** Turning it on reveals only its relevant options:
  - choices such as 2D or 3D;
  - counters such as the number of concepts, revisions or pages;
  - tiers such as "Essentials, Standard or Complete guidelines";
  - multi-selects such as which stationery items.
- **Options only appear when needed** (for example, the animation style appears only after Logo animation is switched on). Modules stay collapsed until used, so even Branding feels simple.
- **Ready-made packages become "Start from a package" presets.** Choosing one fills in the builder, and the visitor can still change any part.

### C1a. Reference study: the developer's preview (we-do-effects.vercel.app)

*Added 1 December 2026.* I used the reference only for structure, flow and behaviour. I'm not reusing its look (colours, fonts, imagery, button styling) or its prices. Its prices are for video and audio production, which WDE's agreed positioning excludes, so they aren't a guide for WDE in any case.

The reference has **two separate patterns**, and our builder combines the best of both.

**Pattern 1: the `/pricing` calculator ("Build your video quote")**

| Step | What the visitor does | What happens |
|---|---|---|
| 1. Service selection | Picks **one** service tile out of a grid of 7. Each tile has a name, a price or "From" price (or "TBD / POA") and a one-line description. | Selecting a different tile replaces the previous choice. The selected tile gets a tick and a highlighted border. |
| 2. Optional extras | Turns yes/no switches on or off for six extras. Each row shows "No · +£X" or "Yes · +£X". | Each extra adds a line to the quote. |
| 3. Conditional section | A "Reel quantity" group of 4 volume tiers appears **only** for the services where it applies. | Choosing another service makes the group disappear. This is the reference's "options appear based on earlier choices" behaviour. |
| 4. Live quote | A **sticky "Your quote" panel** on the right lists the chosen service and each extra with its amount, then the estimated total and the deposit due (a percentage, with a minimum). | It updates instantly on every click, with no submit button. |
| 5. Next step | "Continue to book" (`/book?package=…`) | It carries the chosen package into the booking enquiry. |

**Pattern 2: the individual service page (for example `/services/branding`)**

| Area | Behaviour |
|---|---|
| Hero | Large title over an image banner |
| Left column | Category tag, name, description, and a "What's included" checklist |
| Right column | A **sticky "Pricing & Options" card**: a base price, add-on checkboxes each with "+£X", a live **Total**, and **Add to cart** |
| Cart | A **slide-in drawer** ("Your order"). Each item shows its image, name, base price, its chosen add-ons listed underneath with their prices, a quantity stepper and a delete button. Below them are the estimated total and "Proceed to checkout". The header cart icon shows a count. |
| Services index | Cards, each with a short description and a "Starting at" price |
| Phone | Single column. The pricing card sits **below** the content and is not sticky. |

**Strengths to keep:**
- one clear decision area beside one always-visible quote;
- instant totals;
- extras as simple yes/no switches;
- conditional sections that appear only when relevant;
- add-ons listed under their item in the cart;
- a cart drawer that doesn't take you away from the page.

**Weaknesses to fix:**
1. **No categories within a service.** Each page sells one fixed package plus a few add-ons, and there is no way to choose *parts* of a service (for example, logo design without a brand book). Separately, the `/marketing/*` sub-pages are placeholders ("Content coming soon...").
2. **The calculator and the service pages are disconnected.** The rich interaction is on `/pricing` and the simple version is on each service page, so visitors meet two different models.
3. **On a phone the total disappears** below a long page, and nothing stays in view.
4. **The cart can't edit choices.** It only changes quantity, and a quantity stepper on a bespoke package doesn't make sense.
5. **"TBD / POA" tiles add nothing to the total,** and the visitor isn't told that.
6. **The deposit is shown before any brief.** WDE's deposit belongs to the booking step, and only once you approve it.

### C1b. The WDE adaptation: one service store per service page

This takes the reference's interaction structure, puts the calculator *into* every service page, adds categories and subcategories, and presents it in WDE's brand: the approved palette, Cormorant/Manrope typography, real WDE work, and the same white-and-navy materials as the new homepage table.

**Page structure (desktop)**

1. **Service hero, short:**
   - a statement in Cormorant;
   - a still rendered from that service's homepage chapter on the new Gallery White table, so the page visibly continues the homepage scene (for example, the Branding page opens on the brand book and plinth);
   - the chapter number (01–06), matching the homepage.
2. **"Build your Branding package"**, the store, in two columns (about 62% and 38%).
   - **Left: the category rail and modules.**
     - A slim **category rail** sticks under the header, with chips such as *Strategy · Logo · Identity · Brand book · Stationery & print*. Each chip shows a small count of selected items.
     - This is the reference's single tile grid, broken down **by category**. Clicking a chip scrolls to that group, and the rail follows your position on the page.
     - Each category holds **module cards** (the reference's tiles, as full-width rows). A card shows the name, one line of description, its starting price (or "Price on request") and an **Include** switch.
   - **Choices appear when needed.** Including a module expands it smoothly to show only its relevant options. This is the reference's conditional "Reel quantity" behaviour, applied everywhere and nested where useful. Option types are:
     - segmented choices (2D or 3D);
     - steppers (number of concepts, revisions or pages);
     - tier cards (guideline depth);
     - small multi-select chips (which stationery items).

     For example, turning on Logo animation reveals the 2D/3D choice, and choosing 3D reveals duration options, if offered.
   - **Right: "Your package", the integrated summary** (the reference's "Your quote", elevated).
     - It's a sticky panel styled like a printed **project sheet**: a white card with navy type and a sapphire rule. It's deliberately the same material language as the homepage table, so it feels part of the experience rather than a widget.
     - Lines are **grouped by category**, so it's never a flat list. Each line shows the option, quantity × unit and its amount, with a gentle highlight as it changes.
     - Below the lines: the subtotal, VAT if approved, and the **estimated total** in large figures.
     - A clear note covers any "Price on request" items ("Estimate excludes 2 items priced on request"). The reference doesn't do this.
     - Actions: **Add package to project** (primary), plus "Save and book a consultation" and "Clear".
     - There's **no deposit here.** The deposit appears only in the booking flow, and only once approved.
3. **What's included and how we work:** short, scannable, built from the existing content.
4. **Selected work:** real WDE work only.
5. **Explore other services:** the six chapter cards in homepage order.

**Starting points.** Above the modules sits a row of **"Start from a package"** cards using the existing catalogue packages. Picking one switches on and fills the matching modules. Every choice can still be changed, and the summary marks the package as "customised".

**Phone and tablet**

- Modules come first, in one column, and the category rail becomes a horizontal, swipeable chip bar.
- A **sticky bottom bar** always shows the number of items and the estimated total, plus "Review". The reference loses the total on phones.
- "Review" opens the full package summary as a bottom sheet, with "Add package to project".
- Every control is at least 44 px. Nothing depends on hover. There's no horizontal scrolling.

**Cart (the reference's drawer, made editable)**

- Adding a package shows a short confirmation and opens a **slide-in project drawer** from the header Project button. You stay on the page. The `/project` page stays as the full review.
- **Each package is one line,** for example "Branding · custom package", with its chosen options listed under it by category with their amounts, plus the package total.
- **Edit** returns to the service page with every choice restored, and **Remove** deletes it. There's no quantity stepper on bespoke packages; a "Duplicate" action can stand in where useful.
- The drawer footer shows the estimated total across all packages, then **"Review project and book a consultation"**. This connects to the existing `/project` and `/book` flow. There is no payment step.

**Improvements over the reference, in summary:**
- categories and subcategories within each service;
- the calculator in every service page, not a separate page;
- conditional options at every level;
- the summary grouped by category;
- honest "on request" handling;
- an always-visible total on phones;
- editable cart lines;
- no premature deposit;
- service visuals that continue the homepage's table, so both workstreams read as one brand.

### C2. A separate configuration for each service

Each service gets its own builder definition: modules, fields, rules and price fields. These would go in a new file `src/pricing/builders.ts`, generated from or kept alongside the catalogue.

Here is what I propose to start from, **using only offerings that are already in the catalogue**. The items marked "needs confirmation" are things WDE may not offer.

| Service | Modules (drawn from the existing catalogue) |
|---|---|
| Branding | Strategy (strategy, positioning, naming, voice, messaging) · Logo design (concepts, revisions, variations, logo system) · Logo animation 2D / 3D *(needs confirmation: not in the catalogue)* · Identity (visual identity, patterns, digital branding, applications) · Brand book (guidelines or complete brand book) · Stationery (business cards, letterheads, envelopes) · Brochures and documents (pages) · Promotional print (flyers, posters, banners, standees, invitations, signage) · Printing *(needs confirmation: the catalogue has only "print ready artwork")* |
| Packaging | Packaging type (product packaging, box, carton, sleeve, packaging system), with quantity per product or SKU · Labels and stickers · Artwork (dieline application, SKU adaptations, mockups) · Production and materials *(needs confirmation: not in the catalogue)* |
| Graphic Designing | Presentations (pitch deck or corporate, by number of slides; templates) · Infographics · Event branding · Communication design |
| Digital & Social | Strategy · Social management (months, platforms *(platforms need confirmation)*) · Content (posts and graphics per month, template kit) · SEO (audit, keyword research, on-page by number of pages, technical, monthly) · Paid media management (months; media spend is always shown as separate) · Analytics and reporting |
| Website | Website type (brochure site, landing page, e-commerce with product tiers) · Pages (design and build per page) · UX/UI screens · Add-ons (copywriting per page, analytics dashboard) · Integrations and features *(needs confirmation: not in the catalogue)* |
| Ads & Campaigns | Campaign type (multichannel, digital and social, experiential, cause) · Key visuals · Advertising creatives · Digital banner sizes |

### C3. How pricing is calculated

- **One shared engine**, extended, not replaced. It runs in the browser for instant updates and on the server for the trusted quote, as it does today.
- **Each priced option is a price field**, as today. A field can be a fixed price, a price per unit, a per-month price, a tier price, or a percentage on a module (for example, rush delivery, if you want that). Included items are £0 and shown as "Included".
- **The summary panel shows:**
  - each selected line with its unit price × quantity;
  - module subtotals;
  - the subtotal;
  - VAT, if you approve it;
  - the estimated total;
  - the deposit, if approved.

  It updates instantly with no "submit".
- **Missing prices are never filled in automatically.** Until a price is approved, that line shows "Price on request" and the total says "Estimate excludes 2 items priced on request".

### C4. Prices: what I need from you before building the pricing logic

**No price exists in the project today.** To build the calculator with real numbers I need:

1. **A price list in GBP for each option** in the agreed modules: base prices, per-unit prices, tiers, and what is "included".
2. **Whether VAT applies** (20%?) and whether prices are shown with or without VAT.
3. **Whether "Logo animation", "Printing", "Packaging production and materials", "Website integrations" and "Social platforms" are offered, and how they are priced.** Printing usually depends on quantity × stock × finish, so it may be best as "quoted after brief".
4. **Whether prices are exact or "from" prices.**
5. **Where prices are kept for the prototype:**
   - **(a) recommended:** a reviewed price file in the code. It's simple, works on free Vercel and is version-controlled. The `/admin` pricing screen stays for the final site.
   - **(b)** connect free Upstash storage on Vercel so `/admin` works on the preview. That's a settings change that needs your approval.

### C5. How the cart keeps the selections

- A configured package becomes **one cart line** ("Branding: custom package"). It stores the complete configuration: which modules, every chosen option and quantity, and the price breakdown it showed.
- **The cart shows the full breakdown.** "Edit" opens the builder with exactly that configuration restored. "Remove" removes it.
- **The server recalculates** every cart quote from the stored configuration, so the price can't be tampered with in the browser. This uses the same engine as the builder.
- **Storage:** the cart is upgraded from `wde.cart.v2` to `wde.cart.v3` with a safe migration. Old single-item lines still work, and lines for removed services are dropped as they are today.

### C6. Existing features I would reuse unchanged

- The pricing engine core, `/api/quote`, and approved-prices-only behaviour.
- The cart context, header cart count, toast and `/project` page (restyled for package lines).
- Meeting booking with slot holds, accounts and sign-in, and the admin.
- The deposit flow stays **off**. No payment settings will change.

---

## D. Technical plan

### Files to change

- **Homepage:**
  - `src/experience/Stage.tsx`: remove `StudioHumans`, `Turntable` rotation, and the old lights; add the new rig.
  - `world/Plate.tsx`: the new table and the medallion logo.
  - `StudioLights`: replaced by the new rig.
  - `world/Hall.tsx`: environment and brightness.
  - `three/materials.ts`: white composite, aluminium, navy inlay.
  - `data/world.ts`: 6 sectors.
  - `data/scenes.ts`: six-sector layout and paces.
  - `data/journey.ts`: opening and top poses, the spotlight state, the Branding and Digital sequences, and the transitions.
  - The station files `S01`–`S09`: repositioned into six sectors, the Branding reorder, the Packaging press, and the Digital connections.
  - `Journey.tsx` and `journey.css`: the header logo hidden at the opening, plus copy positions.
  - `brand/source/campaign/creatives.html`: remove the made-up figures, then re-render.
  - `scripts/check-journey.mjs`: updated for six sectors.
- **Service pages:**
  - `ServicePage.tsx`;
  - `Configurator.tsx` becomes the builder;
  - `ProjectPage.tsx` and `ProjectContext.tsx`;
  - `pricing/types.ts` and `engine.ts`;
  - `server/app.ts`: quote validation for configurations;
  - `service-editorial.css`.
- **Site:** `vercel.json` (redirects for the four old service addresses) and `package.json` (turn the checks back on).

### New files

- `world/LightingRig.tsx`: the overhead ring, the follow spot and the light-cone mesh.
- `world/Medallion.tsx`: the centre inlay with the master logo.
- `data/spotlight.ts`: the spotlight state per scroll position, as a pure function.
- `pricing/builders.ts`: the per-service modules, fields and rules.
- `pricing/builder-engine.ts`: rules and quoting for configurations, with tests.
- `components/pricing/Builder*.tsx`: the module card, option controls and summary panel.

### What I'll protect

- Lenis smooth scrolling, the pure-function journey and reduced-motion support.
- All real WDE artwork and the asset checksums.
- The original logo, untouched.
- The prerendered pages and SEO.
- The stale-version recovery.
- Accounts, booking, admin and the payment code (untouched; payments off).
- Graphic and Website animations, kept as they are.

### Technical risks

1. **Performance:** a shadow-casting follow spot plus the white surface's soft reflections. I'll keep one shadow light, use a 2048 shadow map on desktop and 1024 on mobile, use no real-time reflections (a static environment plus a baked contact shadow), and measure frame rate on a mid-range phone profile.
2. **The white table shows more:** every exhibit's base and shadow will be visible. Some exhibit bases (dark plinths and docks) may need small material updates.
3. **Moving to six sectors** changes every exhibit's position. The journey check and recorded baseline must be re-recorded after each chapter is approved.
4. **Text legibility:** chapter headings currently sit over dark areas. Over a brighter scene they need a soft gradient scrim or adjusted positions.
5. **Mobile:** the top-down opening is naturally good in portrait. Chapters reuse the existing portrait framing, which needs re-tuning per chapter.
6. **Pricing is blocked** until prices are supplied. Everything else in the builder can be built and tested with "Price on request" lines, plus test-only prices on this computer.

### Testing approach

- **Frame captures** for every chapter (start, middle and hold) at desktop 1440 × 900, tablet 820 × 1180 and phone 390 × 844, compared before and after.
- **Reverse-scroll and stop checks:** the journey check confirms the state is identical going forwards and backwards, and the frame counter confirms nothing renders while scrolling has stopped.
- **The design, asset and content checks** pass on every stage.
- **Builder tests:** a unit test for every service's rules (option visibility, quantities, totals, and "Price on request" handling). An end-to-end run builds a package, adds it to the cart, edits it, removes it and gets the server quote, on desktop and mobile.
- **A full-site crawl** (every route, no console errors, no horizontal overflow), keyboard-only use of the builder, and contrast checks.

---

## E. Recommended stages (each one reviewed and approved before the next)

I'll show screenshots or the local preview at each stage. I'll only save to GitHub when you approve, and won't publish anything without your go-ahead. Please ask the developer not to edit `src/experience/` (homepage) during stages 1–8, or the service-page files during stages 9–11, to avoid clashes.

| Stage | What you'll review |
|---|---|
| **1. Table look development** | Rendered frames of the recommended "Gallery White" table and the alternative Direction B, in four views each (top-down opening, chapter three-quarter view, low hero angle, wide view), with the new lighting. These are made from a scratch copy, so nothing changes in the project. **You choose the direction here.** |
| **2. Environment and lighting** | Human figures removed, the top-left spotlight removed, the new table, the brighter hall, the overhead ring and the static table, with all current chapters still working |
| **3. Opening** | The top-down logo opening, the follow spot, and the continuous pull-back into Branding (desktop and phone) |
| **4. Branding chapter** | The full brand-building sequence |
| **5. Packaging chapter** | The concept-to-presentation sequence with the new press and materials |
| **6. Graphic + Digital & Social** | Graphic refitted; Digital & Social as one ecosystem, with the made-up figures removed |
| **7. Website + Ads & Campaigns + finale** | Website refitted; the culmination and finale; equal pacing across all six chapters |
| **8. Mobile, tablet and performance** | Device tuning, performance, reduced motion, and the checks turned back on |
| **9. Builder engine** | Per-service modules and rules, the server quote and tests. Uses "Price on request" until prices arrive. |
| **10. Service page design** | The redesigned pages, with the sticky summary panel on desktop and the sticky total bar on mobile |
| **11. Cart and project page** | Configured packages in the cart, with edit, remove and breakdown |
| **12. Full QA and handover notes** | Every route and device, redirects for old addresses, final report |

The pricing questions in C4 can be answered while stages 1–8 are in progress.

**Stage 1 status (1 December 2026): renders ready for review.** See `stage1/table-concepts.jpg`, or open `stage1/index.html` for the enlargeable version. The renders were made from a scratch copy of the project. My conclusions:
- Gallery White makes WDE's blue and black work (the box, the posters, the brand book) stand out like product photography.
- Premium Blue repeats today's problem: the objects merge into the table.
- In both, the room is still too dark in the wide views. Brightening it is part of Stage 2.

**Stage 1 revision (1 December 2026):** see `stage1/revision-sheet-1.jpg` (the opening and the six chapters) and `stage1/revision-sheet-2.jpg` (the room, the two bases, close-ups and phone). Changes from the first round:
- The black disc is replaced by a slim Deep Navy plaque carrying the original logo, inside an engraved dial with six chapter marks.
- The exhibits are grouped into six chapter fields.
- The Digital campaign wall is turned to stand behind the phone and stories, so the chapter reads as one ecosystem.
- The room is now a white gallery with a sapphire feature wall and a pale polished floor.
- The table has a 50 mm top with a sapphire edge stripe, with two base options: blade legs, or a sapphire plinth (recommended).
- An editorial type panel and header show where the text sits.
- The Digital creatives are the approved versions, with none of the developer's invented figures.

Still to come in the build stages: Branding as one physically assembled presentation (Stage 4), the packaging press and finishes (Stage 5), and the animation between chapters.

**How the homepage and service pages connect:** the white "project sheet" summary panel on the service pages uses the same white-and-navy materials as the Gallery White table and its centre medallion. The service-page hero stills are rendered from the same scene, so moving from the homepage to a service page feels like walking up to that part of the table.
