// "Kuntilanak Pohon Beringin" — kartun 2D Remotion, gaya ricksclips (seperti Dutchman v2).
// Script + VO baru (~/shorts/kuntilanak/): 126 kata, VO 43.36 s, vdc_2561 speed 140.
// Flights follow the shots re-timed to the word onsets in voice/words.json.
import { FPS, V3, key, KC, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 1320; // 44.0 s @ 30 fps (last word ends 43.36 s)
export const D0 = 0; // ground level
export type Light = "night";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..7 ----
// F1 hook: village wide, giant banyan tree under the moon (words 0-6.8 s)
// F2 the tree close-up: hanging roots, "ada yang menunggu" (6.8-12.4 s)
// F3 Pak Darman on ronda with his flashlight, stops, hears the laugh (12.4-20.1 s)
// F4 the kuntilanak appears among the branches (20.1-26.3 s)
// F5 Pak Darman runs, the laugh right behind his ear (26.3-33.0 s)
// F6 the flashlight lying under the tree, Pak Darman gone (33.0-36.9 s)
// F7 closing: wide tree again, warning + CTA (36.9-44.0 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 204, light: "night", place: "village" },
  { id: 2, a: 204, b: 372, light: "night", place: "tree" },
  { id: 3, a: 372, b: 602, light: "night", place: "path" },
  { id: 4, a: 602, b: 789, light: "night", place: "tree-ghost" },
  { id: 5, a: 789, b: 990, light: "night", place: "path-run" },
  { id: 6, a: 990, b: 1107, light: "night", place: "tree-base" },
  { id: 7, a: 1107, b: 1320, light: "night", place: "village" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8 };
/** white flash at the end of the hook (F1 -> F2 cut) */
export const FLASH_AT = 204;

export const timeline = makeTimeline(FLIGHTS, XFADE);

// ---- camera keys: one per voice beat, on the word; KC carriers never stop ----
// Banyan tree at (0, 0, -10), canopy y ~7-11. Houses at (-15,-17), (13,-19), (21,-11).
// Path along x = 0.5, z +6 .. -8. Kuntilanak F4 at (0, 4.2, -8.2); F7 at (0, 6.5, -9.2).
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [
    key(0, KC(0, [17, 5, 28], [0, 5, -10], 40, 0, 6, 0.004)),
    key(120, KC(120, [10, 3.5, 16], [0, 5.5, -10], 44, 0, 6, 0.006), 24),
  ],
  2: [
    key(196, KC(196, [8, 4.5, 3], [0, 7, -10], 42, 0, 3, 0.005)),
    key(300, KC(300, [6, 5.5, 0], [0, 8, -10], 46, 0, 3, 0.006), 18),
  ],
  3: [
    key(364, KC(364, [5.5, 2.6, 9], [0.5, 2, -1], 42, 0, 3, 0.005)),
    key(480, KC(480, [3.2, 2.4, 4.5], [0.5, 2.1, -2], 46, 0, 3, 0.007), 24),
  ],
  4: [
    key(594, KC(594, [-4, 4.5, -1], [-0.8, 4.3, -7.6], 42, 0, 3, 0.005)),
    key(700, KC(700, [-2, 4.3, -4], [-0.8, 4.3, -7.6], 46, 0, 3, 0.006), 24),
  ],
  5: [
    key(781, KC(781, [-3.5, 2.6, 11], [0.5, 2, 0], 40, 0, 4, 0.005)),
    key(890, KC(890, [2.5, 2.2, 7], [0.5, 2, 2], 44, 0, 4, 0.006), 24),
  ],
  6: [
    key(982, KC(982, [4.5, 1.6, 0], [0.5, 0.3, -7], 42, 0, 2, 0.005)),
    key(1040, KC(1040, [3.5, 1.2, -2.5], [0.5, 0.3, -7], 44, 0, 2, 0.005), 20),
  ],
  7: [
    key(1099, KC(1099, [13, 3, 24], [0, 5.5, -10], 38, 0, 6, 0.004)),
    key(1230, KC(1230, [18, 4.5, 30], [0, 6, -10], 36, 0, 6, 0.004), 30),
  ],
};
/** impact kicks: kuntilanak appears ("muncul", f ~601), laugh behind the ear (f ~930) */
export const KICKS: [number, number][] = [[602, 0.7], [930, 1.0]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, tree/flashlight 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 480 && f < 602) return { cInf: 12 }; // villager CU (fear)
  if (f >= 602 && f < 789) return { cInf: 12 }; // kuntilanak CU
  if (f >= 204 && f < 372) return { cInf: 8 }; // tree CU
  if (f >= 990 && f < 1107) return { cInf: 8 }; // flashlight CU
  if (f >= 120 && f < 204) return { cInf: 4 };
  if (f >= 789 && f < 990) return { cInf: 4 };
  return { cInf: 0 };
};
