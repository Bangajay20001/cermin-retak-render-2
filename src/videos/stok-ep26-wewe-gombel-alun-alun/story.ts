// "Wewe Gombel Alun-Alun" — Stok 50 Ep 26, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep26-wewe-gombel-alun-alun/): 225 kata, VO 93.27 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props EXCEPT the cloth bundle (koordinator exception,
// PROP-ANCHOR RULE — bundle + hands move in ONE phase, never a fixed offset),
// NO beams/flashlights, NO mist cards. Night mood comes from LIGHT
// (moon key + warm alun-alun lamps), never fog cards. Wewe rig = old woman with
// long hair to the ground + two big dark eyes (C15) + exactly two thick arms
// rocking the bundle in her lap (C14, hideArms — same sit-veil pattern as the
// pocong v2 / Ep 7 wewe).
// ANTI-TEMPLATE (Ajayy 2026-12-11 09:54): alun-alun OUTDOOR + beringin besar +
// area parkir + pos kecil + bangku kayu + deretan motor — BEDA dari Ep 23 (koridor
// gedung tua), Ep 24 (koridor RS), Ep 25 (kamar kos sempit). Satu lokasi utama;
// shot pagi F7 memakai set yang sama dengan cahaya pagi keemasan (TIDAK ada set kedua).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2834; // 94.5 s @ 30 fps — VO 93.27 s + tail 1.20 s; kata terakhir VO berakhir 93.27 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: wide alun-alun at night — big banyan, small post + wooden bench, motor row,
// Harjo sitting on the bench (0-3.8 s)
// F2 Harjo sits on the bench by his little post, guarding the motors under the banyan
// while the square lamps go out one by one (3.8-15.1 s)
// F3 midnight, the square empty: a lullaby from under the banyan; the leaves tremble
// softly though no wind blows; the voice calls Bagas, his lost son (15.1-31.2 s)
// F4 under the banyan, among the protruding roots, sits the old woman with long hair —
// two big calm eyes — rocking a cloth-wrapped bundle in her lap like a baby (31.2-45.5 s)
// F5 Harjo stands and walks toward the banyan; the yellow square-lamp light falls on
// her face — a face he knows from an old photo on his mother's wall (45.5-58.4 s)
// F6 the twist: inside the cloth is not a baby — it is a cloth doll, and the doll's
// face is Bagas's face. The old woman is Bagas's grandmother — his mother, who died
// before she could hold her first grandchild (58.4-70.9 s)
// F7 morning (golden light): Harjo opens his motor's seat — golden morning light falls
// on the open seat; there lies the cloth doll with Bagas's face (70.9-82.0 s)
// F8 night again: Harjo on duty again; the banyan is still, nothing rocks alone under
// it any more — but the doll is still in his motor seat, facing the banyan (82.0-94.5 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (alun-alun wide) adalah satu-satunya
 *  wide; semua shot lainnya adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 114, light: "night", place: "alun-wide", blink: "wide" },
  { id: 2, a: 114, b: 452, light: "night", place: "bangku-harjo", blink: "close" },
  { id: 3, a: 452, b: 937, light: "night", place: "beringin-suara", blink: "close" },
  { id: 4, a: 937, b: 1366, light: "night", place: "wewe-ayun", blink: "close" },
  { id: 5, a: 1366, b: 1751, light: "night", place: "mendekat-wajah", blink: "close" },
  { id: 6, a: 1751, b: 2127, light: "night", place: "boneka-twist", blink: "close" },
  { id: 7, a: 2127, b: 2459, light: "golden", place: "pagi-jok", blink: "close" },
  { id: 8, a: 2459, b: 2834, light: "night", place: "jaga-lagi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) — F8 returns to night */
export const lightAt = (f: number): Light => ((f >= 2127 && f < 2459) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  9:16 is NARROW: two characters fit only by DEPTH-STACKING near the look axis, never
//  side-by-side at close range. Layout: banyan trunk (0.8, -9.5), Wewe at its roots
//  (0.8, -7.4); small post (-4.0, -5.0) + wooden bench (-2.8, -4.3), Harjo sits at
//  (-2.8, 0, -4.0); motor row along z -2.2 (x -0.4..2.4, facing -x); Harjo's motor
//  (1.8, -3.0) facing the banyan (-z), open seat with the doll inside. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [1.5, 2.8, 13.5], [0, 1.2, -7], 50, 0, 0))], // wide: whole square — bench left, banyan centre-back, motors right
  2: [key(106, K(106, [-2.8, 1.5, -0.6], [-2.8, 1.0, -4.0], 46, 0, 0))], // Harjo sitting on the bench, post behind him
  3: [key(444, K(444, [-2.2, 1.6, -0.8], [-0.8, 1.4, -8], 46, 0, 0))], // Harjo by his bench, listening toward the banyan (motor row out of frame right)
  4: [key(929, K(929, [0.8, 1.4, -3.6], [0.8, 1.0, -7.4], 46, 0, 0))], // Wewe reveal solo, ~50% frame, bundle rocking
  5: [key(1358, K(1358, [0.8, 1.35, -4.9], [0.8, 0.95, -7.4], 46, 0, 0))], // wewe face close-up ONLY (Harjo off-frame, leaning in) — the push-in IS the approach
  6: [key(1743, K(1743, [0.8, 1.3, -5.0], [0.8, 0.9, -7.4], 46, 0, 0))], // close-up lap + bundle — doll face shows from f1820 (marginally tighter than F5)
  7: [key(2119, K(2119, [1.6, 1.6, -7.0], [2.5, 0.85, -3.4], 46, 0, 0))], // golden morning, shot FROM the banyan side (the wewe's empty spot) toward Harjo's motor — the row is background, not foreground; cam x 1.6 so Harjo (x 2.0) lands LEFT of centre (looking +z flips left/right)
  8: [key(2451, K(2451, [4.0, 1.6, -1.0], [1.5, 0.9, -6.5], 46, 0, 0))], // night: from the right side — motor + doll fg, banyan looming behind; row out of frame left
};
/** impact kicks: the banyan reveal ("Di bawah beringin", f952), the twist
 *  ("boneka kain", f1823), the morning doll ("tergeletak boneka", f2386) */
export const KICKS: [number, number][] = [[960, 0.5], [1830, 0.5], [2390, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2459) return { cInf: 8 }; // F8 motor + banyan medium
  if (f >= 2127) return { cInf: 12 }; // F7 morning close-up
  if (f >= 1751) return { cInf: 12 }; // F6 bundle twist close-up
  if (f >= 1366) return { cInf: 12 }; // F5 face close-up
  if (f >= 937) return { cInf: 12 }; // F4 Wewe reveal
  if (f >= 452) return { cInf: 8 }; // F3 listening medium
  if (f >= 114) return { cInf: 12 }; // F2 bench close-up
  return { cInf: 0 }; // F1 wide
};
