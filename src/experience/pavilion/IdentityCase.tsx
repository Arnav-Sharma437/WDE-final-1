/**
 * Branding · "The Identity Case". One 1.04 m presentation case reveals the complete WDE identity in ONE continuous
 * physical sequence (nothing pops into existence: every piece is inside the case from the start):
 *   0.06–0.34  the lid lifts on two aluminium pistons, then swings back to 98°: brand guidelines + typography
 *   0.30–0.42  the front wall folds down into a ledge: the business cards mounted on its inner face
 *   0.38–0.52  the rear tier rises on its lift
 *   0.50–0.64  the brand book opens on the tier: the colour system spread
 *   0.55–0.66  the logo plaque tilts up from flat
 *   0.64–0.76  the letterhead slides out from under the tier
 *   0.72–0.84  the envelopes slide out and fan
 *   0.82–0.98  the brochure swings up on its easel
 */
import { useMemo, type ReactNode } from 'react'
import { MeshBasicMaterial, type Texture } from 'three'
import { useArtwork } from '../three/artwork'
import { Art, DEG, FLAT, Label, MAT, Shadow, Sheet, ease, seg } from './kit'

const W = 1.04
const D = 0.7
const BH = 0.1
const LID = 0.04
const WALL = 0.016

function half(tex: Texture | null, right: boolean) {
  if (!tex) return null
  const t = tex.clone()
  t.repeat.set(0.5, 1)
  t.offset.set(right ? 0.5 : 0, 0)
  t.needsUpdate = true
  return new MeshBasicMaterial({ map: t, toneMapped: false })
}

/** The brand book: a hard-cover book whose right half swings open about the spine. */
function Book({ open, w = 0.44 }: { open: number; w?: number }) {
  const tex = useArtwork('s01.book.colour')
  const d = w / 1.414
  const L = useMemo(() => half(tex, false), [tex])
  const R = useMemo(() => half(tex, true), [tex])
  const pw = w / 2
  return (
    <group>
      <mesh position={[-pw / 2, 0.003, 0]} material={MAT.navy}>
        <boxGeometry args={[pw + 0.006, 0.006, d + 0.008]} />
      </mesh>
      <mesh position={[-pw / 2, 0.009, 0]} material={MAT.paper}>
        <boxGeometry args={[pw, 0.006, d]} />
      </mesh>
      {L && (
        <mesh position={[-pw / 2, 0.0122, 0]} rotation={FLAT} material={L}>
          <planeGeometry args={[pw, d]} />
        </mesh>
      )}
      <group position={[0, 0.0125, 0]} rotation={[0, 0, Math.PI * (1 - open)]}>
        <mesh position={[pw / 2, -0.003, 0]} material={MAT.paper}>
          <boxGeometry args={[pw, 0.006, d]} />
        </mesh>
        <mesh position={[pw / 2, -0.009, 0]} material={MAT.navy}>
          <boxGeometry args={[pw + 0.006, 0.006, d + 0.008]} />
        </mesh>
        {R && (
          <mesh position={[pw / 2, 0.0002, 0]} rotation={FLAT} material={R}>
            <planeGeometry args={[pw, d]} />
          </mesh>
        )}
        <Art id="s02.lockup.white" w={0.16} p={[pw / 2, -0.0122, 0]} r={[Math.PI / 2, 0, 0]} />
      </group>
      <Shadow w={w} d={d} p={[0, -0.001, 0]} o={0.18} />
    </group>
  )
}

function Slide({ k, from, children }: { k: number; from: [number, number, number]; children: ReactNode }) {
  return <group position={[from[0] * (1 - k), from[1] * (1 - k), from[2] * (1 - k)]}>{children}</group>
}

export function IdentityCase({ t }: { t: number }) {
  const raise = ease(seg(t, 0.06, 0.16))
  const swing = ease(seg(t, 0.14, 0.34))
  const ledge = ease(seg(t, 0.3, 0.42))
  const lift = ease(seg(t, 0.38, 0.52))
  const book = ease(seg(t, 0.5, 0.64))
  const plaque = ease(seg(t, 0.55, 0.66))
  const letter = ease(seg(t, 0.64, 0.76))
  const env = ease(seg(t, 0.72, 0.84))
  const easel = ease(seg(t, 0.82, 0.98))

  return (
    <group>
      <Shadow w={W} d={D + 0.1} p={[0, 0, 0.05]} o={0.26} />
      <mesh position={[0, 0.006, 0]} material={MAT.navy}>
        <boxGeometry args={[W, 0.012, D]} />
      </mesh>
      {[
        [0, -D / 2 + WALL / 2, W, WALL],
        [-W / 2 + WALL / 2, 0, WALL, D],
        [W / 2 - WALL / 2, 0, WALL, D],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, BH / 2, z]} material={MAT.navy}>
          <boxGeometry args={[w, BH, d]} />
        </mesh>
      ))}
      <mesh position={[0, 0.0125, 0]} material={MAT.white}>
        <boxGeometry args={[W - 2 * WALL, 0.001, D - 2 * WALL]} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (W / 2 - 0.012), BH / 2, sz * (D / 2 - 0.012)]} material={MAT.alu}>
            <boxGeometry args={[0.03, BH + 0.004, 0.03]} />
          </mesh>
        )),
      )}

      <group position={[0, 0.0, D / 2 - WALL / 2]} rotation={[ledge * 90 * DEG, 0, 0]}>
        <mesh position={[0, BH / 2, 0]} material={MAT.navy}>
          <boxGeometry args={[W - 0.06, BH, WALL]} />
        </mesh>
        <mesh position={[0, BH / 2, -WALL / 2 - 0.0006]} rotation={[0, Math.PI, 0]} material={MAT.white}>
          <planeGeometry args={[W - 0.08, BH - 0.012]} />
        </mesh>
        {[-0.33, -0.11, 0.11, 0.33].map((x, i) => (
          <group key={x}>
            <mesh position={[x, BH / 2, -WALL / 2 - 0.0012]} rotation={[0, Math.PI, i % 2 ? 0.05 : -0.04]} material={MAT.paper}>
              <planeGeometry args={[0.092, 0.062]} />
            </mesh>
            <Art id="s04.card.uk" w={0.09} p={[x, BH / 2, -WALL / 2 - 0.002]} r={[0, Math.PI, i % 2 ? 0.05 : -0.04]} />
          </group>
        ))}
      </group>

      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (W / 2 - 0.05), BH + 0.03 * raise, -D / 2 + 0.03]} material={MAT.alu} visible={raise > 0.01}>
          <cylinderGeometry args={[0.007, 0.007, 0.06 * raise + 0.001, 16]} />
        </mesh>
      ))}
      <group position={[0, BH + 0.06 * raise, -D / 2]} rotation={[-98 * DEG * swing, 0, 0]}>
        <mesh position={[0, LID / 2, D / 2]} material={MAT.navy}>
          <boxGeometry args={[W, LID, D]} />
        </mesh>
        {/* An inlaid aluminium frame sized to the logo's own proportions, with clear space on every side, so the
            complete original logo always sits inside it (logo 0.46 × 0.19 m, frame 0.64 × 0.34 m) */}
        {[
          [0, 0.17, 0.644, 0.004],
          [0, -0.17, 0.644, 0.004],
          [-0.32, 0, 0.004, 0.344],
          [0.32, 0, 0.004, 0.344],
        ].map(([x, z, w, d], k) => (
          <mesh key={k} position={[x, LID + 0.0005, D / 2 + z]} material={MAT.alu}>
            <boxGeometry args={[w, 0.001, d]} />
          </mesh>
        ))}
        <Art id="s02.lockup.white" w={0.46} p={[0, LID + 0.0012, D / 2]} r={FLAT} />
        <mesh position={[0, -0.0008, D / 2]} rotation={[Math.PI / 2, 0, 0]} material={MAT.white}>
          <planeGeometry args={[W - 0.04, D - 0.04]} />
        </mesh>
        <Art id="s01.book.logo" w={0.56} p={[-0.16, -0.0015, D / 2 + 0.02]} r={[Math.PI / 2, 0, 0]} />
        <Art id="s01.specimen" w={0.2} p={[0.32, -0.0015, D / 2 + 0.02]} r={[Math.PI / 2, 0, 0]} />
        <Label text="BRAND GUIDELINES" h={0.018} p={[-0.16, -0.0015, D / 2 - 0.235]} r={[Math.PI / 2, 0, 0]} color="#123fa8" spacing={0.4} />
      </group>

      <group position={[0, 0.012 - 0.05 * (1 - lift), -0.15]}>
        <mesh position={[0, 0.02, 0]} material={MAT.whiteMatte}>
          <boxGeometry args={[W - 0.06, 0.04, 0.34]} />
        </mesh>
        <group position={[-0.2, 0.04, 0.0]}>
          <Book open={book} />
        </group>
        <Label text="BRAND BOOK · COLOUR SYSTEM" h={0.013} p={[-0.2, 0.0405, 0.163]} r={FLAT} color="#123fa8" spacing={0.36} />
        <group position={[0.28, 0.04, -0.06]}>
          <mesh position={[0, 0.006, 0.02]} material={MAT.alu}>
            <boxGeometry args={[0.32, 0.012, 0.06]} />
          </mesh>
          <group position={[0, 0.012, 0]} rotation={[-(10 + 80 * (1 - plaque)) * DEG, 0, 0]}>
            <mesh position={[0, 0.075, 0]} material={MAT.navy}>
              <boxGeometry args={[0.31, 0.15, 0.014]} />
            </mesh>
            <Art id="s02.lockup.white" w={0.26} p={[0, 0.075, 0.0075]} />
          </group>
        </group>
      </group>

      {/* Fitted insert: aluminium rails divide the case into the identity tier, stationery and print */}
      <mesh position={[0, 0.016, 0.03]} material={MAT.alu}>
        <boxGeometry args={[W - 0.05, 0.008, 0.008]} />
      </mesh>
      <mesh position={[0.135, 0.016, 0.19]} material={MAT.alu}>
        <boxGeometry args={[0.008, 0.008, 0.3]} />
      </mesh>
      <Label text="STATIONERY" h={0.014} p={[-0.2, 0.0132, 0.322]} r={FLAT} color="#123fa8" spacing={0.4} />
      <Label text="PRINT" h={0.014} p={[0.29, 0.0132, 0.322]} r={FLAT} color="#123fa8" spacing={0.4} />
      <group position={[0, 0.013, 0.17]}>
        <Slide k={letter} from={[0, 0, -0.26]}>
          <Sheet id="s04.letterhead" w={0.19} p={[-0.37, 0, 0]} />
        </Slide>
        <Slide k={env} from={[0, 0, -0.25]}>
          <group rotation={[0, -6 * env * DEG, 0]}>
            <Sheet id="s04.envelope.back.uk" w={0.24} p={[-0.1, 0, -0.06]} />
          </group>
          <group rotation={[0, 4 * env * DEG, 0]}>
            <Sheet id="s04.envelope.front" w={0.24} p={[-0.09, 0.0012, 0.05]} />
          </group>
        </Slide>
        <group position={[0.27, 0, 0.04]}>
          <group rotation={[-(18 + 72 * (1 - easel)) * DEG, 0, 0]}>
            <mesh position={[0, 0.11, -0.004]} material={MAT.alu}>
              <boxGeometry args={[0.31, 0.22, 0.004]} />
            </mesh>
            <Art id="s04.brochure.inside" w={0.3} p={[0, 0.11, 0.0005]} />
          </group>
        </group>
      </group>
    </group>
  )
}
