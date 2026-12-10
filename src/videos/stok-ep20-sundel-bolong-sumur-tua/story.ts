// "Sundel Bolong Sumur Tua" — Stok 50 Ep 20, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep20-sundel-bolong-sumur-tua/): 228 kata, VO 93.37 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (lock C2 — NOBODY ever holds the rope or the
// bucket; Pak Tani NEVER grips the rope — the bucket rising BY ITSELF is the story;
// the small hand in the bucket in F10 is a STATIC element lying inside it, held by
// nobody), NO beams (C3), NO mist cards (C1 — the Ep 18 fog test was a ONE-episode
// exception, NOT the rule; C1 still applies here). Night mood comes from LIGHT
// (moon + one warm lantern on the well roof), never fog cards.
// The well bottom is a FLAT DARK disc (not a water shader); "air hangat seperti air
// mata" (P12) is a FULL bucket in warm morning light — never boiling/steaming water.
// The sundel's two arms are RAISED at her sides, palms OPEN NEAR the rope — she
// NEVER grips it ("Nyaris menyentuh, tapi tidak menggenggam.", P7).
// Outro F12 is NOT a static tableau: the bucket sways, the lantern glow breathes,
// Pak Tani sways + blinks, dust drifts (Ep 16 lesson).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2844; // 94.80 s @ 30 fps — VO 93.37 s + ekor 1.43 s; kata terakhir VO berakhir 93.37 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..12 ----
// F1 hook: wide night — the old well, the bucket rising BY ITSELF (0-3.5 s)
// F2 dawn (golden): Pak Tani draws water from the old well every dawn (3.5-10.3 s)
// F3 night: this week the bucket rises by itself. Slow. Heavy. (10.3-16.7 s)
// F4 night: Pak Tani pulls the rope harder — the bucket rises, the weight stays (16.7-22.1 s)
// F5 night: one night he does not go home — he sits at the well's edge, staring (22.1-29.0 s)
// F6 night: past midnight, water moves — two big eyes look up from the well bottom (29.0-37.0 s)
// F7 night: the woman in white stands in the well — two arms raised, palms open NEAR the rope (37.0-51.9 s)
// F8 night: Pak Tani steps back — thirty years ago he almost fell into this same well (51.9-59.6 s)
// F9 flashback (golden): the small child slips on the mossy rim, his small hand reaching up (59.6-68.9 s)
// F10 night: close-up of the rising bucket — ONE small hand lies INSIDE it (68.9-75.8 s)
// F11 night: the woman fell into this well thirty years ago — she held the child, never rose again (75.8-82.9 s)
// F12 morning (golden): the bucket is full. The water is warm, like tears. (82.9-94.8 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) satu-satunya
 *  wide; semua shot sumur/karakter adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 105, light: "night", place: "sumur-wide", blink: "wide" },
  { id: 2, a: 105, b: 308, light: "golden", place: "pak-tani-subuh", blink: "close" },
  { id: 3, a: 308, b: 502, light: "night", place: "timba-naik-sendiri", blink: "close" },
  { id: 4, a: 502, b: 663, light: "night", place: "menarik-lebih-keras", blink: "close" },
  { id: 5, a: 663, b: 871, light: "night", place: "duduk-di-tepi-sumur", blink: "close" },
  { id: 6, a: 871, b: 1111, light: "night", place: "dua-mata-di-dasar", blink: "close" },
  { id: 7, a: 1111, b: 1558, light: "night", place: "sundel-di-sumur", blink: "close" },
  { id: 8, a: 1558, b: 1787, light: "night", place: "pak-tani-mundur", blink: "close" },
  { id: 9, a: 1787, b: 2066, light: "golden", place: "kilas-balik-anak", blink: "close" },
  { id: 10, a: 2066, b: 2274, light: "night", place: "tangan-kecil-di-timba", blink: "close" },
  { id: 11, a: 2274, b: 2487, light: "night", place: "jatuh-tiga-puluh-tahun", blink: "close" },
  { id: 12, a: 2487, b: 2844, light: "golden", place: "pagi-timba-penuh", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the dawn/morning/flashback flights (F2, F9, F12) */
export const lightAt = (f: number): Light => ((f >= 105 && f < 308) || (f >= 1787 && f < 2066) || f >= 2487 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 2 || id === 9 || id === 12 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of frame
//  height); the wide is used ONLY for the F1 establishing shot.
//  Layout: well centre (0, -6.5), rim r 0.78 / h 0.95, roof posts x ±0.95, crossbeam y 2.15,
//  rope x 0.35 hanging from the beam to the bucket; sundel stands in the well at x -0.25;
//  stone seat (-0.9, -4.3); Pak Tani stands/sits around the well. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.9, 0.6], [0, 1.2, -6.5], 50, 0, 0))], // wide hook: the whole well at night — roof, rope, bucket rising on its own
  2: [key(97, K(97, [1.8, 1.7, -2.2], [0.3, 1.15, -6.2], 48, 0, 0))], // dawn: Pak Tani at the well, bucket at the rim (v2: pulled back — v1 put his feet at the very bottom edge)
  3: [key(300, K(300, [1.3, 1.5, -2.6], [0.4, 0.9, -6.5], 48, 0, 0))], // the bucket rises by itself, slow, heavy — Pak Tani watching (v3: camera right so he sits left-of-centre, not cut at the right edge — v2 fixed his feet but pushed him to the edge)
  4: [key(494, K(494, [1.4, 1.5, -2.6], [0.5, 1.0, -6.0], 48, 0, 0))], // Pak Tani leans in, pulling harder — the bucket rises, the weight stays
  5: [key(655, K(655, [1.6, 1.6, -0.5], [-0.6, 0.9, -5.4], 48, 0, 0))], // Pak Tani sits on the stone seat, staring at the dark hole (v3: look further left + fov 48 — v2 framed him but his head was half a degree outside the left edge)
  6: [key(863, K(863, [0.2, 2.2, -4.2], [0, 0.5, -6.5], 46, 0, 0))], // looking down into the shaft: two big eyes look up from the dark bottom
  7: [key(1103, K(1103, [-0.1, 1.55, -3.4], [-0.1, 1.15, -6.5], 44, 0, 0))], // SUNDEL close-up facing camera (C15): white gown, long hair, two big sad eyes, arms raised near the rope (v2: centred between sundel + bucket so the bucket is not cut at the frame edge)
  8: [key(1550, K(1550, [2.2, 1.6, -2.2], [0.4, 1.1, -6.0], 50, 0, 0))], // two-shot: Pak Tani steps back, the well + sundel behind him (v2: camera right + wider — v1 cut Pak Tani off at the right edge, only a sliver showed)
  9: [key(1779, K(1779, [1.2, 1.1, -3.6], [0, 0.5, -6.3], 46, 0, 0))], // flashback: the small child slips on the mossy rim, his small hand reaching up (v3: look lower — v2 still let the caption touch the small child's chin; the fixed caption sits at 61.5% frame height)
  10: [key(2058, K(2058, [0.35, 1.8, -5.3], [0.35, 0.9, -6.5], 40, 0, 0))], // bucket close-up: ONE small hand lying inside it as the bucket rises (v2: camera higher + steeper look-down — v1's level angle hid the hand behind the near rim once the bucket rose)
  11: [key(2266, K(2266, [-0.25, 1.55, -3.3], [-0.25, 1.2, -6.5], 44, 0, 0))], // the woman in the well, arms raised high — she held the child, never rose again
  12: [key(2479, K(2479, [1.2, 1.6, -2.6], [0.5, 1.0, -6.3], 50, 0, 0))], // morning: the bucket full at the rim, warm light, Pak Tani beside the well (v2: camera back + right — v1 cut Pak Tani's face off at the right edge)
};
/** impact kicks: the two big eyes appear F6 (f ~1056, "dua mata besar"), the child slips F9 (f ~1815, "terpeleset") */
export const KICKS: [number, number][] = [[1056, 0.4], [1815, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2487) return { cInf: 12 }; // F12 morning, bucket full
  if (f >= 2274) return { cInf: 12 }; // F11 the woman in the well
  if (f >= 2066) return { cInf: 12 }; // F10 bucket close-up
  if (f >= 1787) return { cInf: 12 }; // F9 flashback child
  if (f >= 1558) return { cInf: 12 }; // F8 Pak Tani steps back
  if (f >= 1111) return { cInf: 12 }; // F7 sundel close-up
  if (f >= 871) return { cInf: 12 }; // F6 two eyes in the dark
  if (f >= 663) return { cInf: 12 }; // F5 sitting at the well
  if (f >= 502) return { cInf: 12 }; // F4 pulling harder
  if (f >= 308) return { cInf: 12 }; // F3 bucket rises by itself
  if (f >= 105) return { cInf: 12 }; // F2 dawn
  return { cInf: 0 }; // F1 wide
};
