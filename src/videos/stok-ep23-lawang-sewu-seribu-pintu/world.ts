// The Lawang Sewu world: a 10 m colonial corridor (tiled floor, plaster walls,
// stained-glass windows, hanging lamps, a row of tall wooden doors) ending in
// ONE door — the door that is always open — with a small room behind it where
// a pale soldier sits upright on a wooden chair, waiting to be thanked.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere (C1 TANPA
// kabut tetap berlaku Ep 23); NO held props (padlock hangs ON the door leaf,
// candle stands ON the small table — never in a hand, C2); NO beams/flashlights,
// so no NOINK cone risk at all. Night mood comes from LIGHT (corridor lamps +
// moon through stained glass). Rain in F1 is streaks ON the window glass + wet
// floor sheen — NOT mist cards. Serdadu rig = pola veil genderuwo/pocong
// (head cover + dua mata besar GELAP (C15) + tepat 2 lengan tebal (C14,
// hideArms)); his sit LEGS are drawn by bodyFront (hideLegs FALSE — C10, kaki
// duduk terlihat) because the veil covers only head + torso, not the legs.
import * as THREE from "three";
import { Pen, bodyFront, DEDI, SERDADU, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  close-up = 7-frame blink every ~1.2 s (half, 5x full, half — the closed state lasts long
 *  enough to READ in a still); wide = the old 4-frame blink every ~1.7 s (subtle, unchanged).
 *  Deterministic per character (seed phase) — no random, so frame-exact splicing is preserved. */
const BLINK: Record<BlinkProfile, { period: number; win: number; steps: number[] }> = {
  wide: { period: 1.7, win: 0.13, steps: [0.5, 1, 1, 0.5] },
  close: { period: 1.2, win: 0.233, steps: [0.5, 1, 1, 1, 1, 1, 0.5] },
};
const lidAt = (t: number, seed: number, profile: BlinkProfile = "wide") => {
  const { period, win, steps } = BLINK[profile];
  const c = (((t + seed * 0.37) % period) + period) % period;
  if (c >= win) return 0;
  return steps[Math.min(steps.length - 1, Math.floor(c / (win / steps.length)))];
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- corridor layout: x -2.2..2.2, z +8 (entrance, open) .. -2 (end wall), height 4.5 ----
// The end door (hinge x -0.55, z -2) opens INTO the small room behind (z -2..-6).
// The chair (BENCH) sits in that room at (0, -4.3); the serdadu sits at (0, 0, -4.0).
// Side doors repeat along both walls (the "seribu pintu" is ONE door whose state
// changes per flight, not 1000 doors). Stained-glass windows run up the left wall.
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // wooden chair in the room behind the end door
const SERDADU_POS = { x: 0, z: -4.0 }; // serdadu sitting on the chair
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the chair, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
/** end-door opening angle per flight (radians, 0 = closed, + = swings INTO the room):
 *  F1/F2 closed; F3/F4 a 20° crack (the door that is always open); F5–F7 wide open
 *  (the reveal); F8 closed again — locked FROM INSIDE (padlock hidden, see below). */
const DOOR_ANGLE: Record<number, number> = { 1: 0, 2: 0, 3: 0.35, 4: 0.35, 5: 1.48, 6: 1.48, 7: 1.48, 8: 0 };
/** sky overrides per time of day (all flights use the "night" light preset; senja/fajar
 *  are sky + lamp overrides, NOT the golden preset — golden is a warm sunset, wrong
 *  for a cold colonial dawn). 5 stops + 4 elevations, same shape as LOOK.*.sky. */
const SKY_DUSK = { c: ["#8a7a6a", "#7a6a72", "#4a5468", "#2a3648", "#1a2436"], e: [0, 3, 8, 16, 40] };
const SKY_DAWN = { c: ["#c8d8e8", "#a8bdd4", "#7a9ab8", "#4a6a8c", "#2a4460"], e: [0, 3, 8, 16, 40] };

const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("moonHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

/** colonial floor tiles: 4x4 checker per texture (each tile ~0.55 m at tile 2.2),
 *  dark/light stone with speckle + grout — the floor must read as TILE, not flat. */
const tileTex = () => ctex("floorTiles", 512, 512, (g, r) => {
  const cell = 128;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? "#3a3630" : "#4a4640";
    g.fillRect(i * cell, j * cell, cell, cell);
    for (let k = 0; k < 60; k++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,250,235,0.06)" : "rgba(0,0,0,0.10)";
      g.fillRect(i * cell + r() * cell, j * cell + r() * cell, 1 + r() * 3, 1 + r() * 3);
    }
  }
  g.strokeStyle = "rgba(20,16,12,0.6)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * cell); g.lineTo(512, i * cell); g.stroke();
  }
});
/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per wall. */
const plasterTex = () => ctex("plaster", 256, 256, (g, r) => {
  g.fillStyle = "#f2ede6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,80,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = r() * 256, y = r() * 256, rad = 20 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(90,70,50,0.08)" : "rgba(255,250,235,0.10)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private serdadu = new Actor(this.root);
  private dedi = new Actor(this.root);
  private lampBulbs: THREE.Mesh[] = [];
  private lampGlows: THREE.Sprite[] = [];
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private candleLight: THREE.PointLight;
  private candleFlame: THREE.Mesh; private candleGlow: THREE.Sprite;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private doorGroup = new THREE.Group(); // end door, hinged at (-0.55, 0, -2)
  private padlock = new THREE.Group(); // hangs ON the door leaf (child of doorGroup)
  private rain = new THREE.Group(); // rain streaks ON the window glass (F1 only)
  private rainStreaks: THREE.Mesh[] = [];
  private puddles = new THREE.Group(); // wet floor sheen (F1 only)
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.moonDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.5, 2.7, 3.2), fog: false, depthWrite: false }));
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.30, 0.36, 0.50), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.moonDisc.renderOrder = -0.5; this.moonHalo.renderOrder = 5;
    for (const m of [this.moonDisc, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#0a1830", "#070d16", 0.55);
    this.moon = new THREE.DirectionalLight("#d6e4ff", 2.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // corridor lamp light (ONE point light, repositioned per flight near the shot's lamp)
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(0, 3.4, 4);
    R.add(this.lampLight);
    // candle light in the room behind the end door (only when the door is open)
    this.candleLight = new THREE.PointLight("#ff9e3e", 2.5, 6, 1.8);
    this.candleLight.position.set(1.2, 1.0, -4.8);
    R.add(this.candleLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- exterior ground (seen through the open entrance end, F8) ----
    const extGround = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ color: "#1a2416" }));
    extGround.rotation.x = -Math.PI / 2; extGround.position.set(0, -0.02, 20); extGround.receiveShadow = false;
    R.add(extGround);

    // ---- corridor floor: tiled slab (the "slab" the pre-render checklist guards) ----
    // Flat (top y 0.02) so sitting cards (SIT_Y = 0) and chair legs stay planted;
    // castShadow=false (a ground plane has no meaningful shadow — and the pre-render
    // checklist requires this exact line, the "kotak biru" guard from Ep 6's roof slabs).
    const slab = new THREE.Mesh(boxGeo(V(-2.2, 0, -2), V(2.2, 0.02, 8), 2.2), lam("floorTiles", () => ({ map: tileTex(), color: "#ffffff" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // room floor (same tiles, behind the end door)
    const roomFloor = new THREE.Mesh(boxGeo(V(-2.2, 0, -6), V(2.2, 0.02, -2), 2.2), lam("floorTilesRoom", () => ({ map: tileTex(), color: "#cfc8b8" })));
    roomFloor.castShadow = false; roomFloor.receiveShadow = true;
    R.add(roomFloor);

    // ---- walls (plaster) + ceiling (dark planks) ----
    // SHADOW (C13): interior walls do NOT cast shadows — the moon is outside and the
    // corridor is lit by lamps; wall-cast shadows would only paint long blue bands
    // across the floor (the Ajayy 2026-12-10 02:02 defect class). The chair + doors
    // still cast short, attached shadows.
    const wallL = lam("wallL", () => ({ map: plasterTex(), color: "#b8a888" }));
    const wallR = lam("wallR", () => ({ map: plasterTex(), color: "#a89880" }));
    const wallEnd = lam("wallEnd", () => ({ map: plasterTex(), color: "#b0a080" }));
    const ceilM = lam("ceiling", () => ({ map: planksHD(), color: "#4a3423" }));
    const mkWall = (min: V3, max: V3, mat: THREE.Material) => {
      const w = new THREE.Mesh(boxGeo(V(min[0], min[1], min[2]), V(max[0], max[1], max[2])), mat);
      w.castShadow = false; w.receiveShadow = true;
      R.add(w);
      return w;
    };
    mkWall([-2.3, 0, -2], [-2.2, 4.5, 8], wallL); // left wall (corridor)
    mkWall([2.2, 0, -2], [2.3, 4.5, 8], wallR); // right wall (corridor)
    mkWall([-2.3, 0, -6], [-2.2, 4.5, -2], wallL); // left wall (room)
    mkWall([2.2, 0, -6], [2.3, 4.5, -2], wallR); // right wall (room)
    mkWall([-2.2, 0, -6.1], [2.2, 4.5, -6.0], wallEnd); // room back wall
    // end wall with the doorway (x -0.55..0.55, y 0..2.7): two segments + lintel
    mkWall([-2.2, 0, -2.1], [-0.55, 4.5, -2.0], wallEnd);
    mkWall([0.55, 0, -2.1], [2.2, 4.5, -2.0], wallEnd);
    mkWall([-0.55, 2.7, -2.1], [0.55, 4.5, -2.0], wallEnd);
    mkWall([-2.2, 4.5, -2], [2.2, 4.56, 8], ceilM); // corridor ceiling
    mkWall([-2.2, 4.5, -6], [2.2, 4.56, -2], ceilM); // room ceiling
    // wainscot strip along both corridor walls (dark wood, y 0..1.1) — colonial detail
    const wainsM = lam("wainscot", () => ({ map: planksHD(), color: "#5a4030" }));
    for (const [wx, w] of [[-2.19, 0.03], [2.16, 0.03]] as const) {
      const s = new THREE.Mesh(boxGeo(V(wx, 0, -2), V(wx + w, 1.1, 8)), wainsM);
      s.castShadow = false; s.receiveShadow = true;
      R.add(s);
    }

    // ---- side doors (closed, static — the repeated doors of the "seribu pintu") ----
    // Each: frame (jambs + lintel) + panel slightly proud of the wall + brass knob.
    const doorWoods = ["#8a6242", "#7a5238", "#96714e"];
    const mkSideDoor = (wallX: number, z: number, tone: string, flip: boolean) => {
      const g = new THREE.Group();
      const wood = lam("door" + tone, () => ({ map: planksHD(), color: tone }));
      const frameM = lam("doorFrame" + tone, () => ({ map: planksHD(), color: "#6a4a30" }));
      // panel: 1.05 wide (along z) x 2.55 high, 0.06 thick (along x)
      const panel = new THREE.Mesh(boxGeo(V(-0.03, 0, -0.525), V(0.03, 2.55, 0.525)), wood);
      // castShadow FALSE (QC batch 1, 2026-12-11): wall-flush panels cast long
      // moon-shadow bands across the corridor floor (C13 "pita biru"); the doors
      // need no contact shadow — they sit flush against the wall.
      panel.castShadow = false; panel.receiveShadow = true;
      g.add(panel);
      for (const dz of [-0.56, 0.56]) {
        const jamb = new THREE.Mesh(boxGeo(V(-0.05, 0, dz - 0.045), V(0.05, 2.65, dz + 0.045)), frameM);
        g.add(jamb);
      }
      const lintel = new THREE.Mesh(boxGeo(V(-0.05, 2.55, -0.6), V(0.05, 2.68, 0.6)), frameM);
      g.add(lintel);
      // two recessed panels (thin boxes proud of the leaf)
      for (const [y0, y1] of [[0.35, 1.15], [1.45, 2.25]] as const) {
        const rec = new THREE.Mesh(boxGeo(V(0.03, y0, -0.38), V(0.045, y1, 0.38)), frameM);
        g.add(rec);
      }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.9, 0.38) }));
      knob.position.set(flip ? -0.06 : 0.06, 1.05, 0.42);
      g.add(knob);
      g.position.set(wallX, 0, z);
      R.add(g);
    };
    mkSideDoor(-2.17, 5, doorWoods[0], false);
    mkSideDoor(-2.17, 2, doorWoods[1], false);
    mkSideDoor(-2.17, -1, doorWoods[2], false);
    mkSideDoor(2.17, 3.5, doorWoods[1], true);
    mkSideDoor(2.17, 0.5, doorWoods[0], true);

    // ---- stained-glass windows (left wall, tall) + transom over the end door ----
    // MeshBasic panes (unlit): they GLOW with moonlight/dawn — the coloured light of
    // the corridor. Mullions are thin dark bars. No glass transparency needed: the
    // panes themselves are the light.
    const GLASS = ["#a03030", "#3050a0", "#d8a030", "#3a7a4a", "#6a3a8a"];
    const mkWindow = (x: number, y0: number, y1: number, zc: number, w: number, cols: number, rows: number, alongZ: boolean) => {
      const g = new THREE.Group();
      const frameM = new THREE.MeshLambertMaterial({ color: "#2a2018" });
      const cw = w / cols, ch = (y1 - y0) / rows;
      let k = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const col = GLASS[(k + r) % GLASS.length]; k++;
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.03, ch - 0.03),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(col) }));
        if (alongZ) { pane.rotation.y = Math.PI / 2; pane.position.set(0, y0 + ch * (r + 0.5), -w / 2 + cw * (c + 0.5)); }
        else { pane.position.set(-w / 2 + cw * (c + 0.5), y0 + ch * (r + 0.5), 0); }
        g.add(pane);
      }
      // frame border + mullions
      const bar = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
        const b = new THREE.Mesh(boxGeo(V(px - sx / 2, py - sy / 2, pz - sz / 2), V(px + sx / 2, py + sy / 2, pz + sz / 2)), frameM);
        g.add(b);
      };
      if (alongZ) {
        bar(0.06, y1 - y0 + 0.1, 0.06, 0, (y0 + y1) / 2, -w / 2);
        bar(0.06, y1 - y0 + 0.1, 0.06, 0, (y0 + y1) / 2, w / 2);
        bar(0.06, 0.06, w + 0.1, 0, y0 - 0.03, 0);
        bar(0.06, 0.06, w + 0.1, 0, y1 + 0.03, 0);
        for (let c = 1; c < cols; c++) bar(0.05, y1 - y0, 0.05, 0, (y0 + y1) / 2, -w / 2 + cw * c);
        for (let r = 1; r < rows; r++) bar(0.05, 0.05, w, 0, y0 + ch * r, 0);
      } else {
        bar(w + 0.1, 0.06, 0.06, 0, y0 - 0.03, 0);
        bar(w + 0.1, 0.06, 0.06, 0, y1 + 0.03, 0);
        bar(0.06, y1 - y0 + 0.1, 0.06, -w / 2, (y0 + y1) / 2, 0);
        bar(0.06, y1 - y0 + 0.1, 0.06, w / 2, (y0 + y1) / 2, 0);
      }
      g.position.set(x, 0, zc);
      R.add(g);
    };
    mkWindow(-2.18, 2.3, 3.9, 4, 1.1, 3, 4, true);
    mkWindow(-2.18, 2.3, 3.9, 1, 1.1, 3, 4, true);
    mkWindow(-2.18, 2.3, 3.9, -1, 1.1, 3, 4, true);
    mkWindow(0, 2.85, 3.55, -2.0, 1.0, 3, 2, false); // transom over the end door
    // small room window (back wall, pale moonlight/dawn)
    const roomWin = new THREE.Group();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.36),
        new THREE.MeshBasicMaterial({ color: new THREE.Color((r + c) % 2 ? "#8ab0d8" : "#b8cfe8") }));
      pane.position.set(0.55 + c * 0.44, 2.5 + r * 0.4, 0);
      roomWin.add(pane);
    }
    roomWin.position.set(0, 0, -5.98);
    R.add(roomWin);

    // ---- hanging corridor lamps (cord + cap + bulb + glow) ----
    const lampCordM = new THREE.MeshLambertMaterial({ color: "#1a1a1a" });
    const lampCapM = new THREE.MeshLambertMaterial({ color: "#222226" });
    for (const [lx, lz] of [[0, 4], [0, 0], [0, -1.2]] as const) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), lampCordM);
      cord.position.set(lx, 4.05, lz);
      R.add(cord);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), lampCapM);
      cap.position.set(lx, 3.66, lz);
      R.add(cap);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
      bulb.position.set(lx, 3.56, lz);
      R.add(bulb);
      this.lampBulbs.push(bulb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75 }));
      glow.position.set(lx, 3.56, lz); glow.scale.setScalar(1.4); glow.layers.set(NOINK);
      R.add(glow);
      this.lampGlows.push(glow);
    }

    // ---- the END DOOR (hinged group) + padlock hanging on its leaf ----
    // Panel 1.1 x 2.6, hinge at local x 0 (world -0.55); opens INTO the room (+rotY).
    const endWood = lam("endDoor", () => ({ map: planksHD(), color: "#96683e" }));
    const endFrameM = lam("endDoorFrame", () => ({ map: planksHD(), color: "#6e4e30" }));
    const panel = new THREE.Mesh(boxGeo(V(0, 0, -0.03), V(1.1, 2.6, 0.03)), endWood);
    // castShadow FALSE (QC batch 1, 2026-12-11): same long moon-shadow band as the
    // side doors — the end door is wall-flush when closed and needs no casting.
    panel.castShadow = false; panel.receiveShadow = true;
    this.doorGroup.add(panel);
    for (const [y0, y1] of [[0.35, 1.15], [1.45, 2.25]] as const) {
      const rec = new THREE.Mesh(boxGeo(V(0.14, y0, 0.03), V(0.96, y1, 0.05)), endFrameM);
      this.doorGroup.add(rec);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.9, 0.38) }));
    knob.position.set(0.98, 1.05, 0.07);
    this.doorGroup.add(knob);
    // padlock: brass body + shackle, hanging on the leaf near the free edge (corridor side)
    // brass dimmed (QC batch 1): (1.9,1.5,0.55) bloomed into a glowing yellow blob at close range
    const brass = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.9, 0.38) });
    const lockBody = new THREE.Mesh(boxGeo(V(-0.05, -0.06, -0.015), V(0.05, 0.06, 0.015)), brass);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), brass);
    shackle.position.set(0, 0.06, 0);
    this.padlock.add(lockBody, shackle);
    this.padlock.position.set(0.95, 0.92, 0.08);
    this.doorGroup.add(this.padlock);
    this.doorGroup.position.set(-0.55, 0, -2);
    R.add(this.doorGroup);

    // ---- the wooden chair (BENCH) in the room + small table + candle ----
    const chairWood = lam("chairWood", () => ({ map: planksHD(), color: "#8a6242" }));
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(boxGeo(V(-0.28, BENCH.seatY - 0.04, BENCH.z - 0.275), V(0.28, BENCH.seatY + 0.04, BENCH.z + 0.275)), chairWood);
    seat.castShadow = true; seat.receiveShadow = true;
    chair.add(seat);
    for (const [lx, lz] of [[-0.24, -4.5], [0.24, -4.5], [-0.24, -4.1], [0.24, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, BENCH.seatY, lz + 0.04)), chairWood);
      leg.castShadow = true;
      chair.add(leg);
    }
    const back = new THREE.Mesh(boxGeo(V(-0.28, 0.34, -4.575), V(0.28, 1.15, -4.53)), chairWood);
    back.castShadow = true;
    chair.add(back);
    for (const sx of [-0.14, 0.14]) {
      const slat = new THREE.Mesh(boxGeo(V(sx - 0.03, 0.34, -4.575), V(sx + 0.03, 1.15, -4.53)), chairWood);
      chair.add(slat);
    }
    R.add(chair);
    // small table beside the chair + candle (static, never held)
    const table = new THREE.Group();
    const tableTop = new THREE.Mesh(boxGeo(V(0.95, 0.72, -5.05), V(1.45, 0.76, -4.55)), chairWood);
    tableTop.castShadow = true;
    table.add(tableTop);
    for (const [lx, lz] of [[1.0, -5.0], [1.4, -5.0], [1.0, -4.6], [1.4, -4.6]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.72, lz + 0.03)), chairWood);
      table.add(leg);
    }
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 8), new THREE.MeshLambertMaterial({ color: "#f2ede0" }));
    candle.position.set(1.2, 0.85, -4.8);
    table.add(candle);
    this.candleFlame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.6) }));
    this.candleFlame.position.set(1.2, 0.97, -4.8);
    table.add(this.candleFlame);
    this.candleGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.candleGlow.position.set(1.2, 0.97, -4.8); this.candleGlow.scale.setScalar(0.9); this.candleGlow.layers.set(NOINK);
    table.add(this.candleGlow);
    R.add(table);

    // ---- rain streaks ON the window glass (F1 only) + wet floor sheen ----
    // Streaks are thin vertical planes just inside the glass (x -2.15), animated
    // downward per frame — rain running down the pane, NOT mist cards (C1 safe:
    // no fog, no mist sprites, only opaque streak geometry on glass).
    const streakM = new THREE.MeshBasicMaterial({ color: "#a8c0d8", transparent: true, opacity: 0.35, depthWrite: false });
    for (const wz of [4, 1, -1]) {
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.55), streakM);
        s.rotation.y = Math.PI / 2;
        s.rotation.z = 0.12;
        s.position.set(-2.15, 2.5 + (i % 4) * 0.35, wz - 0.4 + (i * 0.11) % 0.8);
        s.userData.baseY = s.position.y;
        s.userData.ph = i * 0.37;
        this.rainStreaks.push(s);
        this.rain.add(s);
      }
    }
    R.add(this.rain);
    const puddleM = new THREE.MeshBasicMaterial({ color: "#6a8ab0", transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [px, pz, pw, pd] of [[-1.4, 3.5, 0.7, 0.4], [-1.2, 0.5, 0.55, 0.35], [-1.5, -1.2, 0.6, 0.3]] as const) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleM);
      p.rotation.x = -Math.PI / 2;
      p.scale.set(pw, pd, 1);
      p.position.set(px, 0.03, pz);
      this.puddles.add(p);
    }
    R.add(this.puddles);
  }

  /** Dedi expressions per flight + frame (reactions land on the word) */
  private exprDedi(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // hook: walks in, nothing wrong yet
      case 2: return "neutral"; // counting doors, routine night
      case 4: return "nervous"; // stands before the door till midnight, staring at his own padlock
      case 5: return "shock"; // the fourth night: someone is SITTING behind the door
      case 7: return "relief"; // "Terima kasih." — he understands, and says it
      case 8: return "nervous"; // morning: the door is locked… from the INSIDE
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world, frozen per frame) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    this.moon.position.copy(focus0).addScaledVector(MOON_DIR, 220); this.moon.target.position.copy(focus0);
    const sc = this.moon.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.moon.shadow.bias = L.bias; this.moon.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, moon sprites, clouds ----
    // Time-of-day overrides (anti-template): F1 SENJA, F8 FAJAR DINGIN — same night
    // preset, different sky stops + lamp state. The generic night sky is applied
    // first, then overridden per flight (never mist/fog cards — C1).
    const skyPal = id === 1 ? SKY_DUSK : id === 8 ? SKY_DAWN : K.sky;
    const su = this.skyMat.uniforms;
    skyPal.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = skyPal.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    // moon: only on the true night flights (not yet up at dusk, gone by dawn)
    const showMoon = id >= 2 && id <= 7;
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- corridor lamps: on at dusk + night, OFF at dawn (F8) ----
    // F1 dusk: lamps on but dimmer (the dusk sky still gives light); F8: off.
    const lampOn = id === 8 ? 0 : id === 1 ? 0.6 : 1;
    for (const glow of this.lampGlows) {
      glow.visible = lampOn > 0;
      (glow.material as THREE.SpriteMaterial).opacity = 0.75 * lampOn;
    }
    for (const bulb of this.lampBulbs) {
      (bulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.45 * lampOn, 0.45 * lampOn);
    }
    // ONE point light, moved to the lamp nearest the shot's focus
    const lampZ = id === 1 ? 4 : id === 2 ? 0.5 : id === 8 ? 0 : -1.2;
    this.lampLight.position.set(0, 3.4, lampZ);
    this.lampLight.intensity = id === 8 ? 0 : 8 * lampOn;
    // ---- dawn hemi lift (F8): cold pale light through the windows, lamps dead ----
    if (id === 8) {
      this.hemi.color.set("#b8cfe8"); this.hemi.groundColor.set("#5a6a7a"); this.hemi.intensity = 1.0;
    }
    // ---- dusk hemi lift (F1): the corridor reads too black at dusk otherwise ----
    if (id === 1) {
      this.hemi.intensity = 1.0;
    }
    // ---- end door angle + padlock (locked FROM INSIDE in F8: no padlock on the corridor side) ----
    this.doorGroup.rotation.y = DOOR_ANGLE[id] ?? 0;
    this.padlock.visible = id !== 8;
    // ---- candle in the room: only while the door stands open (F5–F7) ----
    const roomOpen = id === 5 || id === 6 || id === 7;
    this.candleLight.intensity = roomOpen ? 2.5 : 0;
    this.candleFlame.visible = roomOpen;
    this.candleGlow.visible = roomOpen;
    // ---- rain on the glass + wet floor: F1 (dusk rain) only ----
    this.rain.visible = id === 1;
    if (id === 1) {
      for (const s of this.rainStreaks) {
        s.position.y = s.userData.baseY - ((t * 0.9 + s.userData.ph) % 1.4);
      }
    }
    this.puddles.visible = id === 1;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DEDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === SERDADU ? "ser" : "ded"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SERDADU VEIL (Stok 50 Ep 23 — patokan C14/C15 + premis #23):
          // the ghost is a PALE soldier in a faded old uniform. bodyFront already
          // draws the right uniform + sit legs (hideLegs FALSE — C10, kaki duduk
          // TERLIHAT), so the veil covers ONLY the head: a pale head-cover that
          // hides bodyFront's white bigEyes face underneath (the visible face is
          // ONLY the two big DARK eyes drawn here — sit-mode geometry: crown
          // ~y352, face centre ~y463, the same coordinates as the pocong v2 veil).
          // The cap band on top marks the old uniform cap. Below y ~590 the
          // bodyFront uniform (jacket + buttons) shows as-is.
          // HEAD COVER (pale faded khaki #8a8272 — the uniform, sun-bleached)
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [408, 420], [405, 460], [410, 500], [400, 540], [390, 580], [380, 592], [220, 592], [210, 580], [200, 540], [195, 500], [190, 460], [192, 420]], "#8a8272", 4);
          // CAP BAND (old uniform cap, darker #5a5348) + small badge
          p.poly([[212, 358], [388, 358], [384, 330], [300, 316], [216, 330]], "#5a5348", 2.5);
          p.dot(300, 338, 4, "#b0a888");
          // FACE (C15): TWO BIG DARK EYES on the pale head — no mouth.
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans
          // (the `blink` value computed in place() is already in scope here, and already
          // in the pool cache key). Half-closed: the dark socket squashes vertically;
          // fully closed: a dark lid line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#221627");
            p.stroke([[322, 452], [362, 452]], 5, "#221627");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#221627", 2.5);
            p.ell(342, 452, 22, eyeRy, "#221627", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // ARMS RESTING ON THE KNEES (in front of the uniform, on top of it) — the
          // serdadu's ONLY arms. Drawn THICK (24u) with clear hand dots, so they
          // read as arms, not sticks — upper arm + forearm + hand, both resting
          // down to y 778, exactly the pattern scripts/pre-render-check.py counts.
          // COLOUR: faded uniform #8a8272 — the same pale khaki as the head cover,
          // so the arms READ as part of the uniform. hideArms: true suppresses
          // bodyFront's thin hanging pair (5,2u) in BOTH sit and stand mode
          // (toon.ts gate) — the "four arms" defect (C14).
          p.line([[210, 610], [200, 700], [196, 778]], "#8a8272", 24);
          p.line([[390, 610], [400, 700], [404, 778]], "#8a8272", 24);
          p.dot(196, 778, 12, "#8a8272");
          p.dot(404, 778, 12, "#8a8272");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Dedi: F1 standing at the far end (small, hook wide), F2 by the side door,
    // F4 before the end door (tilt 8 = staring down at the padlock), F5 two-shot
    // (shock), F7 "Terima kasih" (relief), F8 dawn in the corridor. Absent F3 + F6. ----
    const showDedi = id === 1 || id === 2 || id === 4 || id === 5 || id === 7 || id === 8;
    this.dedi.mesh.visible = showDedi;
    if (showDedi) {
      if (id === 1) {
        place(this.dedi, -1.1, 0, -1.0, DEDI, this.exprDedi(id, f), 51, { mode: "stand" });
      } else if (id === 2) {
        place(this.dedi, -0.9, 0, 1.0, DEDI, this.exprDedi(id, f), 51, { mode: "stand" });
      } else if (id === 4) {
        place(this.dedi, 0, 0, -0.6, DEDI, this.exprDedi(id, f), 51, { mode: "stand", tilt: 8 });
      } else if (id === 5) {
        // Dedi stands clear of the F5 sightline (QC batch 1: the old -0.9 spot put
        // his card's edge inside the frame) — he is NOT visible in F5; his reaction is F7.
        place(this.dedi, -1.3, 0, -0.6, DEDI, this.exprDedi(id, f), 51, { mode: "stand" });
      } else if (id === 7) {
        place(this.dedi, 0.2, 0, -0.8, DEDI, this.exprDedi(id, f), 51, { mode: "stand" });
      } else {
        place(this.dedi, 0.6, 0, 1.0, DEDI, this.exprDedi(id, f), 51, { mode: "stand" });
      }
    }
    // ---- Serdadu: sits UPRIGHT on the wooden chair behind the end door (F5, F6, F7) ----
    // NOTE: mode "sit" + hideArms: true is DELIBERATE (see veil comment above):
    // the veil draws the only pair of arms (thick, on the knees); the hidden sit
    // torso is the uniform itself; the sit LEGS are drawn by bodyFront (hideLegs
    // FALSE — C10) and hang in front of the chair, feet on the floor. His sway
    // is a gentle breathing of the waiting guard.
    const showSerdadu = id === 5 || id === 6 || id === 7;
    this.serdadu.mesh.visible = showSerdadu;
    if (showSerdadu) {
      const sway = 0.03 * Math.sin(t * 1.1); // the old guard breathes / waits, very still
      place(this.serdadu, SERDADU_POS.x, SIT_Y + sway, SERDADU_POS.z, SERDADU, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: false, hideArms: true, scale: 1.0 });
    }
    this.pool.flush();
    if (showSerdadu) this.serdadu.bind();
    if (showDedi) this.dedi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.6, 1.2, 0.6);
      case 3: return this.focus.set(0, 1.4, -2.0);
      case 4: return this.focus.set(-0.2, 1.2, -1.5);
      case 5: return this.focus.set(-0.2, 1.3, -4.0);
      case 6: return this.focus.set(0, 1.25, -4.0);
      case 7: return this.focus.set(0.2, 1.2, -1.2);
      case 8: return this.focus.set(0.3, 1.2, 2.0);
      default: return this.focus.set(0, 1.5, -2);
    }
  }
}
