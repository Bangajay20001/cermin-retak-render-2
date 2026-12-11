// "Jangan Kencing di Pohon Besar" — Stok 50 Ep 30, kartun 2D Remotion, gaya ricksclips.
// Script + VO siap (~/shorts/stok-ep30-jangan-kencing-di-pohon-besar/): 230 kata,
// VO 99.49 s, vdc_2561 speed 112. Flights follow the paragraph boundaries in
// voice/words.json (13 paragraf -> 12 flight; paragraf 9+10 digabung di F9).
// Anti-defect by design: NO held props at all (no exception this episode),
// NO beams/flashlights, NO mist cards (C1). The urination act is NEVER drawn —
// F3 only shows Pakde standing still under the tree at night. Penunggu rig =
// tall pale figure, two big dark eyes (C15) + exactly two long arms (C14,
// hideArms + veil, same pattern as pocong v2 / Ep 26 wewe). The penunggu does
// NOT blink: the narration says "menatapnya tanpa berkedip" and the cliffhanger
// is the watching pair of eyes — Pakde blinks per C16.
// ANTI-TEMPLATE (Ajayy 2026-12-11 09:54): tambak (petak air + pematang tanah +
// saung bambu + pohon besar di tepi petak) SUBUH/PAGI dominan — BEDA dari
// Ep 29 (tanjakan), Ep 28 (lobi rumah), Ep 26 (alun-alun malam). Malam hanya
// flashback + tiga malam surut; hook + pembuka + penutup subuh, klimaks pagi.
// Air tambak surut BERTAHAP dan konsisten antar-shot (level per flight di world.ts):
// penuh -0.18 (F1-F4) -> surut -0.45 (F5) -> lebih rendah -0.68 (F6-F7) ->
// terendah -0.85 (F8-F10) -> naik kembali (F11) -> hampir penuh -0.22 (F12).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3028; // 100.93 s @ 30 fps — VO 99.49 s + ekor 1.44 s
export const D0 = 0; // ground level (pematang top)
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: paragraph boundaries, back to back, ids 1..12 ----
// F1 hook (golden subuh): wide tambak — petak air berkilau, pematang ke vanishing
//    point, pohon besar kanan-belakang, Pakde berdiri kecil di bawahnya (0-4.1 s)
// F2 subuh: Pakde berjalan di pematang ke tambaknya, langit biru gelap + cahaya
//    keemasan di timur, air penuh berkilau tenang (4.1-13.3 s)
// F3 semalam (night flashback): Pakde berdiri diam di bawah pohon besar, tidak
//    mengucapkan apa-apa — adegan buang air TIDAK digambar (13.3-21.9 s)
// F4 night: ada yang mengikutinya pulang — langkah di tanah basah, jejak kaki di
//    pematang belakangnya; Pakde menoleh, jalan kosong (21.9-32.4 s)
// F5 subuh (golden): Pakde berhenti di tepi petak — air surut, padahal semalam
//    penuh sampai pematang (32.4-39.5 s)
// F6 malam berikutnya: air surut lagi, lebih rendah; ikan melompat gelisah di
//    air setinggi lutut (39.5-46.7 s)
// F7 night: Pakde sadar — ada yang mengambil airnya sedikit demi sedikit (46.7-53.3 s)
// F8 malam ketiga: Pakde duduk di tepi tambak menatap pohon; di bawah rantingnya
//    berdiri sosok tinggi pucat, dua mata besar tanpa berkedip (53.3-66.0 s)
// F9 night: sosok itu tidak bergerak, tidak marah, hanya menunggu; Pakde mengerti
//    — hanya satu kata yang semalam tidak diucapkan (66.0-78.1 s)
// F10 pagi (golden): Pakde kembali ke pohon, menunduk dalam-dalam, mengucapkan
//    permisi (78.1-85.7 s)
// F11 pagi: dari balik pohon sosok tinggi itu perlahan mengangguk; air tambak
//    mulai naik kembali (85.7-92.8 s)
// F12 subuh (golden): Pakde di pematang, air hampir penuh — tapi di bawah pohon
//    besar masih ada sepasang mata yang mengawasinya (92.8-100.9 s)
/** blink profile per flight (C16): F1 wide establishing; lainnya close. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 123, light: "golden", place: "tambak-wide", blink: "wide" },
  { id: 2, a: 123, b: 400, light: "golden", place: "pematang-subuh", blink: "close" },
  { id: 3, a: 400, b: 656, light: "night", place: "bawah-pohon", blink: "close" },
  { id: 4, a: 656, b: 971, light: "night", place: "diikuti-pulang", blink: "close" },
  { id: 5, a: 971, b: 1185, light: "golden", place: "air-surut", blink: "close" },
  { id: 6, a: 1185, b: 1402, light: "night", place: "ikan-gelisah", blink: "close" },
  { id: 7, a: 1402, b: 1599, light: "night", place: "pakde-sadar", blink: "close" },
  { id: 8, a: 1599, b: 1980, light: "night", place: "malam-ketiga", blink: "close" },
  { id: 9, a: 1980, b: 2343, light: "night", place: "penunggu-menunggu", blink: "close" },
  { id: 10, a: 2343, b: 2570, light: "golden", place: "permisi-pagi", blink: "close" },
  { id: 11, a: 2570, b: 2783, light: "golden", place: "anggukan-air-naik", blink: "close" },
  { id: 12, a: 2783, b: 3028, light: "golden", place: "mata-mengawasi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden = subuh/pagi (F1,F2,F5,F10,F11,F12), night = semalam/malam surut */
export const lightAt = (f: number): Light =>
  (f < 400 || (f >= 971 && f < 1185) || f >= 2343) ? "golden" : "night";
export const lightForFlight = (id: number): Light =>
  (id === 1 || id === 2 || id === 5 || id >= 10) ? "golden" : "night";

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2), one K rate-0 per flight.
//  Layout: pematang tanah along x=0 (top y=0, width 1.8) running z +6..-16 to the
//  vanishing point; water plots both sides (mud floor y=-0.95, water level per
//  flight); pohon besar (2.6,-9.5); saung bambu (-3.4,-7.5); bangku bambu tepi
//  petak (-0.9,-4.9). 9:16 is NARROW: two characters depth-stack near the look axis.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 2.6, 10.5], [0.4, 1.2, -8], 50, 0, 0))], // wide: tambak subuh, pematang vanishing point, pohon kanan, saung kiri
  2: [key(115, K(115, [1.7, 1.5, 0.6], [0, 1.0, -3.5], 46, 0, 0))], // Pakde berjalan di pematang, air berkilau kiri-kanan
  3: [key(392, K(392, [1.7, 1.5, -4.0], [2.0, 1.1, -8.0], 46, 0, 0))], // Pakde diam di bawah pohon besar (malam)
  4: [key(648, K(648, [-1.9, 1.5, -0.8], [0.1, 1.0, -4.6], 46, 0, 0))], // Pakde menoleh, jejak kaki di pematang belakangnya
  5: [key(963, K(963, [3.0, 1.6, -1.0], [0.9, 0.8, -4.3], 46, 0, 0))], // Pakde di tepi petak, air surut terlihat di kanan
  6: [key(1177, K(1177, [3.4, 1.25, -1.6], [1.1, 0.5, -5.2], 46, 0, 0))], // rendah di atas air: ikan melompat, Pakde di pematang
  7: [key(1394, K(1394, [0.35, 1.5, -2.1], [0, 1.1, -5.0], 46, 0, 0))], // Pakde close-up sadar, pohon besar di belakang kanan
  8: [key(1591, K(1591, [-0.5, 1.8, 0.2], [0.45, 1.1, -7.2], 46, 0, 0))], // Pakde duduk fg kiri, penunggu di bawah pohon bg kanan
  9: [key(1972, K(1972, [2.0, 1.6, -4.4], [2.1, 1.35, -8.2], 46, 0, 0))], // penunggu close-up diam menunggu
  10: [key(2335, K(2335, [0.4, 1.5, -4.4], [1.9, 1.1, -8.0], 46, 0, 0))], // pagi: Pakde menunduk di bawah ranting
  11: [key(2562, K(2562, [2.1, 1.5, -5.0], [2.8, 1.2, -8.6], 46, 0, 0))], // penunggu dari balik pohon mengangguk, air naik
  12: [key(2775, K(2775, [-0.6, 1.8, 0.6], [0.55, 1.1, -7.6], 46, 0, 0))], // subuh: Pakde fg, sepasang mata di bawah pohon bg
};
/** impact kicks: reveal penunggu ("berdiri sosok tinggi", f1818), anggukan (f2700) */
export const KICKS: [number, number][] = [[1825, 0.5], [2705, 0.35]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wide 0 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2783) return { cInf: 8 }; // F12 two-shot depth
  if (f >= 2343) return { cInf: 12 }; // F10/F11 close
  if (f >= 1980) return { cInf: 12 }; // F9 penunggu close-up
  if (f >= 1599) return { cInf: 8 }; // F8 duduk + penunggu medium
  if (f >= 1402) return { cInf: 12 }; // F7 Pakde close-up
  if (f >= 1185) return { cInf: 8 }; // F6 ikan medium
  if (f >= 400) return { cInf: 12 }; // F3/F4/F5 close
  if (f >= 123) return { cInf: 12 }; // F2 berjalan close
  return { cInf: 0 }; // F1 wide
};
