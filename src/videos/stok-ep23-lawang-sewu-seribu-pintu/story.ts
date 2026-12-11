// "Lawang Sewu: Seribu Pintu" — Stok 50 Ep 23, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep23-lawang-sewu-seribu-pintu/): 210 kata, VO 94.73 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (8 paragraf).
// Anti-defect by design: NO held props (gembok statis tergantung di daun pintu,
// lilin statis di meja kecil — never in a hand), NO beams/flashlights, NO mist
// cards (C1 TANPA kabut tetap berlaku Ep 23). Night mood comes from LIGHT
// (corridor lamps + moon through stained glass), never fog cards. Serdadu rig =
// pola veil genderuwo/pocong (siluet pucat + dua mata besar GELAP (C15) + tepat
// 2 lengan tebal bertumpu di lutut (C14, hideArms)); Dedi berdiri di koridor,
// serdadu duduk di kursi DI BALIK pintu ujung — tidak menutupi Dedi.
// "Seribu pintu" TIDAK digambar 1000 pintu: pintu ujung adalah SATU prop statis
// yang berubah posisi (sudut buka) antar flight.
// Waktu mengikuti narasi (anti-template): F1 SENJA hujan, F2–F7 MALAM,
// F8 FAJAR DINGIN (bukan pagi emas). Semua flight memakai preset light "night";
// variasi senja/fajar lewat override langit di world.ts (bukan preset golden).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2884; // 96.13 s @ 30 fps — VO 94.73 s + tail 1.40 s; kata terakhir VO berakhir 94.73 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: wide koridor SENJA hujan — Dedi kecil masuk koridor, pintu ujung tertutup (0-3.4 s)
// F2 Dedi satpam menghitung pintu — close-up Dedi + pintu samping (3.4-17.8 s)
// F3 "Tiap malam, satu pintu selalu terbuka" — close-up pintu ujung CELAH, gembok tergantung (17.8-30.6 s)
// F4 malam 1-2-3: Dedi berdiri di depan pintu sampai tengah malam, menatap gembok (30.6-41.2 s)
// F5 malam keempat: pintu TERBUKA — serdadu duduk tegak di kursi di balik pintu,
// kamera koridor menembus pintu (Dedi di luar frame; reaksinya di F7)
// F6 serdadu tidak bergerak/tidak bicara — close-up serdadu, lengan bertumpu di lutut (56.6-75.5 s)
// F7 "Ia hanya menunggu satu kalimat. Terima kasih." — close-up Dedi, relief (75.5-84.8 s)
// F8 FAJAR: koridor dari sudut berlawanan — pintu ujung TERTUTUP rapat, gembok TIDAK ADA di sisi koridor (84.8-96.1 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (koridor wide) satu-satunya
 *  wide; semua shot lain adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 102, light: "night", place: "koridor-senja", blink: "wide" },
  { id: 2, a: 102, b: 533, light: "night", place: "dedi-menghitung", blink: "close" },
  { id: 3, a: 533, b: 919, light: "night", place: "pintu-celah", blink: "close" },
  { id: 4, a: 919, b: 1235, light: "night", place: "menatap-gembok", blink: "close" },
  { id: 5, a: 1235, b: 1699, light: "night", place: "serdadu-duduk", blink: "close" },
  { id: 6, a: 1699, b: 2264, light: "night", place: "serdadu-diam", blink: "close" },
  { id: 7, a: 2264, b: 2544, light: "night", place: "terima-kasih", blink: "close" },
  { id: 8, a: 2544, b: 2884, light: "night", place: "fajar-terkunci", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: "night" for every flight (senja/fajar are sky overrides in world.ts, not the golden preset) */
export const lightAt = (f: number): Light => "night";
export const lightForFlight = (id: number): Light => "night";

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height, seated character 40-55%); the wide is used ONLY for the F1 establishing shot
//  and the F8 closing wide (from the opposite end of the corridor).
//  Corridor: x -2.2..2.2, z +8 (entrance) .. -2 (end wall), height 4.5. End door at z -2,
//  hinge x -0.55, opens INTO the small room behind (z -2..-6). Chair (BENCH) at (0, -4.3),
//  seat top 0.34; serdadu sits at (0, 0, -4.0). Side doors: left wall z +5/+2/-1,
//  right wall z +3.5/+0.5. Stained-glass windows: left wall z +4/+1/-1, y 2.3..3.9. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [1.6, 2.3, 7.0], [-0.4, 1.5, -2], 46, 0, 0))],
  2: [key(102, K(102, [1.9, 1.6, 3.2], [-0.6, 1.2, 0.6], 42, 0, 0))],
  3: [key(533, K(533, [1.8, 1.7, 2.5], [0, 1.35, -2], 46, 0, 0))],
  4: [key(919, K(919, [0.3, 1.6, 2.6], [0.1, 1.25, -2.0], 48, 0, 0))],
  5: [key(1235, K(1235, [-0.3, 1.6, 0.8], [0, 1.25, -4.0], 46, 0, 0))],
  6: [key(1699, K(1699, [-0.3, 1.5, -0.6], [0.15, 1.2, -4.0], 42, 0, 0))],
  7: [key(2264, K(2264, [-1.9, 1.7, 2.2], [0.2, 1.1, -0.8], 44, 0, 0))],
  8: [key(2544, K(2544, [1.5, 1.9, 6.5], [-0.2, 1.2, -2.0], 46, 0, 0))],
};
/** impact kicks: the serdadu reveal ("ada yang duduk", f ~1300), the door locked from inside ("Dari dalam.", f ~2850) */
export const KICKS: [number, number][] = [[1300, 0.5], [2850, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2544) return { cInf: 4 }; // F8 closing wide (corridor to the entrance)
  if (f >= 2264) return { cInf: 12 }; // F7 Dedi close-up
  if (f >= 1699) return { cInf: 12 }; // F6 serdadu close-up
  if (f >= 1235) return { cInf: 8 }; // F5 two-shot (depth: Dedi near + serdadu far)
  if (f >= 919) return { cInf: 12 }; // F4 Dedi + door medium
  if (f >= 533) return { cInf: 12 }; // F3 door close-up
  if (f >= 102) return { cInf: 12 }; // F2 Dedi close-up
  return { cInf: 0 }; // F1 wide
};
