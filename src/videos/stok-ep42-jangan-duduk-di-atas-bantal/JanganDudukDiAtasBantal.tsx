// "Jangan Duduk di Atas Bantal" — Stok 50 Ep 42, kartun 2D Remotion, gaya ricksclips.
// Naskah + VO buffer (~/shorts/stok-ep42-jangan-duduk-di-atas-bantal/): 228 kata,
// VO 93.34 s. Composition id `JanganDudukDiAtasBantal`.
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

/** Local stills on this CPU-only VM cannot afford the LensBlur DOF passes in
 *  SwiftShader (Ep 19 bisect 2026-12-11). Stills run with REMOTION_NO_DOF=1;
 *  the farm never sets it, so the shipped video keeps DOF. */
const NO_DOF = typeof process !== "undefined" && process.env?.REMOTION_NO_DOF === "1";

/** post chain: ink -> lens blur -> camera blur -> bloom -> neutral tone -> grade.
 *  NO grain (B3). Grade follows flight light: night F1-F14, golden pagi F15-F16. */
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
      const safe = (o: { dispose?: unknown }) => { if (typeof o.dispose === "function") (o as { dispose: () => void }).dispose(); };
      safe(lens); safe(bloom); safe(tone); safe(grade);
    },
  };
};

export const JanganDudukDiAtasBantal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <FlowStack layers={timeline.layersAt(f)} background="#060f1e"
      render={(l) => <FlowShot id={l.id} alpha={l.alpha} rig={rig} timeline={timeline} makeWorld={makeWorld} makePost={makePost} />}>
      <Captions />
    </FlowStack>
  );
};

export const JANGAN_DUDUK_DI_ATAS_BANTAL_FRAMES = TOTAL;
