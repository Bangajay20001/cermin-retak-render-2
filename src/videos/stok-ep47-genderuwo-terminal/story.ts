// "Genderuwo Terminal" — Stok 50 Ep 47, kartun 2D Remotion, gaya ricksclips.
// Naskah + VO buffer (~/shorts/stok-ep47-genderuwo-terminal/ FLAT): VO 94.71 s,
// voice md5 6862e9b9293ffaf6a6d24dbca6dc6596. Flight = batas kalimat.
// Hook: "Penumpang itu membayar dengan daun. Ia duduk paling belakang."
// Genderuwo: siluet berbulu bergerigi, tepat 2 mata besar MERAH + tepat 2 lengan
// tebal di atas lutut (veil, hideArms/hideLegs — C14/C15), kedip C16.
// Daun kering = prop STATIS di meja kecil kondektur, tidak pernah dipegang;
// berubah abu antar-shot, daun baru cliffhanger statis. Bus DIAM selalu.
// Tanpa prop dipegang, tanpa beam, C1 tanpa kabut.
// ANTI-TEMPLATE (identitas lokasi sebelum storyboard): terminal bus antarkota
// pinggir kota — kanopi baja miring + tiang hijau, papan TERMINAL, loket tutup,
// deret bangku tunggu besi, jam dinding, bus biru-putih diam di jalur parkir,
// garis parkir kuning. Interior bus: lorong satu vanishing point, jok vinyl
// biru deret, jendela gelap, lampu kabin kuning redup, meja kecil kondektur.
// Waktu: malam neon/sodium F1-F8, fajar golden F9-F12, malam berikutnya F13.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2885; // 96.17 s @ 30 fps — VO 94.71 s + ekor 1.46 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook genderuwo bangku belakang + daun meja; F2 Darso/terminal sepi/bus diam;
// F3 sosok mendekati pintu bus; F4 memenuhi pintu mata merah close;
// F5 duduk bangku belakang lengan di lutut; F6 daun di meja Darso shock;
// F7 legenda daun jadi uang/terlambat (two-shot lorong); F8 jalan gelap mata merah;
// F9 Darso tak menoleh + jam fajar; F10 sosok bangkit turun pintu;
// F11 papan terminal sama bangku kosong (bus tak pernah pergi);
// F12 daun jadi abu; F13 malam berikutnya daun baru cliffhanger.
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 117, light: "night", place: "hook-bangku-belakang", blink: "close" },
  { id: 2, a: 117, b: 369, light: "night", place: "darso-terminal-sepi", blink: "close" },
  { id: 3, a: 369, b: 536, light: "night", place: "sosok-mendekat-pintu", blink: "wide" },
  { id: 4, a: 536, b: 694, light: "night", place: "memenuhi-pintu-mata-merah", blink: "close" },
  { id: 5, a: 694, b: 885, light: "night", place: "duduk-bangku-belakang", blink: "close" },
  { id: 6, a: 885, b: 1061, light: "night", place: "daun-meja-darso", blink: "close" },
  { id: 7, a: 1061, b: 1444, light: "night", place: "legenda-daun-uang", blink: "wide" },
  { id: 8, a: 1444, b: 1767, light: "night", place: "jalan-gelap-mata-merah", blink: "close" },
  { id: 9, a: 1767, b: 1907, light: "golden", place: "jam-fajar-terlambat", blink: "close" },
  { id: 10, a: 1907, b: 2078, light: "golden", place: "sosok-turun-pintu", blink: "close" },
  { id: 11, a: 2078, b: 2356, light: "golden", place: "terminal-sama-tak-pergi", blink: "wide" },
  { id: 12, a: 2356, b: 2543, light: "golden", place: "daun-jadi-abu", blink: "close" },
  { id: 13, a: 2543, b: 2885, light: "night", place: "daun-baru-cliffhanger", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 1767 && f < 2543 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 9 && id <= 12 ? "golden" : "night");

// Layout dua zona: EKSTERIOR terminal x~0 (bus sisi z=-6.2, pintu x=1.6,
// bangku tunggu z=-4.35, kanopi di atas, papan TERMINAL z=-7.6);
// INTERIOR bus x~30 (bangku belakang x=30 z=-4.35, lorong vanishing point,
// meja kondektur x=28.9 z=-2.6). Kamera STATIS rate 0, close-up 40-70%.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [30.5, 1.25, -0.85], [30.1, 0.92, -4.0], 46, 0, 0))],
  2: [key(109, K(109, [-0.55, 1.5, 0.7], [-0.55, 1.0, -3.0], 46, 0, 0))],
  3: [key(361, K(361, [0.2, 1.55, 1.55], [0.2, 1.05, -6.0], 46, 0, 0))],
  4: [key(528, K(528, [1.6, 1.45, -2.9], [1.6, 1.1, -5.9], 46, 0, 0))],
  5: [key(686, K(686, [29.35, 1.35, -1.2], [30.0, 0.95, -4.0], 46, 0, 0))],
  6: [key(877, K(877, [29.95, 1.5, 0.25], [29.05, 0.95, -2.7], 46, 0, 0))],
  7: [key(1053, K(1053, [29.3, 1.65, 2.6], [29.7, 1.05, -4.2], 46, 0, 0))],
  8: [key(1436, K(1436, [30.6, 1.3, -1.5], [30.15, 0.95, -4.0], 46, 0, 0))],
  9: [key(1759, K(1759, [29.95, 1.5, 0.25], [29.05, 0.95, -2.7], 46, 0, 0))],
  10: [key(1899, K(1899, [2.0, 1.45, -2.4], [2.0, 1.05, -5.9], 46, 0, 0))],
  11: [key(2070, K(2070, [-0.2, 1.8, 2.9], [0.1, 1.25, -6.2], 46, 0, 0))],
  12: [key(2348, K(2348, [29.45, 1.4, -1.35], [28.85, 0.78, -2.65], 46, 0, 0))],
  13: [key(2535, K(2535, [29.95, 1.5, 0.25], [29.05, 0.95, -2.7], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[900, 0.5], [2145, 0.5], [2800, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 1061 && f < 1444) return { cInf: 8 };
  if (f >= 2078 && f < 2356) return { cInf: 8 };
  return { cInf: 12 };
};
