# Stage 2: the Pavilion homepage and the service calculator

Branch: `stage-2-pavilion`, created from `main` at `219ab37` (the developer's latest). Nothing is committed, pushed or
deployed. `main` and the live sites are unchanged.

## Homepage: "The Pavilion" (`src/experience/pavilion/`)

- **Scene:** the Hexagon Pavilion table, the studio room and the six chapters, ported from the approved concept lab.
- **The scroll journey:** a pure function of scroll position (`timeline.ts`, `path.ts`):
  - scrolling down advances, scrolling up reverses, and stopping holds;
  - the canvas renders only when the scroll changes;
  - smooth scrolling uses Lenis, already in the project.
- **Each chapter has an approach, a build animation and a rest:**

  | Chapter | Animation |
  |---|---|
  | 01 Branding | The Identity Case opens and reveals the complete identity system |
  | 02 Packaging | High over the flat dieline, which folds into the box; the lid closes, then opens; the box family lights up (camera moves closer) |
  | 03 Graphic Designing | The pitch deck stands, then the acrylic layers rise back to front |
  | 04 Digital & Social | Two equal, mirrored areas, Social Media Marketing (stories, a post, highlight covers) and Digital Marketing (paid social, display ads, search and SEO), with nothing standing between them (the centre stand was removed at the client's request on 2 Dec). Lines run out into both areas, the tall pairs rise together, then the mid pieces, then the highlight covers and the search lightbox. On phones the camera holds on Social, pans, then holds on Digital. (Revised 2 Dec: the central Campaign Strategy zone was removed, as campaigns have their own chapter.) |
  | 05 Website | The lid opens as the camera arrives, then close-ups follow the build: the wireframe engraving, the live UI and scroll, the code view, then the tablet and phone |
  | 06 Ads & Campaigns | The maquettes stand up, the phone wakes, the camera pulls back and the campaign wall lights section by section |

- **Overlay** (`Pavilion.tsx`, `pavilion.css`):
  - a solid white text panel per chapter (left on desktop, bottom on phones);
  - an 01–06 rail that jumps to each chapter;
  - a "Scroll to explore" cue;
  - a keyboard-only "Skip the studio tour" link.

  Reduced motion shows each chapter's finished composition without camera moves.
- **Site header:** the homepage now uses the standard site header (logo and full navigation).
- **Kept from the developer's version:** the old journey (`src/experience/Journey.tsx`) stays in the code, unused. The services list and the call-to-action section are unchanged.
- **Small shared changes:**
  - `data/journey.ts` gains an exhibit-mode switch (`handover`/`nextSt`), used by stations S03, S05 and S08;
  - `three/materials.ts` has the approved finishes (light aluminium, white composite, clear glass, navy instead of black).
- **Digital & Social creatives restored:** they are back to the approved versions from commit `0dfafd6`, so none of the invented "+284%" figures and growth charts appear. The developer's versions remain in Git history.

## Service pages (`src/pages/ServicePage.tsx`, `src/components/pricing/ServiceBuilder.tsx`)

Follows the client's pricing reference (we-do-effects.vercel.app/pricing and /services/*).

- **Layout:**
  - a compact header: title, short description and one service image (from the new Pavilion) that opens larger;
  - then the calculator: the service's components as selectable tiles grouped by category, each showing its price or "Custom quote";
  - selecting a tile reveals only its relevant options (quantity, months or scope) and what it includes;
  - optional extras as yes/no switches, and optional ready-made packages.
- **"Your selection":** stays in view (a bottom bar that opens a sheet on phones and tablets). It lists every line with its amount or "Custom quote", the estimated total, and a note for items quoted after a brief.
- **The cart:** "Add to project" puts the selection in the cart. Returning to the page loads it, and "Update project" replaces it, so a selection can be edited later. The cart page's "edit" link goes to the calculator.
- **Prices:** come only from prices approved in /admin; none are invented. Until prices are approved, every line shows "Custom quote".

## Verification (production build, `npm run build`)

- **Homepage, desktop 1440 × 900 and phone 390 × 844:**
  - every chapter lands with the correct panel and rail item;
  - no console errors and no failed requests;
  - no horizontal overflow;
  - zero frames rendered while the scroll is still.
- **Reverse scrolling:**
  - all six chapter sequences give identical frames going down and coming back up: 36 of 36 on desktop and on phone;
  - on the phone, the Ads chapter's only difference was the anti-aliasing of one line of panel text. The 3D frames are identical.
- **Calculator:** 19 checks pass in a clean browser:
  - selecting a component, options appearing, the quantity changing;
  - a yes/no extra, the summary lines and "Custom quote";
  - adding to the project, the cart contents, the cart page;
  - returning to edit, "Update project" replacing the lines;
  - each service showing its own components, scope options and overflow.

  The same flow passes on a phone, including the bottom-bar summary.
- **Crawl:** 15 pages at both sizes; no console errors, failed requests, broken images, overflow or missing pages.
- **Lighting audit (concept lab, 10 views):**
  - the spotlight darkens at most 0.12% of any frame;
  - every contact shadow is footprint-sized.

  Heat maps are in `lighting-audit/`.

After the Digital & Social revision (2 Dec), all of the above were re-run:
- the build and type check;
- the homepage check at both sizes;
- the chapter 04 sequence: 6 of 6 frames identical in reverse on desktop and phone;
- the calculator tests and the 15-page crawl.

In the other chapters' frames, the only pixel changes are where the Digital table shows in the background. The Digital service page's header image was re-rendered to match.

Evidence (kept locally, not in the repository): `homepage-desktop/`, `homepage-phone/`, `chapter-sequences/` (`sheet-*.jpg`), `service-pages/`, `lighting-audit/`.
