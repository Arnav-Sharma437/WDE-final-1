# Homepage baseline changes

## 23 Nov 2026: authorised text replacement only

The client authorised exactly this homepage change:

| Where | Before | After |
|---|---|---|
| After-journey section heading (`src/content/homepage.ts`, `servicesHeading`, shown uppercase) | Nine services | OUR SERVICES (`Our services`) |
| After-journey section intro (`servicesIntro`) | Every service has its own page. | Explore what we can create together. |

Verified before re-recording:
- **Markup:** the prerendered homepage is identical apart from these two strings.
- **Layout and styles:** identical at desktop and phone sizes (the position, size and key styles of all 263 elements).
- **Journey:** cameras, timing and states identical (477 samples).
- **Textures:** every served journey texture is byte-identical, including the Scene 08 laptop atlas.

Bookkeeping files that changed with it:
- **Why:** the Scene 08 website renders list `homepage.ts` as a source, so they were re-rendered. The new render differs from the approved one only by noise (mean 0.12 of 255; 0.03% of values more than 8 levels apart).
- **What was kept:** the approved served texture `public/journey/s08/site-desktop-frames.webp`, unchanged. The asset check confirms it is within colour tolerance of the fresh render.
- **The changed files:** `src/experience/data/assets.ts` and `public/journey/build.json` changed only in the recorded checksum of that render.

## 23 Nov 2026: art direction and realism (client brief, Phases 6 and 7)

Authorised: typography placement, lighting, materials and composition, documented in `docs/art-direction/README.md` with before and after frames.

What changed:
- **Opening:** the iris blades retract fully under the plate, and the pool light is a soft deep blue instead of a bright white disc (`world/Plate.tsx`).
- **Statements:** a soft dark field behind each one (`journey.css`). Scene 02, 04, 06 and 08 statements were moved clear of objects and rings; Scene 06 sits as a single band on landscape screens (`data/scenes.ts`, `Journey.tsx`).
- **Finale:** the statement is smaller, in the top-left corner outside the ring, so the logo is the hero.
- **Materials:** a studio reflection environment, brushed anisotropic metal, a fine anodised grain, polished chamfers, an electric-blue rim light, and real refraction for the acrylic and glass at half-resolution cost (`three/materials.ts`, `Stage.tsx`, `world/Plate.tsx`).
- **Scene 08 and 09 website screens:** re-rendered, because they show the homepage opening, which changed.

Unchanged and verified: journey cameras, timing and states (477 samples identical), every journey check, the approved artwork and Scene 07.
