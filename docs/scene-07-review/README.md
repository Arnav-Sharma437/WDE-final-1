# Scene 07 · "Be Found." · build review and test report (approved and locked 22 Nov 2026)

22 Nov 2026. Scene 07 (Digital Marketing & SEO) is built from the approved "Be Found." concept and is ready for review. Nothing is committed, pushed or deployed. Scenes 01–06 are unchanged: their station files and `data/social.ts` were last modified when Scene 06 was locked.

Frames in this folder are 1440 × 810 captures of the dev build (`http://localhost:5174/`) from headless Chrome. Scroll positions are in screens (the journey is 23.5).

| Frame | p | Phase |
|---|---|---|
| `01-transform-light-leaves-06.png` | 14.95 | 07 Transform 0.42: the light leaves Scene 06 along the hub ring |
| `02-transform-feeder-groove-and-climb.png` | 15.20 | Transform 0.83: the feeder groove is lit; the light climbs the rail's low end |
| `03-develop-light-at-rail-low-end.png` | 15.45 | Develop 0.17: the camera, high inside the dial, looks down on the wall |
| `04-develop-suite-lights.png` | 15.65 | Develop 0.39: the light passes under the display suite, which switches on |
| `05-develop-feed-lights-built-to.png` | 15.88 | Develop 0.64: story and feed ads lit; "Built to" |
| `06-develop-arrow-be-found.png` | 16.12 | Develop 0.91: search ad and arrow lit; "be found." |
| `07-hold.png` | 16.60 | Hold (still from 16.2 to 17.0) |
| `08-to-08-drop-into-leaf-groove.png` | 17.08 | 08 Transform 0.16: the light drops off the rail's high end towards Scene 08 |
| `09-reverse-check-hold.png` | 16.60 | The hold again, reached by scrolling back from 17.08 |

## Approved items retained

- Identity: WDE palette, approved gradient, brand faces and the original lockup, placed unaltered and scaled uniformly.
- Copy:
  - Feed: "Be found." / "Bold ideas. Thoughtful execution." / body / "Start a project".
  - Story: "Great work deserves to be found."
  - Display suite: "Be found by the people looking for you.", "Make your brand the one they find.", "Be seen. Be found.", "Be found."
  - Search ad concept with character counts.
- Domain: `www.wedoeffects.co.uk` on every creative. The search ad shows `/digital-marketing`.
- Demonstration caption on the rail: "Be Found · a demonstration campaign by We Do Effects". The search card is labelled "Search ad · concept".
- Pacing: 0.6 / 0.9 / 0.8 screens.
- Excluded: no live-site material, platform interfaces, "Sponsored" labels, metrics, rankings, clients or results, no new decorative objects and no new dependencies.

## Composition checks

### 1. Panel spacing
The four panels stand 30 mm apart, edge to edge, by construction (`src/experience/data/campaign.ts`). Each panel is centred on its own share of the rail, so the gaps read as even across the wall and it reads as one display.

### 2. Alignment
Each panel is level on two posts, 15 mm above the rail at its centre, following the rail's 10° rise. Heights set the hierarchy:

| Panel | Size (mm) | Role |
|---|---|---|
| Feed | 240 × 300 | Hero, centre-right |
| Story | 150 × 267 | |
| Suite | 250 × 250 | |
| Search | 220 × 150 | Smallest; leads into the arrow |

The search card's right edge is flush with the rail's end.

### 3. Growth line and arrow
One continuous lit line runs from the hub ring, out along the feeder groove, up the rail's low end, along the rail's top edge, and turns up at the rail's end into the arrow: 56°, 62 mm long, with a 22 mm chevron head.
- The arrow shares the rail line's material and depth, so it reads as the rail continuing.
- At the hold its tip is at 94.9% × 59.3% of the frame, inside the frame, pointing up and to the right towards Scene 08. Scene 08 is on the right in this view.
- In 07 → 08 the light drops down the rail's high end into the leaf groove.

### 4. Legibility at the hold camera
These are CSS px at 1440 × 810. They scale with the viewport (×1.33 at 1920 wide). Panels resolve at 0.92 (suite), 0.95 (story), 0.99 (feed) and 1.02 (search) px per mm.

| Creative | Headline | Supporting copy | CTA | URL / other |
|---|---|---|---|---|
| Feed ad | 62 px | 13.3 px (sub), 10.4 px (body) | 10.0 px | 9.0 px |
| Story ad | 24 px | 9.4 px | 9.4 px | 8.6 px |
| Search ad | 13.0 px | 10.7 px | n/a | 9.9 px URL; 8.5 px kicker; 7.6 px spec chips |
| MPU | 18.2 px | n/a | 9.5 px | n/a |
| Mobile banner | 12.3 px | n/a | 8.5 px | n/a |
| Leaderboard | 9.3 px | n/a | 7.2 px | n/a |
| Skyscraper | 11.5 px | n/a | 6.6 px ("Start") | n/a |

Changes made for this check:
- Leaderboard headline 3.6 → 4.4 cqw; its CTA 3 → 3.4 cqw.
- MPU CTA 5 → 6 cqw.
- Mobile banner CTA 4.6 → 5.4 cqw.
- The leaderboard's growth line was lowered to clear the descenders.

The spec chips were tried at 3.8 cqw, but that pushed the search ad out of its card, so they stay at 3.4.

The smallest type is the skyscraper's and the leaderboard's CTA labels, at 6.6–7.2 px. They're bold, dark on white pills, and read as buttons in `07-hold.png`. They are the limit at this size, because those two formats are narrow by definition.

### 5. Overall balance
The wall spans 28.3–94.9% of the frame width and about 34–83% of its height.
- The statement occupies the top left and ends at about 38% across. The nearest panel top is the suite's, at 47.6% down, so they don't overlap.
- The service plate's text ends 323 px from the left. The rail starts at 413 px, 90 px clear.
- No text overlaps, and nothing leaves the frame. The header and the chapter rail are untouched.

## Camera
- Hold: yaw 181°, elevation 18°, 1.76 m, 50 mm, hero zone [27, 28, 68, 62]. It is frontal so that no line of sight crosses Scene 06's story panels, which stand in front of the rail's low end.
- 06 → 07 is a C1 spline:
  1. 06 hold
  2. Above the hub ring on the 06 side (Transform 0.6)
  3. High inside the dial, looking down and out at the wall (Develop 0.5; yaw 178°, elevation 36°, 1.95 m)
  4. Craning down to the hold
- Peaks are 4.6 m and 152° per screen, within the approved 03 → 04 move.
- The first build approached from the 06 side (yaw 150°, elevation 14°). From Develop 0.3 to 0.9 that put Scene 06's first story panel across up to 19% of the wall. A ray test now finds no blocked line of sight to the 37 sample points on the panels and the arrow, from Develop 0.3 to the hold, and the camera stays at least 0.9 m from neighbouring objects.
- During Transform the frame still shows Scene 06's story panels as the light leaves them (frames 01–02). That is the handover; the wall takes over from frame 03.

## Tests

| Check | Result |
|---|---|
| `npm run build` | Passed: tokens, contrast (92 pairings, WCAG 2.2 AA), content, journey, artwork, `tsc -b`, client and SSR bundles, prerender of 11 pages |
| `check:journey` | 23.5 screens; 410 hold samples still; 4,401 samples reversible; sectors 35 objects, 0 conflicts |
| `check:assets` | 37 approved textures, sources verified, 4.28 MB of 14 MB, colour drift ≤ ΔE 1.08 |
| Reverse scroll | The hold reached backwards matches the forward hold: 6 of 1,166,400 pixels differ, by 1 level (rasterisation noise) |
| Console | No errors or exceptions in the headless captures or the in-app browser |

Known issue: a pre-existing `THREE.Material: parameter 'alphaMap' has value of undefined` warning is logged while Scene 06's materials are created at load (`S06.tsx` `lit()`). It does not repeat while idle or scrolling. Scene 06 is locked, so it is left as is.

## Files

New:
- `brand/source/campaign/`: creatives, renders, checksums
- `scripts/render-campaign.mjs`: `npm run campaign:render`
- `src/experience/data/campaign.ts`
- `public/journey/s07/`: four WebP textures
- `docs/scene-07-review/`

Changed:
- `src/experience/stations/S07.tsx`
- `src/experience/data/scenes.ts`: the 07 entry
- `src/experience/data/journey.ts`: 06 → 07 keys, statement timing
- `src/experience/data/assets.ts`
- `src/experience/world/Mechanisms.tsx`: the leaf groove starts at the rail's foot
- `scripts/check-journey.mjs`: budget 23.5
- `package.json`
- `brand/source/README.md`
- `docs/greybox-g1.md`: Scene 07 notes; Scene 06 marked locked
- `DESIGN-SYSTEM.md`: decision 19
