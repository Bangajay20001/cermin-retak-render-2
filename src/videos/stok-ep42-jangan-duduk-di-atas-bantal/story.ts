// "Jangan Duduk di Atas Bantal" — Stok 50 Ep 42, kartun 2D Remotion, ricksclips.
// Naskah + VO buffer (~/shorts/stok-ep42-jangan-duduk-di-atas-bantal/ FLAT):
// 228 kata, VO 93.34 s, voice md5 040e65bbbd73a89336a8584bce3f5972.
// Flight = batas kalimat VO. Hook: "Ia tidur di atas bantal. Malam ini,
// bantal itu terisi."
// Bantal = prop STATIS: di bangku paling belakang, lalu CUT ke meja guru,
// lalu CUT kembali ke bangku belakang — tidak pernah dipegang/dibawa tangan.
// Pulpen STATIS tergeletak di meja; lembar jawaban baru STATIS muncul pagi
// antar-shot. Tanpa prop dipegang sama sekali — tanpa pengecualian. Tanpa
// beam, C1 tanpa kabut. Anak duduk di atas bantal di meja, kedua kaki
// menggantung di depan meja, tepat 2 mata besar + tepat 2 lengan terlipat
// di pangkuan (C14/C15), kedip C16. Suara = narasi saja.
// ANTI-TEMPLATE: kelas SD malam hujan — papan tulis hijau + lampu kuning di
// atasnya menyala sendirian, jendela besar kanan hujan rintik, dinding krem
// + lis teal, deret meja-bangku kayu murid, meja guru + tumpukan lembar
// jawaban, bangku paling belakang foreground kanan, jam dinding. Beda dari
// Ep12 pocong sekolah (koridor + kelas gelap lampu mati) dan Ep19
// perpustakaan (rak buku). Malam hujan F1-F14, pagi golden F15-F16 set sama.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2841; // 94.70 s @ 30 fps — VO 93.34 s + ekor 1.36 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook anak di bantal meja + Bu Sari tertidur; F2 lembur periksa ulangan;
// F3 hujan jendela + lampu kuning papan; F4 meja lembar jawaban + pulpen statis;
// F5 bangku paling belakang, bantal statis di sana; F6 cut: bantal di meja,
// Bu Sari tertidur di atasnya (pamali); F7 terbangun punggung pegal menoleh;
// F8 anak duduk diam di bantal menghadapnya; F9 close kaki menggantung +
// lengan terlipat + mata besar; F10 anak menatap bantal lalu bangku belakang;
// F11 ingat: bantal bukan miliknya, anak pemiliknya; F12 punggung makin pegal;
// F13 cut: bantal kembali bangku belakang, anak duduk di sana;
// F14 meja guru kosong lagi; F15 pagi bantal di bangku belakang;
// F16 pagi lembar jawaban baru di meja, nama bukan murid mana pun.
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 130, light: "night", place: "hook-bantal-terisi", blink: "close" },
  { id: 2, a: 130, b: 298, light: "night", place: "lembur-ulangan", blink: "close" },
  { id: 3, a: 298, b: 449, light: "night", place: "hujan-lampu-kuning", blink: "wide" },
  { id: 4, a: 449, b: 655, light: "night", place: "meja-pulpen-statis", blink: "close" },
  { id: 5, a: 655, b: 817, light: "night", place: "bangku-belakang", blink: "close" },
  { id: 6, a: 817, b: 1030, light: "night", place: "tertidur-pamali", blink: "close" },
  { id: 7, a: 1030, b: 1258, light: "night", place: "terbangun-pegal", blink: "close" },
  { id: 8, a: 1258, b: 1371, light: "night", place: "anak-di-bantal", blink: "close" },
  { id: 9, a: 1371, b: 1584, light: "night", place: "kaki-menggantung", blink: "close" },
  { id: 10, a: 1584, b: 1772, light: "night", place: "tatap-bangku-belakang", blink: "close" },
  { id: 11, a: 1772, b: 2103, light: "night", place: "pemilik-bantal", blink: "close" },
  { id: 12, a: 2103, b: 2200, light: "night", place: "pegal-makin", blink: "close" },
  { id: 13, a: 2200, b: 2331, light: "night", place: "bantal-kembali", blink: "close" },
  { id: 14, a: 2331, b: 2453, light: "night", place: "meja-kosong-lagi", blink: "close" },
  { id: 15, a: 2453, b: 2668, light: "golden", place: "pagi-bangku-belakang", blink: "close" },
  { id: 16, a: 2668, b: 2841, light: "golden", place: "lembar-jawaban-baru", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 2453 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 15 ? "golden" : "night");

// Layout: dinding belakang z=-7.2, papan tulis x=-0.85 + lampu kuning di
// atasnya, jendela hujan x=2.05, meja guru x=0.15 z=-4.75 (bantal di atasnya
// x=0.55), deret meja murid kiri/kanan, bangku paling belakang foreground
// kanan x=1.85 z=-1.75. Kamera STATIS rate 0 (A1), close-up 40-70% (A2).
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.4, 1.45, -1.6], [0.25, 1.05, -4.4], 46, 0, 0))],
  2: [key(122, K(122, [-0.35, 1.5, -1.7], [-0.35, 1.0, -4.6], 46, 0, 0))],
  3: [key(290, K(290, [0.45, 1.62, -0.7], [0.4, 1.32, -6.2], 46, 0, 0))],
  4: [key(441, K(441, [-0.45, 1.35, -2.2], [-0.35, 0.85, -4.7], 46, 0, 0))],
  5: [key(647, K(647, [1.35, 1.45, 1.2], [1.55, 0.85, -2.1], 46, 0, 0))],
  6: [key(809, K(809, [0.1, 1.4, -1.8], [0.0, 1.0, -4.6], 46, 0, 0))],
  7: [key(1022, K(1022, [-0.5, 1.5, -1.8], [-0.45, 1.05, -4.6], 46, 0, 0))],
  8: [key(1250, K(1250, [0.2, 1.5, -1.5], [0.15, 1.05, -4.5], 46, 0, 0))],
  9: [key(1363, K(1363, [0.85, 1.35, -2.0], [0.55, 1.0, -4.3], 46, 0, 0))],
  10: [key(1576, K(1576, [0.6, 1.85, 0.3], [0.45, 0.9, -4.4], 46, 0, 0))],
  11: [key(1764, K(1764, [0.1, 1.55, -1.2], [0.1, 1.05, -4.6], 46, 0, 0))],
  12: [key(2095, K(2095, [-0.55, 1.5, -1.9], [-0.5, 1.05, -4.6], 46, 0, 0))],
  13: [key(2192, K(2192, [1.35, 1.45, 1.3], [1.55, 0.8, -2.0], 46, 0, 0))],
  14: [key(2323, K(2323, [0.2, 1.5, -1.7], [0.2, 1.0, -4.7], 46, 0, 0))],
  15: [key(2445, K(2445, [1.35, 1.4, 1.15], [1.55, 0.75, -1.95], 46, 0, 0))],
  16: [key(2660, K(2660, [-0.3, 1.3, -2.3], [-0.3, 0.85, -4.7], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1258, 0.45], [2668, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 298 && f < 449) return { cInf: 8 };
  if (f >= 1584 && f < 1772) return { cInf: 8 };
  if (f >= 2668) return { cInf: 8 };
  return { cInf: 12 };
};
