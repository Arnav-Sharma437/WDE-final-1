# Approved WDE source files

Approved We Do Effects source files, copied in as received (never moved from the originals, never edited here). Each folder keeps a `SHA256SUMS`. The texture builder (`npm run assets:journey`) reads from here. It verifies each file against the checksum recorded in `src/experience/data/assets.ts`, and writes the served textures to `public/journey/`.

| Folder | Contents | Copied from |
|---|---|---|
| `identity/brand-book/` | Brand book pp. 03 (logo identity), 05 (colour system), 06 (typography system), 07 (graphic elements), 09 (brand voice). 05–07 are 4000 × 2828 and 03, 09 are 6250 × 4419, all sRGB PNG | `Downloads/WDE/We Do Effects Brand Book/` (`3.png`, `5.png`, `6.png`, `7.png`, `9.png`); pp. 03 and 09 came from `Downloads/We Do Effects Brand Book (1).zip` |

| `print/business-cards/` | WDE paper business cards, UK (`3.png`, `4.png`) and India (`5.png`, `6.png`), 2008 × 1299. Superseded in Scene 04 by the acrylic card (22 Nov 2026); kept as copies | `Downloads/WDE/We do effects Business Card/` |
| `print/brochure/` | Tri-fold brochure, outside and inside spreads, 6250 × 4419 | `Downloads/WDE/Tri-Fold Brochure Outside.png`, `Tri-Fold Brochure Inside.png` |
| `print/rendered/` | Browser renders (pdf.js 3.11.174 in headless Chrome, 300 dpi, page 1, no changes) of PDF-only masters: `letterhead.png` ← `Letterhead.pdf` (SHA-256 b1529498…), `letterhead-1.png` ← `Letterhead (1).pdf` (c1fac354…, the same letterhead with a sample letter; kept, not used), `envelope-front.png` ← `Envelope Front.pdf` (daa9523c…), `envelope-back-uk.png` ← `Envelope Back UK.pdf` (24ee8548…), `envelope-back-in.png` ← `Envelope Back IN.pdf` (cca711f0…), `business-card-uk.png` ← `We Do Effects Business Card UK.pdf` (6a98da62…, 600 dpi, transparency kept: the clear acrylic card) | `Downloads/WDE/` |

| `graphic/` | Scene 05: `Poster.png` (4420 × 6250), `Flyer.png` (4405 × 6250), `Banner.png` (6250 × 3521), `5f078e63-8554-4704-9563-707804b9659d.png` ("A logo isn't a brand.", 1254²); `rendered/pitch-deck-01.png`: browser render (pdf.js) of page 1 of `We Do Effects Client Pitch Deck.pdf` (c19594ea…), 3000 × 1687 | `Downloads/WDE/` |

| `social/` | Scene 06: the square posts `976991cc-….png`, `ad1364b9-….png`, the service icons `2a1f2b34-….png`, `7299c412-….png`, `791c7134-….png`, `8ea0e735-….png`, `34f4a9fc-….png` (1254²) and the stories `9466fedf-….png`, `f2e979fd-….png`, `a1b15c8c-….png` (941 × 1671/1672) | `Downloads/WDE/` |

| `campaign/` | Scene 07: "Be Found.", an original WDE demonstration campaign designed for the journey. `creatives.html` is the source (brand palette, brand faces' stand-ins, the original lockup unaltered); `rendered/*.png` are made from it by `npm run campaign:render` | Designed in this project |

The print is used exactly as supplied, including the original descriptor and contact details (approved 22 Nov 2026).

Page 03 is used with a reproducible treatment (production wording removed), defined in `src/experience/data/assets.ts` and applied in memory by `scripts/lib/treatments.mjs`; the file here is the unmodified original.

Still needed (see `docs/asset-audit/`): campaign files and the logo construction drawing.
