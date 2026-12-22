# We Do Effects: Design System Foundations

**Status:** foundations approved 21 November 2026, with the decisions in section 9 applied · **Authority:** approved brand book, pages 05 (colour), 06 (typography), 07 (graphic elements)

This file sets out the rules. The values live in code:

| What | Where |
|---|---|
| Colour, type, spacing, layout, motion tokens | [`src/styles/tokens.css`](src/styles/tokens.css) |
| Fonts and font-role tokens | [`src/styles/fonts.css`](src/styles/fonts.css) |
| Typography role classes | [`src/styles/typography.css`](src/styles/typography.css) |
| Reset, focus, skip link, container, grid | [`src/styles/base.css`](src/styles/base.css) |
| JavaScript mirror (Motion, GSAP, Three.js) | [`src/design-system/tokens.ts`](src/design-system/tokens.ts) |
| Live specimen (development only) | `npm run dev`, then open `/design-system.html` |

Two automated gates run on every `npm run build` (or together with `npm run check:design`):
- `npm run check:tokens` fails if the CSS and JavaScript values drift apart.
- `npm run check:contrast` reads the real CSS, works out every colour role on every background (blending translucent tints over the background) and fails if any of the 92 pairings drops below WCAG 2.2 AA. Add `-- --report` to see every ratio.

---

## 1. Colour

### Palette (exact brand book values)

| Token | Name | Hex | Brand role |
|---|---|---|---|
| `--wde-midnight-black` | Midnight Black | `#050609` | Primary (base) |
| `--wde-deep-navy` | Deep Navy | `#07152E` | Primary (base) |
| `--wde-sapphire-blue` | Sapphire Blue | `#123FA8` | Primary accent |
| `--wde-electric-blue` | Electric Blue | `#087BEE` | Secondary accent |
| `--wde-cyan-accent` | Cyan Accent | `#00C8F0` | Highlight |
| `--wde-pure-white` | Pure White | `#FFFFFF` | Neutral |
| `--wde-cool-grey` | Cool Grey | `#B8BCC5` | Neutral |

**Rules**
- No new hues. Translucent versions of an approved colour (`rgb(var(--wde-electric-blue-rgb) / 0.4)`) are allowed; new hex values are not.
- Components use **semantic tokens** (`--color-text`, `--color-bg`, `--color-link` …), never primitives or raw hex. This is what lets one component work on every surface.
- **Usage proportion (brand book):** 60% primary base (Midnight, Navy) · 25% accent (Sapphire, Electric, Cyan) · 15% neutral (White, Cool Grey). The site is dark-first; white is a neutral, not a page background.
- **Approved combinations:** Navy + Electric + White · Sapphire + Cyan + Cool Grey · Navy + Sapphire + Cool Grey.

### Functional UI colours (status feedback only)

These are **not** additions to the brand palette. The seven brand colours are unchanged. Functional colours exist only to make status messages clear and accessible. They never appear in graphics, ribbons, 3D scenes, illustrations or marketing.

| State | Dark backgrounds | White background | Rule |
|---|---|---|---|
| **Success** | Cyan Accent `#00C8F0` (brand) | Sapphire Blue `#123FA8` (brand) | Always with a clear text label ("Message sent"). Cyan fails on white (2.0:1), so success switches to Sapphire there. |
| **Error** | `--ui-error-on-dark` `#FF5C6C` | `--ui-error-on-light` `#B4232F` | A restrained red, only for errors: field errors, failed submissions. Text, icon, 1px border or a faint tint, never large red areas. |
| **Warning** | `--ui-warning-on-dark` `#F5B547` | `--ui-warning-on-light` `#8A5300` | Only where a warning is genuinely needed (for example, provisional prices or an unsaved change). If in doubt, it isn't a warning. |

Components use the semantic tokens, which switch automatically per background:
- `--color-success`, `--color-error`, `--color-warning`: status text, icons and borders.
- `--color-*-bg`: a faint tint for message panels (12% on dark backgrounds, 8% on white). Body text inside the panel stays `--color-text`.
- `--color-on-*`: text on a solid status fill. Midnight on dark backgrounds, white on white backgrounds.

**Verified contrast** (all AA, checked automatically on every build):

| Pairing | Midnight | Navy | White |
|---|---|---|---|
| Success text | 10.15 | 9.10 | 9.12 |
| Success text in its tinted panel | 8.71 | 7.38 | 7.99 |
| Error text | 6.75 | 6.06 | 6.52 |
| Error text in its tinted panel | 6.05 | 5.32 | 5.70 |
| Warning text | 11.18 | 10.02 | 6.33 |
| Warning text in its tinted panel | 9.40 | 8.14 | 5.64 |
| Body text in any tinted panel | ≥ 17.04 | ≥ 14.74 | ≥ 17.73 |
| Text on a solid fill (success / error / warning) | 10.15 / 6.75 / 11.18 | same | 9.12 / 6.52 / 6.33 |

**Rules**
- Status is never shown by colour alone: every state has an icon **and** words. Success and links share Cyan, so the label is what tells them apart.
- **Sapphire backgrounds:** status colours don't reach AA there. Keep forms and status messages off Sapphire. If one must appear, its tokens fall back to white, and the icon and label carry the meaning.
- Error and warning colours are never used for emphasis, sales or urgency messaging.

### Gradient

`--gradient-brand`: **Deep Navy → Sapphire Blue → Electric Blue → Cyan** (also `--gradient-brand-vertical`). It's for light, depth and ribbons. Never put body text over the bright end of it.

Supporting treatments taken from page 07:
- `--gradient-depth`: "solid depth" background (Navy glow fading into Midnight)
- `--gradient-luminous-line`: the "luminous edge" light streak used as a divider
- `--glow-electric`, `--glow-cyan`: soft light around edges

### Semantic tokens and surfaces

The default surface is Midnight. Setting `data-surface` on a region re-maps every semantic token for that region:

| Surface | Background | Text / muted | Links & focus | Use |
|---|---|---|---|---|
| default | Midnight | White / Cool Grey | Cyan | Most of the site |
| `raised` | Deep Navy | White / Cool Grey | Cyan | Cards, bands, depth |
| `sapphire` | Sapphire | White / White | White | Occasional emphasis bands |
| `inverse` | Pure White | Midnight / Midnight 72% | Sapphire | Sparingly (15% neutral) |

### Contrast findings (WCAG 2.2)

Text on background, contrast ratio:

| Text ↓ / Background → | Midnight | Navy | Sapphire | Electric | White |
|---|---|---|---|---|---|
| White | 20.26 | 18.17 | 9.12 | **4.14** | — |
| Cool Grey | 10.65 | 9.55 | 4.79 | 2.17 | 1.90 |
| Cyan | 10.15 | 9.10 | 4.57 | 2.07 | 2.00 |
| Electric | 4.90 | **4.39** | 2.21 | — | 4.14 |
| Sapphire | 2.22 | 1.99 | — | 2.21 | 9.12 |
| Midnight | — | 1.12 | 2.22 | 4.90 | 20.26 |

AA needs 4.5:1 for normal text, and 3:1 for large text (24px+, or 18.66px+ bold) and for UI boundaries.

What this means in practice:
1. **White text on Electric Blue fails AA (4.14:1).** An Electric Blue button needs **Midnight text** (4.90:1), which is what `--color-on-accent` gives. A Sapphire fill takes white text (9.12:1).
2. **Sapphire is never text on dark backgrounds** (about 2:1). It's for fills, glows and ribbons.
3. **Electric Blue text** passes only on Midnight (4.90:1). On Navy it's large text or icons only, so the `raised` surface switches small accents to Cyan.
4. **Cyan and Cool Grey never go on white** (about 2:1). The `inverse` surface switches accents to Sapphire, and text on an accent fill to white (Midnight on Sapphire is only 2.2:1). The contrast gate caught this while the system was being built.
5. Translucent text over gradients or 3D scenes must be checked against the **brightest pixel behind it**. Add a scrim or keep text in the content safe zone (section 4).

---

## 2. Typography

Font roles follow page 06 and use the approved temporary fallbacks (see `fonts.css`):

| Token | Brand font | Current fallback | Role |
|---|---|---|---|
| `--font-display` | Aderet MF | Cormorant Garamond (500) | Headlines |
| `--font-caps` | SiriusW01-CapsRegular | Cormorant SC (500) | Section titles, uppercase labels, short identifiers |
| `--font-body` | Manrope | Manrope | Body (400), subheadings (600) |

### Scale

The scale is fluid between a 360px and a 1440px viewport. The rem-based values still scale when someone zooms or enlarges text.

| Token | Phone → desktop |
|---|---|
| `--text-xs` | 12 → 13px |
| `--text-sm` | 14 → 15px |
| `--text-base` | 16 → 18px |
| `--text-lg` | 18 → 21px |
| `--text-xl` | 21 → 26px |
| `--text-2xl` | 25 → 34px |
| `--text-3xl` | 30 → 46px |
| `--text-4xl` | 36 → 62px |
| `--text-5xl` | 44 → 88px |
| `--text-6xl` | 52 → 128px |

### Roles (brand book type hierarchy)

| Brand book role | Class | Font | Size | Leading | Tracking |
|---|---|---|---|---|---|
| Hero statement | `.type-display` | Display, capitals | 6xl | 1.02 | −0.015em |
| Main headline | `.type-main-headline` | Display, capitals | 5xl | 1.02 | −0.015em |
| Section headline | `.type-section-headline` | Display, capitals | 4xl | 1.12 | −0.005em |
| Subsection title | `.type-subsection-title` | Caps | xl | 1.2 | 0.22em |
| Content heading | `.type-content-heading` | Caps | base | 1.2 | 0.16em |
| Supporting subheading | `.type-subheading` | Manrope 600 | lg | 1.35 | 0 |
| Lead paragraph | `.type-lead` | Manrope 400 | lg | 1.55 | 0 |
| Body copy | `.type-body` | Manrope 400 | base | 1.55 | 0 |
| Label text / caption | `.type-label`, `.type-caption` | Manrope 600/500, capitals | xs | 1.2 | 0.2em |

### Case (approved)

- **Headlines are set in capitals**, following the brand book, **including longer website headlines**. This covers the display, main, section, subsection and content heading roles. Bare `h1`–`h6` elements are capitals by default too, so no heading slips through in sentence case.
- **Paragraphs, descriptions, supporting subheadings, lead text, body copy, captions in sentences, buttons and form text stay in natural sentence case.**
- **Write headlines in sentence case in the content and HTML.** CSS applies the capitals. Screen readers then read words rather than spelling out letters, the copy stays reusable (meta titles, social cards), and it still reads properly if the CSS fails to load.
- Long capitalised headlines need the room: keep them within `--measure-headline` (24 characters per line) and let `text-wrap: balance` even out the lines. If a headline runs past about three lines on a phone, edit the copy rather than shrinking the type.

### Headline light (approved)

The white-to-cyan gradient from the brand book's page titles is an approved headline treatment: `.text-luminous`, using `--gradient-headline`.
- **Use it prominently on the hero headline**, and **selectively on important section headlines**: roughly one per major chapter of a page, not one per section.
- **Never on every heading**, and never on body text, subheadings, labels, captions, buttons or links.
- Contrast: both ends pass on Midnight (20.3 and 10.2) and Navy (18.2 and 9.1). On Sapphire the cyan end is 4.6, fine at headline sizes.
- On white backgrounds it automatically falls back to solid text (cyan on white is 2.0:1). In Windows High Contrast mode it falls back to the system text colour.
- Each line of a multi-line headline gets the full white-to-cyan sweep.

**Rules**
- A heading's visual role is a class; its HTML level (`h1`–`h6`) follows the page outline. Never skip heading levels to get a look.
- Body text is never below 16px. Labels and captions (12–13px) are for short uppercase identifiers only, never sentences.
- Line length: body text up to 66 characters (`--measure`), lead paragraphs up to 44 (`--measure-narrow`), headlines up to 24 (`--measure-headline`).
- Leading: the brand book recommends 1.2–1.5. Body copy uses 1.55 for readability on dark backgrounds. Display sizes go tighter (1.02–1.12), matching the brand book's own page titles.
- Headlines use `text-wrap: balance`; paragraphs use `text-wrap: pretty`.
- Prices and figures use `.tabular-nums`.

---

## 3. Spacing

There's a 4px base step. Tokens are named by multiples of 4px:

`--space-1` 4 · `2` 8 · `3` 12 · `4` 16 · `5` 20 · `6` 24 · `8` 32 · `10` 40 · `12` 48 · `16` 64 · `20` 80 · `24` 96 · `32` 128 · `40` 160 · `48` 192

Fluid layout spacing. Generous negative space is a brand rule (page 07):

| Token | Phone → desktop | Use |
|---|---|---|
| `--space-gutter` | 20 → 64px | Page side margins |
| `--space-grid-gap` | 16 → 32px | Grid column gap |
| `--space-block` | 48 → 96px | Between blocks inside a section |
| `--space-section` | 88 → 192px | Between sections |

**Rules:** use only these tokens for margin, padding and gap. Related items sit closer than unrelated ones. When in doubt, add space rather than content.

---

## 4. Grid and layout

- **Container:** `.container` gives content up to 1360px plus gutters. `.container--wide` (1600px) is for media-led rows. Full-bleed imagery and 3D scenes sit outside the container.
- **Columns:** `.grid` has **4** columns on phones, **8** from 768px and **12** from 1024px. Children place themselves with `grid-column`.
- **Vertical rhythm:** sections use `.section` (`--space-section` top and bottom).
- **Content safe zone (page 07):** text and controls sit in a calm area of the composition. Ribbons, light and 3D frame the content and never cross behind body text.
- **Editorial, not template:** asymmetric compositions on the 12-column grid, left-aligned text, one focal point per screen. Avoid evenly repeated card rows as a default.
- **Restraint (page 07, "Incorrect: overuse"):** at most one ribbon or light element as the focal graphic per viewport. Never layer crossing ribbons behind content.
- **Minimal framing:** thin lines (`--color-border-subtle`, `--gradient-luminous-line`) and small radii (`--radius-sm` 4px, `--radius-md` 8px). There are no heavy shadows. Depth comes from light and layering.
- **Layers:** a fixed z-index scale, from `--z-below` (−1) to `--z-toast` (500). Don't use ad-hoc numbers.

---

## 5. Responsive breakpoints

Breakpoints are mobile-first min-widths, written as `@media (width >= 48rem)`:

| Name | Min width | Typical device | Grid |
|---|---|---|---|
| base | 0 | Phones (design and test at 360 and 390px) | 4 |
| `sm` | 480px | Large phones, landscape | 4 |
| `md` | 768px | Tablets | 8 |
| `lg` | 1024px | Small laptops, landscape tablets | 12 |
| `xl` | 1280px | Desktops | 12 |
| `2xl` | 1536px | Large displays | 12 |

**Rules:** no horizontal scrolling at any width down to 320px. Type and spacing are fluid, so breakpoints change layout, not sizes. Use `dvh` rather than `vh` for full-height areas. In JavaScript, use `media.md` and the other entries from `tokens.ts` (for example with `gsap.matchMedia`).

---

## 6. Animation principles

The brand book describes "movement, creativity and a cinematic depth", and it rejects overuse. Motion should feel like light moving through a scene: slow, smooth arrivals and calm settling, never bouncy or busy.

**Tokens**

| Duration | Value | Use |
|---|---|---|
| `--duration-instant` | 100ms | Press feedback |
| `--duration-fast` | 180ms | Hover, colour, small state |
| `--duration-base` | 280ms | Toggles, menus |
| `--duration-moderate` | 450ms | Panels, element reveals |
| `--duration-slow` | 700ms | Section reveals, image wipes |
| `--duration-cinematic` | 1200ms | One hero moment per page |

| Easing | Curve | GSAP equivalent | Use |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | `expo.out` | Arriving (the default) |
| `--ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | `expo.in` | Leaving |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | `power3.inOut` | Moving between two on-screen states |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | `power2.out` | Small UI changes |
| `--ease-linear` | `linear` | `none` | Scroll-scrubbed and constant-rate ambient motion only |

- Springs (Motion): `spring.responsive` (0.35s, bounce 0.1) for interactive UI and `spring.gentle` (0.6s, no bounce) for panels and layout.
- Stagger is 40ms per item, capped at 400ms per group.
- Travel distances are 8, 24 and 48px.

**Principles**
1. **Purposeful:** every animation explains something, such as where an element came from, what changed, or what's interactive. Decoration alone isn't a reason.
2. **One leading motion system per page.** On the homepage that's the continuous scroll-driven 3D story (section 8). Everything around it is quiet: short reveals, hover light, state changes. Nothing competes with the scene.
3. **Exits are faster than entrances**, at about 65% of the enter duration (`exitDuration()` in `tokens.ts`).
4. **Animate only `transform` and `opacity`**, plus `filter` sparingly for glow. Never animate width, height, top, left or margins.
5. **Never block input.** Animations can be interrupted, and correctness never depends on an animation finishing.
6. **Library roles:**
   - **Motion** for component state, presence and layout transitions.
   - **GSAP + ScrollTrigger** for scroll-choreographed sequences.
   - **React Three Fiber** for ribbons, light and depth scenes.
   - Never drive the same element with two libraries.
7. **3D and ambient budget:**
   - Pause scenes when they're off-screen or the tab is hidden.
   - Cap the pixel ratio at 2.
   - Every 3D scene ships a static image fallback (also used when WebGL is unavailable).
   - Ambient loops last 8s or longer and stay subtle.
8. **Reduced motion is a design state, not an afterthought:**
   - When `prefers-reduced-motion: reduce` is on, the tokens remove all travel, shorten durations and remove stagger.
   - Fades remain, so state changes stay visible.
   - In code, use `<MotionConfig reducedMotion="user">` and `gsap.matchMedia()` with `media.reducedMotion`.
   - Parallax, scroll-jacking, auto-playing loops and 3D camera moves are switched off; the 3D scene shows its static frame.
9. **No flashing:** nothing flashes more than 3 times per second, and glows pulse gently, not strobe.

---

## 7. Accessibility standards

**Target: WCAG 2.2 Level AA**, tested on every component and page.

| Area | Standard |
|---|---|
| Text contrast | ≥ 4.5:1 normal, ≥ 3:1 large (see the findings in section 1). Use only the semantic pairings. |
| Non-text contrast | Meaningful boundaries, icons and focus indicators ≥ 3:1 (`--color-border-strong`). Subtle borders are decorative only. |
| Focus | Visible on every interactive element: a 2px ring with a 3px offset, Cyan on dark, Sapphire on white, white on Sapphire. It's never removed. Sticky headers must not cover the focused element. |
| Keyboard | Everything works by keyboard, in visual order. There's a "Skip to content" link on every page. No keyboard traps. Dialogs return focus on close. |
| Targets | Interactive targets are at least 44×44px (`--target-min`), above the WCAG 24px minimum. Keep at least 8px between targets. |
| Text | Body text is ≥ 16px. The layout works at 200% zoom and with enlarged text, and reflows at 320px with no horizontal scroll. |
| Motion | Respect `prefers-reduced-motion` (section 6). Anything that moves for more than 5 seconds has a pause control. |
| Colour | Never the only signal. Errors, states and links also use text, icons or underlines. |
| Structure | One `h1` per page and sequential headings. Landmarks (`header`, `nav`, `main`, `footer`). The page language is `en-GB`. |
| Media | Meaningful images have alt text and decorative ones `alt=""`. Videos have captions. The logo animation has a text alternative. 3D scenes are `aria-hidden` with their meaning stated in text. |
| Forms | Visible labels, errors next to the field (linked with `aria-describedby`), an error summary after a failed submit, and `autocomplete` attributes. |
| User preferences | `prefers-contrast: more` raises muted text to white and strengthens borders. `forced-colors` (Windows High Contrast) removes gradient text. |
| Review | Each component is reviewed against the Vercel Web Interface Guidelines and checked with keyboard-only use and a screen reader before sign-off. |

---

## 8. Homepage experience direction (binding)

The design system is the foundation, **not** permission to build a generic agency website. The homepage is an **immersive, cinematic, continuous 3D storytelling experience**. This section records that requirement so that no later design or build work replaces it. Recorded 21 November 2026, story corrected the same day (decision 7).

**Approved concept: "The Movement"** (decision 13). One brand, one continuous transformation, nine services, on a dial-plate mechanism. The approved production plan is the source of truth for every scene, camera pose, pacing value and type zone: [`docs/homepage-production-plan-revision-c.html`](docs/homepage-production-plan-revision-c.html) (Revision C). Its data lives in `src/experience/data/`, and `npm run check:journey` holds the build to it.

### Positioning

We Do Effects is a **CREATIVE MARKETING AGENCY**. It is **not** a photography, video, film, audio, radio or broadcast production company. None of those appear as services, story stages or homepage subject matter. `npm run check:content` fails the build if they return to the service or story copy.

### The nine services

Each is represented independently, with its own detail page and its own place in the story. Source data lives in `src/content/services.ts`.

| # | Service | Route |
|---|---|---|
| 01 | Branding & Brand Identity | `/services/branding` |
| 02 | Logo Design | `/services/logo-design` |
| 03 | Packaging Design | `/services/packaging-design` |
| 04 | Marketing Collaterals & Print | `/services/marketing-collaterals-print` |
| 05 | Graphic & Creative Design | `/services/graphic-creative-design` |
| 06 | Social Media Marketing | `/services/social-media-marketing` |
| 07 | Digital Marketing & SEO | `/services/digital-marketing-seo` |
| 08 | Website Design & Development | `/services/website-design-development` |
| 09 | Advertising & Campaigns | `/services/advertising-campaigns` |

Logo Design has its own representation, not one folded into Branding. Packaging Design and Marketing Collaterals & Print are separate services.

### The story (scroll order)

Source: `src/content/story.ts` (order) and `src/experience/data/scenes.ts` (scenes). Approved in the production plan, Revision C; this replaces the earlier order in decision 7.

0. **Opening:** the unmodified WDE logo with **CREATIVE MARKETING AGENCY** visible immediately, the movement at rest. On the first scroll the logo settles into the header lockup.
1. **01 Branding & Brand Identity** (Rotate): brand book, palette, type, pattern.
2. **02 Logo Design** (Lift): construction, logo system, scale test.
3. **03 Packaging Design** (Press): deboss, fold, label, range.
4. **04 Marketing Collaterals & Print** (Slide): brochure, stationery, inserts.
5. **05 Graphic & Creative Design** (Tilt): layered key visual, presentation boards.
6. **06 Social Media Marketing** (Carry): posts, stories, content calendar.
7. **07 Digital Marketing & SEO** (Engrave): search listing, landing page, ad proofs.
8. **08 Website Design & Development** (Unfold): desktop and mobile site.
9. **09 Advertising & Campaigns** (Reveal): billboard, shelter, display, magazine, social ad.
10. **Finale:** the complete brand ecosystem, every sector's work at true size, around the WDE logo. CTA: "Let's create something that moves."

The story builds one brand outward, one service per sector of the dial, each grown out of the previous one by a single mechanism action.

**The brand in the journey is We Do Effects' own** (decision 14, replacing the earlier demonstration identity). Every scene shows WDE's real identity and deliverables: brand book, logo system, stationery, deck, social, website and campaign. The page says so ("Shown on our own brand…"). No fictional brands, no client work in the journey (client work belongs on the service pages, with written permission), and no invented metrics, followers, rankings or prices. The WDE logo is always used from the unmodified masters. Each artwork surface is listed in `src/experience/data/assets.ts`, and `npm run check:assets` holds the build to it.

### Required

- **The opening logo reveal** with "Creative Marketing Agency" visible immediately, not after a delay or a scroll.
- **A distinctive wheel/clock-like mechanical visual system** at the centre of the experience: the connecting device of the whole story.
- **Connected 3D elements and meaningful scene transformations.** Each stage grows out of the previous one within one continuous world; they aren't separate set pieces.
- **Scroll down advances the experience. Scroll up reverses it. Stopping scroll holds the current scene.**
- **Every stage showcases real deliverable formats at true size**, carrying We Do Effects' own identity (see above), never stock imagery, invented client work or invented results.
- **Seamless transitions and cinematic camera movement** between stages.

### Not allowed

The concept must not be replaced or diluted with:
- a conventional hero section (headline, subheading, button, image);
- cards or card grids as the storytelling device;
- random floating objects or decorative 3D with no story role;
- disconnected animation sections (separate reveal blocks stacked down the page);
- generic agency template patterns of any kind.

### What this means for the system

These are engineering rules that follow from the direction above. They aren't a design.

- **Scroll is the single source of truth for progress.** One normalised progress value (0 to 1 across the story) drives the camera, the mechanism and every scene. GSAP ScrollTrigger reads scroll and React Three Fiber renders from that value. Use one canvas, one scene graph and one camera path.
- **Reversible by construction.** Every scene state is a pure function of progress, never a one-way "play on enter" animation. Scrolling up must replay the same states backwards exactly.
- **Holds when scroll stops.** No autoplay, no timeline that keeps running after scroll stops, and no ScrollTrigger `snap` (snapping moves the scene after the visitor stops). The only allowed lag is a short catch-up smoothing, `experience.scrubSmoothing` (0.6s) in `tokens.ts`. Ambient life (subtle light shimmer) is allowed while holding, but no scene progression. To meet WCAG 2.2.2 it settles within 5 seconds or has a visible pause control, and it's off with reduced motion.
- **Native scrolling.** Use the browser's own scrolling, with no hijacking or fixed-speed scroll-jacking, so trackpads, wheels, keyboards, touch and assistive tech all work as expected.
- **Real content in the page.** Each scene's service name and description exist as real HTML text, in reading order: indexable, readable by screen readers, and selectable. 3D is `aria-hidden`; its meaning lives in that text. Headlines inside the experience follow the case and headline-light rules above.
- **Keyboard and orientation.** Visitors can move scene to scene by keyboard (each scene has an anchor), see where they are in the story (an accessible progress indicator), and use a skip link past the whole experience.
- **Reduced motion.** With `prefers-reduced-motion`, or the visible "Reduce motion" toggle, the experience is still scroll-led but shows each scene's Hold as a still; crossing a scene's midpoint crossfades to the next (240 ms, plan §9). There are no camera flights, mechanism spins or parallax, and the content is identical.
- **Fallback.** If WebGL is unavailable, or the device is too weak, the same scene sequence uses pre-rendered stills with the same text.
- **Performance budget.** Cap the pixel ratio at `experience.maxDpr` (2). Load each scene's assets progressively, ahead of the scroll position. Pause rendering when the canvas is off-screen or the tab is hidden. Animate only on the GPU, never through layout. Keep 60fps on a mid-range laptop and a usable frame rate on a recent mid-range phone. Profile before any visual polish.
- **Brand discipline still applies.** Use the seven brand colours and the approved gradient only (functional colours never appear in the scene). Light, ribbons and luminous edges come from page 07. Keep generous negative space and a content safe zone for text, and avoid clutter ("Incorrect: overuse").

---

## 9. Decision log

| # | Decision | Status | Where it's applied |
|---|---|---|---|
| 1 | White-to-cyan headline gradient is an approved treatment: prominent on the hero, selective on important section headlines, never on every heading. | **Approved 21 Nov 2026** | `.text-luminous`, `--gradient-headline`, section 2 |
| 2 | Headlines in capitals, including longer website headlines. Paragraphs, descriptions and supporting copy in natural sentence case. | **Approved 21 Nov 2026** | Role classes, base `h1`–`h6`, section 2 |
| 3 | The seven-colour brand palette is unchanged. Success uses Cyan with clear text labels. A restrained accessible red only for errors, and accessible amber only where a warning is genuinely needed. These are functional UI colours, not brand colours. Contrast verified for every combination. | **Approved 21 Nov 2026** | `--ui-*`, `--color-success/error/warning*`, section 1, `check:contrast` |
| 4 | The homepage is an immersive, cinematic, continuous 3D scroll story with a wheel/clock-like mechanical system. No conventional hero, cards, random floating objects or disconnected sections. | **Binding direction 21 Nov 2026** (design not started) | Section 8, `experience` in `tokens.ts` |
| 5 | Licensed Aderet MF and SiriusW01 web fonts. | Open. The Google fallbacks remain in place until licences arrive. | `fonts.css` |
| 6 | CMYK values. | Open. Marked "pending production approval" in the brand book; they don't affect the website. | n/a |
| 7 | **Positioning correction:** We Do Effects is a Creative Marketing Agency. The six broad categories are replaced by nine independent services. Photography, video, audio and broadcast production are removed from the services and the homepage. The story runs logo reveal → logo → identity → packaging → collaterals → creative and campaigns → social → digital and SEO → website → ecosystem. | **Applied 21 Nov 2026**; homepage design waits for approval of this structure | Section 8, `src/content/services.ts`, `src/content/story.ts`, `check:content` |

| 8 | **Favicon:** the tripod mark, cut unchanged from the original logo, is approved as a **temporary** favicon and app icon, subject to a later identity review. | **Approved 21 Nov 2026 (temporary)** | `public/favicon.ico`, icons |
| 9 | **The tripod mark is not a recurring visual element.** It isn't used as a motif, pattern, 3D object or graphic device anywhere in the site or the homepage experience. | **Approved 21 Nov 2026** | Section 8, storyboard |
| 10 | **The logo is preserved exactly** and never redesigned, redrawn, recoloured, distorted or extruded. In 3D it appears only as a flat plate lit by the scene, never rebuilt as geometry. | **Approved 21 Nov 2026** | `brand/originals/`, storyboard |
| 11 | **Outdated assets archived, not used:** the business card mockups (old "Creative Production" positioning) and the logo animation (misspelt "EFFFECTS") move to `brand/archive/` and must not appear on the website as current brand applications. | **Approved 21 Nov 2026** | `brand/archive/` |
| 12 | **Domain:** `www.wedoeffects.co.uk` stays the planned production domain. No DNS change or deployment until instructed. | **Approved 21 Nov 2026** | `site.url`, `vercel.json` |
| 13 | **Homepage concept "The Movement" approved**: production plan Revision C, including the scene 08 → 09 match geometry, the scene 09 mobile composition, the logo readability figures and the camera model (vertical-fit lenses; mobile portrait holds the horizontal FOV). The plan is the source of truth; the story order above supersedes the one in decision 7. Statement copy, CTA behaviour, the demonstration identity, font licences and references remain open (plan §13). | **Approved 21 Nov 2026**; greybox G1 (desktop) in progress | Section 8, `docs/homepage-production-plan-revision-c.html`, `src/experience/`, `src/content/homepage.ts`, `check:journey` |
| 14 | **The journey shows We Do Effects' own brand**, replacing the demonstration identity (asset audit, 22 Nov 2026). Client work is shown only on service pages, after written permission. The outdated print and campaign files ("Creative Production & Digital Marketing Studio", video/photography services) are refreshed by the WDE design team before use. Integration proceeds scene by scene in the audit's order, starting with scene 01 (brand book). | **Approved 22 Nov 2026** | Section 8, `docs/asset-audit/`, `brand/source/`, `src/experience/data/assets.ts`, `check:assets` |
| 15 | **Scene 03 is the Obscura Box**, WDE's own first packaging concept: a one-piece rolled-edge presentation box, black outside and the brand gradient inside, the camera symbol as a blind deboss inside the lid, a thumb notch that shows the gradient, and a three-box family (No. 01 A5, No. 02 card case, No. 03 A4). Scene 03 runs 1.0 / 1.2 / 0.8 screens, so the journey is 22.5 screens. Scenes 01, 02 and the 02 → 03 transition are locked. | **Approved 22 Nov 2026** | `docs/scene-03-packaging-concept.html`, `src/experience/stations/S03.tsx`, `docs/greybox-g1.md` |
| 16 | **Scene 04 (locked) shows WDE's existing print exactly as supplied**: the UK acrylic business card (`We Do Effects Business Card UK.pdf`), letterhead, DL envelopes and the tri-fold brochure, with their original wording, descriptor ("Creative Production & Digital Marketing Studio") and contact details. No website-only cleanup. Flyer, poster and banner stay available (poster and banner suggested for Scene 09); the email signature stays out. Scenes 01–03 are locked. | **Approved 22 Nov 2026** | `docs/scene-04-print-assets.md`, `brand/source/print/`, `src/experience/stations/S04.tsx` |
| 17 | **Scene 05 (locked) shows WDE's own graphic design**: the A3 poster (hero), the banner, the A5 flyer and "A logo isn't a brand." on three clear acrylic layers that tilt up back to front, with the pitch deck cover supporting. Artwork and wording exactly as supplied and approved for the website. Hold 0.8 screens; the journey is 22.7. Scenes 01–04 are locked. | **Approved 22 Nov 2026** | `docs/scene-05-proposal/`, `brand/source/graphic/`, `src/experience/stations/S05.tsx`, `docs/greybox-g1.md` |
| 18 | **Scene 06 (locked) shows WDE's own social media**: "A logo isn't a brand." goes from the Scene 05 print to the same post on a phone (a checked screen match), WDE's profile built only from its files (no handle, counts or platform marks), and three WDE stories as backlit panels. Pace 0.8 / 0.8 / 0.8; the journey is 23.2 screens. Scenes 01–05 are locked. | **Approved 22 Nov 2026** | `docs/scene-06-proposal/`, `brand/source/social/`, `src/experience/data/social.ts`, `src/experience/stations/S06.tsx` |
| 19 | **Scene 07 (locked) is "Be Found.", an original demonstration campaign by We Do Effects** (not a published campaign or client work): a display suite, a story ad, a feed ad and a search ad concept stand level on posts on one black rail rising 10°; the rail's lit top edge is the growth line and turns up into an arrow towards Scene 08. Only WDE brand assets and the domain `www.wedoeffects.co.uk` (the new site replaces the current one there). No live-site material, platform interfaces, metrics, rankings or clients. Pace 0.6 / 0.9 / 0.8; the journey is 23.5 screens. Scenes 01–06 are locked. | **Approved and locked 22 Nov 2026** | `docs/scene-07-proposal/`, `brand/source/campaign/`, `src/experience/data/campaign.ts`, `src/experience/stations/S07.tsx`, `docs/greybox-g1.md` |
| 20 | **Scene 08 shows the WDE website itself**: this project's homepage (the original logo centred with the descriptor and tagline over the dial, then the first scroll and the camera rising over the plate), captured from the running site onto a laptop, tablet and phone, with its wireframe measured from the real layout and the unedited source that renders it (`npm run web:render`, gated by `check:web`). No separate or conventional homepage design. Pace 0.6 / 1.0 / 0.7; the journey is 23.8 screens. Scenes 01–07 are locked. | **Direction approved 23 Nov 2026**; built, awaiting review | `docs/scene-08-proposal/`, `docs/scene-08-review/`, `src/experience/data/website.ts`, `src/experience/stations/S08.tsx`, `scripts/render-web.mjs` |
| 21 | **Opening tagline and portrait chrome**: "Your Vision, Our Execution." sits beneath "Creative Marketing Agency" in the opening (logo → descriptor → tagline, the logo leading). Below 896 px the header descriptor stacks under the logo and the progress rail moves to a bottom bar, so neither meets the header or the finale statement; desktop is unchanged. | **Approved 23 Nov 2026** | `src/experience/Journey.tsx`, `journey.css`, `driver.ts`, `src/content/homepage.ts` |
| 22 | **Scene 09 and the finale complete the journey** on the approved Revision C plan: the billboard carries the website's opening (the 08 → 09 match art), the shelter WDE's A3 poster, the display WDE's banner, the magazine WDE's flyer and poster, phone 3 WDE's "Your vision. Our execution." post. Portrait screens close in on the desk formats, then hold on the billboard. Scene 08 approved. Scene 07's "Be Found." stays exactly as built. | **Built 23 Nov 2026**, awaiting review | `src/experience/stations/S09.tsx`, `world/Hall.tsx`, `docs/scene-09-review/` |

### Content gaps

These are needed before, or during, the homepage and service page design. Nothing below has been invented to fill a gap.

| Gap | Affects | Notes |
|---|---|---|
| **Actual WDE deliverables for every story stage** | All nine stages and the finale | The only real work on hand is the WDE logo files, the logo animation, the brand book pages and the business card mockups. The old prototype's case studies were fictional and were excluded. Each stage needs real logos, identities, packaging, print, campaigns, social posts, SEO results and websites, with permission to show them. **Full itemised list: [ASSET-INVENTORY.md](ASSET-INVENTORY.md).** |
| **Strapline for Marketing Collaterals & Print** | Service page, meta description | No source summary covers the whole service. The page currently uses its sourced deliverables list as the description. |
| **Service page copy for the seven new or split services** | Logo Design, Packaging Design, Marketing Collaterals & Print, Social Media Marketing, Digital Marketing & SEO, Website Design & Development, Advertising & Campaigns | Only Branding and Graphic & Creative Design have a full intro and principles in the source. The rest have a one-line summary at most. |
| **Trimmed straplines to confirm** | Social Media Marketing, Website Design & Development | Tier details tied to provisional prices ("12 or 20 assets a month", "five page", "starter") were removed from the source wording. |
| **Logo for the opening** | Opening logo reveal | The old animation is archived and won't be used (decision 11). The reveal is built in the scene by lighting the unmodified logo as a flat plate (decision 10). The raster PNG works; a vector master (SVG/PDF) would keep it sharp at every size. |
| **Company descriptor** | Site title, metadata | Changed from the source's "Creative Production & Digital Marketing Studio" to "Creative Marketing Agency". The "Disciplines" line in the source still lists "Production" and isn't used. |
| **Prices** | Service pages | All source prices are provisional and unapproved; none are used. |
