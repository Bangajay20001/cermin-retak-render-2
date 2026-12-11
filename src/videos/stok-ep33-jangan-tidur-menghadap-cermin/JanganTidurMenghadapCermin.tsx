// "Jangan Tidur Menghadap Cermin" — Stok 50 Ep 33, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep33-jangan-tidur-menghadap-cermin/): 222 kata, VO 94.87 s. Composition id `JanganTidurMenghadapCermin`.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { FlowShot, FlowStack, PostChain } from "./flow/FlowShot";
import { World } from "./world";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Captions } from "./CaptionLayer";
import { timeline, rig, TOTAL, dofAt, lightAt } from "./story";

const makeWorld = () => new World();
// Stills lokal: REMOTION_NO_DOF=1 mematikan DOF (SwiftShader timeout); farm tidak pernah set ini.
const NO_DOF = typeof process !== "undefined" && process.env?.REMOTION_NO_DOF === "1";

/** post chain: ink -> lens blur (pre+main) -> camera blur (FlowShot) -> bloom -> neutral tone -> grade.
 *  NO grain: the film grain made the whole image read blurry ("burik", Ajayy 2026-12-09 23:20) —
 *  ricksclips needs sharp edges, not noise. The grade follows the flight light: night for F1-F6/F8-F12/F14, golden for the F7/F13 mornings. */
const makePost = (scene: THREE.Scene, cam: THREE.PerspectiveCamera): PostChain => {
  const ink = new InkPass(scene, cam);
  const lens = new LensBlur();
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.55, intensity: 0.5 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.night, GRADE_STRENGTH.night);
  return {
    before: [ink, lens.pre, lens.main],
    after: [bloom, tone, grade],
    frame: ({ f, cam: c, focus }) => {
      lens.focus = c.position.distanceTo(focus);
      lens.cInf = NO_DOF ? 0 : dofAt(f).cInf;
      gradeFor(grade, lightAt(f));
    },
    dispose: () => {
      // NOTE: ink.dispose() intentionally NOT called: at layer-unmount time the InkPass instance
      // throws "ink.dispose is not a function" in the browser and kills the render at the first
      // dissolve (same lesson as Dutchman v2). The remaining disposes are guarded.
      const safe = (o: { dispose?: unknown }) => { if (typeof o.dispose === "function") (o as { dispose: () => void }).dispose(); };
      safe(lens); safe(bloom); safe(tone); safe(grade);
    },
  };
};

export const JanganTidurMenghadapCermin: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <FlowStack layers={timeline.layersAt(f)} background="#060f1e"
      render={(l) => <FlowShot id={l.id} alpha={l.alpha} rig={rig} timeline={timeline} makeWorld={makeWorld} makePost={makePost} />}>
      <Captions />
    </FlowStack>
  );
};

export const JANGAN_TIDUR_MENGHADAP_CERMIN_FRAMES = TOTAL;
