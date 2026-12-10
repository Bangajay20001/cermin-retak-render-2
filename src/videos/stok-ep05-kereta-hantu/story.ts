// "Kereta Hantu" — Stok 50 Ep 5, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep05-kereta-hantu/): 221 kata, VO 91.69 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (jam saku digambar DI KARTU 2D kondektur di F5
// + tergeletak DI ATAS meja gardu di F7-F8, never in a hand), NO beams/flashlights,
// NO mist cards. Night mood comes from LIGHT (moon key + warm lamp/windows), never fog cards.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2790; // 93.0 s @ 30 fps — VO 91.69 s + tail 1.31 s; kata terakhir VO berakhir 91.69 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: level crossing wide, the barrier DOWN under the moon (0-3.6 s)
// F2 Sardi sits in the little crossing-keeper hut, waiting for a train (3.6-21.5 s)
// F3 the barrier lowers itself at midnight; Sardi stands, staring at the empty rails (21.5-27.4 s)
// F4 the old-uniform conductor stands across the rails, waving politely (27.4-44.2 s)
// F5 conductor close-up, seated at the track edge: big empty eyes, smile, the pocket watch (44.2-59.9 s)
// F6 Sardi + the hut wall clock — the hands stopped at the same hour; he remembers (59.9-75.3 s)
// F7 morning (golden light): the barrier is up again, nobody remembers who guarded last night (75.3-83.0 s)
// F8 closing: the wall clock is still stopped — and an old pocket watch lies on the hut table (83.0-93.0 s)
/** blink profile per flight (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — 7-frame blink every ~1.2 s; "wide" = establishing shot —
 *  4-frame blink every ~1.7 s. F1 (wide) + F7 (morning wide) are the only wides. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 108, light: "night", place: "crossing", blink: "wide" },
  { id: 2, a: 108, b: 645, light: "night", place: "gardu-sardi", blink: "close" },
  { id: 3, a: 645, b: 823, light: "night", place: "barrier-down", blink: "close" },
  { id: 4, a: 823, b: 1326, light: "night", place: "conductor-wave", blink: "close" },
  { id: 5, a: 1326, b: 1798, light: "night", place: "pocket-watch", blink: "close" },
  { id: 6, a: 1798, b: 2260, light: "night", place: "wall-clock", blink: "close" },
  { id: 7, a: 2260, b: 2490, light: "golden", place: "crossing-morning", blink: "wide" },
  { id: 8, a: 2490, b: 2790, light: "golden", place: "gardu-table", blink: "close" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flights (F7-F8) */
export const lightAt = (f: number): Light => ((f >= 2260) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 || id === 8 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height); the wide is used ONLY for the F1 establishing shot. F8 is a close-up of the
//  pocket watch on the hut table, so the closing cliffhanger reads. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [14, 4.5, 22], [0, 5, -6], 38, 0, 0))],
  2: [key(100, K(100, [2.6, 2.3, 0.8], [0, 1.15, -4.0], 44, 0, 0))], // reframe (QC stills f300): v1 camera y 1.9 put Sardi's seated legs INTO the caption band (thighs hidden, shins read as sticks); v2 raises the camera so the whole seated figure + legs sit above the band (cf. Ep 1 F6 v4)
  3: [key(637, K(637, [5.0, 2.2, 2.0], [-0.2, 1.0, -1.0], 42, 0, 0))], // reframe (QC stills f700): v1 camera [3.9,2.0,1.0]/look [1.2,1.0,-2.0] put Sardi ~2.9 m away — ~90% frame, head cut off — AND the barrier arm out of frame left (same failure as Ep 2 F2 v1). v2 pulls back to ~5 m and aims between Sardi and the barrier post so the striped arm crosses the frame behind him
  4: [key(815, K(815, [1.8, 1.7, 6.0], [0.3, 1.1, 0.5], 44, 0, 0))],
  5: [key(1318, K(1318, [2.0, 2.4, 5.6], [0.5, 1.05, 2.3], 44, 0, 0))], // reframe (QC stills f1450): v1 camera [2.0,1.7,5.0]/look [0.5,1.1,2.3] too low — the kerb front face loomed as a grey wall and the seated conductor read as STANDING behind it (coat hem + lap arms + watch present, but no seated cue). v2 raises the camera + pulls back so the kerb top reads as a seat and the conductor reads as sitting ON it. v2b (f1450/f1500/f1650): the caption band covers the pocket watch at the right hand in all three samples — look y 0.9→1.05 drops the figure ~2° so the hands + watch sit below the caption band
  6: [key(1790, K(1790, [1.2, 1.9, -0.6], [0.4, 1.2, -5.8], 44, 0, 0))], // reframe (QC stills f1900): v1 camera [1.2,1.7,-1.6]/look [0.2,1.2,-4.6] aimed 0.7 m LEFT of Sardi (0.9,-4.6) — Sardi ~23° off-axis, half out of frame right; the clock alone was centred. v2 pulls back to ~4.2 m and aims between Sardi and the clock so both read
  7: [key(2252, K(2252, [14, 4.5, 22], [0, 5, -6], 38, 0, 0))],
  8: [key(2482, K(2482, [2.4, 2.2, -0.5], [0.0, 1.0, -5.6], 44, 0, 0))], // reframe (QC stills f2600): v1 camera [1.6,1.6,-2.0]/look [-0.6,1.0,-4.6] missed the whole closing still-life — the table+watch (29° off-axis) and the wall clock (~21°) were out of frame; only an empty bench + a looming side wall read. v2 pulls back and aims between bench/table/clock so all three read. NOTE: F8 has NO Sardi by design (showSardi excludes id 8) — the closing is the empty gardu + watch on the table
};
/** impact kicks: the barrier slams down ("turun", f ~701), the memory hits ("tertabrak", f ~2194) */
export const KICKS: [number, number][] = [[701, 0.5], [2194, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2490) return { cInf: 12 }; // F8 watch close-up
  if (f >= 2260) return { cInf: 0 }; // F7 morning wide
  if (f >= 1798) return { cInf: 12 }; // F6 wall-clock close-up
  if (f >= 1326) return { cInf: 12 }; // F5 conductor close-up
  if (f >= 823) return { cInf: 12 }; // F4 conductor medium
  if (f >= 645) return { cInf: 12 }; // F3 barrier + Sardi
  if (f >= 108) return { cInf: 12 }; // F2 Sardi in the hut
  return { cInf: 0 }; // F1 wide
};
