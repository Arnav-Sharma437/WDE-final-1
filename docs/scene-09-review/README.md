# Scene 09 · Advertising & Campaigns, and the finale: build review and test report

23 Nov 2026, awaiting review. Nothing is committed, pushed or deployed. Built directly on the approved Revision C storyboard, geometry and transitions; Scenes 01–08 are unchanged.

## What Scene 09 shows (WDE's own approved artwork; no placeholders, no invented content)

| Format | Artwork | Source |
|---|---|---|
| 48-sheet billboard (6.1 × 3.05 m) | The website's opening: the original logo, "Creative Marketing Agency", "Your Vision, Our Execution." over the dial | The 2:1 hero area of Scene 08's laptop frame (`hero-2x1.png`), so the 08 → 09 match lands on the same artwork |
| 6-sheet shelter | WDE's A3 poster "Be the Brand. They All Notice." | Approved in Scene 05 |
| 55" display | WDE's banner | Approved in Scene 05 |
| Magazine, open | WDE's A5 flyer and A3 poster as full-page ads | Approved in Scene 05 |
| Social ad on phone 3 | WDE's "Your vision. Our execution." post, on Scene 06's phone model | Approved in Scene 06 |

**Sequence (approved timing):**
1. Straight from the Scene 08 hold to the match point, where the laptop's hero area exactly covers the billboard.
2. The pull-back, as the billboard lamps come up one by one.
3. Develop: the shelter and display switch on.
4. The hold: "Identity into impact."
5. The rise to the finale's top view: the original logo centred over the opened iris, and "Let's create something that moves."

**Tablet and phone (plan §7):**
- Develop first closes in on the magazine and the social ad, then cranes back to a billboard-led hold.
- The statement sits under the stacked header, and the plate above the bottom bar.
- The portrait weight eases out as the finale rises.

## Frames (`desktop/` 1440 × 810, `tablet/` 834 × 1194, `phone/` 390 × 844)

**Sheets**

| File | Contents |
|---|---|
| `sheet-whole-journey-desktop.jpg` | The opening, all nine service holds and the finale |
| `sheet-scene09-and-finale-desktop.jpg` | Scene 09 and the finale on desktop |
| `sheet-scene09-tablet-and-phone.jpg` | Scene 09 and the finale on tablet and phone |

**Desktop frames**

| Frames | What they show |
|---|---|
| `01` | The match point |
| `02` | The pull-back |
| `03`–`04` | Develop |
| `05` | The hold |
| `06` | The rise to the finale |
| `07` | The finale hold |

**Tablet and phone frames:** the desk close-up, the hold and the finale.

## Validation

| Check | Result |
|---|---|
| `npm run build` | Passed: tokens, contrast (92 pairings), content, journey, artwork (43 textures, 4.59 of 14 MB), website renders current, TypeScript, bundles, prerender of 11 pages |
| All nine scenes connected | 23.8 screens, opening → 01 … 09 → finale, with a continuous camera (no cuts) |
| Holds still | 410 hold samples identical |
| Forward and reverse | 4,401 samples reversible. The Scene 09 hold reached by scrolling back is pixel-identical in the 3D scene; the only differences are text antialiasing. |
| 08 → 09 match | 0.5135 m from the screen, width ratio 1.0000, rim clearance 7.1 cm (unchanged) |
| 09 → finale | The camera rises to the top view; the logo returns to the hub and the closing statement sets (`desktop/06`, `07`) |
| Desktop, tablet, phone | Scene 09 and the finale checked on all three. On portrait screens Scenes 01–07 still use their desktop poses (G2). |
| No placeholders | No stand-in campaign blocks remain in any scene; every format shows approved WDE artwork |
| Scene 07 "Be Found." | The artwork check verified the four creatives against their recorded checksums. The Scene 07 hold is pixel-identical to its approved frame in the 3D scene; the only differences are text antialiasing. |

## Files

**Changed**
- `src/experience/stations/S09.tsx`: rewritten
- `src/experience/world/Hall.tsx`: billboard, shelter and display artwork
- `src/experience/data/journey.ts`: Scene 09 portrait framing, desk close-up, `MATCH_09`
- `src/experience/Stage.tsx`: desk close-up blend
- `src/experience/data/scenes.ts`: Scene 09 portrait zones
- `src/experience/data/assets.ts`: `s09.billboard`
