// "Leak Sawah" — Stok 50 Ep 8, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep08-leak-sawah/): 224 kata, VO 102.30 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (hama + padi + gubuk statis, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards. Leak rig = perempuan tua berambut api datar +
// glow (C15: dua mata besar menyala + tepat 2 lengan tebal, hideArms) — api digambar
// sebagai orb + glow + bentuk datar, BUKAN partikel. Deviasi sadar dari premis:
// "membakar hama yang tak terlihat" divisualkan sebagai hama kecil gelap yang
// bersembunyi di antara batang padi (bentuk gelap kecil, merayap pelan).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3110; // 103.67 s @ 30 fps — VO 102.30 s + tail 1.37 s; kata terakhir VO berakhir 102.30 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: sawah wide at night, the fire orb flies alone above the paddy (0-3.5 s)
// F2 Made the farmer keeps watch from his hut; the little fire flies above the paddy (3.5-18.8 s)
// F3 that night Made stays awake, sits in front of the hut and waits; the fire lands on the bund (18.8-32.0 s)
// F4 the fire changes: an old woman with fire hair, big glowing eyes, two arms raised, a long tongue (32.0-47.7 s)
// F5 Made does not run; she points at the paddy — small dark pests hide between the stalks (47.7-64.3 s)
// F6 she raises both arms; warm light sweeps the paddy, the pests vanish, the rice stands green again (64.3-77.4 s)
// F7 morning (golden light): half the field is burnt black, the other half yields double (77.4-89.8 s)
// F8 night again: Made smiles — tonight the fire returns, but to the neighbour's field (89.8-103.7 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (sawah wide) + F7 (Made
 *  berjalan di pematang) adalah satu-satunya wide; semua shot gubuk/karakter adalah keluarga close-up
 *  per lock A2 (karakter duduk 40-55% tinggi frame). */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 104, light: "night", place: "sawah-wide", blink: "wide" },
  { id: 2, a: 104, b: 564, light: "night", place: "gubuk-made", blink: "close" },
  { id: 3, a: 564, b: 960, light: "night", place: "gubuk-tunggu", blink: "close" },
  { id: 4, a: 960, b: 1430, light: "night", place: "leak-muncul", blink: "close" },
  { id: 5, a: 1430, b: 1930, light: "night", place: "leak-tunjuk", blink: "close" },
  { id: 6, a: 1930, b: 2322, light: "night", place: "leak-cahaya", blink: "close" },
  { id: 7, a: 2322, b: 2695, light: "golden", place: "sawah-pagi", blink: "wide" },
  { id: 8, a: 2695, b: 3110, light: "night", place: "sawah-tetangga", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) */
export const lightAt = (f: number): Light => ((f >= 2322 && f < 2695) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot and
//  the F7 morning walk. Gubuk centre (0, 0, -6), bench at z = -4.3 (seat y 0.30), Made sit
//  x = -0.55, leak stands in front of the bench (z -2.6 in F4/F6, z -3.0 in F5). Paddy field
//  in the foreground (z -1..+7); the fire orb flies above it (F1-F3) and over the neighbour's
//  field in the distance (F8). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 2.6, 13], [0.5, 1.8, -6], 50, 0, 0))], // v2 (QC f50): v1 cut the moon at the top-left edge — wider fov + look up
  2: [key(96, K(96, [2.2, 1.6, -1.2], [0, 1.2, -4.0], 42, 0, 0))],
  3: [key(556, K(556, [2.2, 1.6, -0.6], [-0.2, 1.1, -3.8], 42, 0, 0))], // v2 (QC f700/f900): v1 left Made ~30% of frame — pulled in + fov 42
  4: [key(952, K(952, [2.8, 1.9, 0.4], [0.3, 1.2, -3.5], 46, 0, 0))], // v2 (QC f1050): v1 hid Made behind the leak — camera left + wider, leak moved right (world.ts)
  5: [key(1422, K(1422, [3.8, 2.1, 1.2], [0.4, 1.1, -3.6], 48, 0, 0))],
  6: [key(1922, K(1922, [2.8, 2.0, 0.4], [0.2, 1.2, -3.5], 48, 0, 0))], // v2 (QC f2050): v1 hid Made behind the leak — same fix as F4
  7: [key(2314, K(2314, [0.5, 2.0, 7.5], [0.4, 1.0, -4.0], 44, 0, 0))],
  8: [key(2687, K(2687, [2.2, 1.7, -1.2], [-0.2, 1.15, -3.8], 44, 0, 0))], // v2 (QC f2800): v1 framed Made's cap at the top edge — pulled back + fov 44
};
/** impact kicks: the fire lands on the bund ("Mendarat", f ~874), the fire changes ("berubah", f ~978), the long tongue ("menjulur", f ~1369) */
export const KICKS: [number, number][] = [[874, 0.3], [978, 0.5], [1369, 0.35]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2695) return { cInf: 12 }; // F8 closing close-up (Made smiles + distant orb)
  if (f >= 2322) return { cInf: 4 }; // F7 morning walk (wide)
  if (f >= 1930) return { cInf: 12 }; // F6 warm light close-up
  if (f >= 1430) return { cInf: 12 }; // F5 pointing two-shot
  if (f >= 960) return { cInf: 12 }; // F4 leak reveal close-up
  if (f >= 564) return { cInf: 12 }; // F3 waiting two-shot
  if (f >= 104) return { cInf: 12 }; // F2 hut medium
  return { cInf: 0 }; // F1 wide
};
