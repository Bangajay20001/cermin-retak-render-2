// "Kuntilanak Pohon Beringin Bagian 2: Senter yang Menyala Sendiri" — kartun 2D Remotion, gaya ricksclips (seperti Ep 1).
// Script + VO baru (~/shorts/kuntilanak-ep2/): 120 kata, VO 45.47 s, vdc_2561 speed 140.
// Flights follow the shots re-timed to the word onsets in voice/words.json.
import { FPS, V3, key, KC, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 1380; // 46.0 s @ 30 fps (last word ends 45.47 s)
export const D0 = 0; // ground level
export type Light = "night";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..7 ----
// F1 hook: village wide, giant banyan tree under the moon, flashlight glow under the tree (words 0-7.0 s)
// F2 Budi walks the path toward the tree (7.7-10.9 s)
// F3 flashlight CU at the banyan roots, lamp on (11.5-16.4 s)
// F4 Budi takes the flashlight; the beam spins up to the highest branch (17.0-22.4 s)
// F5 the kuntilanak sits on the highest branch, calls "Budi..." (22.9-30.0 s)
// F6 Budi runs toward camera, flashlight dies, laugh right behind him (30.4-35.6 s)
// F7 closing: wide tree again, flashlight glowing next to Budi's sandals, warning + CTA (36.2-46.0 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 231, light: "night", place: "village" },
  { id: 2, a: 231, b: 343, light: "night", place: "path" },
  { id: 3, a: 343, b: 508, light: "night", place: "tree-base" },
  { id: 4, a: 508, b: 687, light: "night", place: "tree-base" },
  { id: 5, a: 687, b: 911, light: "night", place: "tree-ghost" },
  { id: 6, a: 911, b: 1085, light: "night", place: "path-run" },
  { id: 7, a: 1085, b: 1380, light: "night", place: "village" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8 };
/** white flash at the end of the hook (F1 -> F2 cut) */
export const FLASH_AT = 231;

export const timeline = makeTimeline(FLIGHTS, XFADE);

// ---- camera keys: one per voice beat, on the word; KC carriers never stop ----
// Banyan tree at (0, 0, -10), canopy y ~7-11. Houses at (-15,-17), (13,-19), (21,-11).
// Path along x = 0.5, z +6 .. -8. Kuntilanak F5 at (0.6, 7.2, -5.5) — far enough IN FRONT of the
// canopy spheres that her whole body (head to y ~9.0) stays outside them (checked against every
// canopy sphere); F7 at (-3.0, 6.8, -7.0).
// Flashlight on the ground at (0.8, 0.12, -6.5); sandals at (1.5, 0.04, -6.0) / (1.95, 0.04, -6.55).
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [
    key(0, KC(0, [17, 5, 28], [0, 5, -10], 40, 0, 6, 0.004)),
    key(120, KC(120, [10, 3.5, 16], [0, 5.5, -10], 44, 0, 6, 0.006), 24),
  ],
  2: [
    key(231, KC(231, [5.5, 2.6, 12], [0.5, 2, 0], 42, 0, 3, 0.005)),
    key(300, KC(300, [3.2, 2.4, 6], [0.5, 2, -2], 46, 0, 3, 0.007), 24),
  ],
  3: [
    key(343, KC(343, [4.5, 1.6, 0], [0.5, 0.3, -7], 42, 0, 2, 0.005)),
    key(440, KC(440, [3.5, 1.2, -2.5], [0.5, 0.3, -7], 44, 0, 2, 0.005), 20),
  ],
  4: [
    // aim at Budi's chest (0.5, 1.2, -1) with a gentle carrier rate: at f600 the old keys had
    // dollied 37% in and pushed Budi ~23 deg off-axis (half-FOV is 21 deg) — he fell out of frame.
    key(508, KC(508, [6, 2.6, 8], [0.5, 1.2, -1], 42, 0, 3, 0.003)),
    key(620, KC(620, [5, 2.8, 7], [0.5, 2.0, -3], 44, 0, 3, 0.004), 24),
  ],
  5: [
    key(687, KC(687, [3.5, 2.5, 3], [0.6, 8.0, -5.5], 42, 0, 3, 0.005)),
    key(800, KC(800, [2, 3.5, 0], [0.6, 8.0, -5.5], 46, 0, 3, 0.006), 24),
  ],
  6: [
    key(911, KC(911, [-3.5, 2.6, 11], [0.5, 2, 0], 40, 0, 4, 0.005)),
    key(1000, KC(1000, [2.5, 2.2, 7], [0.5, 2, 2], 44, 0, 4, 0.006), 24),
  ],
  7: [
    key(1085, KC(1085, [13, 3, 24], [0, 5.5, -10], 38, 0, 6, 0.004)),
    key(1230, KC(1230, [16, 4, 27], [0, 6, -10], 36, 0, 6, 0.004), 30),
  ],
};
/** impact kicks: beam spins on its own ("berputar sendiri", f ~554), kuntilanak appears on the branch (f ~687), laugh right behind him (f ~1013) */
export const KICKS: [number, number][] = [[554, 0.5], [687, 0.7], [1013, 1.0]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, tree/flashlight 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 687 && f < 911) return { cInf: 12 }; // kuntilanak CU on the branch
  if (f >= 343 && f < 508) return { cInf: 8 }; // flashlight CU
  if (f >= 508 && f < 687) return { cInf: 8 }; // Budi + spinning beam
  if (f >= 120 && f < 231) return { cInf: 4 };
  if (f >= 231 && f < 343) return { cInf: 4 }; // Budi walks
  if (f >= 911 && f < 1085) return { cInf: 4 }; // Budi runs
  return { cInf: 0 };
};
