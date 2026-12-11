// "Jangan Tidur dengan Kaki Menghadap Pintu" — Stok 50 Ep 50 (TERAKHIR), Pamali.
// Naskah + VO buffer (~/shorts/stok-ep50-jangan-tidur-dengan-kaki-menghadap-pintu/):
// 223 kata, VO 96.73 s, voice md5 e5ef531419f5b5078cdcd6a3fccbcab1.
// Hook: "Ia tidur dengan kaki menghadap pintu. Penumpangnya sudah naik."
// Penumpang hantu pucat bersarung: wajah terbaca 2 mata besar + tepat 2 lengan
// di pangkuan (veil sarung, hideArms/hideLegs), kedip C16; F10 satu lengan
// menunjuk rumah tua (tetap tepat 2 lengan). Becak STATIS tidak dikayuh;
// sarung terlipat + uang receh statis F15, jok basah statis F16. Tanpa prop
// dipegang, tanpa beam, C1 tanpa kabut.
// ANTI-TEMPLATE (identitas lokasi sebelum storyboard): pangkalan becak sendiri
// di tepi alun-alun kota kecil — paving blok, gerbang besi alun-alun terbuka
// (kaki Darso menghadap pintu gerbang/kamera), deret warung tutup ber-shutter,
// beringin besar, lampu taman sodium, papan ALUN-ALUN, becak kanopi teal jok
// marun. Zona jalan lama: deret lampu redup + rumah tua gelap berpagar.
// Waktu: senja golden F2, malam F1/F3-F14, pagi golden F15, malam F16.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 2944; // 98.13 s @ 30 fps — VO 96.73 s + ekor 1.40 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 119, light: "night", place: "hook-penumpang-sudah-naik", blink: "close" },
  { id: 2, a: 119, b: 341, light: "golden", place: "senja-ngetem-alun-sepi", blink: "wide" },
  { id: 3, a: 341, b: 518, light: "night", place: "rebah-kaki-ke-gerbang", blink: "close" },
  { id: 4, a: 518, b: 715, light: "night", place: "terbangun-sosok-bersarung", blink: "close" },
  { id: 5, a: 715, b: 846, light: "night", place: "dua-mata-dua-lengan", blink: "close" },
  { id: 6, a: 846, b: 990, light: "night", place: "antar-saya-pulang", blink: "close" },
  { id: 7, a: 990, b: 1134, light: "night", place: "tidak-berani-bertanya", blink: "close" },
  { id: 8, a: 1134, b: 1375, light: "night", place: "penumpang-tidak-bergerak", blink: "close" },
  { id: 9, a: 1375, b: 1521, light: "night", place: "dulu-saya-ngetem", blink: "close" },
  { id: 10, a: 1521, b: 1643, light: "night", place: "menunjuk-rumah-tua", blink: "wide" },
  { id: 11, a: 1643, b: 1872, light: "night", place: "di-sini-saja", blink: "close" },
  { id: 12, a: 1872, b: 2159, light: "night", place: "gemetar-pantangan", blink: "close" },
  { id: 13, a: 2159, b: 2270, light: "night", place: "memutar-kaki-menjauhi", blink: "close" },
  { id: 14, a: 2270, b: 2392, light: "night", place: "jok-kosong-hilang", blink: "close" },
  { id: 15, a: 2392, b: 2639, light: "golden", place: "pagi-uang-receh-sarung", blink: "close" },
  { id: 16, a: 2639, b: 2944, light: "night", place: "jok-basah-cliffhanger", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 119 && f < 341) || (f >= 2392 && f < 2639) ? "golden" : "night";
export const lightForFlight = (id: number): Light => (id === 2 || id === 15 ? "golden" : "night");
// Layout: becak statis tengah, jok penumpang (BENCH) z=-4.35 seatY 0.34, kartu
// duduk z=-4.0 kaki di footrest y=0 terlihat. Darso x=-0.52, penumpang x=+0.52.
// Gerbang alun-alun latar z=-7.9, warung tutup z=-8.6, rumah tua kanan x=3.4.
// Kamera STATIS rate 0, close-up 40-70% frame.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.3, 0.55], [0, 0.98, -4.0], 46, 0, 0))],
  2: [key(111, K(111, [-0.4, 1.7, 1.6], [-0.2, 1.0, -4.5], 46, 0, 0))],
  3: [key(333, K(333, [-0.55, 1.25, 0.15], [-0.52, 0.92, -4.0], 46, 0, 0))],
  4: [key(510, K(510, [0, 1.35, 0.75], [0, 1.0, -4.0], 46, 0, 0))],
  5: [key(707, K(707, [0.55, 1.3, -0.1], [0.52, 1.02, -4.0], 46, 0, 0))],
  6: [key(838, K(838, [0.1, 1.35, 0.35], [0.05, 1.0, -4.0], 46, 0, 0))],
  7: [key(982, K(982, [-0.6, 1.3, 0.05], [-0.52, 0.98, -4.0], 46, 0, 0))],
  8: [key(1126, K(1126, [0.55, 1.35, 0.35], [0.52, 1.0, -4.0], 46, 0, 0))],
  9: [key(1367, K(1367, [0.55, 1.3, -0.25], [0.52, 1.04, -4.0], 46, 0, 0))],
  10: [key(1513, K(1513, [-0.9, 1.8, 1.8], [0.4, 1.1, -5.0], 46, 0, 0))],
  11: [key(1635, K(1635, [0.55, 1.3, -0.2], [0.52, 1.04, -4.0], 46, 0, 0))],
  12: [key(1864, K(1864, [-0.55, 1.3, -0.05], [-0.52, 1.0, -4.0], 46, 0, 0))],
  13: [key(2151, K(2151, [-0.55, 1.1, 0.65], [-0.5, 0.78, -4.0], 46, 0, 0))],
  14: [key(2262, K(2262, [0, 1.3, 0.55], [0, 0.95, -4.0], 46, 0, 0))],
  15: [key(2384, K(2384, [0.15, 1.25, 0.45], [0.1, 0.88, -4.0], 46, 0, 0))],
  16: [key(2631, K(2631, [0.35, 1.2, 0.25], [0.3, 0.83, -4.0], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[545, 0.5], [2290, 0.5], [2820, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 119 && f < 341) return { cInf: 8 };
  if (f >= 1521 && f < 1643) return { cInf: 8 };
  return { cInf: 12 };
};
