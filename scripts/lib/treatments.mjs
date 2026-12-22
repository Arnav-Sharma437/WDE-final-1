// Reproducible artwork treatments for the journey pipeline (scripts/journey-assets.mjs) and its
// gate (scripts/check-assets.mjs). They run on a copy of the decoded source in memory; the source
// file itself is never written.

/** Pixel is part of white/neutral type: bright and nearly colourless (WDE backgrounds are navy/blue). */
export const isTypePixel = (r, g, b) => {
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  return mx > 95 && mn / mx > 0.55
}

/**
 * removeType: removes the white type inside each area ([x0, x1, y0, y1] as fractions of the image).
 * Letter pixels are found by colour, grown by `grow` px to take in anti-aliased edges, and each is
 * replaced with the average of the nearest background around it (the smallest square window, grown
 * 3 px at a time, in which at least 35% of pixels are background). Every other pixel is left
 * exactly as supplied. Nothing is drawn or added.
 *
 * @param {Uint8Array|Buffer} px  RGB pixels, modified in place
 * @returns {number} pixels refilled
 */
export function removeType(px, W, H, areas, { grow = 6, pad = 60 } = {}) {
  let filled = 0
  for (const [fx0, fx1, fy0, fy1] of areas) {
    const ax0 = Math.round(fx0 * W), ax1 = Math.round(fx1 * W), ay0 = Math.round(fy0 * H), ay1 = Math.round(fy1 * H)
    const x0 = Math.max(0, ax0 - pad), x1 = Math.min(W - 1, ax1 + pad), y0 = Math.max(0, ay0 - pad), y1 = Math.min(H - 1, ay1 + pad)
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    const at = (x, y) => ((y + y0) * W + (x + x0)) * 3
    let mask = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const gx = x + x0, gy = y + y0
        if (gx < ax0 || gx > ax1 || gy < ay0 || gy > ay1) continue
        const i = at(x, y)
        if (isTypePixel(px[i], px[i + 1], px[i + 2])) mask[y * w + x] = 1
      }
    }
    for (let k = 0; k < grow; k++) {
      const m2 = mask.slice()
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const j = y * w + x
          if (!mask[j] && (mask[j - 1] || mask[j + 1] || mask[j - w] || mask[j + w])) m2[j] = 1
        }
      }
      mask = m2
    }
    // Integral images of the background (non-letter) pixels and their count: exact local averages.
    const W1 = w + 1
    const S = [new Float64Array(W1 * (h + 1)), new Float64Array(W1 * (h + 1)), new Float64Array(W1 * (h + 1))]
    const N = new Float64Array(W1 * (h + 1))
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bg = mask[y * w + x] ? 0 : 1
        const i = at(x, y)
        const k = (y + 1) * W1 + (x + 1)
        for (let c = 0; c < 3; c++) S[c][k] = (bg ? px[i + c] : 0) + S[c][k - 1] + S[c][k - W1] - S[c][k - W1 - 1]
        N[k] = bg + N[k - 1] + N[k - W1] - N[k - W1 - 1]
      }
    }
    const box = (A, xa, ya, xb, yb) => A[(yb + 1) * W1 + (xb + 1)] - A[ya * W1 + (xb + 1)] - A[(yb + 1) * W1 + xa] + A[ya * W1 + xa]
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue
        for (let r = 3; r <= 160; r += 3) {
          const xa = Math.max(0, x - r), xb = Math.min(w - 1, x + r), ya = Math.max(0, y - r), yb = Math.min(h - 1, y + r)
          const n = box(N, xa, ya, xb, yb)
          if (n < (xb - xa + 1) * (yb - ya + 1) * 0.35) continue
          const i = at(x, y)
          for (let c = 0; c < 3; c++) px[i + c] = Math.round(box(S[c], xa, ya, xb, yb) / n)
          filled++
          break
        }
      }
    }
  }
  return filled
}

/** Applies an artwork's treatment (if any) to decoded RGB pixels. */
export function applyTreatment(a, px, W, H) {
  if (!a.treatment) return 0
  if (a.treatment.kind === 'removeType') return removeType(px, W, H, a.treatment.areas)
  throw new Error(`${a.id}: unknown treatment "${a.treatment.kind}"`)
}
