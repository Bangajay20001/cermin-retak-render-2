// The Wewe Gombel Alun-Alun world: a moonlit town square (alun-alun) with a giant
// banyan tree, a small guard post + wooden bench, a parking area with a row of
// parked motors, and warm yellow square lamps. Harjo the night parking attendant
// sits on the bench; under the banyan sits the old woman, rocking a cloth bundle
// in her lap. Morning (F7) reuses the SAME set with golden light — no second set.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong/Ep 7): NO fog cards anywhere; NO
// held props EXCEPT the cloth bundle (koordinator exception, Ep 26 only — the
// bundle + hands move in ONE phase, PROP-ANCHOR RULE, never a fixed offset);
// NO beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm lamps), never fog cards. Wewe rig = long black hair to the
// ground + two big dark eyes (C15) + exactly two thick arms rocking the bundle
// in her lap (C14, hideArms — same sit-veil pattern as the pocong v2 / Ep 7 wewe).
// ANTI-TEMPLATE (Ajayy 2026-12-11 09:54): outdoor square + giant banyan + parking
// area — nothing like Ep 23 (old-building corridor), Ep 24 (hospital corridor)
// or Ep 25 (narrow boarding room).
import * as THREE from "three";
import { Pen, bodyFront, HARJO, WEWE, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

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

// ---- alun-alun layout: giant banyan at the back, small post + bench on the left,
// parking area on the right, Harjo's motor facing the banyan ----
// The banyan trunk stands at (0.8, -9.5); Wewe sits at its roots (0.8, -7.4).
// The post is at (-4.0, -5.0); the wooden bench in front of it (-2.8, -4.3),
// Harjo sits at (-2.8, 0, -4.0). Motor row along z -2.2 (x -0.4..2.4, facing -x);
// Harjo's motor at (2.7, -3.4), facing the banyan (-z), open seat with the doll.
const BERINGIN = { x: 0.8, z: -9.5 }; // giant banyan trunk centre
const WEWE_SPOT = { x: 0.8, z: -7.4 }; // Wewe sits on the ground among the roots
const POS = { x: -4.0, z: -5.0 }; // small guard post
const HARJO_MOTOR = { x: 2.7, z: -3.4 }; // Harjo's motor, facing the banyan
const MOTOR_ROW: { x: number; z: number; c: string }[] = [
  { x: -0.4, z: -2.2, c: "#a83a3a" },
  { x: 1.0, z: -2.2, c: "#3a6a9a" },
  { x: 2.4, z: -2.2, c: "#7a7a80" },
];
/** the bench's front edge sits at z -4.0, exactly like the old bench seat front (-4.025):
 *  the sitting card goes on the GROUND (SIT_Y = 0) just IN FRONT of the edge (SIT_Z = -4.0),
 *  so the sitting legs hang IN FRONT of the bench, never inside it (C10 — Ajayy 2026-12-10
 *  00:42-00:43: missing legs + clipping). Wewe sits on the GROUND under the banyan
 *  (hideLegs + veil to the ground — no legs to clip, same as the pocong hem). */
const BENCH = { x: -2.8, z: -4.3, seatY: 0.3 }; // wooden bench front reference (seat top 0.34)
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the bench front face (-4.05)
// Square lamp posts: L1 near the post, L2 by the banyan (stays ON all night — its yellow
// light falls on her face in F5), L3 in the parking area. In F2, L1 goes out at f200
// and L3 at f300 ("lampu-lampu alun-alun padam satu demi satu"); L2 + the post lamp
// are the last lights burning — that is why the banyan corner stays yellow.
const LAMP_L1 = { x: -5.5, z: -1.5 };
const LAMP_L2 = { x: 2.4, z: -7.6 }; // banyan lamp — the one that never goes out
const LAMP_L3 = { x: 4.8, z: -1.8 };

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
// Azimuth narrowed to -0.20 (from Ep 7's -0.35) so the moon sits inside the F1 wide
// (look swung left, az 8.3 deg): moon ~5.7 deg off-axis, ~19 deg above the look axis —
// fully in frame, halo unclipped. The light is the same single moon for the whole square (C13).
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the square warmly instead of
 *  leaving the whole scene in the banyan's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per house. */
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
/** paving: grey stone slabs with a darker grid + soft mottling (the square floor). */
const pavingTex = () => ctex("paving", 512, 512, (g, r) => {
  g.fillStyle = "#6a6a62"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = r() * 512, y = r() * 512, rad = 20 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(40,40,36,0.25)" : "rgba(150,150,140,0.20)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(30,30,28,0.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
});
/** tree canopy: flat mid-green (MeshBasicMaterial, unlit) — Lambert foliage lit by
 *  the low moon reads as a BLACK blob (same failure as Ep 7's banana leaves: the
 *  night grade already darkens everything, so the leaves need a flat mid-green
 *  to read as foliage at all). Two tones alternate per blob for depth. */
// (leafTex removed — flat greens read better at night; see above)
/** tree bark: dark base + vertical streaks — LIGHTENED vs Ep 21 (its trunk read
 *  as a black slab at night); the moon key + grade do the rest of the darkening. */
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#46543a"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(110,138,84,0.65)" : "rgba(28,38,20,0.65)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});
/** cylinder between two points (branch / trunk segment / aerial root), radius r. */
const branchGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r * 0.75, r, len, 8);
  g.translate(0, len / 2, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.applyQuaternion(quat);
  g.translate(a.x, a.y, a.z);
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private wewe = new Actor(this.root);
  private harjo = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLightBanyan: THREE.PointLight; private lampLightPos: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private canopy = new THREE.Group(); // banyan canopy — trembles softly in F3 only
  private lampGlowL1: THREE.Sprite; private lampGlowL2: THREE.Sprite; private lampGlowL3: THREE.Sprite;
  private lampGlowPos: THREE.Sprite;
  private lampBulbL1: THREE.Mesh; private lampBulbL2: THREE.Mesh; private lampBulbL3: THREE.Mesh; private lampBulbPos: THREE.Mesh;
  private seatLid = new THREE.Group(); // Harjo's motor seat lid (hinged at the rear) — open F7/F8
  private motorDoll = new THREE.Group(); // the cloth doll lying in the open seat (F7/F8 only)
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
    // warm lamps (night only; off in the golden morning) — the banyan lamp is the ONE
    // warm point by the tree in F5 ("cahaya lampu alun-alun yang kuning jatuh di wajah
    // perempuan itu"); the post lamp is Harjo's own light.
    this.lampLightBanyan = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLightBanyan.position.set(LAMP_L2.x, 2.6, LAMP_L2.z);
    R.add(this.lampLightBanyan);
    this.lampLightPos = new THREE.PointLight("#ff9e3e", 6, 12, 1.6);
    this.lampLightPos.position.set(POS.x, 2.0, POS.z + 0.6);
    R.add(this.lampLightPos);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + paved square floor ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const paveTex = pavingTex(); rep(paveTex, 6, 5);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(12, 10),
      lam("plaza", () => ({ map: paveTex, color: "#ffffff" })));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0.5, 0.01, -4.5); plaza.receiveShadow = true;
    R.add(plaza);
    // parking bay lines (flat white strips on the paving, never held, never lit)
    const lineM = new THREE.MeshBasicMaterial({ color: "#d8d8d0" });
    for (const lx of [-1.1, 0.3, 1.7, 3.1]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.005, 1.7), lineM);
      line.position.set(lx, 0.02, -2.2); line.castShadow = false;
      R.add(line);
    }
    const lineH = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.005, 0.07), lineM);
    lineH.position.set(1.0, 0.02, -3.05); lineH.castShadow = false;
    R.add(lineH);

    // ---- the giant banyan (hundred years old): thick bark trunk, wide canopy,
    // low branches + aerial roots hanging down + spreading surface roots ----
    // SHADOW (C13): the 8 m tree under a low moon would throw a ~20 m shadow across
    // the square toward the camera — the same failure mode as the hut posts
    // (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"). Trunk / branches / canopy
    // do NOT cast shadows; the bench + post still cast (short, attached).
    const barkM = lam("banyanBark", () => ({ map: barkTex(), color: "#ffffff" }));
    const leafMats = [
      new THREE.MeshBasicMaterial({ color: "#2e5a26" }),
      new THREE.MeshBasicMaterial({ color: "#3a6a2e" }),
    ];
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.6, 8, 10), barkM);
    trunk.position.set(BERINGIN.x, 4, BERINGIN.z); trunk.castShadow = false; trunk.receiveShadow = true;
    R.add(trunk);
    for (const [rx, rz, ry, rw] of [[0.7, -0.4, 0.22, 1.0], [-0.65, 0.35, 0.24, 0.9], [0.15, 0.7, 0.2, 0.8], [-0.2, -0.75, 0.18, 0.7], [0.9, 0.5, 0.16, 0.7]] as const) {
      const root = new THREE.Mesh(boxGeo(V(BERINGIN.x + rx - rw / 2, 0, BERINGIN.z + rz - 0.2), V(BERINGIN.x + rx + rw / 2, ry, BERINGIN.z + rz + 0.2)), barkM);
      root.castShadow = false; root.receiveShadow = true;
      R.add(root);
    }
    const br1 = new THREE.Mesh(branchGeo(new THREE.Vector3(BERINGIN.x, 5.2, BERINGIN.z), new THREE.Vector3(BERINGIN.x - 2.6, 6.4, BERINGIN.z + 0.8), 0.16), barkM);
    br1.castShadow = false; R.add(br1);
    const br2 = new THREE.Mesh(branchGeo(new THREE.Vector3(BERINGIN.x, 5.6, BERINGIN.z), new THREE.Vector3(BERINGIN.x + 2.8, 6.8, BERINGIN.z - 0.6), 0.16), barkM);
    br2.castShadow = false; R.add(br2);
    const br3 = new THREE.Mesh(branchGeo(new THREE.Vector3(BERINGIN.x, 6.2, BERINGIN.z), new THREE.Vector3(BERINGIN.x + 0.4, 7.4, BERINGIN.z + 1.6), 0.12), barkM);
    br3.castShadow = false; R.add(br3);
    // aerial roots hanging from the low branches (the banyan signature)
    for (const [ax, ay, az, len] of [[-1.6, 6.0, -8.9, 2.6], [2.2, 6.4, -9.8, 3.0], [0.2, 7.0, -8.2, 2.2]] as const) {
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, len, 6), barkM);
      ar.position.set(ax, ay - len / 2, az); ar.castShadow = false;
      R.add(ar);
    }
    const canopyBlobs: [number, number, number, number][] = [[0.8, 8.6, -9.5, 3.4], [-1.8, 7.8, -9.0, 2.4], [3.4, 8.0, -9.8, 2.6], [0.8, 9.8, -9.5, 2.2], [-0.6, 9.0, -8.2, 1.8], [2.2, 9.2, -10.6, 1.8]];
    canopyBlobs.forEach(([cx, cy, cz, r], ci) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMats[ci % 2]);
      c.position.set(cx, cy, cz); c.scale.y = 0.62; c.castShadow = false;
      this.canopy.add(c);
    });
    R.add(this.canopy);

    // ---- lamp posts (3 square lamps + the post lamp) ----
    const poleM = new THREE.MeshLambertMaterial({ color: "#2a2a2e" });
    const lampHeadM = new THREE.MeshLambertMaterial({ color: "#1a1a1e" });
    const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) });
    const mkLamp = (x: number, z: number) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), poleM);
      pole.position.set(0, 1.6, 0); pole.castShadow = false;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), poleM);
      arm.position.set(0.2, 3.15, 0); arm.castShadow = false;
      g.add(arm);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), lampHeadM);
      head.position.set(0.42, 3.22, 0); head.castShadow = false;
      g.add(head);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbM);
      bulb.position.set(0.42, 3.1, 0);
      g.add(bulb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
      glow.position.set(0.42, 3.1, 0); glow.scale.setScalar(2.4); glow.layers.set(NOINK);
      g.add(glow);
      g.position.set(x, 0, z);
      R.add(g);
      return { bulb, glow };
    };
    const l1 = mkLamp(LAMP_L1.x, LAMP_L1.z);
    this.lampBulbL1 = l1.bulb; this.lampGlowL1 = l1.glow;
    const l2 = mkLamp(LAMP_L2.x, LAMP_L2.z);
    this.lampBulbL2 = l2.bulb; this.lampGlowL2 = l2.glow;
    const l3 = mkLamp(LAMP_L3.x, LAMP_L3.z);
    this.lampBulbL3 = l3.bulb; this.lampGlowL3 = l3.glow;

    // ---- houses at the square's edge: dark, far, one warm window for depth ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, lit: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall, () => ({ map: plasterTex(), color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
      roof.position.set(0, h + 1.1, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      if (lit) {
        for (const wx of [-w / 4, w / 4]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
          win.position.set(wx, h * 0.5, d / 2 + 0.02);
          g.add(win);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(-15, -19, 0.15, 6, 3.5, 5, "#6a5a44", true);
    makeHouse(13, -21, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(21, -13, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- small guard post (pos kecil): 4 wooden posts, pitched roof, half back wall,
    // hanging warm lamp under the front roof edge ----
    const postWood = lam("postWood", () => ({ map: planksHD(), color: "#6a4a30" }));
    const postWoodDark = lam("postWoodDark", () => ({ map: planksHD(), color: "#4a3423" }));
    for (const [px, pz] of [[POS.x - 1.0, POS.z - 0.9], [POS.x + 1.0, POS.z - 0.9], [POS.x - 1.0, POS.z + 0.9], [POS.x + 1.0, POS.z + 0.9]] as const) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), postWoodDark);
      post.position.set(px, 1.1, pz); post.castShadow = false;
      R.add(post);
    }
    const backWall = new THREE.Mesh(boxGeo(V(POS.x - 1.0, 0, POS.z - 0.95), V(POS.x + 1.0, 1.6, POS.z - 0.85)), lam("posWall", () => ({ map: plasterTex(), color: "#8a7a5e" })));
    backWall.castShadow = false; backWall.receiveShadow = true;
    R.add(backWall);
    // pitched roof: two slabs + ridge (castShadow=false — a low-moon slab shadow would
    // land metres in front of the post as a floating band, the same defect as the stall slabs).
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.3), lam("posRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
    slab.position.set(POS.x - 0.3, 2.45, POS.z); slab.rotation.z = 0.28;
    slab.castShadow = false;
    R.add(slab);
    const slab2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.3), lam("posRoof2", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
    slab2.position.set(POS.x + 0.3, 2.45, POS.z); slab2.rotation.z = -0.28;
    slab2.castShadow = false;
    R.add(slab2);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 1.4), postWoodDark);
    ridge.position.set(POS.x, 2.62, POS.z); ridge.castShadow = false;
    R.add(ridge);
    // hanging lamp under the front roof edge (Harjo's own light)
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(POS.x, 2.15, POS.z + 0.6);
    R.add(cord);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    cap.position.set(POS.x, 1.98, POS.z + 0.6);
    R.add(cap);
    this.lampBulbPos = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulbPos.position.set(POS.x, 1.88, POS.z + 0.6);
    R.add(this.lampBulbPos);
    this.lampGlowPos = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlowPos.position.set(POS.x, 1.88, POS.z + 0.6); this.lampGlowPos.scale.setScalar(2.4); this.lampGlowPos.layers.set(NOINK);
    R.add(this.lampGlowPos);

    // ---- the wooden bench (seat y 0.30, top 0.34 = the sit height) ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.9, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 0.9, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    R.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.75, BENCH.z - 0.2], [BENCH.x + 0.75, BENCH.z - 0.2], [BENCH.x - 0.75, BENCH.z + 0.2], [BENCH.x + 0.75, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      R.add(leg);
    }
    // backrest: two posts + one plank (the bench reads as a bench, not a table)
    for (const lx of [BENCH.x - 0.8, BENCH.x + 0.8]) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), benchLegM);
      bp.position.set(lx, BENCH.seatY + 0.27, BENCH.z - 0.26); bp.castShadow = false;
      R.add(bp);
    }
    const back = new THREE.Mesh(boxGeo(V(BENCH.x - 0.9, BENCH.seatY + 0.42, BENCH.z - 0.3), V(BENCH.x + 0.9, BENCH.seatY + 0.58, BENCH.z - 0.22)), benchWood);
    back.castShadow = false;
    R.add(back);

    // ---- motors: one builder, side profile facing -x (front wheel at -x) ----
    // castShadow=false on every part: the moon is low, a motor would throw a long
    // ribbon across the paving and read as a blue band, not a shadow (same failure
    // mode as the stall posts/slabs).
    const mkMotor = (x: number, z: number, ry: number, bodyC: string) => {
      const g = new THREE.Group();
      const wheelM = new THREE.MeshLambertMaterial({ color: "#1a1a1c" });
      // Flat unlit body (MeshBasicMaterial): a Lambert motor body lit by the low moon
      // reads as a BLACK blob (same failure as the canopy) — flat colour reads as paint.
      const bodyM = new THREE.MeshBasicMaterial({ color: bodyC });
      const chromeM = new THREE.MeshLambertMaterial({ color: "#8d949c" });
      const seatM = new THREE.MeshLambertMaterial({ color: "#1e1e22" });
      for (const wx of [-0.55, 0.55]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), wheelM);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.28, 0); wheel.castShadow = false;
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 10), chromeM);
        hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.28, 0); hub.castShadow = false;
        g.add(hub);
      }
      const body = new THREE.Mesh(boxGeo(V(-0.5, 0.42, -0.09), V(0.6, 0.68, 0.09)), bodyM);
      body.castShadow = false;
      g.add(body);
      const tank = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bodyM);
      tank.position.set(-0.28, 0.68, 0); tank.scale.set(1.3, 0.8, 0.6); tank.castShadow = false;
      g.add(tank);
      const seat = new THREE.Mesh(boxGeo(V(-0.05, 0.68, -0.1), V(0.58, 0.78, 0.1)), seatM);
      seat.castShadow = false;
      g.add(seat);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), chromeM);
      bar.rotation.x = Math.PI / 2; bar.position.set(-0.52, 0.88, 0); bar.castShadow = false;
      g.add(bar);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: "#e8e0c0" }));
      lamp.position.set(-0.62, 0.6, 0); lamp.castShadow = false;
      g.add(lamp);
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
      return g;
    };
    for (const m of MOTOR_ROW) mkMotor(m.x, m.z, 0, m.c);
    // Harjo's motor: faces the banyan (-z), dark blue, with the OPENABLE seat + doll.
    const hm = mkMotor(HARJO_MOTOR.x, HARJO_MOTOR.z, -Math.PI / 2, "#4a7aaa");
    // The seat lid is hinged at the rear edge of the seat (local x 0.58, y 0.78):
    // closed it covers the seat; open (rotation.z 1.9) it stands up past vertical.
    // NOTE: mkMotor's seat is a plain box — the lid here is a second mesh drawn
    // over it, so the closed state reads as a normal seat and the open state
    // reveals the compartment below (the doll lies in it).
    this.seatLid.position.set(0.58, 0.78, 0);
    const lidMesh = new THREE.Mesh(boxGeo(V(-0.63, -0.025, -0.1), V(0, 0.025, 0.1)), new THREE.MeshLambertMaterial({ color: "#1e1e22" }));
    lidMesh.castShadow = false;
    this.seatLid.add(lidMesh);
    hm.add(this.seatLid);
    // the compartment under the lid (dark hollow, so the open seat does not read as solid)
    const comp = new THREE.Mesh(boxGeo(V(-0.02, 0.68, -0.09), V(0.55, 0.78, 0.09)), new THREE.MeshLambertMaterial({ color: "#0c0c0e" }));
    comp.castShadow = false;
    hm.add(comp);
    // the cloth doll LYING in the compartment, head toward the banyan (local -x),
    // face tilted up toward the viewer — the same face as the veil doll in F6
    // (little Bagas: round child's face + tiny straw cap + red cloth body).
    const dollBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.12), new THREE.MeshBasicMaterial({ color: "#c23a3a" }));
    dollBody.position.set(0.12, 0.04, 0);
    this.motorDoll.add(dollBody);
    const dollHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2c9a0" }));
    dollHead.position.set(-0.06, 0.06, 0);
    this.motorDoll.add(dollHead);
    const dollCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.035, 10), new THREE.MeshBasicMaterial({ color: "#c9a85a" }));
    dollCap.position.set(-0.06, 0.115, 0);
    this.motorDoll.add(dollCap);
    const eyeM = new THREE.MeshBasicMaterial({ color: "#221627" });
    for (const [ex, ey, ez] of [[-0.08, 0.1, -0.02], [-0.08, 0.1, 0.02]] as const) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), eyeM);
      eye.position.set(ex, ey, ez);
      this.motorDoll.add(eye);
    }
    // head propped up against the compartment's front edge, face tilted up-forward
    this.motorDoll.position.set(0.28, 0.8, 0);
    this.motorDoll.rotation.z = -0.45;
    this.motorDoll.visible = false;
    hm.add(this.motorDoll);
  }

  /** Harjo expressions per flight + frame (reactions land on the word) */
  private exprHarjo(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // sitting on the bench, nothing wrong yet
      case 2: return "neutral"; // calm night guard, lamps going out one by one
      case 3: return "nervous"; // hears the lullaby, leaves trembling, his son's name
      case 5: return f < 1550 ? "shock" : "nervous"; // heart pounding, then the face he knows
      case 7: return "neutral"; // morning, opens the seat, stares at the doll
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world at night, golden sun from behind the camera) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    const sunDir = light === "golden" ? SUN_DIR_GOLDEN : MOON_DIR;
    this.moon.position.copy(focus0).addScaledVector(sunDir, 220); this.moon.target.position.copy(focus0);
    const sc = this.moon.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.moon.shadow.bias = L.bias; this.moon.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, moon sprites, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showMoon = light === "night";
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- square lamps: L1 out from f200 in F2, L3 out from f300 in F2, L2 + post lamp
    // stay on all night; every lamp is off in the golden morning ----
    const night = light === "night";
    const l1On = night && (id === 1 || (id === 2 && f < 200));
    const l3On = night && (id === 1 || (id === 2 && f < 300));
    const l2On = night;
    this.lampGlowL1.material.opacity = l1On ? 0.9 : 0; this.lampBulbL1.visible = l1On;
    this.lampGlowL3.material.opacity = l3On ? 0.9 : 0; this.lampBulbL3.visible = l3On;
    this.lampGlowL2.material.opacity = l2On ? 0.9 : 0; this.lampBulbL2.visible = l2On;
    this.lampGlowPos.material.opacity = night ? 0.9 : 0; this.lampBulbPos.visible = night;
    this.lampLightBanyan.intensity = night ? 8 : 0;
    this.lampLightPos.intensity = night ? 6 : 0;
    // ---- banyan canopy: trembles SOFTLY in F3 only ("daun beringin bergetar pelan,
    // padahal angin tidak berembus" — a gentle shiver, never a gale) ----
    if (id === 3) {
      this.canopy.rotation.z = 0.012 * Math.sin(t * 1.4);
      this.canopy.rotation.x = 0.008 * Math.sin(t * 1.1 + 1);
    } else {
      this.canopy.rotation.z = 0;
      this.canopy.rotation.x = 0;
    }
    // ---- Harjo's motor seat: closed at night, OPEN in the morning (F7) and the
    // closing night (F8) — the doll lies in the open seat in both ----
    const seatOpen = id === 7 || id === 8;
    this.seatLid.rotation.z = seatOpen ? 1.9 : 0;
    this.motorDoll.visible = seatOpen;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof HARJO, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; dollFace?: boolean; rock?: number; rockX?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const rock = opts.rock ?? 0;
      const rockX = opts.rockX ?? 0;
      const key = `F|${outfit === WEWE ? "wew" : "har"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, doll: !!opts.dollFace, rock: q(rock, 24), rockX: q(rockX, 24) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // WEWE VEIL (Stok 50 Ep 7 — patokan C14/C15 + premis #7, pola pocong v2):
          // long black hair to the ground (crown ~y340, falling past the shoulders to
          // y~975), framing a pale face. The veil covers the WHOLE card — the bodyFront
          // face underneath (white bigEyes ovals) can never peek out from any angle.
          // The visible face is ONLY the two big DARK eyes drawn here (sit-mode
          // geometry: face centre ~y452 — the same coordinates as the pocong v2 veil,
          // because Wewe ALSO uses mode "sit" + hideLegs + hideArms).
          // Hair mass: crown + shoulders + body down to the ground.
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [448, 750], [430, 800], [440, 850], [420, 900], [430, 940], [410, 965], [300, 975], [190, 965], [170, 940], [180, 900], [160, 850], [170, 800], [152, 750], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES — no white
          // bigEyes underneath may show. A small sad mouth below the eyes.
          p.ell(300, 452, 62, 72, "#e8d5c0", 2.5);
          // hair strands falling over the face edges (framing, never covering the eyes)
          p.line([[238, 380], [232, 520]], "#0d0d12", 10, false);
          p.line([[362, 380], [368, 520]], "#0d0d12", 10, false);
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans.
          // Half-closed: the dark socket squashes vertically; fully closed: a dark lid
          // line replaces each eye; catchlight only while open.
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
          // sad mouth: a short downturned curve under the eyes
          p.stroke([[288, 512], [300, 518], [312, 512]], 3, "#5a1e28");
          // THE CLOTH BUNDLE in her lap — ROCKED, not held at a fixed offset
          // (koordinator exception, Ep 26 only — PROP-ANCHOR RULE): the bundle AND
          // the hands share ONE rock transform (rock, rockX — same phase, same
          // amplitude ratio), so the hands never leave the bundle however it moves.
          // The wrap lines never reach y 778 (the arms do).
          p.ell(300 + rockX, 740 + rock, 58, 44, "#8a7a5a", 3);
          p.line([[252 + rockX, 720 + rock], [348 + rockX, 720 + rock]], "#6a5a42", 3, false);
          p.line([[258 + rockX, 758 + rock], [342 + rockX, 758 + rock]], "#6a5a42", 3, false);
          p.dot(300 + rockX, 700 + rock, 6, "#6a5a42");
          // F6 ONLY: the doll's face on the bundle — a small round CHILD's face
          // with a tiny straw cap (little Bagas). Same face as the motor-seat
          // doll in F7/F8, so the twist + the morning payoff match.
          // POSITION: centred ON the bundle (y 745), NOT peeking from its top —
          // the top of the bundle sits behind the caption band (~64% frame), so
          // a face there is invisible (found in stills QC f1850/f2000).
          if (opts.dollFace) {
            p.ell(300 + rockX, 745 + rock, 26, 28, "#f2c9a0", 2.5);
            p.dot(291 + rockX, 741 + rock, 3, "#221627");
            p.dot(309 + rockX, 741 + rock, 3, "#221627");
            p.stroke([[295 + rockX, 758 + rock], [300 + rockX, 760 + rock], [305 + rockX, 758 + rock]], 2, "#5a1e28");
            p.poly([[278 + rockX, 722 + rock], [300 + rockX, 712 + rock], [322 + rockX, 722 + rock], [300 + rockX, 728 + rock]], "#c9a85a", 2);
          }
          // arms rocking the bundle (in front of the dress, on top of it) — the
          // wewe's ONLY arms. Drawn THICK (24u) with clear hand dots, so they read
          // as arms, not sticks — upper arm + forearm + hand, both curving in to the
          // bundle at y 778, exactly the pattern scripts/pre-render-check.py counts.
          // The hand dots ride the SAME rock as the bundle (PROP-ANCHOR): the contact
          // never breaks. COLOUR: pale skin #e8c9a8 — LIGHTER than the dark maroon
          // dress, so the arms READ against the body (hideArms: true suppresses
          // bodyFront's thin hanging pair in BOTH sit and stand mode — the "four
          // arms" defect, C14).
          p.line([[215, 600], [235 + rockX * 0.5, 700 + rock * 0.5], [262 + rockX, 778 + rock]], "#e8c9a8", 24);
          p.line([[385, 600], [365 + rockX * 0.5, 700 + rock * 0.5], [338 + rockX, 778 + rock]], "#e8c9a8", 24);
          p.dot(262 + rockX, 778 + rock, 12, "#e8c9a8");
          p.dot(338 + rockX, 778 + rock, 12, "#e8c9a8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Harjo: F1+F2 sits on the bench, F3 stands listening mid-square,
    // F7 stands by his motor in the morning ----
    // (F5 has NO Harjo: he leans in off-frame — placing him 2.2 m from the camera
    // made him loom ~70% and shoved the wewe to a small right-side figure)
    const showHarjo = id === 1 || id === 2 || id === 3 || id === 7;
    this.harjo.mesh.visible = showHarjo;
    if (showHarjo) {
      if (id === 1 || id === 2) {
        // sits on the wooden bench by his little post (legs hang in front of the
        // bench, feet on the paving — C10), guarding the motors
        place(this.harjo, BENCH.x, SIT_Y, SIT_Z, HARJO, this.exprHarjo(id, f), 51,
          { mode: "sit" });
      } else if (id === 3) {
        // stands by his bench, listening toward the banyan (nervous — the voice calls Bagas)
        place(this.harjo, -2.0, 0, -4.6, HARJO, this.exprHarjo(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else {
        // F7: stands by his motor in the golden morning, looking down at the open seat
        place(this.harjo, 2.0, 0, -3.9, HARJO, this.exprHarjo(id, f), 51,
          { mode: "stand", tilt: 8 });
      }
    }
    // ---- Wewe: F4 sits under the banyan rocking the bundle (reveal), F5 face
    // close-up (rock halves), F6 sits still while he sees the doll ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + dark dress, and the
    // card standing on the ground (y=0) reads as a figure SITTING ON THE GROUND —
    // the hem reaches the soil, no legs to clip (C10 does not apply to a ghost
    // whose lower body is hair + dress to the ground, like the pocong hem).
    const showWewe = id === 4 || id === 5 || id === 6;
    this.wewe.mesh.visible = showWewe;
    if (showWewe) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      // PROP-ANCHOR rock: one slow phase drives bundle + hands together.
      // F4 full rock (she is rocking the bundle like a baby), F5 half rock,
      // F6 still (the doll reveal must be readable, not swaying).
      const rockAmp = id === 4 ? 1 : id === 5 ? 0.5 : 0;
      const rockPh = Math.sin(t * 1.1);
      const dollFace = id === 6 && f >= 1820; // the twist: the bundle is a doll (from "boneka kain", f1823)
      place(this.wewe, WEWE_SPOT.x, sway, WEWE_SPOT.z, WEWE, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, dollFace, rock: rockAmp * 10 * rockPh, rockX: rockAmp * 6 * rockPh });
    }
    this.pool.flush();
    if (showWewe) this.wewe.bind();
    if (showHarjo) this.harjo.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-2.8, 1.0, -4.0); // Harjo on the bench
      case 3: return this.focus.set(-2.0, 1.0, -4.6); // Harjo listening
      case 4: return this.focus.set(0.8, 1.0, -7.4); // Wewe reveal
      case 5: return this.focus.set(0.8, 0.95, -7.4); // wewe face close-up
      case 6: return this.focus.set(0.8, 0.7, -7.4); // the bundle in her lap
      case 7: return this.focus.set(2.5, 0.85, -3.4); // Harjo + the open seat
      case 8: return this.focus.set(2.7, 0.85, -3.4); // the motor + doll sharp, banyan soft behind
      default: return this.focus.set(0, 2.0, -6); // F1 wide
    }
  }
}
