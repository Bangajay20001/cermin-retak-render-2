// "Tuyul ATM" — Stok 50 Ep 35, kartun 2D Remotion, gaya ricksclips.
// Naskah+VO SIAP (~/shorts/stok-ep35-tuyul-atm/): 221 kata, VO 94,76 dtk.
// Hook: "ATM itu mengeluarkan uang sendiri. Tiap malam, satu lembar."
// Anti-cacat: TANPA kabut (C1), TANPA beam, TANPA prop dipegang (C2 tanpa
// pengecualian — kartu+uang STATIS, tidak digenggam). Tulisan layar
// "TERIMA KASIH SUDAH MENJAGA" statis terbaca F12. Lampu bilik berkedip
// SEKALI saat tuyul hilang (F9). Outro gerak ambient halus anti-frozen.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 2884; // 96,13 dtk @30fps — VO 94,76 + ekor 1,37; kata terakhir f2843
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
// F1 hook+intro bilik ATM lampu putih terang pinggir jalan, Agus ronda (0-327)
// F2 malam pertama mesin berbunyi, 50rb keluar slot, tanpa orang/kartu (327-597)
// F3 menunggu sampai pagi + malam kedua keluar lagi (597-899)
// F4 tiap malam satu lembar tanpa orang/kartu/langkah, close slot (899-1189)
// F5 malam ketiga Agus seberang jalan, bilik terang, jalan kosong (1189-1358)
// F6 mesin berbunyi, tuyul jongkok membelakangi Agus menatap layar (1358-1599)
// F7 Agus menyeberang, tuyul menoleh mata besar (1599-1840)
// F8 kartu usang di lantai + uang di slot (1840-1991)
// F9 Agus mundur, lampu berkedip sekali, tuyul hilang, kartu tetap (1991-2203)
// F10 pagi nama kartu terbaca, anak meninggal tahun lalu (2203-2449)
// F11 tabungan keluar tiap malam + saldo Agus bertambah (2449-2720)
// F12 pagi bilik sama, layar TERIMA KASIH SUDAH MENJAGA + ambient (2720-2884)
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 327, light: "night", place: "bilik-wide", blink: "wide" },
  { id: 2, a: 327, b: 597, light: "night", place: "uang-keluar", blink: "close" },
  { id: 3, a: 597, b: 899, light: "night", place: "menunggu-bangku", blink: "close" },
  { id: 4, a: 899, b: 1189, light: "night", place: "slot-close", blink: "close" },
  { id: 5, a: 1189, b: 1358, light: "night", place: "seberang-jalan", blink: "close" },
  { id: 6, a: 1358, b: 1599, light: "night", place: "tuyul-jongkok", blink: "close" },
  { id: 7, a: 1599, b: 1840, light: "night", place: "tuyul-menoleh", blink: "close" },
  { id: 8, a: 1840, b: 1991, light: "night", place: "kartu-lantai", blink: "close" },
  { id: 9, a: 1991, b: 2203, light: "night", place: "lampu-berkedip-hilang", blink: "close" },
  { id: 10, a: 2203, b: 2449, light: "golden", place: "pagi-kartu", blink: "close" },
  { id: 11, a: 2449, b: 2720, light: "golden", place: "pagi-saldo", blink: "close" },
  { id: 12, a: 2720, b: 2884, light: "golden", place: "layar-terima-kasih", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 2203 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 10 ? "golden" : "night");
// Kamera DIAM per shot (A1), close-up 40-70% (A2). Layout: bilik (0,-7),
// mesin ATM (0.35,-6.55) muka z-6.2, bangku (-1.5,-5.0), jalan aspal
// foreground, tuyul jongkok (0.1,-5.55).
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [3.2, 2.0, 1.5], [-0.6, 1.5, -6.5], 46, 0, 0))],
  2: [key(319, K(319, [1.5, 1.55, -3.4], [0.1, 1.05, -6.3], 46, 0, 0))],
  3: [key(589, K(589, [1.1, 1.6, -0.4], [-1.15, 0.85, -5.0], 46, 0, 0))],
  4: [key(891, K(891, [1.25, 1.45, -4.0], [0.3, 1.0, -6.3], 44, 0, 0))],
  5: [key(1181, K(1181, [-3.2, 1.8, 0.9], [0.2, 1.2, -6.2], 48, 0, 0))],
  6: [key(1350, K(1350, [-1.3, 1.5, -2.0], [-0.35, 0.85, -5.9], 46, 0, 0))],
  7: [key(1591, K(1591, [1.6, 1.4, -2.5], [-0.25, 0.8, -5.7], 44, 0, 0))],
  8: [key(1832, K(1832, [1.7, 1.45, -3.0], [-0.1, 0.7, -5.9], 46, 0, 0))],
  9: [key(1983, K(1983, [-2.3, 1.65, -1.9], [0.15, 0.9, -5.9], 46, 0, 0))],
  10: [key(2195, K(2195, [1.9, 1.6, -2.7], [-0.35, 0.85, -5.8], 46, 0, 0))],
  11: [key(2441, K(2441, [-2.2, 1.7, -2.4], [0.1, 1.05, -6.1], 46, 0, 0))],
  12: [key(2712, K(2712, [1.05, 1.5, -4.15], [0.32, 1.22, -6.25], 42, 0, 0))],
};
export const KICKS: [number, number][] = [[400, 0.35], [1370, 0.35]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f < 327) return { cInf: 0 };
  if (f < 1189) return { cInf: 8 };
  if (f < 1599) return { cInf: 4 };
  return { cInf: 12 };
};
