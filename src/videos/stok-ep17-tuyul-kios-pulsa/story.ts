// "Tuyul Kios Pulsa" — Stok 50 Ep 17, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep17-tuyul-kios-pulsa/): 229 kata, VO 99.92 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (mesin EDC STATIS DI ATAS meja, lock C2 —
// tuyul hanya menekan tombol; rig tuyul dipakai ulang dari Ep 1/9), NO beams,
// NO mist cards. Night mood comes from LIGHT (moon key + warm lamp/windows),
// never fog cards. Outro F12 BUKAN tableau statis: glow layar EDC berdenyut
// (pelajaran Ep 16 — hold beku >=30f di outro memicu FAIL qc-final).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3040; // 101.33 s @ 30 fps — VO 99.92 s + ekor 1.41 s; kata terakhir VO berakhir 99.92 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..12 ----
// F1 hook: kios pulsa wide pinggir jalan, bulan (0-3.6 s)
// F2 Andi menjaga kios 24 jam, saldo berkurang (3.6-13.7 s)
// F3 Andi begadang, lampu hangat, jalan sepi, Tek... Tek... Tek... (13.7-23.8 s)
// F4 tuyul di atas meja di samping mesin EDC, menekan tombol (23.8-38.9 s)
// F5 Andi menahan napas, anak itu hanya menekan angka (38.9-51.2 s)
// F6 Andi mendekat, membaca layar mesin (51.2-61.5 s)
// F7 nomor telepon ayahnya yang sudah meninggal (61.5-65.1 s)
// F8 layar berkedip, pesan "PULSAMU SUDAH SAMPAI, NAK." (65.1-72.1 s)
// F9 tangan Andi gemetar, ayah selalu kirim pulsa (72.1-80.4 s)
// F10 tuyul tersenyum, melambai, melompat, berlari ke ujung jalan gelap (80.4-90.0 s)
// F11 pagi golden: saldo kembali penuh, ditambah sepuluh ribu (90.0-95.8 s)
// F12 malam ini: mesin EDC menyala sendiri — glow berdenyut, bukan tableau statis (95.8-101.3 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (kios wide) satu-satunya
 *  wide; semua shot kios/meja/EDC adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 107, light: "night", place: "kios-wide", blink: "wide" },
  { id: 2, a: 107, b: 411, light: "night", place: "andi-jaga", blink: "close" },
  { id: 3, a: 411, b: 714, light: "night", place: "andi-begadang", blink: "close" },
  { id: 4, a: 714, b: 1166, light: "night", place: "tuyul-meja", blink: "close" },
  { id: 5, a: 1166, b: 1535, light: "night", place: "andi-menahan-napas", blink: "close" },
  { id: 6, a: 1535, b: 1846, light: "night", place: "andi-membaca-layar", blink: "close" },
  { id: 7, a: 1846, b: 1953, light: "night", place: "nomor-ayah", blink: "close" },
  { id: 8, a: 1953, b: 2163, light: "night", place: "layar-edc", blink: "close" },
  { id: 9, a: 2163, b: 2412, light: "night", place: "tangan-gemetar", blink: "close" },
  { id: 10, a: 2412, b: 2699, light: "night", place: "tuyul-berlari", blink: "close" },
  { id: 11, a: 2699, b: 2875, light: "golden", place: "pagi-saldo-penuh", blink: "close" },
  { id: 12, a: 2875, b: 3040, light: "night", place: "edc-menyala-sendiri", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F11) */
export const lightAt = (f: number): Light => ((f >= 2699 && f < 2875) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 11 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout: kios (0, -7.0), counter/meja (0, -6.0, top y 1.05), bench (0, -4.3),
//  EDC on counter (0.55, 1.05, -5.9), tuyul sits ON the counter (-0.35, -5.2), road along x 0.5. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [4.5, 2.2, 9.5], [-1.5, 2.6, -6], 46, 0, 0))], // wide hook: kios + road + moon (look left+up so the moon sits inside the frame, not clipped at the corner)
  2: [key(99, K(99, [0.9, 1.8, -2.4], [-0.4, 1.35, -6.6], 48, 0, 0))], // Andi behind the counter (v2: v1 too tight — sign cut at right edge, Andi's head filled the frame)
  3: [key(403, K(403, [0.8, 1.6, -1.4], [-0.2, 1.0, -4.2], 44, 0, 0))], // Andi sitting on the bench, waiting
  4: [key(706, K(706, [0.6, 1.9, 0.4], [-0.1, 1.2, -5.2], 50, 0, 0))], // two-shot: Andi on bench + tuyul on counter (v2: v1 put Andi half out of the left edge — camera pulled back + right, look centred between them)
  5: [key(1158, K(1158, [0.9, 1.9, -3.6], [-0.35, 1.35, -5.2], 44, 0, 0))], // TUYUL close-up from the right side: pressing the buttons (v2: v1 put Andi 2 m from the lens, his face filled the frame and the tuyul was a speck behind him — Andi is ~35 deg off-axis now, out of frame)
  6: [key(1527, K(1527, [0.5, 1.8, -1.6], [0.1, 1.2, -5.2], 48, 0, 0))], // Andi at the counter, reading the screen (v2: v1 put Andi 2.4 m from the lens, 85% of frame — pulled back)
  7: [key(1838, K(1838, [0, 1.65, -2.0], [0, 1.35, -4.8], 48, 0, 0))], // Andi close-up: the number he knows by heart (v2: v1 2.2 m away = 95% of frame, head cut)
  8: [key(1945, K(1945, [0.55, 1.42, -4.6], [0.55, 1.18, -5.9], 44, 0, 0))], // EDC screen close-up: the message (v2: v1 too high/far — counter filled 2/3 of frame, screen small; camera closer + lower)
  9: [key(2155, K(2155, [0, 1.65, -2.0], [0, 1.35, -4.8], 48, 0, 0))], // Andi close-up, hands trembling (v2: same pull-back as F7)
  10: [key(2404, K(2404, [0.5, 1.9, -0.8], [0.4, 1.0, -5.5], 48, 0, 0))], // tuyul waves, jumps down, runs up the dark road
  11: [key(2691, K(2691, [0.5, 1.7, -3.0], [0.2, 1.25, -6.0], 48, 0, 0))], // morning: Andi behind the counter, relief (v2: v1 cut the EDC half out of the right edge — look shifted right + pulled back)
  12: [key(2867, K(2867, [0.55, 1.45, -4.4], [0.55, 1.18, -5.9], 46, 0, 0))], // EDC alone on the counter, glowing (v2: look y raised to the raised screen)
};
/** impact kicks: "Tek... Tek... Tek..." (f ~663), "Mesin EDC itu menyala sendiri." (f ~2954) */
export const KICKS: [number, number][] = [[663, 0.4], [2954, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2875) return { cInf: 12 }; // F12 EDC close-up
  if (f >= 2699) return { cInf: 12 }; // F11 morning close-up
  if (f >= 2412) return { cInf: 8 }; // F10 run medium
  if (f >= 2163) return { cInf: 12 }; // F9 Andi close-up
  if (f >= 1953) return { cInf: 12 }; // F8 EDC screen close-up
  if (f >= 1846) return { cInf: 12 }; // F7 Andi close-up
  if (f >= 1535) return { cInf: 12 }; // F6 counter close-up
  if (f >= 1166) return { cInf: 12 }; // F5 two-shot
  if (f >= 714) return { cInf: 12 }; // F4 two-shot
  if (f >= 411) return { cInf: 12 }; // F3 bench medium
  if (f >= 107) return { cInf: 12 }; // F2 kiosk close-up
  return { cInf: 0 }; // F1 wide
};
