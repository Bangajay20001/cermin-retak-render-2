// The Tuyul Kios Pulsa world: a roadside 24-hour phone-credit kiosk at night —
// kiosk + counter + bench, Andi the keeper, and a small bald tuyul with big eyes
// who sits ON the counter next to the EDC machine, pressing its buttons like a toy.
// Tuyul rig reused from Ep 1/9. One three.js scene, posed per frame from the flow
// timeline (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props
// (the EDC machine sits STATIC ON the counter, lock C2 — the tuyul only presses
// its buttons; no coin, no phone, no prop is ever in a hand); NO beams/flashlights,
// so no NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, ANDI, TUYUL, Expr } from "./toon";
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

// ---- KIOS PULSA layout ----
// kiosk (0, -7.0) at the roadside; counter/meja (0, -6.0, top y 1.05) in front of it;
// bench (0, -4.3) in front of the counter — Andi sits there waiting (F3-F5).
// EDC machine sits STATIC ON the counter (0.55, 1.05, -5.9), lock C2; the tuyul
// sits ON the counter next to it (-0.35, -5.2). Dirt road runs along x 0.5.
const HUT = { x: 0, z: -7 }; // kiosk centre (kept name HUT: lamp anchors reuse it)
const KIOSK = { x: 0, z: -7.0 }; // kiosk building centre
const COUNTER = { x: 0, z: -6.0 }; // meja kios (counter top y 1.05, front face z -5.5)
const EDC = { x: 0.55, z: -5.9 }; // mesin EDC statis DI ATAS meja (bukan dipegang)
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const ANDI_X = -0.55; // Andi's seat on the bench
/** tuyul sits ON the counter: card y = counter top 1.05 - 0.34*0.62 (butt 0.21 m
 *  above the soles, Ep 1/9 pattern) = 0.84, z 0.3 in front of the counter front
 *  face (-5.5) so his dangling legs hang IN FRONT of the counter, never inside it. */
const TUYUL_COUNTER_Y = 0.84;
const TUYUL_COUNTER_Z = -5.2;
/** tuyul ground-sit (after he jumps down in F10): same 0.13 as Ep 9 (butt 0.21 m
 *  up, soles on the ground). */
const TUYUL_Y = 0.13;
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
/** EDC idle screen: dark green-black glass, a phone number + amount in green LED
 *  text — what the tuyul is "dialling" (F4-F7). No real person's number: digits
 *  are the story's own fiction, shown small; the F8 message is the readable beat. */
const edcScreenIdleTex = () => ctex("edcIdle", 256, 128, (g) => {
  g.fillStyle = "#061a12"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#39d98a"; g.font = "bold 30px monospace"; g.textAlign = "center";
  g.fillText("0812 3456 7890", 128, 52);
  g.font = "bold 26px monospace"; g.fillStyle = "#7ee2a8";
  g.fillText("Rp 10.000", 128, 96);
});
/** EDC message screen (F8 + F12): the line the whole episode turns on — big,
 *  centred, 3 lines, bright green on dark glass so it reads in the F8 close-up. */
const edcScreenMsgTex = () => ctex("edcMsg", 512, 256, (g) => {
  g.fillStyle = "#061a12"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#4dff9d"; g.font = "bold 52px monospace"; g.textAlign = "center";
  g.fillText("PULSAMU", 256, 66);
  g.fillText("SUDAH SAMPAI,", 256, 130);
  g.fillText("NAK.", 256, 194);
});
/** EDC keypad: 3x4 grid of pale buttons on dark plastic (the buttons the tuyul
 *  presses — drawn ON the machine, never a loose prop). */
const edcKeypadTex = () => ctex("edcKeys", 256, 256, (g) => {
  g.fillStyle = "#232326"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const x = 18 + col * 78, y = 14 + row * 58;
    g.fillStyle = "#c9ccd2"; g.fillRect(x, y, 62, 44);
    g.fillStyle = "#3a3a3e"; g.font = "bold 24px monospace"; g.textAlign = "center";
    g.fillText("123456789*0#"[row * 3 + col], x + 31, y + 32);
  }
});
/** Kios sign: yellow "PULSA" + white "24 JAM" on dark blue — flat 2D board on the
 *  kiosk front, no text anywhere else in the set. */
const pulsaSignTex = () => ctex("pulsaSign", 512, 192, (g) => {
  g.fillStyle = "#1e3a6a"; g.fillRect(0, 0, 512, 192);
  g.strokeStyle = "#ffe330"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176);
  g.fillStyle = "#ffe330"; g.font = "bold 96px sans-serif"; g.textAlign = "center";
  g.fillText("PULSA", 256, 108);
  g.fillStyle = "#ffffff"; g.font = "bold 40px sans-serif";
  g.fillText("24 JAM", 256, 164);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private tuyul = new Actor(this.root);
  private andi = new Actor(this.root);
  private lampBulb: THREE.Mesh; // dark in F8 (the kiosk lamp dies)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private kioskWindow: THREE.Mesh; // warm at night, dim in the morning
  private edcScreen: THREE.Mesh; // EDC screen plane (idle digits / message)
  private edcScreenMat: THREE.MeshBasicMaterial;
  private edcScreenIdle = edcScreenIdleTex();
  private edcScreenMsg = edcScreenMsgTex();
  private edcScreenLast: THREE.Texture | null = null;
  private edcGlow: THREE.Sprite; // green glow above the EDC — pulses in F12 (outro anti-freeze)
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
    this.lampLight.position.set(0, 2.4, -5.6);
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

    // ---- ground: dark night grass + dirt path to the SPBU forecourt ----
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

    // ---- the kiosk: small roadside building (walls + flat roof + warm window + counter) ----
    // No canopy, no pumps here — this is a phone-credit kiosk, not a petrol station.
    // The kiosk + counter still cast (short, attached contact shadows), so the set stays grounded.
    // wood grain (planksHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const kioskWalls = new THREE.Mesh(boxGeo(V(-1.7, 0, -9.0), V(1.7, 2.6, -7.0)), lam("kioskWall", () => ({ map: plasterTex(), color: "#8a7a5e" })));
    kioskWalls.castShadow = true; kioskWalls.receiveShadow = true;
    R.add(kioskWalls);
    const slab = new THREE.Mesh(boxGeo(V(-1.9, 2.6, -9.2), V(1.9, 2.75, -6.8)), woodDark);
    slab.castShadow = false;
    R.add(slab);
    // "PULSA 24 JAM" sign board on the kiosk front, above the window (flat 2D board)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56),
      new THREE.MeshBasicMaterial({ map: pulsaSignTex() }));
    sign.position.set(0, 2.15, -6.97);
    R.add(sign);
    // phone-card rack on the kiosk front wall: 3x2 colourful top-up cards (static dressing)
    const cardCols = ["#c23a3a", "#3a6ac2", "#3a9a4a", "#d9a521", "#7b5ac9", "#e2701d"];
    for (let i = 0; i < 6; i++) {
      const cx = 0.75 + (i % 3) * 0.3, cy = 1.55 - Math.floor(i / 3) * 0.38;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32),
        new THREE.MeshLambertMaterial({ color: cardCols[i] }));
      card.position.set(cx, cy, -6.97);
      R.add(card);
    }
    // kiosk window: warm at night, dim warm in the morning — colour set per flight in update()
    this.kioskWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
    this.kioskWindow.position.set(-0.8, 1.55, -6.98);
    R.add(this.kioskWindow);
    // kiosk door (dark, front face right side)
    const kioskDoor = new THREE.Mesh(boxGeo(V(0.5, 0, -7.02), V(1.2, 2.0, -6.98)), new THREE.MeshLambertMaterial({ color: "#3a2a1e" }));
    R.add(kioskDoor);
    // kiosk counter / meja (top y 1.05) — Andi counts the deposit here (F2/F11);
    // the EDC machine sits ON it (F4-F12); the tuyul sits ON it too (F4-F6, F10 start)
    const counter = new THREE.Mesh(boxGeo(V(-1.2, 0, -6.5), V(1.2, 1.05, -5.5)), woodM);
    counter.castShadow = true; counter.receiveShadow = true;
    R.add(counter);
    // hanging lamp under the kiosk roof front edge (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.62, -6.7);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.5, -6.7);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.72, -6.7);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(0, 2.5, -6.7); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---- the EDC machine: STATIC ON the counter (lock C2 — never held, never moved) ----
    // Dark body + a raised screen on a small stand at the back (the screen must sit
    // HIGHER than the keypad and tilt toward the camera, or the keypad plane occludes
    // the screen's lower half in screen space — v1 f2000: digits cut mid-height) +
    // a nearly-flat keypad plane on the body top. The tuyul's hands rest beside the
    // keypad; the screen is the story's turning point.
    const edcBody = new THREE.Mesh(boxGeo(V(EDC.x - 0.2, 1.05, EDC.z - 0.15), V(EDC.x + 0.2, 1.17, EDC.z + 0.15)),
      new THREE.MeshLambertMaterial({ color: "#2a2a2e" }));
    edcBody.castShadow = true; edcBody.receiveShadow = true;
    R.add(edcBody);
    // screen stand: small dark wedge under the screen so it stands clear of the keypad
    const edcStand = new THREE.Mesh(boxGeo(V(EDC.x - 0.17, 1.17, EDC.z - 0.14), V(EDC.x + 0.17, 1.24, EDC.z - 0.02)),
      new THREE.MeshLambertMaterial({ color: "#1e1e22" }));
    R.add(edcStand);
    this.edcScreenMat = new THREE.MeshBasicMaterial({ map: this.edcScreenIdle });
    this.edcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), this.edcScreenMat);
    this.edcScreen.position.set(EDC.x, 1.33, EDC.z - 0.08);
    this.edcScreen.rotation.x = -0.5; // tilted up toward the camera; bottom edge (y 1.26) clears the stand top (1.24) so all 3 message lines stay visible
    R.add(this.edcScreen);
    const edcKeypad = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.12),
      new THREE.MeshBasicMaterial({ map: edcKeypadTex() }));
    edcKeypad.position.set(EDC.x, 1.175, EDC.z + 0.08);
    edcKeypad.rotation.x = -0.3;
    R.add(edcKeypad);
    // green glow sprite above the EDC — subtle while idle, pulsing in F8/F12
    this.edcGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.4, 1.4, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.15 }));
    this.edcGlow.position.set(EDC.x, 1.48, EDC.z); this.edcGlow.scale.setScalar(1.1); this.edcGlow.layers.set(NOINK);
    R.add(this.edcGlow);

    // ---- the bench (seat y 0.30) — bare, no prop on it ----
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
    // (no prop on the bench — Andi carries nothing; the bench stays bare)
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

  /** Andi expressions per flight + frame (reactions land on the word) */
  private exprAndi(id: number, f: number): Expr {
    switch (id) {
      case 2: return f < 300 ? "neutral" : "nervous"; // guarding alone — the deposit keeps shrinking
      case 3: return "neutral"; // staying up on purpose, listening
      case 4: return "shock"; // a small bald child on the counter, pressing the EDC
      case 5: return f < 1400 ? "shock" : "neutral"; // holding his breath, then watching the numbers
      case 6: return "shock"; // the numbers form a phone number he knows by heart
      case 7: return "shock"; // his father's number — gone five years
      case 9: return "nervous"; // hands trembling — his father used to send him credit
      case 11: return "relief"; // morning: the deposit is full again, plus ten thousand
      default: return "neutral";
    }
  }

  /** Tuyul expressions per flight + frame */
  private exprTuyul(id: number, f: number): Expr {
    switch (id) {
      case 4: return "neutral"; // big innocent eyes staring at Andi, pressing buttons
      case 5: return "neutral"; // pressing number after number, like calling someone missed
      case 6: return "neutral"; // keeps pressing while Andi reads the screen
      case 10: return "neutral"; // smiles, waves both little arms, jumps down, runs away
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
    // lamp glow + light: on at night, off in the golden morning.
    // The kiosk lamp is the warm point of the night.
    const lampOn = light === "night";
    this.lampGlow.visible = lampOn;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9;
    this.lampLight.intensity = lampOn ? 8 : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(lampOn ? 2.9 : 0.15, lampOn ? 1.45 : 0.15, lampOn ? 0.45 : 0.15);
    // kiosk window: warm at night, dim warm in the morning
    (this.kioskWindow.material as THREE.MeshBasicMaterial).color.setRGB(
      light === "golden" ? 1.2 : 2.2,
      light === "golden" ? 0.9 : 1.3,
      light === "golden" ? 0.55 : 0.5);
    // ---- EDC screen: idle digits by default; F8 flickers, then the message appears;
    // F12 the message glows with a slow pulse (outro anti-freeze — pelajaran Ep 16:
    // tableau statis >=30 frame di outro = FAIL qc-final, jadi layar + glow HARUS
    // berubah tiap frame sampai akhir video). ----
    let edcMap: THREE.Texture = this.edcScreenIdle;
    let edcBright = 0.9;
    let edcGlowOp = 0.15;
    if (id === 8) {
      if (f < 2010) {
        // "Tiba-tiba layar mesin itu berkedip..." — fast flicker on the idle digits
        edcMap = this.edcScreenIdle;
        edcBright = (Math.floor(f / 3) % 2 === 0) ? 1.0 : 0.12;
        edcGlowOp = 0.3;
      } else {
        // "...dan satu pesan muncul di sana" — the message, steady and bright
        edcMap = this.edcScreenMsg;
        edcBright = 1.0;
        edcGlowOp = 0.55;
      }
    } else if (id === 12) {
      // "Mesin EDC itu menyala sendiri." — message + slow breathing glow
      edcMap = this.edcScreenMsg;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      edcBright = 0.75 + 0.25 * pulse;
      edcGlowOp = 0.35 + 0.35 * pulse;
    } else if (light === "golden") {
      edcBright = 0.7; // morning: screen idle, dimmer in daylight
    }
    if (this.edcScreenLast !== edcMap) {
      this.edcScreenMat.map = edcMap;
      this.edcScreenMat.needsUpdate = true;
      this.edcScreenLast = edcMap;
    }
    this.edcScreenMat.color.setScalar(edcBright);
    (this.edcGlow.material as THREE.SpriteMaterial).opacity = edcGlowOp;
    this.edcGlow.visible = true;
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof ANDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; wave?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === TUYUL ? "tuy" : "and"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, wave: !!opts.wave })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // TUYUL LAP ARMS — the tuyul's ONLY arms (hideArms: true suppresses
          // bodyFront's thin hanging pair, which would be a SECOND pair, i.e. four
          // arms in total — Ajayy 2026-12-10 02:05, lock C14). Drawn THICK (24u)
          // with clear hand dots, so they read as arms, not sticks — upper arm +
          // forearm + hand, both resting on the lap. Kid-build geometry (head a=112,
          // torso 0.85, chin ~y640, shoulders ~y665): arms start at the shoulders,
          // bend at the elbows, hands meet on the lap at y778. The tuyul's FACE
          // (two big eyes, bigEyes: true) comes from bodyFront itself — the bald
          // head is NOT covered by any cloth, so no head cover is drawn here.
          // F10 "mengangkat dua lengan kecilnya seperti melambai": BOTH arms leave
          // the lap and wave UP — the SAME two p.line calls with ternary endpoints,
          // so the checklist still counts exactly 2 veil arm lines (the literal
          // y778 lap position stays in each source line as the non-wave branch).
          p.line([[235, 665], opts.wave ? [220, 700] : [240, 710], opts.wave ? [200, 640] : [262, 778]], "#e8dcc0", 24);
          p.line([[365, 665], opts.wave ? [380, 700] : [360, 710], opts.wave ? [400, 640] : [338, 778]], "#e8dcc0", 24);
          p.dot(opts.wave ? 200 : 262, opts.wave ? 640 : 778, 12, "#e8dcc0");
          p.dot(opts.wave ? 400 : 338, opts.wave ? 640 : 778, 12, "#e8dcc0");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Andi: F2 standing behind the counter, F3-F5 sitting on the bench,
    // F6 standing at the counter reading the screen, F7/F9 close-up at the counter,
    // F11 standing behind the counter (morning, relief). F8/F10/F12: no Andi. ----
    const showAndi = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7 || id === 9 || id === 11;
    this.andi.mesh.visible = showAndi;
    if (showAndi) {
      if (id === 2) {
        // standing behind the counter (head + shoulders visible above it)
        place(this.andi, -0.4, 0, -6.9, ANDI, this.exprAndi(id, f), 51, { mode: "stand" });
      } else if (id === 11) {
        // morning: behind the counter, relief — the deposit is full again
        place(this.andi, -0.4, 0, -6.9, ANDI, this.exprAndi(id, f), 51, { mode: "stand" });
      } else if (id === 6) {
        // leans in at the counter to read the EDC screen (tilt 8, like Ep 9 crouch-read)
        place(this.andi, 0.1, 0, -4.9, ANDI, this.exprAndi(id, f), 51,
          { mode: "stand", tilt: 8 });
      } else if (id === 7 || id === 9) {
        // close-up at the counter; F9 hands tremble = tiny fast card shake
        const tremble = id === 9 ? 0.008 * Math.sin(t * 25) : 0;
        place(this.andi, tremble, 0, -4.8, ANDI, this.exprAndi(id, f), 51, { mode: "stand" });
      } else {
        // F3-F5: sitting on the bench; turns toward the tuyul as it appears (F4)
        const turnA = id === 4 ? 0.2 * smooth((f - 1050) / 40) : id === 5 ? 0.25 : 0;
        const andiX = id === 5 ? -0.2 : ANDI_X; // F5: slides right toward the tuyul so the
        // two-shot + counter all fit the narrow portrait frame
        place(this.andi, andiX, SIT_Y, SIT_Z, ANDI, this.exprAndi(id, f), 51,
          { mode: "sit", yawOff: turnA });
      }
    }
    // ---- Tuyul: F4-F6 sits ON the counter next to the EDC, pressing its buttons;
    // F10 waves both little arms, jumps down, runs up the dark road until gone. ----
    const showTuyul = id === 4 || id === 5 || id === 6 || id === 10;
    this.tuyul.mesh.visible = showTuyul;
    if (showTuyul) {
      const sway = 0.03 * Math.sin(t * 1.1); // the little body sways gently
      if (id === 4 || id === 5 || id === 6) {
        // pressing the buttons: the whole card bobs a little with each tap
        // (hands stay at the keypad — the bob is the press, no hand offset)
        const press = 0.012 * Math.abs(Math.sin(t * 5));
        const turnT = id === 4 ? -0.15 * smooth((f - 1050) / 30) : 0; // turns to Andi ("Dua matanya yang besar menatap Andi")
        place(this.tuyul, -0.35, TUYUL_COUNTER_Y + sway + press, TUYUL_COUNTER_Z, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62, yawOff: turnT });
      } else {
        // F10: wave (2412-2470) -> jump down (2470-2510) -> run up the road (2510-2699)
        if (f < 2470) {
          const waveBob = 0.015 * Math.sin(t * 6); // waving bounce on the counter
          place(this.tuyul, -0.35, TUYUL_COUNTER_Y + sway + waveBob, TUYUL_COUNTER_Z, TUYUL, this.exprTuyul(id, f), 61,
            { mode: "sit", veil: true, hideArms: true, scale: 0.62, wave: true });
        } else if (f < 2510) {
          const u = smooth((f - 2470) / 40); // jump arc down to the ground
          place(this.tuyul, -0.35 + 0.45 * u, TUYUL_COUNTER_Y + (TUYUL_Y - TUYUL_COUNTER_Y) * u, TUYUL_COUNTER_Z + 0.5 * u, TUYUL, this.exprTuyul(id, f), 61,
            { mode: "sit", veil: true, hideArms: true, scale: 0.62 });
        } else {
          // scurry along the gap between counter and bench, out frame right:
          // z stays -4.7 (IN FRONT of the counter front face -5.5, BEHIND the
          // bench back edge -4.575 — no intersection with either). v2 sent him
          // to z -8.5: he crossed the counter front at u 0.21 (f ~2550) and the
          // counter hid him for the rest of the run (f2600: invisible). He stays
          // in frame for the first half of the run, then exits frame right
          // ("sampai hilang") — exit angle ~14 deg at u ~0.5, f ~2605.
          const u = (f - 2510) / (2699 - 2510);
          const runBob = 0.05 * Math.abs(Math.sin(t * 9));
          place(this.tuyul, 0.1 + 2.5 * u, TUYUL_Y + runBob, -4.7, TUYUL, this.exprTuyul(id, f), 61,
            { mode: "stroll", phase: (f - 2510) * 0.25, veil: true, hideArms: true, scale: 0.62 });
        }
      }
    }
    this.pool.flush();
    if (showTuyul) this.tuyul.bind();
    if (showAndi) this.andi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.2, 1.2, -6.4);
      case 3: return this.focus.set(-0.2, 1.0, -4.3);
      case 4: return this.focus.set(0.1, 1.2, -5.0);
      case 5: return this.focus.set(-0.35, 1.2, -5.2);
      case 6: return this.focus.set(0.2, 1.15, -5.4);
      case 7: return this.focus.set(0, 1.3, -4.8);
      case 8: return this.focus.set(0.55, 1.25, -5.9);
      case 9: return this.focus.set(0, 1.35, -4.8);
      case 10: return this.focus.set(0.4, 1.0, -5.5);
      case 11: return this.focus.set(0, 1.25, -6.0);
      case 12: return this.focus.set(0.55, 1.2, -5.9);
      default: return this.focus.set(0, 2.0, -6);
    }
  }
}
