// The Kereta Hantu world: a moonlit railway level crossing at the village edge —
// a little crossing-keeper hut (gardu) with a bench and a warm lamp, two steel rails
// on a ballast bed with sleepers, a red-white barrier that lowers itself, a wall clock
// whose hands stopped at midnight, Pak Sardi the keeper, and a ghost conductor in an
// old uniform (two big eyes + exactly two arms) who shows Sardi his stopped pocket watch.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO fog cards anywhere; NO held props (the pocket
// watch is drawn IN the conductor's 2D card in F5 and lies ON the hut table in F7-F8,
// never in a hand); NO beams/flashlights, so no NOINK cone risk at all. Night mood comes
// from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, SARDI, KONDEKTUR, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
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

// ---- crossing layout: little keeper hut (gardu) over the bench, rails in front ----
const HUT = { x: 0, z: -6 }; // gardu centre (kept name HUT: canopy + lamp anchors reuse it)
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const SARDI_X = -0.55, KONDEKTUR_X = 0.55; // seats on the bench
/** the track: ballast bed + sleepers + two steel rails running along X in front of
 *  the hut (z ~0); the dirt road crosses them from the camera toward the hut. */
const RAIL_Z = [-0.9, 0.7]; // the two steel rails (Ep 3 pattern)
/** the barrier (palang pintu): post at the roadside + striped arm that rotates down.
 *  Angle 0 = arm horizontal (DOWN, blocking the road); ~1.48 rad = arm UP (85 deg). */
const BARRIER = { x: -2.0, z: -0.3, pivotY: 1.1, armLen: 4.4 };
/** the low stone kerb at the far side of the track where the conductor sits in F5
 *  (front face z 2.45 — the sit card goes just in front of it, like SIT_Z at the bench). */
const KERB = { z: 2.3 };
/** the hut wall clock (hands stopped at midnight) on the gardu back wall. */
const CLOCK = { x: -0.9, y: 2.0, z: -7.1 };
/** the hut table (pocket watch lies ON it in F7-F8). */
const TABLE = { x: 0.9, z: -5.6 };
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. The old SIT_Y = seatY - 0.095 put the card THROUGH
 *  the seat box: Joko/Budi's thin sit legs were occluded by the seat (no legs at all)
 *  and the pocong's feet poked out below the bundle, piercing the plank. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
const PATH_X = 0.5;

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

/** dirt road texture (Ajayy 2026-12-09: the old flat brown plane read as a floating plank).
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the 20 m path):
 *  warm brown base, soft earth mottling, two darker wheel tracks, pebbles, grass
 *  encroaching at the edges + a dark contact strip where the dirt meets the grass. */
const dirtTex = () => ctex("dirtPath", 512, 1024, (g, r) => {
  g.fillStyle = "#4a3423"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 26; i++) { // large soft mottling, darker + lighter earth
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 90, dark = r() > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(46,30,16,0.35)" : "rgba(122,90,55,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (const cx of [143, 369]) { // two wheel tracks running lengthwise, slightly wavy
    for (const [lw, col] of [[34, "rgba(38,24,12,0.5)"], [12, "rgba(20,12,6,0.35)"]] as const) {
      g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
      for (let y = 0; y <= 1024; y += 64) { const x = cx + Math.sin(y * 0.01 + cx) * 8; y === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 500; i++) { // pebbles
    const x = 20 + r() * 472, y = r() * 1024, rad = 1 + r() * 3.5;
    g.fillStyle = r() > 0.5 ? "rgba(190,160,120,0.55)" : "rgba(30,20,10,0.5)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 260; i++) { // grass encroaching at the edges
    const left = r() > 0.5;
    const x = left ? r() * 46 : 512 - r() * 46, y = r() * 1024;
    g.fillStyle = r() > 0.5 ? "rgba(96,140,60,0.7)" : "rgba(60,96,40,0.7)";
    g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, 7); g.fill();
  }
  for (const [a, b] of [[0, 26], [512, 486]] as const) { // dark contact strip along both edges
    const gr = g.createLinearGradient(a, 0, b, 0);
    gr.addColorStop(0, "rgba(20,14,8,0.55)"); gr.addColorStop(1, "rgba(20,14,8,0)");
    g.fillStyle = gr; g.fillRect(Math.min(a, b), 0, 26, 1024);
  }
});
/** trapezoid dirt path with irregular edges: 3.6 m wide near, 1.6 m far (forced perspective),
 *  7 stations from z +8 to z -12, UV u across / v along (2 texture repeats). */
const pathGeo = () => {
  const N = 7, z0 = 8, z1 = -12, w0 = 3.6, w1 = 1.6;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let s = 7 * 9301 + 49297; const rr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), z = z0 + (z1 - z0) * u, w = w0 + (w1 - w0) * u;
    const j = (i === 0 || i === N - 1) ? 0 : (rr() - 0.5) * 0.5;
    pos.push(PATH_X - w / 2 + j, 0, z, PATH_X + w / 2 + j * 0.7, 0, z);
    uv.push(0, u * 2, 1, u * 2);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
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
/** tree canopy: dark green base + leaf-cluster blobs (lighter + darker), reads as foliage at distance. */
const leafTex = () => ctex("leafClust", 256, 256, (g, r) => {
  g.fillStyle = "#16240f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    const x = r() * 256, y = r() * 256, rad = 6 + r() * 18;
    g.fillStyle = r() > 0.5 ? "rgba(46,84,28,0.55)" : "rgba(8,18,6,0.55)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(120,170,70,0.35)";
    g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 4, 0, 7); g.fill();
  }
});
/** tree bark: dark base + vertical streaks. */
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#1a2416"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(52,72,40,0.6)" : "rgba(8,12,6,0.6)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private konduktur = new Actor(this.root);
  private sardi = new Actor(this.root);
  private lampBulb: THREE.Mesh; // warm lamp under the gardu roof
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private barrierArm: THREE.Group; // the striped barrier arm, rotates down/up per flight
  private tableWatch = new THREE.Group(); // pocket watch lying ON the hut table (F7-F8)
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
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
    // warm lamp light over the bench (night flights only; off in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(0, 2.3, -4.4);
    R.add(this.lampLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path to the gardu ----
    // grassHD at rep 160 (10 m/tile): tufts + mottling read at wide distance AND inside the
    // moon shadow — at rep 30 (53 m/tile) the shadowed ground was one flat blue slab (Ajayy 23:20).
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    // dirt path: trapezoid with perspective + dirt texture (pebbles, wheel tracks, grass edges),
    // lit by the night two-tone shader like the grass — the old flat unlit brown plane read as a
    // floating plank (Ajayy 2026-12-09 23:20). Receives the moon shadow like the ground.
    // The road crosses the rails: the ballast bed covers its middle stretch (the road
    // disappears under the track bed and reappears — like a real crossing).
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);
    // ---- the track (Ep 3 pattern): ballast bed + sleepers + two steel rails along X ----
    const ballastM = new THREE.MeshLambertMaterial({ color: "#33302c" });
    const ballast = new THREE.Mesh(boxGeo(V(-30, -0.05, -1.4), V(30, 0.06, 1.3)), ballastM);
    ballast.receiveShadow = true;
    R.add(ballast);
    const sleeperM = new THREE.MeshLambertMaterial({ color: "#2a2118" });
    for (let sx = -20; sx <= 20; sx += 0.7) {
      const sl = new THREE.Mesh(boxGeo(V(sx - 0.14, 0.06, -1.1), V(sx + 0.14, 0.11, 1.0)), sleeperM);
      R.add(sl);
    }
    const railM = new THREE.MeshLambertMaterial({ color: "#9aa0a8" });
    for (const rz of RAIL_Z) {
      const rail = new THREE.Mesh(boxGeo(V(-30, 0.11, rz - 0.06), V(30, 0.19, rz + 0.06)), railM);
      R.add(rail);
    }
    // ---- the low stone kerb at the far side of the track (the conductor's F5 seat) ----
    const kerbM = lam("kerb", () => ({ map: plasterTex(), color: "#7a7a72" }));
    const kerb = new THREE.Mesh(boxGeo(V(-3, 0, KERB.z - 0.15), V(3, 0.35, KERB.z + 0.15)), kerbM);
    kerb.receiveShadow = true;
    R.add(kerb);

    // ---- the barrier (palang pintu): post + striped arm on a pivot ----
    // The arm NEVER casts a shadow (C13 precedent: a long thin caster throws a ribbon).
    const barrierPostM = lam("barrierPost", () => ({ map: planksHD(), color: "#8a6242" }));
    const barrierPost = new THREE.Mesh(boxGeo(V(BARRIER.x - 0.09, 0, BARRIER.z - 0.09), V(BARRIER.x + 0.09, 1.25, BARRIER.z + 0.09)), barrierPostM);
    barrierPost.castShadow = false;
    R.add(barrierPost);
    const barrierBase = new THREE.Mesh(boxGeo(V(BARRIER.x - 0.25, 0, BARRIER.z - 0.25), V(BARRIER.x + 0.25, 0.18, BARRIER.z + 0.25)),
      new THREE.MeshLambertMaterial({ color: "#5a5a56" }));
    R.add(barrierBase);
    this.barrierArm = new THREE.Group();
    this.barrierArm.position.set(BARRIER.x + 0.1, BARRIER.pivotY, BARRIER.z);
    const stripeRed = new THREE.MeshLambertMaterial({ color: "#b03028" });
    const stripeWhite = new THREE.MeshLambertMaterial({ color: "#f2ede0" });
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(BARRIER.armLen / 8, 0.18, 0.08), i % 2 === 0 ? stripeRed : stripeWhite);
      seg.position.set((i + 0.5) * (BARRIER.armLen / 8), 0, 0);
      seg.castShadow = false;
      this.barrierArm.add(seg);
    }
    const pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12),
      new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
    pivotCap.rotation.x = Math.PI / 2;
    this.barrierArm.add(pivotCap);
    R.add(this.barrierArm);

    // ---- the gardu over the bench: 4 posts, pitched roof, FULL back wall (open front) ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    // Unlike Ep 2's shelter half-wall, the gardu is a small hut: its back wall runs full height
    // (y 0..2.9) so the wall clock can hang on it facing the camera.
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the posts do NOT
    // cast shadows. Each 2.9 m post threw a 9.1 m moon shadow across the foreground
    // (moon elevation only 17.6 deg) and the four ribbons fanned across the ground in
    // screen space, reading as blue tape, not as shadows — the same failure mode as the
    // roof slabs (castShadow=false, Ajayy 23:20). The back wall + bench still cast
    // (short, attached contact shadows), so the gardu stays grounded. The shadow COLOUR
    // itself is fixed in lights.ts (night lift) + grade.ts (GRADE_NIGHT tintS).
    for (const [px, pz] of [[-2.2, -7.2], [2.2, -7.2], [-2.2, -4.8], [2.2, -4.8]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 2.9, pz + 0.09)), woodM);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    const backWall = new THREE.Mesh(boxGeo(V(-2.2, 0, -7.29), V(2.2, 2.9, -7.11)), woodM);
    backWall.castShadow = true; backWall.receiveShadow = true;
    R.add(backWall);
    // gable roof: two slabs meeting at the ridge (z -6, y 3.7), eaves y 2.9
    // NOTE (Ajayy 23:20, "kotak biru"): the slabs do NOT cast shadows. Their low-moon shadow
    // is a ~10 m parallelogram that lands metres in front of the hut with a lit gap between —
    // it reads as a floating blue slab, not a shadow. Posts / back wall / bench / houses still
    // cast (small, attached) shadows.
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 2.1), roofM);
      slab.position.set(0, 3.3, HUT.z + s * 0.9);
      slab.rotation.x = s * 0.418;
      slab.castShadow = false;
      R.add(slab);
    }
    const ridge = new THREE.Mesh(boxGeo(V(-2.8, 3.62, -6.12), V(2.8, 3.78, -5.88)), woodDark);
    R.add(ridge);
    // hanging lamp under the roof front edge (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.62, -4.5);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.52, -4.5);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.9, -4.5);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(0, 2.52, -4.5); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---- the wall clock on the gardu back wall: white face, dark rim, BOTH hands
    // pointing straight up — stopped at midnight (12:00). No text is drawn on it:
    // the narration reads the stopped hands (small 3D text would not read — same call
    // as Ep 2's wooden marker / Ep 3's schedule board). ----
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshLambertMaterial({ color: "#e8e2d2" }));
    clockFace.position.set(CLOCK.x, CLOCK.y, CLOCK.z);
    R.add(clockFace);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 8, 24), new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
    clockRim.position.set(CLOCK.x, CLOCK.y, CLOCK.z);
    R.add(clockRim);
    const handM = new THREE.MeshBasicMaterial({ color: "#1a1a1a" });
    const hourHand = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.14), handM);
    hourHand.position.set(CLOCK.x, CLOCK.y + 0.07, CLOCK.z + 0.01); // pointing up = 12
    R.add(hourHand);
    const minHand = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.2), handM);
    minHand.position.set(CLOCK.x, CLOCK.y + 0.1, CLOCK.z + 0.01); // pointing up = 00 minutes
    R.add(minHand);
    // ---- the hut table (F7-F8): small wooden table inside the gardu; the old pocket
    // watch lies ON it (never in a hand — lock C2). ----
    const tableM = lam("tableWood", () => ({ map: planksHD(), color: "#a08055" }));
    const tableTop = new THREE.Mesh(boxGeo(V(TABLE.x - 0.45, 0.72, TABLE.z - 0.3), V(TABLE.x + 0.45, 0.78, TABLE.z + 0.3)), tableM);
    R.add(tableTop);
    for (const [lx, lz] of [[TABLE.x - 0.38, TABLE.z - 0.23], [TABLE.x + 0.38, TABLE.z - 0.23], [TABLE.x - 0.38, TABLE.z + 0.23], [TABLE.x + 0.38, TABLE.z + 0.23]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.72, lz + 0.03)), tableM);
      R.add(leg);
    }
    // the pocket watch on the table: flat gold disc + white face + two hands stopped at 12
    const watchGold = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20),
      new THREE.MeshLambertMaterial({ color: "#d9b23a" }));
    watchGold.position.set(TABLE.x, 0.79, TABLE.z);
    this.tableWatch.add(watchGold);
    const watchFace = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ color: "#f2ede0" }));
    watchFace.rotation.x = -Math.PI / 2; watchFace.position.set(TABLE.x, 0.802, TABLE.z);
    this.tableWatch.add(watchFace);
    const watchHandM = new THREE.MeshBasicMaterial({ color: "#1a1a1a" });
    const wh1 = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.05), watchHandM);
    wh1.rotation.x = -Math.PI / 2; wh1.rotation.z = 0; wh1.position.set(TABLE.x, 0.804, TABLE.z + 0.02);
    this.tableWatch.add(wh1);
    const wh2 = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.07), watchHandM);
    wh2.rotation.x = -Math.PI / 2; wh2.position.set(TABLE.x, 0.804, TABLE.z + 0.028);
    this.tableWatch.add(wh2);
    this.tableWatch.visible = false;
    R.add(this.tableWatch);

    // ---- the bench (seat y 0.30) in front of the gardu ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(-1.5, BENCH.seatY - 0.04, BENCH.z - 0.275), V(1.5, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[-1.3, -4.5], [1.3, -4.5], [-1.3, -4.1], [1.3, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);
    // ---- houses: box + pyramid roof + warm windows ----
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
    makeHouse(-15, -17, 0.15, 6, 3.5, 5, "#6a5a44", true);
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a", true);
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- two distant silhouette trees for depth in the wide shots ----
    // bark streaks + leaf-cluster texture (Ajayy 23:24: every material must read at wide distance).
    const silTrunk = lam("silTrunk", () => ({ map: barkTex(), color: "#ffffff" }));
    const silLeaf = new THREE.MeshLambertMaterial({ map: leafTex(), color: "#ffffff", emissive: new THREE.Color("#0a1408") });
    for (const [tx, tz, s] of [[-24, -32, 0.9], [24, -30, 0.8]] as const) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 6 * s, 8), silTrunk);
      trunk.position.set(0, 3 * s, 0);
      g.add(trunk);
      for (const [cx, cy, cz, r] of [[0, 6.8, 0, 2.6], [-1.6, 6.0, 0.4, 1.8], [1.6, 6.2, -0.4, 1.8]] as const) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 10, 8), silLeaf);
        c.position.set(cx * s, cy * s, cz * s); c.scale.y = 0.7;
        g.add(c);
      }
      g.position.set(tx, 0, tz);
      R.add(g);
    }

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Sardi expressions per flight + frame (reactions land on the word) */
  private exprSardi(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // sitting in the hut, waiting for a train
      case 3: return f < 701 ? "neutral" : "nervous"; // the barrier lowers itself
      case 6: return "shock"; // the wall clock stopped at the same hour + he remembers
      case 7: return "shock"; // morning: nobody remembers who guarded last night
      default: return "neutral";
    }
  }

  /** barrier arm angle per frame: 0 = DOWN (horizontal), 1.48 = UP (~85 deg).
   *  F1 DOWN (the hook image), F2 UP (a normal night), F3 animates UP -> DOWN as it
   *  lowers itself ("turun", f ~701), F4-F6 DOWN, F7-F8 UP again (morning).
   *  UP was 1.22 rad (70°) — QC stills f2350 showed the arm reading as a mere
   *  diagonal, not clearly raised; 85° reads as a proper raised barrier. */
  private barrierAngle(id: number, f: number): number {
    const UP = 1.48, DOWN = 0;
    if (id === 1) return DOWN;
    if (id === 2) return UP;
    if (id === 3) return UP + (DOWN - UP) * smooth((f - 660) / 55);
    if (id === 7 || id === 8) return UP;
    return DOWN;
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
    // lamp glow + light: on at night, off in the golden morning (steady — no flicker flight here)
    const flick = 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden morning (was glowing in F7 stills)
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- the barrier arm angle for this frame ----
    this.barrierArm.rotation.z = this.barrierAngle(id, f);
    // ---- the pocket watch on the hut table: only in the morning (F7-F8) ----
    this.tableWatch.visible = id >= 7;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SARDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; wave?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === KONDEKTUR ? "kon" : "sar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, wave: opts.wave ?? -1 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms, wave: opts.wave });
        if (opts.shroudVeil) {
          // CONDUCTOR VEIL (Stok 50 Ep 5 — same C14/C15 gate as the pocong v2 / kuntilanak):
          // the face itself comes from bodyFront (bigEyes: two big eyes + mouth, C15);
          // this block adds ONLY what bodyFront cannot: the long old-uniform coat hem
          // draped over the kerb edge, and the conductor's ONLY arms — two THICK dark
          // arms resting on his lap (hideArms: true suppresses bodyFront's thin hanging
          // pair, the "four arms" defect — same gate as the pocong v2). Arms end at
          // y 778 with hand dots, exactly the pattern scripts/pre-render-check.py counts.
          // The pocket watch is drawn ON the card at the right hand (gold case + white
          // face + hands stopped at 12) — it is a 2D drawing, never a held 3D prop (C2).
          // NOTE: no head-cover poly here — the conductor wears his cap from bodyFront,
          // so no veil eye-draw requirement is triggered.
          // coat hem: long dark coat fold draped over the kerb's front edge (bottom y860,
          // just below seat-top y818) — it ends ON the kerb, it is NOT legs. The sit legs
          // are NOT drawn for the conductor (hideLegs): the long coat covers them.
          p.poly([[228, 752], [372, 752], [408, 860], [192, 860]], "#232838", 4);
          // coat hem band
          p.band([[205, 840], [395, 840]], "#1a1e28", 10, 1.5);
          // arms resting on the lap (in front of the torso, on top of the hem) — the
          // conductor's ONLY arms. Drawn THICK (24u) with clear hand dots, so they
          // read as arms, not sticks — upper arm + forearm + hand, both on the lap.
          p.line([[224, 610], [222, 700], [252, 778]], "#2e3548", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#2e3548", 24);
          p.dot(252, 778, 12, "#2e3548");
          p.dot(348, 778, 12, "#2e3548");
          // pocket watch in the right hand: gold case + white face + hands stopped at 12
          p.ell(352, 748, 26, 26, "#d9b23a", 3);
          p.ell(352, 748, 19, 19, "#f2ede0", 2);
          p.line([[352, 748], [352, 732]], "#1a1a1a", 3);
          p.line([[352, 748], [366, 752]], "#1a1a1a", 3);
          p.dot(352, 748, 3, "#1a1a1a");
          // watch chain up to the uniform pocket
          p.line([[352, 724], [330, 660]], "#d9b23a", 3);
          // centre seam down the torso — the white band first erases the 4 shirt
          // buttons bodyFront draws on every outfit (a uniform coat has no shirt buttons)
          p.line([[300, 595], [300, 752]], "#2e3548", 16, false);
          p.line([[300, 620], [300, 748]], "#1a1e28", 3, false);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Sardi: F2 sitting on the bench in the hut, F3 standing by the rails,
    // F6 standing in the hut by the wall clock, F7 sitting on the bench (morning) ----
    const showSardi = id === 2 || id === 3 || id === 6 || id === 7;
    this.sardi.mesh.visible = showSardi;
    if (showSardi) {
      if (id === 3) {
        // standing on the road by the rails, staring at the empty track
        place(this.sardi, 1.2, 0, -1.0, SARDI, this.exprSardi(id, f), 51, { mode: "stand" });
      } else if (id === 6) {
        // standing in the hut beside the wall clock, reading it (between the bench
        // and the clock, so both read)
        place(this.sardi, 0.9, 0, -4.6, SARDI, this.exprSardi(id, f), 51, { mode: "stand" });
      } else {
        // F2: sitting, waiting; F7: morning shock, sitting alone
        place(this.sardi, SARDI_X, SIT_Y, SIT_Z, SARDI, this.exprSardi(id, f), 51,
          { mode: "sit", tilt: id === 7 ? 5 : 0 });
      }
    }
    // ---- Konduktur: F4 standing across the rails, waving; F5 sitting on the kerb
    // at the track edge, showing the pocket watch ----
    const showKonduktur = id === 4 || id === 5;
    this.konduktur.mesh.visible = showKonduktur;
    if (showKonduktur) {
      if (id === 4) {
        // standing across the rails, waving politely (right arm raised via bodyFront wave)
        // — the wave sways gently: wave = 0.5 + 0.5*sin, so the hand moves, not the camera
        const wv = 0.5 + 0.5 * Math.sin(t * 2.2);
        place(this.konduktur, 0.5, 0, 2.3, KONDEKTUR, "smile", 61,
          { mode: "stand", wave: wv });
      } else {
        // F5: seated on the kerb edge, turn toward Sardi at the start, then still —
        // the long coat covers his legs (hideLegs), his ONLY arms are the two thick
        // lap arms in the veil, the pocket watch drawn at his right hand
        const turnK = -0.28 * smooth((f - 1360) / 35);
        const sway = 0.03 * Math.sin(t * 1.1);
        place(this.konduktur, KONDEKTUR_X, SIT_Y + sway, KERB.z + 0.18, KONDEKTUR, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, yawOff: turnK });
      }
    }
    this.pool.flush();
    if (showKonduktur) this.konduktur.bind();
    if (showSardi) this.sardi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0, 1.15, -4.3); // reframe: follow new F2 look target
      case 3: return this.focus.set(-0.2, 1.0, -1.0); // reframe: follow new F3 look target
      case 4: return this.focus.set(0.5, 1.1, 2.3);
      case 5: return this.focus.set(0.5, 1.05, 2.48); // reframe v2b: follow new F5 look target
      case 6: return this.focus.set(0.4, 1.2, -5.0); // reframe: between Sardi and the clock
      case 7: return this.focus.set(0, 2.5, -6);
      case 8: return this.focus.set(0.0, 1.0, -5.6); // reframe: follow new F8 look target
      default: return this.focus.set(0, 2.5, -6);
    }
  }
}
