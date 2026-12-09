// "Kuntilanak Pohon Beringin Bagian 2: Senter yang Menyala Sendiri" — kartun 2D Remotion, gaya ricksclips (seperti Ep 1).
// Script + VO baru (~/shorts/kuntilanak-ep2/): 120 kata, VO 45.47 s. Composition id `KuntilanakEp2`.
// Render:  npx remotion render src/index.ts KuntilanakEp2 out/kuntilanak-ep2.mp4 --scale 0.5 (preview) / --scale 1 (final)
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { FlowShot, FlowStack, PostChain } from "./flow/FlowShot";
import { World } from "./world";
import { InkPass } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Captions } from "./CaptionLayer";
import { timeline, rig, TOTAL, FLASH_AT, dofAt } from "./story";

const makeWorld = () => new World();

/** post chain: ink -> lens blur (pre+main) -> camera blur (FlowShot) -> bloom -> neutral tone -> night grade -> grain */
const makePost = (scene: THREE.Scene, cam: THREE.PerspectiveCamera): PostChain => {
  const ink = new InkPass(scene, cam);
  const lens = new LensBlur();
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.55, intensity: 0.5 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.night, GRADE_STRENGTH.night);
  const grain = new GrainEffect();
  return {
    before: [ink, lens.pre, lens.main],
    after: [bloom, tone, grade, grain],
    frame: ({ f, cam: c, focus }) => {
      lens.focus = c.position.distanceTo(focus);
      lens.cInf = dofAt(f).cInf;
      gradeFor(grade, "night");
      grain.seed = f;
    },
    dispose: () => {
      // NOTE: ink.dispose() intentionally NOT called: at layer-unmount time the InkPass instance
      // throws "ink.dispose is not a function" in the browser and kills the render at the first
      // dissolve (same lesson as Dutchman v2). The remaining disposes are guarded.
      const safe = (o: { dispose?: unknown }) => { if (typeof o.dispose === "function") (o as { dispose: () => void }).dispose(); };
      safe(lens); safe(bloom); safe(tone); safe(grade); safe(grain);
    },
  };
};

export const KuntilanakEp2: React.FC = () => {
  const f = useCurrentFrame();
  // white flash on the hook -> tree cut (f 204), decaying over 6 frames
  const flash = f >= FLASH_AT && f < FLASH_AT + 6 ? 1 - (f - FLASH_AT) / 6 : 0;
  return (
    <FlowStack layers={timeline.layersAt(f)} background="#060f1e"
      render={(l) => <FlowShot id={l.id} alpha={l.alpha} rig={rig} timeline={timeline} makeWorld={makeWorld} makePost={makePost} />}>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Captions />
    </FlowStack>
  );
};

export const KUNTILANAK_EP2_FRAMES = TOTAL;
