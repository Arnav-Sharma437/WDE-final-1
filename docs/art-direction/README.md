# Homepage art direction and realism (23 Nov 2026)

Rendering, materials, lighting and typography placement only. The nine-scene narrative, scroll control, forward and reverse behaviour, physical transformations, approved artwork, the logo, and every camera path and timing are unchanged. The journey baseline (cameras, scene progress and text states, 477 samples) is identical and the journey checks pass.

`before/` holds the approved state; `after/` holds the revised state, at the same scroll positions: the opening (p0), the header (p1.2), the nine holds (p2.8 to p21.45) and the finale (p23.4). The widths are 1920 (`w-`), 1440 (`d-`), 834 tablet (`t-`), 390 phone (`m-`) and 320 phone (`s-`).

## Opening

| Problem | Change |
|---|---|
| Eight small triangles around the logo. These were the tips of the iris blades, still visible in the hub opening. | When the iris opens, the blades now retract fully under the plate: their tips sit beyond the cut-out and just below its surface (`world/Plate.tsx`). The iris still closes and opens exactly as before; nothing frames the logo at rest. |
| A bright white disc behind the white logo (the pool spotlight), giving low contrast. | The pool is now a soft deep-blue light (electric blue, intensity 14 → 5 at rest, 10 → 4 in the finale, wider penumbra). The logo, "CREATIVE MARKETING AGENCY" and "Your Vision, Our Execution." now sit on dark, in that order of emphasis. |

## Typography in the scenes

Every statement now has a soft dark field behind it (`journey.css`, `.journey__statement::before`). It fades with the text and keeps rings, lines and objects from running through the type.

Per scene, after reviewing each hold:

| Scene | Before | After |
|---|---|---|
| 01 Ideas into identity | Clear | Unchanged |
| 02 One mark. Every size. | The ring arc ran behind "ONE MARK." | Moved into the dark band left of the box, between the ring's upper and lower arcs (zone `6,49,26,16`) |
| 03 Pressed into form. | Clear | Unchanged |
| 04 Every touchpoint. In register. | Sat on the busy hub ring, top right | Moved to the dark top-left (`6,16,32,22`) |
| 05 Layer by layer. | Clear | Unchanged |
| 06 Always on. Always on brand. | Overlapped the "Be the Brand" poster | One slim band above the screens on landscape screens (the lines sit side by side and each still rises as before); stacked on phones |
| 07 Built to be found. | Clear (locked scene) | Unchanged |
| 08 Open for business. | The ring line cut through "BUSINESS" | Above the ring line (`6,15,32,13`) |
| 09 Identity into impact. | Clear | Unchanged |

On portrait screens the statements keep their dedicated phone and tablet zones (see `docs/finishing-review/`).

## Finale

The logo at the hub is the hero. "LET'S CREATE / SOMETHING THAT MOVES." was a large centred headline across the top; it is now smaller (30–56 px instead of 48–104 px). On landscape screens it sits in the top-left corner, outside the ring, aligned left. On phones it sits centred above the logo, under the safe top margin. The two-line reveal and its timing are unchanged.

## Materials and lighting

| Element | Before | After |
|---|---|---|
| Reflections | Generic grey RoomEnvironment | A WDE studio environment, used for reflections only: a cool-white overhead softbox (key), a sapphire wall panel at camera-left, an electric-blue edge strip behind and a small cyan accent. Restrained intensity (0.22). |
| Machined metal (mechanism, frames) and bezel | Smooth clearcoat | Brushed, anisotropic metal. A generated brushed-grain roughness texture makes highlights stretch along the grain. |
| Plate and devices | Uniform surface | Anodised finish with a fine grain (roughness texture), so the surface reads as material rather than flat colour |
| Plate rim and bezel edge | No edge definition | Polished machined chamfers that catch the key and rim lights |
| Light separation | Key and hemisphere only | An electric-blue rim light from behind the subject, opposite the key, following the camera like the key |
| Acrylic (Scene 08 engraved panel) and glass (Scene 02 block) | Flat transparency | Real refraction with thickness (transmission, IOR 1.49 / 1.5, subtle attenuation). Clear materials no longer cast solid shadows. |
| Shadows | Soft key shadows | Unchanged (soft contact shadows from the key) |

Every colour is still one of the seven brand colours: the new textures only vary roughness. Self-lit screens and artwork (all approved creatives) are unaffected.

## Tools: is Blender needed?

Not for this pass. Everything above uses the Three.js already in the project (0.187: physical materials, anisotropy, transmission, image-based lighting) and adds no files to download beyond two textures generated in the browser.

Blender would add value only for a later "hero asset" pass:
- **What:** sculpted bevels on the plate, pedestal and press tower, with baked ambient occlusion and normal maps.
- **How it would be imported:** as compressed GLB (glTF with Draco/KTX2) through Three's GLTFLoader, replacing the matching procedural meshes one by one, with the same positions and dimensions so cameras and checks stay valid.
- **What it would improve:** true rounded edges and baked contact darkening in crevices.
- **Cost:** about 1–3 MB more to download (the journey budget is 14 MB, currently 4.6 MB), plus one-off modelling time.

I recommend deciding this after reviewing the current result.
