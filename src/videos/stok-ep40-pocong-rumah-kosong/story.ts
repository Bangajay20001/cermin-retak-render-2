// "Pocong Rumah Kosong" — Stok 50 Ep 40, kartun 2D Remotion, gaya ricksclips.
// Naskah + VO buffer (~/shorts/stok-ep40-pocong-rumah-kosong/ FLAT): 222 kata,
// VO 99.24 s, voice md5 eb6f2ccd59611117f79f45c44b6d371c. Flight = batas kalimat.
// Hook: "Rumah itu kosong lima tahun. Terasnya terisi satu."
// Pocong duduk bangku teras: hem kafan di atas bangku, 0 kaki, tepat 2 mata
// besar gelap + tepat 2 lengan terlipat di pangkuan (C14/C15), statis menunggu,
// kepala menunduk membalas salam (F9). Sandal = prop STATIS di depan pintu,
// tidak pernah dipegang. Tanpa prop dipegang, tanpa beam, C1 tanpa kabut.
// Suara = narasi saja; mulut karakter tidak bicara (tidak ada lip-sync).
// ANTI-TEMPLATE: teras rumah perumahan modern ujung kompleks — dinding abu-biru
// pucat, jendela + pintu GELAP (kosong, tidak pernah menyala), pagar besi,
// jalan aspal + lampu jalan redup membentuk pool cahaya di depan rumah,
// bangku kayu panjang, plat nomor "17", pot kering. Beda dari Ep38 teras bidan
// krem/teal lampu pintu hangat + papan BU BIDAN. Malam F1-F10, pagi golden
// F11-F13 set sama.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3021; // 100.7 s @ 30 fps — VO 99.24 s + ekor 1.46 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook pocong duduk bangku; F2 Dedi patroli; F3 rumah ujung gelap;
// F4 larangan satpam lama; F5 jalan sepi lampu jalan, Dedi lewat;
// F6 langkah berhenti, two-shot bangku; F7 pocong close mata+lengan;
// F8 Dedi shock kaki berat; F9 salam + kepala pocong menunduk;
// F10 Dedi mundur berbalik jalan cepat; F11 pagi cerita pemilik;
// F12 pagi bangku kosong; F13 sandal statis depan pintu, outro ambient.
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 100, light: "night", place: "hook-pocong-bangku", blink: "close" },
  { id: 2, a: 100, b: 361, light: "night", place: "dedi-patroli", blink: "close" },
  { id: 3, a: 361, b: 635, light: "night", place: "rumah-ujung-gelap", blink: "wide" },
  { id: 4, a: 635, b: 777, light: "night", place: "larangan", blink: "close" },
  { id: 5, a: 777, b: 1009, light: "night", place: "lampu-jalan-pool", blink: "close" },
  { id: 6, a: 1009, b: 1200, light: "night", place: "langkah-berhenti", blink: "close" },
  { id: 7, a: 1200, b: 1539, light: "night", place: "pocong-close", blink: "close" },
  { id: 8, a: 1539, b: 1775, light: "night", place: "dedi-shock", blink: "close" },
  { id: 9, a: 1775, b: 2032, light: "night", place: "salam-menunduk", blink: "close" },
  { id: 10, a: 2032, b: 2194, light: "night", place: "dedi-pergi", blink: "close" },
  { id: 11, a: 2194, b: 2487, light: "golden", place: "pagi-cerita", blink: "close" },
  { id: 12, a: 2487, b: 2725, light: "golden", place: "pagi-bangku-kosong", blink: "close" },
  { id: 13, a: 2725, b: 3021, light: "golden", place: "sandal-pintu", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 2194 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 11 ? "golden" : "night");

// Layout: dinding z=-8, pintu gelap x=-1.2, jendela gelap x=0.6, bangku teras
// x=1.85 z=-4.35 (pocong duduk di atasnya), pagar besi z=-3.55, jalan aspal
// z>-3.4, lampu jalan x=-2.9 z=-2.2 (pool cahaya di aspal depan rumah).
// Kamera STATIS rate 0 (A1), close-up 40-70% (A2), depth-stack.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [1.85, 1.35, -1.1], [1.85, 0.95, -4.0], 46, 0, 0))],
  2: [key(92, K(92, [-0.55, 1.5, 0.7], [-0.55, 1.0, -3.0], 46, 0, 0))],
  3: [key(353, K(353, [0.4, 1.7, 2.9], [0.2, 1.1, -6.0], 46, 0, 0))],
  4: [key(627, K(627, [-0.6, 1.45, 0.5], [-0.6, 1.05, -2.7], 46, 0, 0))],
  5: [key(769, K(769, [-1.1, 1.6, 1.9], [-1.0, 1.0, -3.6], 46, 0, 0))],
  6: [key(1001, K(1001, [0.6, 1.6, 2.5], [0.7, 1.0, -4.5], 46, 0, 0))],
  7: [key(1192, K(1192, [2.55, 1.3, -1.2], [1.85, 0.95, -4.0], 46, 0, 0))],
  8: [key(1531, K(1531, [-0.2, 1.45, 0.5], [-0.2, 1.05, -2.7], 46, 0, 0))],
  9: [key(1767, K(1767, [0.7, 1.55, 2.3], [0.75, 1.0, -4.4], 46, 0, 0))],
  10: [key(2024, K(2024, [0.35, 1.5, 1.3], [0.35, 1.0, -2.8], 46, 0, 0))],
  11: [key(2186, K(2186, [0.1, 1.55, 0.9], [0.15, 1.0, -3.6], 46, 0, 0))],
  12: [key(2479, K(2479, [1.3, 1.45, 0.2], [1.25, 0.95, -4.2], 46, 0, 0))],
  13: [key(2717, K(2717, [-0.85, 1.3, -3.9], [-1.05, 0.62, -7.5], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1092, 0.5], [1200, 0.4], [2923, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2725) return { cInf: 8 };
  if (f >= 1009 && f < 1200) return { cInf: 8 };
  if (f >= 1775 && f < 2032) return { cInf: 8 };
  return { cInf: 12 };
};
