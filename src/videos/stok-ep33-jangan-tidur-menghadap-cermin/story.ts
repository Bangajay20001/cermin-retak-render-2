// "Jangan Tidur Menghadap Cermin" — Stok 50 Ep 33 (Pamali), kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep33-jangan-tidur-menghadap-cermin/): 222 kata, VO 94.87 s,
// voice md5 153fd18de0e0295254209b3e82a94c9d. Hook: "Tempat tidurnya menghadap cermin.
// Di cermin, kursi roda itu bergerak."
// Anti-defect by design: NO held props (tanpa pengecualian Ep 33 — kursi roda/cermin/
// tempat tidur semua STATIS; kursi roda di DALAM cermin berpindah ANTAR-SHOT saja
// (jauh -> dekat -> samping tempat tidur), TIDAK pernah didorong tangan; perempuan
// bergaun putih BERDIRI di belakangnya di dalam cermin, tangan jauh dari handle;
// kursi roda ASLI di koridor selalu diam + kosong). NO beams, NO fog/mist (C1 TANPA kabut).
// Perempuan di cermin: wajah 2 mata besar (C15) + tepat 2 lengan jelas (C14, hideArms);
// wajahnya = Lina 10 tahun lebih tua (uban + garis lelah, terungkap F9).
// Anti-template: Ep 30 tambak subuh, Ep 31 kuburan, Ep 32 terowongan — Ep 33 BERBEDA:
// koridor rumah sakit + ruang jaga kecil, lampu putih pucat, hujan pelan di jendela.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2889; // 96.30 s @ 30 fps — VO 94.87 s + tail 1.43 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: paragraph/sentence boundaries from voice/words.json ----
// F1 hook: cermin besar, kursi roda JAUH di dalam cermin + perempuan di belakangnya (0-5.0 s)
// F2 Lina perawat jaga malam, ruang jaga kecil: tempat tidur + cermin besar (5.0-14.7 s)
// F3 pamali: Lina tertawa, lalu terlalu lelah memindahkan tempat tidur (14.7-24.9 s)
// F4 koridor sepi: lampu putih pucat, hujan di jendela, kursi roda asli diam dekat pintu (24.9-35.5 s)
// F5 Lina berbaring menghadap cermin, memejamkan mata; membuka mata: kursi di cermin LEBIH DEKAT (35.5-44.5 s)
// F6 perempuan bergaun putih berdiri di belakang kursi di cermin, rambut menutupi sebagian wajah (44.5-53.1 s)
// F7 Lina menoleh ke koridor: kursi roda aslinya diam di tempat semula, tidak ada siapa pun (53.1-58.6 s)
// F8 berbaring lagi, memejamkan mata; membuka mata: kursi di cermin tepat di SAMPING tempat tidur (58.6-66.4 s)
// F9 perempuan mengangkat wajah: wajah Lina sendiri, sepuluh tahun lebih tua (66.4-75.1 s)
// F10 ia hanya ingin Lina memindahkan tempat tidurnya (75.1-83.5 s)
// F11 PAGI: tempat tidur sudah dipindah, cermin menghadap dinding (83.5-89.2 s)
// F12 PAGI koridor: kursi roda kosong selalu menghadap pintu ruang jaga (89.2-96.3 s)
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 150, light: "night", place: "cermin-hook", blink: "close" },
  { id: 2, a: 150, b: 442, light: "night", place: "ruang-jaga", blink: "close" },
  { id: 3, a: 442, b: 746, light: "night", place: "pamali-tawa", blink: "close" },
  { id: 4, a: 746, b: 1064, light: "night", place: "koridor-sepi", blink: "wide" },
  { id: 5, a: 1064, b: 1336, light: "night", place: "berbaring-dekat", blink: "close" },
  { id: 6, a: 1336, b: 1594, light: "night", place: "perempuan-cermin", blink: "close" },
  { id: 7, a: 1594, b: 1758, light: "night", place: "koridor-asli", blink: "close" },
  { id: 8, a: 1758, b: 1993, light: "night", place: "berbaring-samping", blink: "close" },
  { id: 9, a: 1993, b: 2253, light: "night", place: "wajah-tua", blink: "close" },
  { id: 10, a: 2253, b: 2503, light: "night", place: "pesan", blink: "close" },
  { id: 11, a: 2503, b: 2676, light: "golden", place: "pagi-pindah", blink: "close" },
  { id: 12, a: 2676, b: 2889, light: "golden", place: "pagi-koridor", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

export const lightAt = (f: number): Light => (f >= 2503 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 11 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2), rate 0, close-up 40-70%.
// Layout: ruang jaga x -2.5..+2.5, z -5.2..-2.5 (terbuka ke kamera); cermin besar di
// dinding belakang kanan (x 0.35..1.85, y 0.85..2.55, z -5.10); tempat tidur horizontal
// kiri (x -2.1..-0.1, z -4.35..-3.45, kepala kiri, kaki mengarah ke cermin);
// pintu ruang jaga di dinding kiri bersama (x -2.5, z -4.45..-3.55);
// koridor x -4.6..-2.5, z +4..-8, kursi roda asli dekat pintu (-3.0, z -3.0). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [1.1, 1.75, -1.55], [1.1, 1.68, -5.1], 44, 0, 0))], // hook: cermin penuh frame, kursi jauh di dalam
  2: [key(150, K(150, [0.0, 1.7, 1.15], [-0.1, 1.2, -4.6], 52, 0, 0))], // ruang jaga: Lina + tempat tidur + cermin
  3: [key(442, K(442, [-0.55, 1.55, -0.55], [-1.25, 1.15, -4.0], 46, 0, 0))], // Lina duduk di tempat tidur tertawa
  4: [key(746, K(746, [-3.55, 1.65, 2.6], [-3.55, 1.25, -5.0], 46, 0, 0))], // koridor vanishing point, kursi asli dekat pintu
  5: [key(1064, K(1064, [-0.1, 1.7, 1.9], [-0.1, 1.3, -4.8], 50, 0, 0))], // berbaring + cermin kursi lebih dekat
  6: [key(1336, K(1336, [-0.15, 1.65, 1.4], [-0.15, 1.3, -5.0], 52, 0, 0))], // Lina duduk + perempuan di cermin
  7: [key(1594, K(1594, [-3.9, 1.6, -0.6], [-3.1, 1.15, -3.6], 46, 0, 0))], // koridor: Lina di pintu + kursi asli diam kosong
  8: [key(1758, K(1758, [-0.1, 1.7, 1.9], [-0.1, 1.3, -4.8], 50, 0, 0))], // berbaring lagi + kursi samping tempat tidur di cermin
  9: [key(1993, K(1993, [1.1, 1.8, -2.15], [1.1, 1.7, -5.1], 42, 0, 0))], // close-up wajah tua di cermin
  10: [key(2253, K(2253, [-0.15, 1.65, 1.4], [-0.15, 1.3, -5.0], 52, 0, 0))], // pesan: Lina + perempuan tenang
  11: [key(2503, K(2503, [0.0, 1.7, 1.85], [-0.1, 1.25, -4.6], 52, 0, 0))], // pagi: tempat tidur dipindah, cermin menghadap dinding
  12: [key(2676, K(2676, [-3.9, 1.6, -0.6], [-3.1, 1.15, -3.6], 46, 0, 0))], // pagi koridor: kursi menghadap pintu
};
/** impact kicks: mata terbuka kursi dekat (f ~1210), kursi samping tempat tidur (f ~1900), wajah tua (f ~2070) */
export const KICKS: [number, number][] = [[1210, 0.5], [1900, 0.5], [2070, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2676) return { cInf: 8 };
  if (f >= 2503) return { cInf: 8 };
  if (f >= 2253) return { cInf: 8 };
  if (f >= 1993) return { cInf: 12 };
  if (f >= 1758) return { cInf: 8 };
  if (f >= 1594) return { cInf: 8 };
  if (f >= 1336) return { cInf: 8 };
  if (f >= 1064) return { cInf: 8 };
  if (f >= 746) return { cInf: 8 };
  if (f >= 442) return { cInf: 12 };
  if (f >= 150) return { cInf: 8 };
  return { cInf: 12 };
};
