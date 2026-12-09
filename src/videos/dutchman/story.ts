// "Kapal Hantu Flying Dutchman" — remake with animator-kit (flow camera).
// Script + VO are reused from v1 (~/shorts/flying-dutchman/): 123 words, VO 44.47 s.
// Flights follow the v1 shots (S0-S8) re-timed to the word onsets in voice/words.json.
import { FPS, V3, key, KC, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 1350; // 45.0 s @ 30 fps (last word ends 44.35 s)
export const D0 = 0; // sea level
export type Light = "night";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..7 ----
// F1 hook: open sea, ghost ship establishing (words 0-6.8 s)
// F2 captain intro on deck (6.8-12.4 s)
// F3 storm + oath (12.4-20.1 s)
// F4 the curse: ship glowing, sailing forever (20.1-26.3 s)
// F5 omen wide -> letter close-up (26.3-33.0 s)
// F6 mirage diagram (33.0-36.9 s)
// F7 closing: ship into the fog + CTA (36.9-45.0 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 204, light: "night", place: "sea" },
  { id: 2, a: 204, b: 372, light: "night", place: "deck" },
  { id: 3, a: 372, b: 602, light: "night", place: "deck-storm" },
  { id: 4, a: 602, b: 789, light: "night", place: "sea" },
  { id: 5, a: 789, b: 990, light: "night", place: "deck" },
  { id: 6, a: 990, b: 1107, light: "night", place: "diagram" },
  { id: 7, a: 1107, b: 1350, light: "night", place: "sea-fog" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8 };
/** white flash at the end of the hook (F1 -> F2 cut) */
export const FLASH_AT = 204;

export const timeline = makeTimeline(FLIGHTS, XFADE);

// ---- camera keys: one per voice beat, on the word; KC carriers never stop ----
// Ship: length along X (-7..+7), deck y ~1.0, centred at (0, 0, -6). Captain at (1.5, 1.0, -5.2).
// Letter crewman at (0.8, 1.0, -4.2). Diagram board centre (60, 2.6, 0), facing +z.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [
    key(0, KC(0, [18, 4, 30], [0, 4, -6], 40, 0, 6, 0.004)),
    key(120, KC(120, [10, 2.5, 16], [0, 4.5, -6], 44, 0, 6, 0.006), 24),
  ],
  2: [
    key(196, KC(196, [1.5, 2.9, -0.5], [1.5, 2.6, -5.2], 42, 0, 3, 0.005)),
    key(300, KC(300, [0.6, 2.8, 0.8], [1.5, 2.7, -5.2], 46, 0, 3, 0.006), 18),
  ],
  3: [
    key(364, KC(364, [-4, 4.5, 8], [0, 3, -4], 40, 0, 6, 0.005)),
    key(480, KC(480, [2.5, 3.2, 1.5], [1.1, 2.8, -5.2], 44, 0, 4, 0.007), 24),
  ],
  4: [
    key(594, KC(594, [14, 2, 20], [0, 4, -6], 38, 0, 6, 0.004)),
    key(700, KC(700, [8, 1.8, 12], [0, 4.5, -6], 42, 0, 6, 0.006), 24),
  ],
  5: [
    key(781, KC(781, [16, 3, 22], [0, 4, -6], 38, 0, 6, 0.004)),
    key(900, KC(900, [0.2, 2.7, 1.2], [1.0, 2.4, -4.2], 44, 0, 3, 0.006), 24),
  ],
  6: [
    key(982, KC(982, [60, 2.6, 26], [60, 2.6, 0], 40, 0, 2, 0.004)),
    key(1040, KC(1040, [60, 2.6, 24], [60, 2.6, 0], 42, 0, 2, 0.005), 20),
  ],
  7: [
    key(1099, KC(1099, [12, 2.5, 18], [0, 4, -6], 38, 0, 6, 0.004)),
    key(1230, KC(1230, [20, 4, 30], [0, 5, -6], 36, 0, 6, 0.004), 30),
  ],
};
/** impact kicks: [frame, strength] — the oath lands on "hari kiamat" (f ~585) */
export const KICKS: [number, number][] = [[585, 1.0]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, diagram 6, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 204 && f < 372) return { cInf: 12 }; // captain CU
  if (f >= 480 && f < 602) return { cInf: 12 }; // oath CU
  if (f >= 900 && f < 990) return { cInf: 12 }; // letter CU
  if (f >= 990 && f < 1107) return { cInf: 6 }; // diagram board
  if (f >= 120 && f < 204) return { cInf: 4 };
  if (f >= 700 && f < 789) return { cInf: 4 };
  return { cInf: 0 };
};
