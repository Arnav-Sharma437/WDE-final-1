# Scene 08 · Website Design & Development: build review and test report

23 Nov 2026, awaiting review. Nothing is committed, pushed or deployed. Scenes 01–07 are unchanged; Scene 09 was not started.

All frames in this folder are captures of the running site (`http://localhost:5174/`) from headless Chrome with WebGL.

## Final refinements (23 Nov 2026)

### 1. Scene 07 boundary
In Scene 07's hold, the back corner of Scene 08's phone stand reached the bottom-right edge of the frame from the neighbouring sector.
- **Fix:** the stand is now a 60 × 24 mm base with a front lip, plus a 30 mm strut, 70 mm tall, meeting the phone's back.
- **Unchanged:** the phone, its position and the Scene 08 composition.
- **Margin:** the stand's nearest corner now projects 12 px outside the Scene 07 frame.
- **Scene 07 itself:** not touched.

**Comparison:** `scene07-boundary-comparison.jpg` shows the approved frame, today's frame and the difference map.
- **3D scene:** identical to the approved hold, 0 pixels changed.
- **Header and plate:** identical.
- **Statement:** its layout is exactly the approved values (left 115.2 px, top 129.6 px, width 720 px, size 92.16 px, from the unchanged Scene 07 data).
- **Glyph-edge antialiasing:** the only remaining differences, in the composited text layer. This varies between any two captures: two captures of identical code differ by 2,032 such pixels; the approved frame and today's differ by 4,879–5,160.

### 2. Scene 09 placeholders
Scene 09's unfinished objects no longer appear in Scene 08. Neither the Scene 09 station nor the hall file's contents were edited; both are gated from `Stage.tsx` and `Hall.tsx` using functions in `data/journey.ts`.
- **Station (magazine and phone):** hidden from the start of Scene 08 to the 08→09 match point. They are out of view at both moments, so nothing pops.
- **Hall formats (billboard, shelter, display):** hidden during Scene 08, then faded back in on the move to the match point. They are fully present at the match, so the approved reveal is unchanged.

| Check | Result |
|---|---|
| Scene 08 hold | No Scene 09 objects in frame (`desktop/14-hold.jpg`) |
| 08→09 geometry | Unchanged (match 0.5135 m, width ratio 1.0000, rim clearance 7.1 cm). The match share is now a named constant with the same value (0.35). |
| Scenes 01–07 and the finale | Unaffected: the gates only act from the start of Scene 08 to the match point |

## What the scene shows

The scene shows the WDE homepage itself, the journey this project builds. It is captured from the running site, not redrawn:
- the original logo centred with "Creative Marketing Agency" and "Your Vision, Our Execution." over the dial
- then the first scroll: the logo moves to the header, the iris opens and the camera rises over the plate

The sequence:
1. **Transform:** the lid opens to the wireframe while the acrylic sheet engraves the same drawing.
2. **Interface:** the wireframe wipes into the real opening, and the first scroll plays on the laptop.
3. **Code:** the code view shows the unedited `Journey.tsx` lockup beside the opening it renders.
4. **Responsive:** the tablet and the phone switch on with the same opening at their sizes, and "Open for business." sets.
5. **Hold:** still.
6. **To Scene 09:** the supporting devices dim, and the laptop's opening frame goes into the approved screen-to-billboard match.

## Frames

**`desktop/` (1440 × 810)**

| Frames | What they show |
|---|---|
| `01`–`04` | The homepage opening and first scroll |
| `05` | Scene 07's hold, unchanged |
| `06` | The crane over the desk |
| `07` | Lid open, wireframe on the screen |
| `08` | The acrylic engraving drawing on |
| `09` | The wipe to the real opening |
| `10` | The first scroll on the laptop |
| `11` | The code close-up |
| `12` | The tablet switching on |
| `13` | The phone switching on, "Open for business." |
| `14` | The hold |
| `15` | The 08 → 09 match point |

**`tablet/` (834 × 1194) and `phone/` (390 × 844)**

| Frames | What they show |
|---|---|
| `01`–`02` | The homepage opening and first scroll |
| `03`–`05` | Scene 08's wireframe, real opening and code beats |
| `06` | The hold |
| `07` | The finale |

**`narrow/` (360 × 740 and 320 × 568):** the opening, the first scroll, the Scene 08 hold and the finale.

**Other files**
- `08to09-hero-area-from-the-opening.jpg`: the opening's 300 × 150 mm hero area, the artwork the Scene 09 billboard will carry.
- `homepage-audit/`: the clarification-report captures.

## The website on the screens

| Screen | Texture (served) | Captured from the site |
|---|---|---|
| Laptop: opening and first scroll | 2880 × 1200, 102 KB (six 1280 × 800 frames) | Journey positions 0, 0.12, 0.24, 0.45, 0.62 and 0.8 |
| Laptop and acrylic: wireframe | 1280 × 800, 44 KB | The opening's measured layout (logo 360 px centred at 44%, descriptor, tagline, header slot, progress rail, scroll cue) and the dial (Ø 3.6 m, 9 sectors, hub r 0.40 m) projected through the opening camera |
| Laptop: code | 1280 × 800, 98 KB | `Journey.tsx` from line 123, tagline line 142 highlighted, beside the opening |
| Tablet | 834 × 1194, 21 KB | The opening at the tablet viewport |
| Phone | 390 × 844, 16 KB | The opening at 390 × 844, rendered at 2× |

`npm run check:web` is part of the build. It fails if any of the 19 site files these renders depend on has changed since the last `npm run web:render`. That keeps the scene and the website consistent.

## Composition and legibility (1440 × 810)

| Moment | Laptop screen in frame | Readable |
|---|---|---|
| Interface close-up (Develop 0.45) | 57.8% wide | Logo 234 px wide, descriptor 11.7 px, tagline 13.0 px |
| Code close-up (0.54) | 69.6% wide | Code 11.7 px |
| Hold | 19.1% wide, the largest screen | Logo about 77 px wide; the descriptor and tagline are read in the close-ups |

- **Hold layout:** the acrylic sits under the statement, then the laptop, the tablet and the phone, left to right. No device overlaps another; gaps are at least 3% of the frame.
- **Sector rules:** every object is inside the sector (widest 18.1°), with no collisions.

## Transition checks

| Check | Result |
|---|---|
| 07 → 08 camera | Peaks of 4.82 m and 241° per screen, within the approved 08 → 09 move's 251°. Scene 07's hold is unchanged (`desktop/05`, `scene07-boundary-comparison.jpg`): its 3D scene is pixel-identical to the approved frame. |
| Visibility | The laptop screen is never blocked from Develop 0.1 to the hold. The acrylic, tablet and phone are fully in frame during their beats. |
| 08 → 09 match | Geometry unchanged: 0.5135 m from the screen, width ratio 1.0000, rim clearance 7.1 cm. The 2:1 hero area of the laptop's opening frame holds the centred lockup. |
| Statement | "Open" at Develop 0.72 and "for business." by 0.95, after the close-ups, so it never covers the screen. |
| Reverse scroll | The hold reached by scrolling back from 19.8 has the same journey state as the forward hold. The statement's computed size and position match to 0.01 px, and the canvas is identical. The only pixel differences are glyph-edge antialiasing in the composited text layer. |

## Responsive checks

| Viewport | Opening | Header and progress | Finale | Scene 08 |
|---|---|---|---|---|
| 1440 × 810 | Unchanged except the tagline | Unchanged | Unchanged | Desktop composition |
| 834 × 1194 | ✓ | Descriptor stacked; progress at the bottom | Statement clear | Portrait framing; statement under the header, plate above the bar |
| 390 × 844 | ✓ | ✓ | ✓ | ✓ |
| 375 × 667, 360 × 740 | ✓ (lockup fits) | ✓ | ✓ | ✓ |
| 320 × 568 | ✓ (lockup scaled to fit) | ✓ | ✓ | ✓ (zones keep clear in px) |

These checks still find one problem on phones:
- **Scenes 01–07 on phones.** They keep their desktop poses and text zones (tablet and mobile pose sets are G2), so their plates can still sit over their work. An example is Scene 07's plate at 375 × 667. These were not changed.

## Build

| Check | Result |
|---|---|
| `npm run build` | Passed: tokens, contrast (92 pairings), content, journey (23.8 screens, 410 hold samples still, 4,401 samples reversible), artwork (42 textures, 4.55 of 14 MB), website renders current (19 sources), TypeScript, client and SSR bundles, prerender of 11 pages |
| Prerendered homepage | Contains the opening tagline. The interim static landing is gone; the plain services list follows the journey. |

## Files

**New**
- `src/experience/data/website.ts`
- `docs/scene-08-review/`
- `@fontsource/jetbrains-mono` (devDependency, code visual only)

**Rewritten**
- `src/experience/stations/S08.tsx`
- `scripts/render-web.mjs`
- `brand/source/web/code.html`

**Changed**
- `src/experience/Journey.tsx`: tagline, zone variables
- `src/experience/journey.css`: tagline, portrait header and rail, portrait zones
- `src/experience/driver.ts`: tagline, header descriptor size, opening fit
- `src/experience/Stage.tsx`: portrait rule; Scene 09 station shown only outside Scene 08
- `src/experience/world/Hall.tsx`: the Scene 09 hall formats fade back in for the match
- `src/experience/three/kit.tsx`: `Shown` and `Presence` wrappers
- `src/experience/data/journey.ts`: 08 keys, `DEV_08`, `CLOSE_08`, portrait weight
- `src/experience/data/scenes.ts`: 08 entry
- `src/experience/data/assets.ts`: 08 textures
- `src/content/homepage.ts`: tagline
- `src/pages/HomePage.tsx`
- `scripts/check-journey.mjs`: budget 23.8
- `package.json`: `web:render`, `check:web`
- `docs/greybox-g1.md`
- `DESIGN-SYSTEM.md`: decisions 20 and 21

**Removed:** `src/components/home/` (the interim static landing).
