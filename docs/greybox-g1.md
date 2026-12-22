# Greybox G1 (desktop): build notes

Production stage G1 of the approved homepage plan ([Revision C](homepage-production-plan-revision-c.html), §12): the complete desktop journey from the opening to the finale, at true scale, with placeholder geometry. Built 21 November 2026. Nothing has been committed, pushed or deployed.

## What G1 contains

- **Opening:** the unmodified WDE logo (`public/brand/logo/wde-logo-white-*.webp`, uniform scale only) with CREATIVE MARKETING AGENCY as HTML text, the dark plate with its iris pool, the "Scroll" cue. The first scroll settles the logo into the header lockup (216 px) and swings the camera down to the front.
- **The mechanism:** a Ø3.6 m dial plate on its pedestal, the bezel with nine index marks, engraved sector boundaries, the inner ring, the eight-blade iris and the movement beneath it, which advances one step per mechanism action.
- **Nine service scenes**, each with its single mechanism action and its Develop beats, using the plan's objects at true size and position (`src/experience/data/scenes.ts`, validated on every build):
  - 01 Rotate: the platen turns and rises, the brand book turns four spreads, the swatch fan opens.
  - 02 Lift: the column raises the glass plinth; hairlines, tiles, dimension lines, then the plaque and the favicon chip light.
  - 03 Press: the gantry registers the die to the icon tile in 02 (without removing it), travels 40° and debosses the lid; the net folds into the carton, the jar label wraps and the colourways are revealed.
  - 04 Slide: the bed opens, the card and the sleeve arrive from 03, pieces drop into register, crop marks light, the brochure opens and turns two pages.
  - 05 Tilt: the brochure stands upright in 04, the easel flips its four boards and the three key-visual layers close and align.
  - 06 Carry: the crop mat slides down in 05, the dock carries the phone in on the shuttle, the grid fills to 12 posts, the story shows, and the calendar fills.
  - 07 Engrave: light runs along the hub-ring groove and down the site tree level by level, the tablet goes from the search listing to the landing page, and the proofs are revealed in turn.
  - 08 Unfold: the leaf groove carries light to the laptop, which opens to 100° on its riser; the site goes home → product → checkout, the wireframe draws aside, and the phone follows in step.
  - 09 Reveal: the camera reaches the calculated match point, where the website's hero exactly covers the billboard, pulls back along the same line as the four lamps come up, then cranes to the hold: billboard, shelter, display, magazine and social ad.
- **Finale:** the camera rises to the top view (01 at twelve o'clock), the inner ring steps 40°, the indices light 01 → 09, the iris opens, the logo travels to the hub at up to 320 px with the descriptor under it, and the CTA "Let's create something that moves." appears (an h2, no link).
- **Type and UI:** statements (line mask reveals), service plates (h2 with the number and service, plus a link to the service page), the progress rail (one button per service, the current one marked), "Skip the journey", the "Reduce motion" toggle, the disclosure line, and the nine services as plain HTML below the stage.

## Rules held by the build (`npm run check:journey`)

- Sector validation: 39 objects, 0 conflicts, 5 intentional stacks.
- Pacing: 22 screens; every hold is the plan's length.
- Holds are dead still: the whole state is identical across every hold (410 samples).
- Reversible: forward and backward sweeps give identical states (4,401 samples); scrolling up replays exactly.
- No cuts: camera position and aim are continuous everywhere.
- Clearances: at least 6.8 cm above the plate; the 08 → 09 match line clears the rim by 7.1 cm.
- The match: the hero and the billboard subtend the same width (ratio 1.0000), on one axis.
- Type and plate zones stay out of the protected header and rail zones.
- Reduced motion only ever shows Holds.

In the browser: zero frames render during a hold, even while scrolling within it (the canvas renders on demand). No console errors over a full sweep forward and back.

## Real artwork (decision 14: We Do Effects' own brand)

Artwork replaces the placeholders scene by scene. The scenes' geometry, camera and timing are unchanged.

| Scene | Real now | Still placeholder |
|---|---|---|
| 01 | The whole brand book, one page per spread: p. 09 voice → p. 05 colour → p. 06 typography → p. 07 graphic elements → p. 03 logo identity (Treatment A: production wording removed by the pipeline). The Hold and the move into 02 rest on p. 03. Type specimen (crop of p. 06). Swatch fan in the brand palette. | None. The pattern sheet is not shown (WDE has no pattern artwork). |
| 02 | The WDE logo system from the original masters (crops, uniform scaling only): the lockup inlaid in the plinth top (lights up as the reveal), tiles for lockup on dark, lockup on light, camera symbol, "WE DO" wordmark, "EFFECTS" frame (brand book p. 03), the illuminated 400 mm signage plaque and the 16 mm favicon chip. Transform: the camera pushes into the brand book's Logo Identity lockup, then glides (breathing out to 45 mm) to the plinth, where the same lockup arrives at the same screen position and size (checked by `check:journey`). Hold: distance 1.8 m and hero zone [34, 14, 56, 74] so all five tiles fit; lateral track 0.06 m (was 1.3 m, [34, 14, 62, 74], 0.18 m). | None. The construction hairlines were removed: no real construction drawing exists. |

### 02 → 03 handover (scene 02 production, 22 Nov 2026; approved)

One continuous shot from the 02 Hold to the 03 Hold, carrying the camera symbol from the logo system into the carton. Deviations from the approved plan and from G1:

| What | Plan / G1 | Now | Why |
|---|---|---|---|
| 03 pace (Transform, Develop, Hold) | 0.7, 1.2, 0.6 screens | 1.0, 0.9, 0.6 (same 2.5 total; nothing else moves) | The handover needs room for register, carry and press in view; G1 did them in 0.7 screens, mostly out of frame. |
| Press mechanism | Gantry on a post at the bezel, swinging over the work | Press tower that telescopes out of a slot in the inner ring at az −60° (r 0.6), between 02 and 03, and sinks back during 03 Develop. Absent at both Holds and the finale. | The bezel post swung about 0.8 m in front of the camera (a dark bar across the logo at p ≈ 5.1). |
| Inner ring | Plain | Dark slot (0.10 × 0.21 m) where the tower rises; it rotates with the ring | The folded tower, arm and die pass through it, never through the plate. |
| Die | 60 mm icon die | The same die with the camera symbol (original master) on its head; it comes down on the camera-symbol tile, carries the symbol across the seam, lowering with the plinth, its head turning 40°, and presses it 1.2 mm into the lid | The visual link the review asked for: the symbol travels from the logo system to the board. |
| Deboss | Icon shape | The camera symbol (original master, uniform scale), appearing as the face meets the board (03 Transform 0.93–0.97) | Same as above. |
| Camera | One cubic in-out move from the 02 Hold to the 03 Hold over the whole of 03 Transform + Develop | A C1 spline through three keys (over the logo system as the die comes down, drawing back as the plinth lowers, over the lid at the press), reaching the 03 Hold at 95% of Transform + Develop. Peak 2.3 m and 37° per screen (G1: 2.7 m and 43°), lens rate ≤ 76 mm per screen. | G1 hardly moved until 5.1, then whipped through the actions while none was in frame. Keys and timing were solved for the lowest peak speeds that keep the die in frame from its descent to the press. |
| Plinth lowering | 03 Transform, 0.15 screens | 03 Transform 0.50–0.80 (0.3 screens), while the die carries the symbol away | It dropped fast and uncovered an already-lit sign. |
| Signage plaque lighting | 02 Develop (hidden behind the plinth) | 03 Transform 0.50–0.75, lighting as it is uncovered | The lit sign popped into the middle of the frame. |
| 02 Develop beats | Reveal in the first fifth | Inlay lights 0–0.45; tiles rise in turn 0.38–0.80; dimensions 0.78–0.92; chip 0.86–1 | The reveal was sudden; it now builds across the whole track. |
| 03 plate and statement | Appear at 15% of 03 Transform | Appear at 86% of 03 Transform, as the press starts | Mid-shot, the 03 statement overlapped the 02 logo. |

### Scene 03 production: the Obscura Box (22 Nov 2026; approved)

Built from the approved concept (`docs/scene-03-packaging-concept.html`, decision 15). Deviations from the plan, G1 and the concept board:

| What | Before | Now | Why |
|---|---|---|---|
| 02 → 03 transition | Approved | Unchanged up to the press: the press key keeps the spline tangent it had when approved (`approvedHold03` in `data/journey.ts`), so camera, die and timings match to the sample. After the press the camera settles into the new hero hold at 7.09 (95% of 03 Transform + Develop, as before). The flat sheet under the die now shows its printed inner face. | The approved shot is locked; only what follows the press belongs to Scene 03. |
| Journey length | 22 screens; 03 pace 1.0 / 0.9 / 0.6 | 22.5 screens; 03 pace 1.0 / 1.2 / 0.8 (`check:journey` budgets 22.5) | Approved: time for folding, closing and opening, and a longer hero hold. Everything after 03 starts 0.5 screens later; 01, 02 and the 02 → 03 transition are unchanged. |
| 03 objects | Flat carton net, jar, colourway cartons B and C | The No. 01 blank (inner face up, lid centred on the press point), No. 03 archive box standing behind, No. 02 card case beside | Approved concept; the jar and the placeholder cartons are removed. The A4 archive box stands on its front wall because lying flat it does not fit the sector beside the blank. |
| Blank | Concept dieline: lid 163 mm | Lid 155.5 mm from the back crease to the tuck crease; inner front wall 210.4 mm wide, inner side walls 154 mm long | Measured in 3D: the tuck must drop inside the rolled front wall, and the rolled walls must clear each other. Outside size stays about 225 × 165 × 53 mm. |
| Fold sequence | One blended fold, G1 | Every panel turns about its crease: front wall up and rolled (0–0.22 of Develop), back wall lifts the lid upright (0.06–0.20), side walls up and rolled over the ears (0.20–0.42), six lugs into slots; lid flaps and tuck fold as the lid closes (0.46–0.62); closed (0.62–0.70); opens to rest 105° from closed (0.70–0.92); family lit (0.78–1). | Approved storyboard. |
| Deboss | Navy symbol plane | Blind deboss: a normal map generated from the original mark's alpha, with a faint darkening of the recess, both formed as the die bottoms (03 Transform 0.93–0.97) | A blind deboss has no ink; it shows by light. |
| Print and finishes | – | Canvas-drawn print: the approved gradient, type in the brand faces' stand-ins (Cormorant Garamond for Aderet MF, Cormorant SC for SiriusW01 Caps, Manrope), the logo only from the masters (white lockup as matte foil, black lockup on the card) | The stand-ins switch automatically when the licensed fonts are added to `src/styles/fonts.css`. |
| Light and shadow | Direct lights only | Two scene-03 spot lights (the box during Develop, the family from 0.78) that fade out in 04 Transform; soft contact shadows and tray occlusion as alpha planes | No shadow maps, so Scenes 01 and 02 render exactly as approved. |
| 03 hold | yaw −5°, elev 18°, 1.0 m, statement top right | yaw 24°, elev 30°, 1.25 m, statement in the left safe zone [6, 18, 30, 30] | The open box needs the front-right view: inside the lid, the card, the notch and the right side, with the family behind and beside it. The G1 hold put the carton under the statement. |
| 03 → 04 handover | Lid opens in 04 Transform; a business card and a placeholder sleeve fly from the carton | The lid is already open. The A5 card lifts out of the tray as 04 begins (straight up 70 mm, then across, 0.12 m arc) and lands where the placeholder sleeve landed (the brochure cover position). The camera move uses a sine ease (peak 4.8 m and 213° per screen, was 8.9 m and 389°). | Continuity around the open lid. The remaining speed is 04's 0.6-screen Slide covering 1.8 m; Scene 04 production should lengthen it. The card still gives way at 04 Develop 0.6, as the sleeve did; Scene 04 decides how. |

### Scene 04 production: WDE's existing print (22 Nov 2026; approved and locked)

Assets and sequence: `docs/scene-04-print-assets.md` (decision 16). Deviations from the plan and G1:

| What | Before | Now | Why |
|---|---|---|---|
| Pieces | Placeholder brochure (A5 spread), letterhead, envelope, compliment slip, three cards, two A6 inserts | The real set: tri-fold brochure (297 × 210, three 99 mm panels), letterhead, three DL envelopes, four business cards, plus the A5 card from 03 | WDE has no compliment slip or inserts; nothing is invented. |
| A5 card from 03 | Landed on the easel and vanished at 04 Develop 0.6 | Lands on the bed under the letterhead and stays as its backing, edge visible | Approved sequence; no disappearance. Only its landing point changed: the lift, travel and timing of the approved handover are unchanged. |
| Arrivals | Pieces dropped vertically | Pieces slide in from outside the bed (letterhead from the left, envelopes from the right, cards and brochure from the front) with a low arc | Seen from the top view, vertical drops appeared from nowhere. |
| Brochure | Two-page spread that turned two pages | Roll-folded tri-fold: arrives cover up, opens the cover panel, then the flap | The real piece. |
| 04 Hold camera | 58°, 1.2 m, hero zone [30, 34, 64, 58] | 58°, 1.7 m, hero zone [26, 30, 52, 64]; Develop rises from the top view at 1.2 m to 1.7 m | The whole collection fits under the statement and the brochure isn't cut. The top view where the 03 → 04 handover arrives keeps its approved 1.2 m (`PROOF4_TOP_DIST`). |
| Light | Scene key only | Adds a soft print-room spot over the bed (up as the bed opens, down as 05 begins) | Paper reads white, not blue-grey. |

During Develop, while the camera tilts down from the top view, the envelopes pass under the statement for about 0.3 screens; at the Hold they are clear of it.

### Scene 05 production: WDE's own graphic design (22 Nov 2026; approved and locked)

Approved revised proposal: `docs/scene-05-proposal/` (decision 17). Assets, all used exactly as supplied:

| Piece | Original (Downloads/WDE/) | Project source | Served texture | In 3D |
|---|---|---|---|---|
| A3 poster "Be the Brand. They All Notice." | `Poster.png` (master `Poster.pdf`) | `brand/source/graphic/Poster.png` | `journey/s05/poster.webp` 1448 × 2048 | 297 × 420 mm, front layer (hero) |
| Banner "We Don't Just Create. We Help Your Brand Grow." | `Banner.png` (`Banner.pdf`) | `graphic/Banner.png` | `banner.webp` 2048 × 1154 | 300 × 169 mm, back layer |
| A5 flyer | `Flyer.png` (`Flyer.pdf`) | `graphic/Flyer.png` | `flyer.webp` 1024 × 1453 | 148 × 210 mm, middle layer |
| "A logo isn't a brand." | `5f078e63-8554-4704-9563-707804b9659d.png` | `graphic/` (same name) | `post-a-logo-isnt-a-brand.webp` 1024² | 140 × 140 mm, middle layer |
| Pitch deck cover | `We Do Effects Client Pitch Deck.pdf`, page 1 | `graphic/rendered/pitch-deck-01.png` (pdf.js render) | `pitch-deck-01.webp` 1600 × 900 | 180 × 101 mm on an acrylic stand |

Deviations from the plan and G1:

| What | Plan / G1 | Now | Why |
|---|---|---|---|
| Objects | Placeholder key visual in three layers (480 × 320) and a four-board presentation easel | Three clear 6 mm acrylic layers 660 × 480 in a 670 × 120 plinth carrying the four real pieces; the pitch deck cover on a small stand, front right | Approved revised proposal. WDE has no layered key-visual files, so each layer carries whole pieces. |
| Mechanism | Layers close from 80 mm to 5 mm apart | Each layer, hinged at its foot, lies folded forward face down; they tilt up back to front (banner, flyer + post, poster); the deck first | Approved. Continues 04's Tilt. The layers stack on stepped slot rails (12, 6, 0 mm) so each lifts away from the ones below it. |
| Layout in the sector | Key visual at x 0.06 | Display centred at x 0, 50 mm inside the wall line; the deck stand at x 0.43, z 0.46 | The 0.66 m display and the 0.48 m folding sweep in front of it have to fit within the sector's ±20° and r ≤ 1.65 m. The deck stand sits in front-right rather than beside the display; seen from the hold it is clear of the artwork. |
| Pacing | 0.5 / 0.9 / 0.6 | 0.5 / 0.9 / 0.8; the journey is 22.7 screens | Approved: time to read four pieces. |
| Hold camera | yaw 5°, elev 6°, 1.2 m, 35 mm | yaw 12°, elev 9°, 2.15 m, 50 mm | Fits the whole display and the deck in the hero zone; the slight angle shows the layers' depth. |
| 04 → 05 camera | One cubic blend from the 04 hold | A C1 spline: 04 hold → 20° above sector 05 at the end of Transform → the hold | The camera tilts up with 04's easel, then comes down to meet the layers. Peak 4.8 m per screen, inside the 0.5-screen Transform. |
| Statement | Line reveal from 15% of Transform | "Layer / by / layer." one word per layer (Develop 0.2–0.92) | Each word arrives with its layer. |
| Light | Scene key only | A soft key from camera-left (lines the acrylic edges) and a dim fill, up with the layers and out as 06 begins | As in Scenes 03 and 04. |
| 05 → 06 | 4:5 crop mat slides down over the key visual | Planned: the camera moves in on "A logo isn't a brand." and Scene 06 opens on the same post in the phone's feed | Approved; built with Scene 06. Until then the existing G1 move to 06 plays. |

### Scene 06 production: WDE's own social media (22 Nov 2026; approved and locked)

Approved proposal: `docs/scene-06-proposal/` (decision 18). Geometry shared by the scene and the camera: `src/experience/data/social.ts`.

| Piece | Original (Downloads/WDE/) | Served texture | In 3D |
|---|---|---|---|
| "A logo isn't a brand." | `5f078e63-….png` | `journey/s05/post-a-logo-isnt-a-brand.webp` (Scene 05's, reused) | The matched post, then grid tile 1 |
| "Your vision. Our execution." | `976991cc-….png` | `journey/s06/post-your-vision.webp` 512² | Grid tile 2 |
| "Too many moving parts?" | `ad1364b9-….png` | `post-too-many-moving-parts.webp` | Grid tile 3 |
| Service icons: branding, digital marketing, campaigns | `2a1f2b34-….png`, `7299c412-….png`, `791c7134-….png` | `icon-branding.webp`, `icon-digital-marketing.webp`, `icon-campaigns.webp` | Grid tiles 4–6 and three highlight covers |
| Service icons: production, BTS | `8ea0e735-….png`, `34f4a9fc-….png` | `icon-production.webp`, `icon-bts.webp` | Highlight covers |
| Stories | `9466fedf-….png`, `f2e979fd-….png`, `a1b15c8c-….png` | `story-….webp` 720 × 1279 | Backlit panels 1–3, 180 × 320 mm |
| WDE logo | `brand/originals/` | `journey/s02/wde-lockup-white.webp` (reused) | Profile picture |

Deviations from the plan, G1 and the proposal:

| What | Before | Now | Why |
|---|---|---|---|
| Pacing | 0.5 / 0.8 / 0.6 | 0.8 / 0.8 / 0.8; the journey is 23.2 screens | Approved: room for the push-in, the match and the glide. |
| Objects | Greybox phone (72 × 150), calendar tablet, three 90 × 160 story cards | Phone 75 × 160 × 8 mm with 9 mm corners on a dock; three backlit story panels 180 × 320 × 20 mm; no tablet | Approved proposal; WDE has no content-calendar artwork. |
| Layout | Phone at (0, 0.16), stories behind-left | Phone at (0.25, 0.28), turned 10° to the camera; panels at x −0.27, −0.075, 0.12 stepping back 50 mm | Fits the sector; the phone sits forward so it reads as the device in front of the stories. The dock rides in on the bezel shuttle from z 0.48. |
| 05 → 06 | One cubic blend | A C1 spline: 05 hold → close-up on the printed post (30% of the frame, at 60% of Transform) → the match on the phone (end of Transform) → pull-back → hold. `check:journey` verifies the match (0.00% apart, widths within 0.00%). | Approved. The close-up is 30% of the frame (proposal: "about a third") and comes at 60% of Transform to keep the push-in at 4.9 m per screen (37% at 50% peaked at 6.3). |
| Hold camera | yaw −8°, elev 8°, 0.95 m, 85 mm | yaw −6°, elev 15°, 2.2 m, 70 mm; hero zone [22, 15, 42, 75] | Frames all three panels and the phone, clear of the service plate and the header. |
| Statement | Line reveal from 15% of Transform | "Always on." with the profile, "Always on brand." with the last panel (Develop 0.05–0.9) | As proposed. |
| Screen | Placeholder tiles | WDE's files only: profile picture, name, five highlight covers (circular, labels as in brand book p. 14, long labels on two lines), six square posts. No handle, counts, buttons or platform marks. | Approved. |
| 06 → 07 | The dock tilts back | The dock tilts the phone back until it lies face up; the panels dim to 30%; the plate's existing groove light runs to 07 | As proposed. The camera move into 07 is Scene 07's (below). |

During the pull-back, Scene 05's display can be seen in the background on the right, behind the statement; it is the neighbouring sector.

### Scene 07 production: "Be Found.", a demonstration campaign by WDE (22 Nov 2026; approved and locked)

Approved proposal: `docs/scene-07-proposal/` (decision 19). Creatives: `brand/source/campaign/creatives.html`, rendered with `npm run campaign:render` (headless Chrome, no new dependencies) to `brand/source/campaign/rendered/` with checksums. Geometry shared by the scene, the camera and the 07 → 08 groove: `src/experience/data/campaign.ts`.

| Creative | Size | Served texture | On the wall |
|---|---|---|---|
| Display suite (leaderboard, skyscraper, MPU, mobile banner) | 1600 × 1600 | `journey/s07/display-suite.webp` | Panel 1, 250 × 250 mm (Reach) |
| Story ad | 1080 × 1920 | `story-ad.webp` 864 × 1536 | Panel 2, 150 × 267 mm (Engage) |
| Feed ad | 1080 × 1350 | `feed-ad.webp` | Panel 3, 240 × 300 mm (Engage) |
| Search ad (concept, with character counts) | 1408 × 960 | `search-ad.webp` | Panel 4, 220 × 150 mm (Intent) |

Only WDE brand assets: the palette, the approved gradient, the brand faces (Cormorant stand-ins for Aderet MF and SiriusW01; Manrope), and the original lockup placed unaltered and scaled uniformly. The URL is `www.wedoeffects.co.uk` (the new site replaces the current one on the same domain; confirmed by the client). No screenshots or material from the live site, no platform interfaces, "Sponsored" labels, metrics, rankings, clients or results. The rail carries the caption "Be Found · a demonstration campaign by We Do Effects".

Deviations from the plan, G1 and the proposal:

| What | Before | Now | Why |
|---|---|---|---|
| Pacing | 0.6 / 0.8 / 0.6 | 0.6 / 0.9 / 0.8; the journey is 23.5 screens | Approved, so all four panels can be read. |
| Objects | Greybox search result, landing page and ads | One black rail 960 × 30 mm rising 10°, four level display panels on posts with equal 30 mm gaps, the lit top edge continuing as the arrow (56°, 62 mm, chevron head); a feeder groove from the hub ring to the rail's low end | Approved proposal. The search card's right edge is flush with the rail's end, so the arrow starts where the last panel ends. |
| Lighting sequence | n/a | Transform: the light arrives from 06 along the hub ring, runs out the feeder groove (0.3–0.7) and climbs the rail's end (0.7–0.9). Develop 0.3–0.88: up the rail; each panel switches on as the light passes beneath it; the arrow lights last (0.88–0.94). | As proposed. |
| 06 → 07 camera | Greybox blend | A C1 spline: 06 hold → above the hub ring on the 06 side (Transform 0.6) → high inside the dial looking down and out at the rail's low half (Develop 0.5; yaw 178°, elev 36°, 1.95 m) → craning down to the hold. Peaks 4.6 m and 152° per screen. | Scene 06's story panels stand in front of the rail's low end, so a side approach (first build: yaw 150°, elev 14°) put them across the wall while it lit (up to 19% of it blocked). A ray test from Develop 0.3 to the hold now finds no line of sight to the panels or the arrow blocked by Scene 06 or 08 objects, and the camera keeps at least 0.9 m from them. |
| Hold camera | Planned hero zone [32, 32, 62, 60] | yaw 181°, elev 18°, 1.76 m, 50 mm; hero zone [27, 28, 68, 62] | Frontal, so the line of sight clears Scene 06's panels. The wall fills 28.3–94.9% of the frame width; the arrow tip is at 94.9% × 59.3%, inside the frame; the rail's low end (28.7%, 79–83%) is clear of the service plate. |
| Legibility | n/a | At the hold, 1440 × 810: 0.92 (suite) / 0.95 (story) / 0.99 (feed) / 1.02 (search) CSS px per mm. Supporting copy 9.4–10.7 px, headlines 9.3–62 px, CTAs 7.2–10 px (see the review report). Leaderboard headline enlarged to 4.4 cqw, its CTA to 3.4 cqw; MPU CTA to 6 cqw; mobile banner CTA to 5.4 cqw; the leaderboard's growth line was lowered to clear the descenders. | The user's composition checks; sizes scale with the viewport. |
| Statement | Line reveal from 15% of Transform | "Built to" as the light reaches the feed ad (Develop 0.5), "be found." with the search ad (0.96) | As proposed. |
| 07 → 08 | The plate's groove light | The light drops off the rail's high end (08 Transform 0–0.15) into the leaf groove, which now starts at the rail's foot (`LEAF_FROM`); the rail line dims to 45% | As proposed. |

### Scene 08 production: the WDE website itself (23 Nov 2026; approved)

Approved direction (decision 20): the screens show this project's own homepage, the journey, captured from the running site; nothing is redrawn. Data shared by the station and the renderer: `src/experience/data/website.ts`. Renders: `npm run web:render` (dev server running; headless Chrome, WebGL on) → `brand/source/web/rendered/`; `npm run check:web` (part of the build) fails if any of the 19 site files it depends on changed since the last render.

| On the desk | Texture | Source |
|---|---|---|
| Laptop: the opening, then the first scroll | `journey/s08/site-desktop-frames.webp`, 6 frames at journey positions 0, 0.12, 0.24, 0.45, 0.62, 0.8 (1280 × 800 each, packed 3 × 2) | The running homepage |
| Laptop (Transform, Develop 0–0.36) and the acrylic's engraving | `site-wireframe.webp` | The opening's real layout measured from the DOM (lockup, header slot, progress rail, scroll cue) and the dial projected through the opening camera |
| Laptop (Develop 0.5–0.69) | `site-code.webp` | `src/experience/Journey.tsx`, the lockup, unedited (tagline line highlighted) beside the opening it renders; JetBrains Mono for the code visual only |
| Tablet, phone | `site-tablet.webp`, `site-phone.webp` | The opening at 834 × 1194 and 390 × 844 |
| (Scene 09, prepared) | `rendered/hero-2x1.png` | The opening's 300 × 150 mm hero area at 2× (`HERO_CROP`): the centred lockup. Not used until Scene 09 is built. |

| What | Before | Now | Why |
|---|---|---|---|
| Pacing | 0.5 / 0.9 / 0.6 | 0.6 / 1.0 / 0.7; the journey is 23.8 screens | Approved. |
| Objects | Greybox laptop, phone 2, wireframe acrylic 300 × 200 behind-left | Laptop and riser as Revision C; acrylic 240 × 150 at (−0.31, 0.22) turned 22°; 11" tablet (178 × 250 × 6, 12 mm corners) at (0.285, 0.22); Scene 06's phone model at (0.40, 0.38) | A search over sector-valid positions: no device overlaps another at the hold (gaps ≥ 3% of the frame) and none crosses the 20° boundary. |
| 07 → 08 camera | Greybox blend | A C1 spline: off the 07 wall, over the top to look straight down on the desk as the light runs down the groove (Transform 0.8), down to a front view as the lid finishes (Develop 0.16), the wireframe (0.28), square to the screen for the interface (0.45, screen 58% of the frame) and the code (0.54, 70%), back to the right for the tablet and phone (0.82), the hold. Peaks 4.8 m and 241° per screen. | The turn from facing out (07) to facing in (08) goes over the top. Within the approved 08 → 09 move's 251°. No line of sight to the laptop screen is blocked in Develop; each device is fully in frame during its beat. |
| Hold camera | yaw 10°, elev 12°, 0.7 m | yaw 0°, elev 13°, 1.65 m, 50 mm; hero zone [26, 14, 70, 72]; statement zone [6, 18, 40, 20] | The acrylic sits under the statement, the tablet and phone to the right; the laptop is the largest screen. |
| Statement | Line reveal from 15% of Transform | "Open" at Develop 0.72, "for business." by 0.95, after the close-ups | So it never covers the screen. |
| Portrait screens | Desktop poses (G1) | Scene 08 only: the camera keeps 90% (tablet) to 86% (phone) of the desktop frame's horizontal view, centred on the screen for the close-ups and on the desk for the hold (`PORTRAIT_08`, applied in `Stage.tsx` with a weight that is 0 outside Scene 08); portrait statement and plate zones keep clear of the stacked header and the bottom bar | Approved proposal (tablet and phone framing). Scenes 01–07 keep their desktop poses on every screen. |
| 08 → 09 | Greybox hero | Geometry unchanged (check:journey: match 0.5135 m, width ratio 1.0000). The 2:1 hero area of the laptop's opening frame holds the centred lockup; tablet, phone and acrylic dim to 30% in 09 Transform 0–0.3 | The approved transition, with the real homepage. |

Homepage changes made with Scene 08 (approved 23 Nov 2026):
- The opening shows the official tagline "Your Vision, Our Execution." beneath the descriptor (logo → descriptor → tagline), in Cormorant Garamond 20 px, cool grey; it fades as the logo leaves for the header. On narrow phones the opening lockup scales down to keep 16 px from each edge.
- Below 896 px the header descriptor stacks under the logo and the progress rail, skip and reduce-motion links move to a bar at the bottom (the disclosure sits above it); below 600 px the header logo is 190 px (STUDIO 6.5 px, plan §3). Desktop is unchanged.
- Statement and plate zones are now CSS variables, with optional portrait zones (only Scene 08 sets them).
- The interim static landing (bar, 2:1 hero, services grid) built on 22 Nov was removed; the plain services list after the journey is restored.

Final refinements (23 Nov 2026):
- The phone stands on a slim stand (60 × 24 mm base, front lip, 30 mm strut) so nothing of Scene 08 reaches Scene 07's hold frame (nearest corner 12 px outside it); Scene 07's hold is pixel-identical to its approved frame in the 3D scene.
- Scene 09's unfinished placeholders stay out of Scene 08: the 09 station is hidden from 08's start to the 08 → 09 match point (out of frame at both moments; `station09Shown`, `Stage.tsx`), and the hall's billboard, shelter and display are hidden during 08 and fade back in on the way to the match (`hall09Level`, `Hall.tsx`, kit `Presence`). Transition geometry unchanged.

### Scene 09 production and the finale (23 Nov 2026; awaiting review)

Built on the approved Revision C storyboard, geometry and transitions (no new camera path on desktop). Artwork: billboard = the website's opening (`s09.billboard`, the 2:1 hero area of Scene 08's laptop frame); shelter = WDE's A3 poster; display = WDE's banner; magazine = WDE's flyer and poster; phone 3 (Scene 06's model) = WDE's "Your vision. Our execution." post. Portrait screens: the billboard leads (`PORTRAIT_09`), and Develop first closes in on the desk formats (`POSES.desk09`, weight `deskAt`) before the hold. Report: `docs/scene-09-review/README.md`.

How it works: `src/experience/data/assets.ts` (manifest), `brand/source/` (approved sources with checksums), `npm run assets:journey` (builds `public/journey/`), `npm run check:assets` (part of the build), `src/experience/three/artwork.ts` (loader; placeholders stay until a texture arrives).

## Temporary assets (placeholders until final inputs arrive)

| Placeholder | Stands in for | Where |
|---|---|---|
| Abstract block layouts in the brand palette (no text, no claims) | The demonstration identity, still to be designed by WDE (plan §11): brand book spreads, mark, logo system, carton artwork, stationery, brochure, key visual, social posts, search listing, website, campaign | `src/experience/three/kit.tsx` (`Campaign`), each station file |
| Ring + dot "mark" | The demonstration brand's mark | `stations/S02.tsx` |
| Box, cylinder and plane geometry with flat materials | Final models (glTF), textures, baked lighting | `src/experience/**` |
| Generic device bodies (phone, tablet, laptop) | Final generic device models | `stations/S06–S09` |
| Direct lights only (no HDR, no shadows, no reflections, no depth of field) | The lighting and look of the vertical slice | `world/Plate.tsx`, `world/Hall.tsx` |
| Cormorant Garamond / Cormorant SC | Aderet MF / SiriusW01 (licences pending) | `src/styles/fonts.css` |
| Statement copy from the plan | Final signed-off statement copy (open decision, plan §13) | `src/content/homepage.ts` |

The WDE logo is the only real WDE asset, always unmodified.

## Where G1 simplifies the plan (to be finished in the stages that own them)

- **Carton fold:** each panel blends between its flat and folded pose. The true hinged-panel fold is part of the 02 → 03 vertical slice.
- **Statement behaviours:** every statement uses one line-by-line mask reveal timed to its scene. The plan's per-scene behaviours (for example "EVERY SIZE." at three sizes, "LAYER BY LAYER." converging, occlusion by objects) come with the vertical slice and the stations.
- **06 push-through:** the crop mat slides down, but the camera doesn't yet push through its window.
- **Statement sizes:** each authored line stays on one line, sized as in the plan and reduced only when needed to fit its zone width. The Cormorant stand-ins are wider than the final fonts will be.

## Where G1 resolves a detail the plan left open

- **Opening swing:** the plan's top view has "up = +Z" and swings "down the front" (+Z). Done literally, that turns the picture upside down mid-swing. G1 makes it a descending clockwise half-orbit that starts on exactly that top view and ends on exactly the specified front pose.
- **Desktop composition:** hold cameras keep their positions from the pose table and are re-aimed so each scene's subject sits in its hero zone ("hero work in the right 60%; type in the left safe zone"), solved for 16:9.
- **Key light:** it follows the camera at camera-left, as most scene specs describe, so back-side sectors aren't backlit.
- **Gantry:** it parks on the 02/03 boundary before the press and on the 03/04 boundary after it, clear of the camera. (Superseded for 02 → 03 by the press tower; see above.)
- **Finale CTA:** a soft top scrim keeps it legible over sector 01's work.

## Not in G1 (G2 and later)

- Tablet and mobile pose sets (including the approved scene 09 portrait composition and FOV rule). Smaller screens currently get the desktop poses.
- Pre-rendered stills for no-WebGL / low power, and the error fallback.
- Performance budgets. Today the 3D stage chunk is about 254 kB gzipped, because React Three Fiber imports all of three.js, and the homepage's JavaScript totals about 440 kB gzipped, against the plan's 260 kB. This is a G2 gate.

## Testing

- `npm run dev`, then open `http://localhost:5174/` (the Claude preview's port) or `http://localhost:5173/` (the default).
- Add `?debug` to the URL for a readout of the scroll position (in screens), the scene and the frames rendered.
- In the browser console, `__wde.go(p)` jumps to `p` screens (0–22), and `__wde.journey.state` is the current state.
