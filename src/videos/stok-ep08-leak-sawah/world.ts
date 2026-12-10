// The Leak Sawah world: a moonlit paddy field at the village edge — Made's hut (gubuk)
// with a bench, a hanging lamp, three houses with warm windows, the rice field in the
// foreground, and the leak who arrives as a flying fire orb and becomes an old woman
// with fire hair, big glowing eyes and exactly two arms (C14/C15).
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props (the pests,
// rice and hut are static set dressing, never in a hand); NO beams/flashlights, so no
// NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, MADE, LEAK, Expr } from "./toon";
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
 *  Deterministic per character (seed phase) — no random, so frame-exact splicing is preserved.
 *  NOTE: until 2026-12-10 this value never reached the pixels at all — faceFront/faceSide
 *  discarded `lid` whenever bigEyes was true (see toon.ts "bigHalf"). */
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

// ---- pos ronda layout ----
const HUT = { x: 0, z: -6 }; // hut centre
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const MADE_X = -0.55; // Made's seat on the bench (the leak stands in front of it)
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
  private leak = new Actor(this.root);
  private made = new Actor(this.root);
  private lampBulb: THREE.Mesh; // flickers once in F8 (Budi arrives)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private orbCore: THREE.Sprite; private orbHalo: THREE.Sprite; // the flying fire orb (F1-F3, F8)
  private warmGlow: THREE.Sprite[] = []; // warm light from the leak's hands (F6 only)
  private paddyGreen = new THREE.Group(); // green rice tufts (F1-F6, F8)
  private paddyGold = new THREE.Group(); // ripe golden rice tufts (F7 morning only)
  private burntPatch = new THREE.Group(); // half the field burnt black (F7 only)
  private hama = new THREE.Group(); // small dark pests hiding between the stalks (F5 only)
  private benchGroup = new THREE.Group();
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

    // ---- ground: dark night grass + dirt path (pematang) through the paddy ----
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
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- the gubuk (rice-field hut): 4 posts, pitched roof, back half-wall (open front) ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the posts do NOT
    // cast shadows. Each 2.9 m post threw a 9.1 m moon shadow across the foreground
    // (moon elevation only 17.6 deg) and the four ribbons fanned across the ground in
    // screen space, reading as blue tape, not as shadows — the same failure mode as the
    // roof slabs (castShadow=false, Ajayy 23:20). The back wall + bench still cast
    // (short, attached contact shadows), so the hut stays grounded. The shadow COLOUR
    // itself is fixed in lights.ts (night lift) + grade.ts (GRADE_NIGHT tintS).
    for (const [px, pz] of [[-2.2, -7.2], [2.2, -7.2], [-2.2, -4.8], [2.2, -4.8]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 2.9, pz + 0.09)), woodM);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    const backWall = new THREE.Mesh(boxGeo(V(-2.2, 0, -7.29), V(2.2, 1.1, -7.11)), woodM);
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
    // the fire orb: bright core + big warm halo (NOINK sprites, additive — NOT a mist
    // card, NOT a beam). The orb IS the leak before she lands (F1-F3) and after she
    // leaves for the neighbour's field (F8). Flat glow, never particles.
    this.orbCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(3.0, 1.4, 0.35), fog: false, depthWrite: false }));
    this.orbHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 0.7, 0.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); // v2 (QC f700): opacity 0.9 + scale 2.0 washed out the frame
    for (const o of [this.orbCore, this.orbHalo]) { o.frustumCulled = false; o.layers.set(NOINK); R.add(o); }
    // warm light sweeping the paddy (F6 only): glow sprites near the leak's hands.
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.0, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
      g.scale.setScalar(0.8 + (i % 2) * 0.5); g.layers.set(NOINK); g.visible = false;
      this.warmGlow.push(g); R.add(g);
    }

    // ---- the bench (seat y 0.30) + coffee cup ON it (never held) ----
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
    // ---- the paddy field: flat dark-green ground in the foreground (z -1.5..7.5) + rows
    // of rice tufts. Water is a FLAT dark field, never a shader (premis #8). The dirt
    // path crossing it is the bund (pematang) Made walks on in F7.
    const paddy = new THREE.Mesh(new THREE.PlaneGeometry(18, 9),
      lam("paddy", () => ({ color: "#22401f" })));
    paddy.rotation.x = -Math.PI / 2; paddy.position.set(0, 0.015, 3); paddy.receiveShadow = true;
    R.add(paddy);
    const tuftGeo = new THREE.ConeGeometry(0.08, 0.42, 6); // v3 (QC f2450): v2 cones (0.09/0.55) read gigantic near the F7 camera
    const tuftGreenM = new THREE.MeshBasicMaterial({ color: "#3a7a34" }); // v2 (QC f50/f2450): Lambert tufts read as black spikes — flat bright green reads as rice (ricksclips flat 2D)
    const tuftGoldM = new THREE.MeshBasicMaterial({ color: "#d9b45a" }); // v2: golden ripe rice must READ gold in the morning
    for (const [tz, row] of [[0.8, 0], [2.2, 1], [3.6, 2], [5.0, 3]] as const) {
      for (let xi = 0; xi < 13; xi++) {
        const tx = -7.8 + xi * 1.3 + (row % 2) * 0.6;
        const g = new THREE.Mesh(tuftGeo, tuftGreenM);
        g.position.set(tx, 0.21, tz); g.castShadow = false;
        this.paddyGreen.add(g);
        const gd = new THREE.Mesh(tuftGeo, tuftGoldM);
        gd.position.set(tx, 0.21, tz); gd.castShadow = false;
        this.paddyGold.add(gd);
      }
    }
    this.paddyGold.visible = false;
    R.add(this.paddyGreen); R.add(this.paddyGold);
    // half the field burnt black (F7 morning only): flat black-brown slab on the LEFT half.
    const burnt = new THREE.Mesh(new THREE.PlaneGeometry(9, 9),
      new THREE.MeshLambertMaterial({ color: "#14100c" }));
    burnt.rotation.x = -Math.PI / 2; burnt.position.set(-4.5, 0.025, 3); burnt.receiveShadow = true;
    this.burntPatch.add(burnt);
    this.burntPatch.visible = false;
    R.add(this.burntPatch);
    // the pests (F5 only): small dark shapes hiding between the stalks — "Kecil, gelap,
    // merayap pelan". Flat dark ellipsoids, never held, never in a hand.
    const hamaM = new THREE.MeshLambertMaterial({ color: "#14100c" });
    const hamaSpots: [number, number, number][] = [[0.6, -1.5, 0], [1.0, -1.8, 1], [1.4, -1.4, 2], [0.8, -2.1, 3], [1.6, -1.9, 4], [1.2, -1.2, 5]]; // v3 (QC f1550 v2): v2 spots projected off-frame left — now the visible ground strip in front of the bench (screen lower-center)
    for (const [hx, hz, ph] of hamaSpots) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hamaM); // v4 (QC f1550 v3): v3 r 0.13 read as big black blobs — small dark pests now
      h.scale.y = 0.5; h.position.set(hx, 0.05, hz); h.userData = { x0: hx, ph };
      this.hama.add(h);
    }
    this.hama.visible = false;
    R.add(this.hama);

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

  /** Made expressions per flight + frame (reactions land on the word) */
  private exprMade(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // keeping watch from the hut
      case 3: return f < 850 ? "neutral" : "nervous"; // the fire lands on the bund (~f 874)
      case 4: return f < 1100 ? "shock" : "nervous"; // the fire becomes the old woman
      case 5: return "nervous"; // does not run — stares back, follows her hand
      case 6: return "relief"; // the rice stands green again
      case 7: return "neutral"; // walking the field in the morning
      case 8: return "relief"; // smiles — tonight the fire returns (to the neighbour)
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
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden morning
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof MADE, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F${id}|${outfit === LEAK ? "lea" : "mad"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // LEAK VEIL (Stok 50 Ep 8 — patokan C14/C15 + premis #8):
          // the leak is an OLD WOMAN WITH FIRE HAIR, not a dark silhouette. The veil
          // covers the WHOLE card — so the bodyFront face underneath (white bigEyes
          // ovals) can never peek out from any camera angle. What reads as her face is
          // ONLY what is drawn here: flat fire hair framing a pale face + two big
          // GLOWING eyes + a mouth (+ a long tongue in F4 only). Fire = flat shapes +
          // glow sprites in the scene, NEVER particles.
          // Fire hair (outer flame, flat red-orange, jagged tips above the head and
          // down both sides of the face). First point [205, 380] = the checklist's
          // head-cover pattern.
          p.poly([[205, 380], [215, 330], [245, 300], [235, 270], [270, 285], [290, 250], [305, 280], [330, 245], [345, 285], [375, 265], [365, 300], [395, 330], [390, 380], [405, 430], [390, 470], [400, 510], [380, 540], [360, 520], [340, 545], [300, 555], [260, 545], [240, 520], [220, 540], [200, 510], [210, 470], [195, 430]], "#d94f1e", 4);
          // inner flame (lighter orange, inside the outer flame)
          p.poly([[235, 380], [250, 330], [275, 300], [300, 275], [325, 300], [350, 330], [365, 380], [355, 430], [340, 470], [300, 485], [260, 470], [245, 430]], "#e8702a", 3);
          // dress: dark red-brown, shoulders to feet (covers the bodyFront torso)
          p.poly([[205, 560], [240, 540], [300, 530], [360, 540], [395, 560], [410, 650], [405, 750], [420, 850], [410, 940], [400, 975], [200, 975], [190, 940], [180, 850], [195, 750], [190, 650]], "#5a2020", 4);
          // hem band (darker, at the feet)
          p.band([[195, 940], [405, 940]], "#3a1414", 10, 1.5);
          // FACE (C15): pale old-woman face + TWO BIG GLOWING EYES — no bodyFront eyes
          // peek through: the face oval covers both white-eye positions.
          p.ell(300, 445, 58, 68, "#d9b48f", 2.5);
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans
          // (the `blink` value computed in place() is already in scope here, and already
          // in the pool cache key). Half-closed: the socket squashes vertically;
          // fully closed: a dark lid line replaces each eye; catchlight only while open.
          // The eyes are dark red-orange #c22a12 (luminance 0.28 < 0.35 — the checklist's
          // dark-eye band) ringed by a brighter orange halo, so they read as GLOWING.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#8a1414");
            p.stroke([[322, 452], [362, 452]], 5, "#8a1414");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 26, eyeRy + 4, "#ff7a1a", 2);
            p.ell(342, 452, 26, eyeRy + 4, "#ff7a1a", 2);
            p.ell(258, 452, 22, eyeRy, "#c22a12", 2.5);
            p.ell(342, 452, 22, eyeRy, "#c22a12", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // mouth: small dark line under the eyes
          p.line([[285, 520], [315, 520]], "#5a2010", 4);
          // LONG TONGUE (F4 only — "Dan dari mulutnya, menjulur lidah yang panjang"):
          // flat red tongue hanging from the mouth down to y 640. The pool cache key
          // carries the flight id, so F4's tongue card never leaks into F5/F6.
          if (id === 4) {
            p.poly([[288, 522], [312, 522], [316, 560], [314, 610], [306, 640], [294, 640], [286, 610], [284, 560]], "#c23a3a", 3);
          }
          // arms spread OPEN toward Made (in front of the dress, on top of it) — the
          // leak's ONLY arms. Drawn THICK (24u) with clear hand dots, so they read as
          // arms, not sticks — upper arm + forearm + hand, both angled outward-down to
          // y 778, exactly the pattern scripts/pre-render-check.py counts. hideArms: true
          // suppresses bodyFront's thin hanging pair (5,2u) in BOTH sit and stand mode
          // (toon.ts gate) — the "four arms" defect (C14). COLOUR: warm brown #7a3a28 —
          // LIGHTER than the #5a2020 dress, so the arms READ against the body.
          p.line([[210, 610], [185, 700], [165, 778]], "#7a3a28", 24);
          p.line([[390, 610], [415, 700], [435, 778]], "#7a3a28", 24);
          p.dot(165, 778, 12, "#7a3a28");
          p.dot(435, 778, 12, "#7a3a28");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Made: F2-F3 sitting on the bench in front of the hut, F4-F6 sitting
    // watching the leak, F7 walking the bund in the morning, F8 standing close-up ----
    const showMade = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7 || id === 8;
    this.made.mesh.visible = showMade;
    if (showMade) {
      if (id === 7) {
        // morning walk along the bund (4.2 m in 373 f, ~3.5 step cycles — phase tracks
        // distance so the feet match the ground, pola Budi F8 base)
        const wu = smooth((f - 2322) / 373);
        const bz = 1.0 + (-3.2 - 1.0) * wu;
        place(this.made, 0.5, 0, bz, MADE, this.exprMade(7, f), 51,
          { mode: "stroll", phase: 3.5 * wu });
      } else if (id === 8) {
        place(this.made, -0.2, 0, -3.6, MADE, this.exprMade(8, f), 51, { mode: "stand" });
      } else {
        place(this.made, MADE_X, SIT_Y, SIT_Z, MADE, this.exprMade(id, f), 51, { mode: "sit" });
      }
    }
    // ---- Leak: F4 the reveal (stands in front of the bench), F5 points at the paddy,
    // F6 raises her arms as the warm light sweeps the field ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (pola genderuwo Ep 6):
    // the hidden sit torso is fully covered by the veil, and the card standing on
    // the ground (y=0, scale 1.0) reads as a STANDING old woman ~1.5 m tall — this is
    // what lets the glowing eyes sit in the checklist's eye band (y 380-560).
    const showLeak = id === 4 || id === 5 || id === 6;
    this.leak.mesh.visible = showLeak;
    if (showLeak) {
      const sway = 0.03 * Math.sin(t * 1.1); // the fire-haired figure breathes gently
      if (id === 5) {
        place(this.leak, 1.2, sway, -3.0, LEAK, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 });
      } else if (id === 6) {
        // F6 v3 (QC f2050 v2): v2 (x 1.3) cut her at the right edge — middle ground x 1.1, z -2.8
        place(this.leak, 1.1, sway, -2.8, LEAK, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 });
      } else {
        // F4 v3 (QC f1050 v2): v2 (x 1.4) cut her at the right edge — middle ground x 1.1, z -2.8
        place(this.leak, 1.1, sway, -2.8, LEAK, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 });
      }
    }
    // ---- the fire orb: flies above the paddy (F1-F2), lands on the bund (F3),
    // becomes the leak (F4-F7: hidden), returns over the neighbour's field (F8) ----
    const showOrb = id === 1 || id === 2 || id === 3 || id === 8;
    this.orbCore.visible = showOrb; this.orbHalo.visible = showOrb;
    if (showOrb) {
      let ox = 3.2, oy = 4.0, oz = 1.0, os = 1; // v4: os per flight below — F1 far (1.0), F2/F3 close (0.35/0.4), F8 far (0.7)
      if (id === 1) { ox = 3.2 + 0.6 * Math.sin(t * 0.9); oy = 4.0 + 0.25 * Math.sin(t * 1.3); oz = 1.0; } // v3 (QC f50 v2): v2 orb projected onto the lamp glow — now high in the sky right of the hut (projection-checked)
      else if (id === 2) { ox = 0.0 + 0.4 * Math.sin(t * 0.8); oy = 1.8 + 0.2 * Math.sin(t * 1.1); oz = -3.5; os = 0.35; } // v3 (QC f300 v2): v2 projected off-frame right (x 794) — now left-center over the paddy; v4: os 0.35 (close range)
      else if (id === 3) { os = 0.4; // v4 (QC f700 v3): os 1.0 at 3 m rendered a giant sun ball
        const u = smooth((f - 564) / 396); // descends to the bund over the flight
        ox = 0.2 + (-0.3 - 0.2) * u; oy = 1.8 + (0.5 - 1.8) * u; oz = -3.5 + (-3.2 + 3.5) * u; // v3 (QC f700 v2): v2 path clipped the right edge — start/end moved left, continuous with F2 end
      } else { ox = -3.0; oy = 2.5; oz = -9.0; os = 0.7; } // F8 v3 (QC f2800/f3000): v2 (1.5, 2.8, -10) projected off-frame right (x 1239) — now upper-right sky
      this.orbCore.position.set(ox, oy, oz); this.orbCore.scale.setScalar(0.35 * os);
      this.orbHalo.position.set(ox, oy, oz); this.orbHalo.scale.setScalar(0.9 * os * (1 + 0.08 * Math.sin(t * 2.2))); // v2: halo 2.0 -> 0.9 (QC f700 washout)
    }
    // ---- warm light from the leak's hands (F6 only): glow rises slowly off the paddy ----
    const glowU = id === 6 ? clamp01((f - 1930) / 392) : 0;
    for (let i = 0; i < this.warmGlow.length; i++) {
      const g = this.warmGlow[i];
      g.visible = id === 6;
      if (id === 6) {
        g.position.set(-0.5 + (i % 2) * 1.1, 0.6 + glowU * 0.6 + 0.1 * Math.sin(t * 0.8 + i), -2.2 + (i % 3) * 0.3); // v2 (QC f2050): v1 glow sat on her face — now low + wide, sweeping the paddy
        (g.material as THREE.SpriteMaterial).opacity = 0.5 * (1 - glowU * 0.5);
      }
    }
    // ---- paddy per flight: green tufts F1-F6 + F8, golden tufts + burnt half F7 only,
    // pests hiding between the stalks F5 only (they crawl slowly, then vanish in F6) ----
    this.paddyGreen.visible = id !== 7;
    this.paddyGold.visible = id === 7;
    this.burntPatch.visible = id === 7;
    this.hama.visible = id === 5;
    if (id === 5) {
      for (const h of this.hama.children) {
        const u = h.userData as { x0: number; ph: number };
        h.position.x = u.x0 + 0.08 * Math.sin(t * 0.5 + u.ph);
      }
    }
    this.pool.flush();
    if (showLeak) this.leak.bind();
    if (showMade) this.made.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0, 1.2, -4.0);
      case 3: return this.focus.set(0.2, 1.0, -3.6);
      case 4: return this.focus.set(0.5, 1.2, -3.3);
      case 5: return this.focus.set(0.4, 1.1, -3.6);
      case 6: return this.focus.set(0.4, 1.2, -3.4);
      case 7: return this.focus.set(0.4, 1.0, -4.0);
      case 8: return this.focus.set(-0.2, 1.1, -3.6);
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
