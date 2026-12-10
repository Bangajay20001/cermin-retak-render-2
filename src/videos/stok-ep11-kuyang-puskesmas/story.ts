// "Kuyang Puskesmas" — Stok 50 Ep 11, kartun 2D Remotion, gaya ricksclips.
// Sari bidan jaga malam di puskesmas desa; kuyang (kepala melayang bermata besar +
// organ gantung + tepat 2 lengan kecil) menempel di jendela dan membisik nama bayi
// yang lahir sore tadi — ternyata ia ibu Sari sendiri. Satu lokasi utama (puskesmas:
// teras + jendela besar + meja jaga), 1 manusia + 1 hantu, satu malam + satu pagi.
// Flights follow the paragraph boundaries in voice/words.json (229 kata, VO 103,78 dtk).
// Anti-defect by design: NO held props (buku jaga + bunga kamboja + catatan DUDUK DI
// ATAS meja, never in a hand), NO beams/flashlights, NO mist cards. Night mood comes
// from LIGHT (moon key + warm window/porch lamp), never fog cards.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3155; // 105,2 s @ 30 fps — VO 103,78 dtk + ekor 1,39 dtk; kata terakhir VO berakhir 103,779 dtk
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..12 ----
// F1 hook: puskesmas wide at night, a head stuck to the big window (0-4.5 s)
// F2 Sari intro: the midwife on night duty at her desk (4.5-15.0 s)
// F3 the birth that afternoon: a healthy baby girl, name written in the logbook (15.0-26.0 s)
// F4 midnight: the porch lamp flickers once, something sticks to the glass (26.0-34.4 s)
// F5 the kuyang at the window: floating head, big eyes, two small arms pointing at the delivery room (34.4-50.5 s)
// F6 the whisper: it calls the newborn's name (50.5-56.3 s)
// F7 Sari opens the door: the head does not enter, only hovers at the threshold — its eyes turn sad (56.3-68.9 s)
// F8 the face up close: nose, chin — like the old photo of her mother (68.9-78.8 s)
// F9 the truth: her mother died giving birth to Sari (78.8-81.3 s)
// F10 the head drifts back and vanishes into the dark (81.3-84.8 s)
// F11 morning (golden light): a frangipani flower + a note on the desk (84.8-95.5 s)
// F12 closing (golden): the baby sleeps soundly — and a small handprint on the window, from inside (95.5-105.2 s)
/** blink profile per flight (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — kedip 7 frame tiap ~1,2 dtk; "wide" = establishing —
 *  kedip 4 frame tiap ~1,7 dtk. F1 (puskesmas wide) satu-satunya wide; semua shot lain
 *  close-up/medium per lock A2. Hantu ikut kedip dengan sinyal lid yang sama. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 134, light: "night", place: "puskesmas-wide", blink: "wide" },
  { id: 2, a: 134, b: 450, light: "night", place: "desk-sari", blink: "close" },
  { id: 3, a: 450, b: 780, light: "night", place: "desk-book", blink: "close" },
  { id: 4, a: 780, b: 1033, light: "night", place: "desk-turn", blink: "close" },
  { id: 5, a: 1033, b: 1516, light: "night", place: "window-two", blink: "close" },
  { id: 6, a: 1516, b: 1689, light: "night", place: "window-whisper", blink: "close" },
  { id: 7, a: 1689, b: 2067, light: "night", place: "door-threshold", blink: "close" },
  { id: 8, a: 2067, b: 2363, light: "night", place: "face-close", blink: "close" },
  { id: 9, a: 2363, b: 2439, light: "night", place: "realisation", blink: "close" },
  { id: 10, a: 2439, b: 2545, light: "night", place: "retreat", blink: "close" },
  { id: 11, a: 2545, b: 2863, light: "golden", place: "morning-desk", blink: "close" },
  { id: 12, a: 2863, b: 3155, light: "golden", place: "morning-window", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flights (F11, F12) */
export const lightAt = (f: number): Light => (f >= 2545 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 11 || id === 12 ? "golden" : "night");

// ---- camera keys: one static keyframe per flight (A1: kamera DIAM, rate 0) ----
// Puskesmas front wall at z = -8, big window centre (0.3, 1.7), bench at z = -5.9
// (Sari sits x = -1.4), desk at x = -2.8, delivery-room door at x = 2.6..3.6,
// kuyang floats in front of the window (x = 0.3, z = -6.9..-6.2).
/** STATIC ricksclips cameras: every flight is ONE static K keyframe with rate 0 —
 *  the camera NEVER moves inside a flight. Framing is close-up / medium close-up
 *  by default (seated character ~40-55% of frame height); the wide is used ONLY for
 *  the F1 establishing shot. Two-shots keep Sari (x -0.7) and the kuyang (x 0.3)
 *  ~1 m apart so both fit the narrow 9:16 frame (Ep 9 lesson). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 5, 20], [-3, 5.5, -8], 46, 0, 0))],
  2: [key(134, K(134, [0.4, 1.7, -1.2], [-1.3, 1.0, -4.0], 44, 0, 0))],
  3: [key(450, K(450, [0.0, 1.6, -1.6], [-1.5, 0.9, -4.2], 44, 0, 0))],
  4: [key(780, K(780, [-0.3, 1.7, -1.4], [-1.3, 1.0, -4.4], 44, 0, 0))],
  5: [key(1033, K(1033, [0.0, 1.7, -1.8], [0.0, 1.3, -6.0], 44, 0, 0))],
  6: [key(1516, K(1516, [0.2, 1.7, -2.0], [0.1, 1.3, -6.2], 44, 0, 0))],
  7: [key(1689, K(1689, [-0.1, 1.7, -1.4], [-0.1, 1.3, -5.6], 44, 0, 0))],
  8: [key(2067, K(2067, [0.4, 1.75, -3.6], [0.3, 2.3, -6.4], 44, 0, 0))],
  9: [key(2363, K(2363, [0.0, 1.6, -1.6], [-1.2, 1.0, -4.0], 44, 0, 0))],
  10: [key(2439, K(2439, [0.0, 1.7, -1.2], [-0.1, 1.3, -6.0], 44, 0, 0))],
  11: [key(2545, K(2545, [-0.8, 1.8, -1.4], [-2.0, 0.9, -5.0], 44, 0, 0))],
  12: [key(2863, K(2863, [0.8, 1.8, -1.6], [0.9, 1.2, -6.6], 44, 0, 0))],
};
/** impact kicks: hook "Itu kepala." (f ~100), lamp flickers once (f ~850), "matanya berubah" (f ~1900) */
export const KICKS: [number, number][] = [[100, 0.4], [850, 0.5], [1900, 0.3]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2863) return { cInf: 12 }; // F12 morning closing
  if (f >= 2545) return { cInf: 12 }; // F11 morning desk close-up
  if (f >= 2439) return { cInf: 8 }; // F10 retreat
  if (f >= 2363) return { cInf: 12 }; // F9 realisation close-up
  if (f >= 2067) return { cInf: 12 }; // F8 face close-up
  if (f >= 1689) return { cInf: 12 }; // F7 threshold
  if (f >= 1516) return { cInf: 12 }; // F6 whisper
  if (f >= 1033) return { cInf: 12 }; // F5 window two-shot
  if (f >= 780) return { cInf: 8 }; // F4 turn to window
  if (f >= 450) return { cInf: 12 }; // F3 book close-up
  if (f >= 134) return { cInf: 8 }; // F2 Sari medium
  return { cInf: 0 }; // F1 wide
};
