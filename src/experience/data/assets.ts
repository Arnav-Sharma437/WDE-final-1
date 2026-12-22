/**
 * Artwork manifest for the homepage journey (decision 14: the journey shows We Do Effects' own
 * brand). One entry per served texture: where it comes from, the checksum of the approved source
 * it was built from, the crop, and the exact output size.
 *
 * - `npm run assets:journey` builds every entry into public/journey/ (scripts/journey-assets.mjs).
 * - `npm run check:assets` (part of the build) fails if a source is missing or changed, an output
 *   is missing or stale, an entry isn't approved, the output's shape differs from its surface's
 *   true size by more than 1%, or the colours drift from the source.
 *
 * Pure data: imported by Node scripts and the browser alike.
 */

export type Crop = { left: number; top: number; width: number; height: number }

export type Artwork = {
  id: string
  /** Scene index (1–9). */
  scene: number
  /** The surface it covers, with its true size in millimetres. */
  surface: string
  surfaceMM: readonly [w: number, h: number]
  /** Approved source, relative to the project root, and its SHA-256. */
  source: string
  sha256: string
  /** Pixel crop of the source; omitted = the whole image. */
  crop?: Crop
  /**
   * A reproducible treatment applied to a decoded copy before cropping (scripts/lib/treatments.mjs).
   * removeType: removes the white type inside each area ([x0, x1, y0, y1], fractions of the source),
   * refilling only letter pixels with the surrounding background. The source file is never changed.
   */
  treatment?: { kind: 'removeType'; areas: readonly (readonly [number, number, number, number])[]; reason: string }
  /**
   * Original WDE logo artwork. The gate then also requires: no treatment, a crop of the original
   * master with uniform scaling only (output proportions within 0.5% of the crop), lossless output.
   */
  logo?: boolean
  /** Lossless WebP with transparency (logo artwork). Default: lossy WebP, quality 90. */
  lossless?: boolean
  /** Served file, relative to public/, and its exact size in pixels. */
  out: string
  width: number
  height: number
  /** Only approved artwork is built or served. */
  approved: boolean
  note: string
}

const BB = 'brand/source/identity/brand-book/'

const ARTWORK_SCENE_01: readonly Artwork[] = [
  {
    id: 's01.book.voice',
    scene: 1,
    surface: 'Brand book, open spread (2 × A4 portrait)',
    surfaceMM: [420, 297],
    source: `${BB}09.png`,
    sha256: '68389b03ac864cb2875346a9517636c910eda1ec047ef5d28f7918ebc82ce798',
    out: 'journey/s01/brand-book-09-voice.webp',
    width: 2048,
    height: 1448,
    approved: true,
    note: 'Brand book p. 09, Brand Voice & Communication, as supplied. Spread 1 (approved 22 Nov 2026).',
  },
  {
    id: 's01.book.colour',
    scene: 1,
    surface: 'Brand book, open spread (2 × A4 portrait)',
    surfaceMM: [420, 297],
    source: `${BB}05.png`,
    sha256: '60c10938844102f1c5533e1dd0f48a0949b9f7022e42ee5af1af21194f193b74',
    out: 'journey/s01/brand-book-05-colour.webp',
    width: 2048,
    height: 1448,
    approved: true,
    note: 'Brand book p. 05, Colour System. One landscape page = one open spread.',
  },
  {
    id: 's01.book.type',
    scene: 1,
    surface: 'Brand book, open spread (2 × A4 portrait)',
    surfaceMM: [420, 297],
    source: `${BB}06.png`,
    sha256: 'dc2fb666a651fcba326eadae0821a44ef0e20d60733035ea3605ffec6fd267e3',
    out: 'journey/s01/brand-book-06-typography.webp',
    width: 2048,
    height: 1448,
    approved: true,
    note: 'Brand book p. 06, Typography System.',
  },
  {
    id: 's01.book.graphic',
    scene: 1,
    surface: 'Brand book, open spread (2 × A4 portrait)',
    surfaceMM: [420, 297],
    source: `${BB}07.png`,
    sha256: 'e5b4b70e9dabf820370e64ec1e8e40bbc589743f337950c14f4b02eb12df8185',
    out: 'journey/s01/brand-book-07-graphic-elements.webp',
    width: 2048,
    height: 1448,
    approved: true,
    note: 'Brand book p. 07, Graphic Elements & Design Language.',
  },
  {
    id: 's01.book.logo',
    scene: 1,
    surface: 'Brand book, open spread (2 × A4 portrait)',
    surfaceMM: [420, 297],
    source: `${BB}03.png`,
    sha256: '70e2f5ea847862ee57c05358f658b1d318283bee6514961390c0ed495cbb973b',
    treatment: {
      kind: 'removeType',
      areas: [
        [0.046, 0.366, 0.35, 0.487], // paragraph under the title ("…rooted in production…")
        [0.622, 0.7, 0.786, 0.836], // caption under the camera symbol ("Production & creation")
        [0.718, 0.836, 0.786, 0.836], // caption under the wordmark (removed to keep the three columns even)
        [0.862, 0.968, 0.786, 0.836], // caption under the effects frame (same reason)
      ],
      reason: 'outdated production positioning removed; Treatment A approved 22 Nov 2026',
    },
    out: 'journey/s01/brand-book-03-logo-identity.webp',
    width: 2048,
    height: 1448,
    approved: true,
    note: 'Brand book p. 03, Logo Identity, Treatment A. Spread 5: the Hold, and the page the book rests on into scene 02.',
  },
  {
    id: 's01.specimen',
    scene: 1,
    surface: 'Type specimen, A5 portrait',
    surfaceMM: [148, 210],
    source: `${BB}06.png`,
    sha256: 'dc2fb666a651fcba326eadae0821a44ef0e20d60733035ea3605ffec6fd267e3',
    // Left column of p. 06: the heading, the three typefaces (Aderet MF, SiriusW01, Manrope) and their usage.
    crop: { left: 26, top: 2, width: 1990, height: 2823 },
    out: 'journey/s01/type-specimen.webp',
    width: 1024,
    height: 1453,
    approved: true,
    note: 'Crop of brand book p. 06 (unaltered), presented as an A5 specimen sheet.',
  },
]

/*
 * Scene 02 · the WDE logo system. Every piece is a crop of an unmodified master, scaled uniformly; no
 * drawing, recolouring or reconstruction. The elements are the ones the brand book's Logo Identity page
 * (p. 03) defines: the full lockup on dark and on light, the camera symbol, the "WE DO" wordmark and the
 * "EFFECTS" frame.
 * - On dark (lockup, symbol, wordmark, frame): the final master supplied by the client on 23 Nov 2026,
 *   brand/originals/WDE_Logo_Master.webp (2000 × 2000, artwork 1730 × 711). Crops are in master pixels,
 *   with the same proportions as before, so every tile and the plinth inlay keep their geometry.
 * - On light (the 60 mm light tile): the earlier black master (6250 × 6250), kept by client decision
 *   (23 Nov 2026); no light-background version of the final master exists.
 */
const LOGO_W = 'brand/originals/WDE_Logo_Master.webp'
const LOGO_W_SHA = '1e87237834a48b39874301101dc5fefa677ea50e1f2efe4bdd608c76f462460e'
const LOGO_B = 'brand/originals/WDE_Logo_Black_Transparent.png'
const LOGO_B_SHA = '86dea6d5ad16df9db2236d47dcf4ec25209e310261ac608197614af2f6d10aaa'
const LOCKUP: Crop = { left: 107, top: 590, width: 1757, height: 740 } // master artwork + ~13 px
const LOCKUP_B: Crop = { left: 337, top: 1844, width: 5485, height: 2311 } // earlier black master
const MARK: Crop = { left: 111, top: 653, width: 408, height: 673 } // camera symbol
const WORDMARK: Crop = { left: 588, top: 752, width: 1273, height: 250 } // "WE DO"
const FRAME: Crop = { left: 600, top: 1002, width: 1247, height: 315 } // "EFFECTS" frame
const mm = (c: Crop, w: number) => [w, Math.round((w * c.height * 1000) / c.width) / 1000] as const
const px = (c: Crop, w: number) => Math.round((w * c.height) / c.width)

const ARTWORK_SCENE_02: readonly Artwork[] = [
  {
    id: 's02.lockup.white',
    scene: 2,
    surface: 'WDE lockup on dark: plinth inlay (180 mm), lockup tile (116 mm), signage plaque (320 mm)',
    surfaceMM: mm(LOCKUP, 320),
    source: LOGO_W,
    sha256: LOGO_W_SHA,
    crop: LOCKUP,
    out: 'journey/s02/wde-lockup-white.webp',
    width: 1757,
    height: px(LOCKUP, 1757),
    logo: true,
    lossless: true,
    approved: true,
    note: 'Final master (23 Nov 2026), unmodified, at its native resolution. Brand book p. 03: "on dark background".',
  },
  {
    id: 's02.lockup.black',
    scene: 2,
    surface: 'WDE lockup on light: 60 mm tile (52 mm lockup)',
    surfaceMM: mm(LOCKUP_B, 52),
    source: LOGO_B,
    sha256: LOGO_B_SHA,
    crop: LOCKUP_B,
    out: 'journey/s02/wde-lockup-black.webp',
    width: 1024,
    height: px(LOCKUP_B, 1024),
    logo: true,
    lossless: true,
    approved: true,
    note: 'Earlier black master, unmodified: kept by client decision (23 Nov 2026). Brand book p. 03: "on light background".',
  },
  {
    id: 's02.mark',
    scene: 2,
    surface: 'Camera symbol: 60 mm tile (36 mm tall) and the 16 mm favicon chip',
    surfaceMM: mm(MARK, 21.8),
    source: LOGO_W,
    sha256: LOGO_W_SHA,
    crop: MARK,
    out: 'journey/s02/wde-camera-symbol.webp',
    width: MARK.width,
    height: MARK.height,
    logo: true,
    lossless: true,
    approved: true,
    note: 'Logo element "Camera symbol" (brand book p. 03), cropped from the final master, native resolution. Also the favicon (decision 8).',
  },
  {
    id: 's02.wordmark',
    scene: 2,
    surface: 'Wordmark "WE DO": 60 mm tile (50 mm wide)',
    surfaceMM: mm(WORDMARK, 50),
    source: LOGO_W,
    sha256: LOGO_W_SHA,
    crop: WORDMARK,
    out: 'journey/s02/wde-wordmark.webp',
    width: 1024,
    height: px(WORDMARK, 1024),
    logo: true,
    lossless: true,
    approved: true,
    note: 'Logo element "Wordmark" (brand book p. 03), cropped from the final master.',
  },
  {
    id: 's02.frame',
    scene: 2,
    surface: 'Effects frame: 60 mm tile (50 mm wide)',
    surfaceMM: mm(FRAME, 50),
    source: LOGO_W,
    sha256: LOGO_W_SHA,
    crop: FRAME,
    out: 'journey/s02/wde-effects-frame.webp',
    width: 1024,
    height: px(FRAME, 1024),
    logo: true,
    lossless: true,
    approved: true,
    note: 'Logo element "Effects frame" (brand book p. 03), cropped from the final master.',
  },
]

/**
 * The brand book's five spreads in the order the book turns them; the Hold, and the move into
 * scene 02, rest on the last (approved 22 Nov 2026): p. 09 voice → p. 05 colour → p. 06 typography
 * → p. 07 graphic elements → p. 03 logo identity. Every spread must be real artwork
 * (check:assets enforces it).
 */
export const BOOK_SPREADS: readonly string[] = ['s01.book.voice', 's01.book.colour', 's01.book.type', 's01.book.graphic', 's01.book.logo']

// Scene 04: WDE's existing print, as supplied (approved 22 Nov 2026: original wording, descriptor and
// contact details kept). PDF-only masters are rendered in the browser (pdf.js) at 300 dpi; see
// brand/source/README.md.
const PR = 'brand/source/print/'

const ARTWORK_SCENE_04: readonly Artwork[] = [
  {
    id: 's04.card.uk',
    scene: 4,
    surface: 'Business card, UK: clear acrylic, printed one side (90 × 60 mm)',
    surfaceMM: [90, 60],
    source: `${PR}rendered/business-card-uk.png`,
    sha256: 'b0b394fac1154d89c8b6c1c3a632fdaf1d4b99b8668423a9a71facf7fac23871',
    out: 'journey/s04/card-uk.webp',
    width: 1063,
    height: 709,
    approved: true,
    note: 'Browser render (pdf.js, 600 dpi, transparency kept) of Downloads/WDE/We Do Effects Business Card UK.pdf, unmodified: the acrylic card shown in Business Card UK Mockup 1.png and 2.png (supplied as the correct card, 22 Nov 2026). Transparent areas are the clear acrylic.',
  },
  {
    id: 's04.letterhead',
    scene: 4,
    surface: 'Letterhead, A4 (210 × 297 mm)',
    surfaceMM: [210, 297],
    source: `${PR}rendered/letterhead.png`,
    sha256: 'bad992b1398795cd9c0c7e783f1955bfe69104bcb4c2ebe454ef4b9a1ec772fe',
    out: 'journey/s04/letterhead.webp',
    width: 1240,
    height: 1754,
    approved: true,
    note: 'Browser render (pdf.js, 300 dpi) of Downloads/WDE/Letterhead.pdf, unmodified: the blank letterhead. Letterhead (1).pdf (the same design with a sample letter) is kept in brand/source but not used.',
  },
  {
    id: 's04.envelope.front',
    scene: 4,
    surface: 'DL envelope, front (220 × 110 mm)',
    surfaceMM: [220, 110],
    source: `${PR}rendered/envelope-front.png`,
    sha256: 'ea7f825f76073dfae8362201dff1359b25b45f06611c498f7c0278835a66c38d',
    out: 'journey/s04/envelope-front.webp',
    width: 1400,
    height: 700,
    approved: true,
    note: 'Browser render (pdf.js, 300 dpi) of Downloads/WDE/Envelope Front.pdf, unmodified.',
  },
  {
    id: 's04.envelope.back.uk',
    scene: 4,
    surface: 'DL envelope, UK, back (220 × 110 mm)',
    surfaceMM: [220, 110],
    source: `${PR}rendered/envelope-back-uk.png`,
    sha256: 'f85e434e3607bda9a353027c961bc5e02f6fda2f4813bc9d7165d5d2b280d54b',
    out: 'journey/s04/envelope-back-uk.webp',
    width: 1400,
    height: 700,
    approved: true,
    note: 'Browser render (pdf.js, 300 dpi) of Downloads/WDE/Envelope Back UK.pdf, unmodified.',
  },
  {
    id: 's04.envelope.back.in',
    scene: 4,
    surface: 'DL envelope, India, back (220 × 110 mm)',
    surfaceMM: [220, 110],
    source: `${PR}rendered/envelope-back-in.png`,
    sha256: 'c28d1a132a7095d8a58f502f959d1d0c4b824cbeb30b704592772216bcc4ff9d',
    out: 'journey/s04/envelope-back-in.webp',
    width: 1400,
    height: 700,
    approved: true,
    note: 'Browser render (pdf.js, 300 dpi) of Downloads/WDE/Envelope Back IN.pdf, unmodified.',
  },
  {
    id: 's04.brochure.outside',
    scene: 4,
    surface: 'Tri-fold brochure, outside spread (297 × 210 mm open)',
    surfaceMM: [297, 210],
    source: `${PR}brochure/Tri-Fold Brochure Outside.png`,
    sha256: '50c9799ca744b310bc2e90fca5208f2c53363ce5901981ca105bf943f73a7927',
    out: 'journey/s04/brochure-outside.webp',
    width: 2400,
    height: 1697,
    approved: true,
    note: 'Original export (Downloads/WDE/Tri-Fold Brochure Outside.png), as supplied: flap | back | cover.',
  },
  {
    id: 's04.brochure.inside',
    scene: 4,
    surface: 'Tri-fold brochure, inside spread (297 × 210 mm open)',
    surfaceMM: [297, 210],
    source: `${PR}brochure/Tri-Fold Brochure Inside.png`,
    sha256: 'f5a132cce6ae025002e54236a40ea537b19aa3154893563b15823c415f4b55a2',
    out: 'journey/s04/brochure-inside.webp',
    width: 2400,
    height: 1697,
    approved: true,
    note: 'Original export (Downloads/WDE/Tri-Fold Brochure Inside.png), as supplied.',
  },
]

// Scene 05: WDE's own graphic design, as supplied (approved 22 Nov 2026).
const GR = 'brand/source/graphic/'

const ARTWORK_SCENE_05: readonly Artwork[] = [
  {
    id: 's05.poster',
    scene: 5,
    surface: 'A3 poster, front acrylic layer (297 × 420 mm)',
    surfaceMM: [297, 420],
    source: `${GR}Poster.png`,
    sha256: 'e1e455e87fed62e03ef91436a38f78f8751bad059a5db1a117610e7bc12d31b2',
    out: 'journey/s05/poster.webp',
    width: 1448,
    height: 2048,
    approved: true,
    note: 'Original export (Downloads/WDE/Poster.png; master Poster.pdf), as supplied: "Be the Brand. They All Notice."',
  },
  {
    id: 's05.banner',
    scene: 5,
    surface: 'Banner, back acrylic layer (300 × 169 mm, its PDF size)',
    surfaceMM: [300, 169],
    source: `${GR}Banner.png`,
    sha256: '81f563164f7b7fe77221b5a52ed4abac2b79fcb0c0f60d6d55241b2f97172c0f',
    out: 'journey/s05/banner.webp',
    width: 2048,
    height: 1154,
    approved: true,
    note: 'Original export (Downloads/WDE/Banner.png; master Banner.pdf), as supplied.',
  },
  {
    id: 's05.flyer',
    scene: 5,
    surface: 'A5 flyer, middle acrylic layer (148 × 210 mm)',
    surfaceMM: [148, 210],
    source: `${GR}Flyer.png`,
    sha256: '12cdebbf4ae4c87010d2ecd6deec8e06465ee68bf6a8ac24045a3e0a68a3acad',
    out: 'journey/s05/flyer.webp',
    width: 1024,
    height: 1453,
    approved: true,
    note: 'Original export (Downloads/WDE/Flyer.png; master Flyer.pdf), as supplied.',
  },
  {
    id: 's05.post',
    scene: 5,
    surface: 'Square social post "A logo isn’t a brand.", middle acrylic layer (140 × 140 mm)',
    surfaceMM: [140, 140],
    source: `${GR}5f078e63-8554-4704-9563-707804b9659d.png`,
    sha256: 'f5798eeb3675fc7a52b9cbaf4132863ea5f3df60fe27c1a092c0eaf7d68db030',
    out: 'journey/s05/post-a-logo-isnt-a-brand.webp',
    width: 1024,
    height: 1024,
    approved: true,
    note: 'Original file (Downloads/WDE/5f078e63-8554-4704-9563-707804b9659d.png), as supplied.',
  },
  {
    id: 's05.deck',
    scene: 5,
    surface: 'Pitch deck slide 1 on an acrylic stand (180 × 101.25 mm, 16:9)',
    surfaceMM: [180, 101.25],
    source: `${GR}rendered/pitch-deck-01.png`,
    sha256: '56f03187086050407a3126c1c89fed2e08f12017b8d9c31f9a460df6cfc86ccc',
    out: 'journey/s05/pitch-deck-01.webp',
    width: 1600,
    height: 900,
    approved: true,
    note: 'Browser render (pdf.js) of page 1 of Downloads/WDE/We Do Effects Client Pitch Deck.pdf, unmodified.',
  },
]

// Scene 06: WDE's own social media artwork, as supplied (approved 22 Nov 2026). The matched post
// "A logo isn't a brand." reuses s05.post; the profile picture reuses s02.lockup.white.
const SO = 'brand/source/social/'

const ARTWORK_SCENE_06: readonly Artwork[] = [
  {
    id: 's06.post.vision',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}976991cc-2c8a-4876-9406-b291b941873c.png`,
    sha256: 'dfb60afcf172003880120b6e68de68dc06e2ff3102e417a72999ae6dcee295cf',
    out: 'journey/s06/post-your-vision.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/976991cc-2c8a-4876-9406-b291b941873c.png), as supplied. Grid post "Your vision. Our execution."',
  },
  {
    id: 's06.post.parts',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}ad1364b9-c649-4305-9090-a3b51717d016.png`,
    sha256: '6d12ce589661b7158582695192331f1edacb656c88aec2f5682fe194ea0b9d55',
    out: 'journey/s06/post-too-many-moving-parts.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/ad1364b9-c649-4305-9090-a3b51717d016.png), as supplied. Grid post "Too many moving parts?"',
  },
  {
    id: 's06.icon.branding',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}2a1f2b34-65c9-47c7-acdc-28ccf143fd7e.png`,
    sha256: '1a8352ce5a5ec655b713994bbc56ee9421f42fee7fab9774575d5d32a0e33b61',
    out: 'journey/s06/icon-branding.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/2a1f2b34-65c9-47c7-acdc-28ccf143fd7e.png), as supplied. Service icon (pen tool): grid post and the Branding highlight cover.',
  },
  {
    id: 's06.icon.marketing',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}7299c412-e443-4933-939f-c52afbfa532f.png`,
    sha256: 'd5ffb1d7d9bd79ed207d7508e34ae41c272a213f4d6c1bc6b31a9525f357c253',
    out: 'journey/s06/icon-digital-marketing.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/7299c412-e443-4933-939f-c52afbfa532f.png), as supplied. Service icon (megaphone): grid post and the Digital Marketing highlight cover.',
  },
  {
    id: 's06.icon.campaigns',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}791c7134-b6cf-4a86-9852-78f5af82f7b5.png`,
    sha256: 'c587d5ce7603edffd0c13285db948d9589d857f88a4638a681146302d5f23c5c',
    out: 'journey/s06/icon-campaigns.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/791c7134-b6cf-4a86-9852-78f5af82f7b5.png), as supplied. Service icon (web and ads): grid post and the Campaigns highlight cover.',
  },
  {
    id: 's06.icon.production',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}8ea0e735-38ba-4eaf-9860-c6b6ce182a54.png`,
    sha256: 'fee4612ffaabb1c1c7fd6e1a4382ff61dd34d2c486c8789aaa55aef9122481a9',
    out: 'journey/s06/icon-production.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/8ea0e735-38ba-4eaf-9860-c6b6ce182a54.png), as supplied. Service icon (film camera): the Production highlight cover.',
  },
  {
    id: 's06.icon.bts',
    scene: 6,
    surface: 'Square post on the phone screen (grid tile 22.6 mm)',
    surfaceMM: [22.6, 22.6],
    source: `${SO}34f4a9fc-62b4-461f-9f40-7bf3b9d6bebb.png`,
    sha256: '46724df1e61fae54d60a057f248c6217731d5ebbf7325c5eeb2a73dac4baefad',
    out: 'journey/s06/icon-bts.webp',
    width: 512,
    height: 512,
    approved: true,
    note: 'Original file (Downloads/WDE/34f4a9fc-62b4-461f-9f40-7bf3b9d6bebb.png), as supplied. Service icon (clapperboard): the BTS highlight cover.',
  },
  {
    id: 's06.story.ideas',
    scene: 6,
    surface: 'Story on a backlit panel (180 × 320 mm, 9:16)',
    surfaceMM: [180, 320],
    source: `${SO}9466fedf-f573-4ddb-935d-6c2471ac4d4d.png`,
    sha256: 'fb904a85c54461c490fb63988627a13fea27e215629b2fd6b563f206ec1ccd89',
    out: 'journey/s06/story-ideas-that-move-brands.webp',
    width: 720,
    height: 1279,
    approved: true,
    note: 'Original file (Downloads/WDE/9466fedf-f573-4ddb-935d-6c2471ac4d4d.png), as supplied. Story "Ideas that move brands." (panel 1).',
  },
  {
    id: 's06.story.concept',
    scene: 6,
    surface: 'Story on a backlit panel (180 × 320 mm, 9:16)',
    surfaceMM: [180, 320],
    source: `${SO}f2e979fd-e517-4a14-a7f9-6fd82aae39c8.png`,
    sha256: '3be74a80ca044093e962a127c1d3314c2883cbc2161b4dee40ff0023dc994898',
    out: 'journey/s06/story-concept-to-campaign.webp',
    width: 720,
    height: 1279,
    approved: true,
    note: 'Original file (Downloads/WDE/f2e979fd-e517-4a14-a7f9-6fd82aae39c8.png), as supplied. Story "Concept to campaign." (panel 2).',
  },
  {
    id: 's06.story.frame',
    scene: 6,
    surface: 'Story on a backlit panel (180 × 320 mm, 9:16)',
    surfaceMM: [180, 320],
    source: `${SO}a1b15c8c-7172-4d88-87f2-38755ab6f6dc.png`,
    sha256: '118e22af7a90def71f8a7aaee74af9acd90aef791b93ae45cff84183767e3ff8',
    out: 'journey/s06/story-what-goes-into-the-frame.webp',
    width: 720,
    height: 1279,
    approved: true,
    note: 'Original file (Downloads/WDE/a1b15c8c-7172-4d88-87f2-38755ab6f6dc.png), as supplied. Story "What goes into the frame?" (panel 3).',
  },
]

// Scene 07: "Be Found.", an original demonstration campaign by WDE (approved 22 Nov 2026). The
// creatives are HTML (brand/source/campaign/creatives.html) rendered by scripts/render-campaign.mjs.
const CA = 'brand/source/campaign/'

const ARTWORK_SCENE_07: readonly Artwork[] = [
  {
    id: 's07.feed',
    scene: 7,
    surface: 'Feed ad 1080 × 1350 (4:5) on the hero panel, 240 × 300 mm',
    surfaceMM: [240, 300],
    source: `${CA}rendered/feed.png`,
    sha256: '0da51d23dae45a55c4a101713d7a196467efb3367b266cb48ecae6b120de2405',
    out: 'journey/s07/feed-ad.webp',
    width: 1080,
    height: 1350,
    approved: true,
    note: 'Original WDE demonstration creative ("Be Found."), rendered from brand/source/campaign/creatives.html?id=feed.',
  },
  {
    id: 's07.story',
    scene: 7,
    surface: 'Story ad 1080 × 1920 (9:16) on its panel, 150 × 266.7 mm',
    surfaceMM: [150, 266.7],
    source: `${CA}rendered/story.png`,
    sha256: '94c04d0faad33fd735ac924ef6e1ab97534e770f1c857f7d3345e288d6c5e9ce',
    out: 'journey/s07/story-ad.webp',
    width: 864,
    height: 1536,
    approved: true,
    note: 'Original WDE demonstration creative, rendered from creatives.html?id=story.',
  },
  {
    id: 's07.suite',
    scene: 7,
    surface: 'Display suite (728 × 90, 160 × 600, 300 × 250, 320 × 50) on its panel, 250 × 250 mm',
    surfaceMM: [250, 250],
    source: `${CA}rendered/suite.png`,
    sha256: 'cd3a8da474bec69b8752555692ecd947242868f033ea638e000157f22d55b0c4',
    out: 'journey/s07/display-suite.webp',
    width: 1600,
    height: 1600,
    approved: true,
    note: 'Original WDE demonstration creatives, rendered from creatives.html?id=suite.',
  },
  {
    id: 's07.search',
    scene: 7,
    surface: 'Search ad concept card, 220 × 150 mm',
    surfaceMM: [220, 150],
    source: `${CA}rendered/search.png`,
    sha256: '3b783e544098f1cc82d164b50af53af103545323dca2c0d89f2133b715c982b9',
    out: 'journey/s07/search-ad.webp',
    width: 1408,
    height: 960,
    approved: true,
    note: 'Original WDE demonstration copy deliverable, rendered from creatives.html?id=search.',
  },
]

// Scene 08 (homepage chapter 05, Website Design & Development; re-rendered 2 Dec 2026): the CURRENT WDE homepage,
// the Pavilion, rendered from the running live site by scripts/render-web.mjs with WebGL on (positions and sizes: data/website.ts). Surfaces
// are at each screen's physical size (the laptop's 302 × 188.75 mm per 1280 × 800 frame, the tablet's
// 162 mm, the phone's 69 mm). `npm run check:web` fails if the site changes without a re-render.
const WB = 'brand/source/web/rendered/'
const ARTWORK_SCENE_08: readonly Artwork[] = [
  {
    id: 's08.desktop',
    scene: 8,
    surface: 'The opening and the first scroll at 1280 × 800: six frames, 3 × 2, each one laptop screen (302 × 188.75 mm)',
    surfaceMM: [906, 377.5],
    source: `${WB}desktop-frames.png`,
    sha256: '2b0af5e92b074798cc795cd4b906c4ece0ab48a97f9090e2ae1e8d75f17bd578',
    out: 'journey/s08/site-desktop-frames.webp',
    width: 2880,
    height: 1200,
    approved: true,
    note: 'The current homepage (the Pavilion) at tour positions 0, 0.85, 1.85, 2.75, 3.6, 6.49 (data/website.ts FRAMES).',
  },
  {
    id: 's08.wireframe',
    scene: 8,
    surface: 'Wireframe of the opening on the laptop (and engraved on the acrylic): 302 × 188.75 mm',
    surfaceMM: [302, 188.75],
    source: `${WB}wireframe.png`,
    sha256: '48a27360bd3dd69fc764029af7ca1bbd336ce25e1f4b2576ef211c3dd5421c31',
    out: 'journey/s08/site-wireframe.webp',
    width: 1280,
    height: 800,
    approved: true,
    note: 'The edges of the real opening frame, with the layout measured from the live DOM (header, logo, navigation, project link, chapter rail, scroll cue).',
  },
  {
    id: 's08.code',
    scene: 8,
    surface: 'Development view: pavilion/Pavilion.tsx (the homepage tour) beside the opening it renders: 302 × 188.75 mm',
    surfaceMM: [302, 188.75],
    source: `${WB}code.png`,
    sha256: '8ac0c0c0bb0bf2e3b6e815d8e13d7ba7a33d890e57435a2916eb8285520c5345',
    out: 'journey/s08/site-code.webp',
    width: 1280,
    height: 800,
    approved: true,
    note: 'Source text unedited (brand/source/web/code.html; JetBrains Mono for the code visual only).',
  },
  {
    id: 's08.tablet',
    scene: 8,
    surface: 'The opening at 834 × 1194 on the tablet screen: 162 × 231.9 mm',
    surfaceMM: [162, 231.93],
    source: `${WB}tablet.png`,
    sha256: 'cdd266066d87561598081c8c2fc2933f5a4a2c7009559bb953f613aba3494b4c',
    out: 'journey/s08/site-tablet.webp',
    width: 834,
    height: 1194,
    approved: true,
    note: 'The current homepage at the tablet viewport (compact header, chapter rail, scroll cue).',
  },
  {
    id: 's08.phone',
    scene: 8,
    surface: 'The opening at 390 × 844 on the phone screen: 69 × 149.3 mm',
    surfaceMM: [69, 149.32],
    source: `${WB}phone.png`,
    sha256: 'ec98c269bcd52acebe6c3759d1ff71b7b8ce581a460421e7ce2f3b099f6a0bb7',
    out: 'journey/s08/site-phone.webp',
    width: 390,
    height: 844,
    approved: true,
    note: 'The current homepage at the phone viewport, rendered at 2× and served at 1×.',
  },
]

// Scene 09 (production, 23 Nov 2026; billboard re-rendered 2 Dec 2026): the billboard carries the website's
// opening, the 2:1 hero area of the laptop's opening frame in Scene 08 (data/website.ts HERO_CROP), so it shows the
// same current homepage as the Website chapter's screens. The shelter, display, magazine and phone reuse WDE's own approved artwork from Scenes 05–06.
const ARTWORK_SCENE_09: readonly Artwork[] = [
  {
    id: 's09.billboard',
    scene: 9,
    surface: '48-sheet billboard face, 6100 × 3050 mm (the opening’s 300 × 150 mm hero area, scaled)',
    surfaceMM: [6100, 3050],
    source: `${WB}hero-2x1.png`,
    sha256: 'cc62f117180d807351099d7e8ccebe4534452caa4d2d2a00b2a9928607b1e876',
    out: 'journey/s09/billboard.webp',
    width: 2048,
    height: 1023,
    approved: true,
    note: 'The current homepage opening (the original logo on the Pavilion drum; 3D only, page overlay hidden), rendered from the live site by scripts/render-web.mjs (2 Dec 2026).',
  },
]

export const ARTWORK: readonly Artwork[] = [...ARTWORK_SCENE_01, ...ARTWORK_SCENE_02, ...ARTWORK_SCENE_04, ...ARTWORK_SCENE_05, ...ARTWORK_SCENE_06, ...ARTWORK_SCENE_07, ...ARTWORK_SCENE_08, ...ARTWORK_SCENE_09]

export const artwork = (id: string) => ARTWORK.find((a) => a.id === id)
