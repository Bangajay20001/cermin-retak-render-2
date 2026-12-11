// "Wewe Gombel Rumah Bidan" — Stok 50 Ep 38, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep38-wewe-gombel-rumah-bidan/ FLAT): 230 kata,
// VO 94.05 s, voice md5 790202d9199609e7812e6564060d9ce9. Flights = paragraph boundaries.
// Hook: "Ia memanggil nama bayi itu. Bayi itu baru lahir tiga jam lalu."
// Anti-defect: NO held props EXCEPT the cloth bundle cradled by the wewe
// (koordinator exception, preseden Ep 26, PROP-ANCHOR RULE — bundle + hands move
// in ONE rock phase, checked at several frames; fallback = static folded cloth,
// only used for the morning table cloth which is static by narration anyway).
// Tas bidan + kain pagi terlipat = STATIC props, never held. NO beams, NO mist (C1).
// Suara = narasi saja; mulut karakter tidak bicara (tidak ada lip-sync).
// ANTI-TEMPLATE: teras rumah bidan desa (dinding plaster krem, pintu kayu + lampu
// di atas pintu, jendela hangat, tiang teras, anak tangga, meja+kursi teras,
// pot tanaman, papan "BU BIDAN") — beda dari Ep 35 bilik ATM kaca lampu putih dan
// Ep 26 alun-alun beringin. Malam lampu pintu hangat; pagi golden F10-F12 set sama.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2865; // 95.5 s @ 30 fps — VO 94.05 s + tail 1.45 s (caption terakhir b=2832)
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook wewe close bundel; F2 bidan pulang tangga; F3 wewe MEMBELAKANGI ujung teras;
// F4 bidan fg + wewe bg; F5 wewe panggil Laras; F6 bidan shock; F7 wewe menoleh keriput;
// F8 ayun lagi; F9 bidan mundur pintu, wewe hilang saat berkedip;
// F10 pagi cerita lama; F11 pagi sedih; F12 kain terlipat statis meja, outro ambient.
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 144, light: "night", place: "hook-wewe", blink: "close" },
  { id: 2, a: 144, b: 442, light: "night", place: "bidan-pulang", blink: "close" },
  { id: 3, a: 442, b: 747, light: "night", place: "wewe-belakang", blink: "close" },
  { id: 4, a: 747, b: 927, light: "night", place: "bidan-tangga", blink: "close" },
  { id: 5, a: 927, b: 1151, light: "night", place: "panggil-laras", blink: "close" },
  { id: 6, a: 1151, b: 1314, light: "night", place: "bidan-shock", blink: "close" },
  { id: 7, a: 1314, b: 1620, light: "night", place: "wewe-menoleh", blink: "close" },
  { id: 8, a: 1620, b: 1850, light: "night", place: "ayun-lagi", blink: "close" },
  { id: 9, a: 1850, b: 2072, light: "night", place: "mundur-pintu", blink: "close" },
  { id: 10, a: 2072, b: 2377, light: "golden", place: "pagi-cerita", blink: "close" },
  { id: 11, a: 2377, b: 2635, light: "golden", place: "pagi-sedih", blink: "close" },
  { id: 12, a: 2635, b: 2865, light: "golden", place: "kain-meja", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 2072 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 10 ? "golden" : "night");

// Layout: dinding z=-8, pintu x=-1.4 (lampu di atasnya), jendela x=1.7,
// wewe ujung teras kanan (2.35,-6.5), meja teras kiri (-2.7,-5.7), kursi (-1.9,-5.5),
// anak tangga z=-3.4, tas statis di tangga (-0.3,-3.3), tiang teras x=+-3.3 z=-4.3.
// Kamera STATIS rate 0 (A1), close-up 40-70% (A2), depth-stack.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [2.35, 1.45, -2.9], [2.35, 1.05, -6.5], 46, 0, 0))],
  2: [key(136, K(136, [-0.7, 1.5, 0.4], [-0.7, 1.0, -3.6], 46, 0, 0))],
  3: [key(434, K(434, [2.35, 1.5, -2.7], [2.35, 1.05, -6.5], 46, 0, 0))],
  4: [key(739, K(739, [0.7, 1.6, 2.6], [0.7, 1.0, -6.0], 46, 0, 0))],
  5: [key(919, K(919, [2.0, 1.4, -3.1], [2.35, 1.0, -6.5], 46, 0, 0))],
  6: [key(1143, K(1143, [-0.7, 1.45, -0.6], [-0.7, 1.05, -3.6], 46, 0, 0))],
  7: [key(1306, K(1306, [2.35, 1.4, -3.4], [2.35, 1.0, -6.5], 46, 0, 0))],
  8: [key(1612, K(1612, [2.7, 1.35, -3.2], [2.35, 0.95, -6.5], 46, 0, 0))],
  9: [key(1842, K(1842, [0.6, 1.6, 2.8], [0.6, 1.0, -6.0], 46, 0, 0))],
  10: [key(2064, K(2064, [-2.3, 1.5, -0.4], [-2.3, 0.95, -4.3], 46, 0, 0))],
  11: [key(2369, K(2369, [-1.9, 1.45, -0.8], [-1.9, 1.0, -4.1], 46, 0, 0))],
  12: [key(2627, K(2627, [-2.2, 1.35, -0.2], [-2.35, 0.85, -4.4], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[975, 0.5], [1965, 0.5], [2700, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2635) return { cInf: 8 };
  if (f >= 747 && f < 927) return { cInf: 8 };
  if (f >= 1850 && f < 2072) return { cInf: 8 };
  return { cInf: 12 };
};
