// The Kuyang Puskesmas world: a small village health centre (puskesmas) at night —
// front wall with a big warm window, delivery-room door, porch lamp, guard desk
// (meja jaga) with the logbook, a bench where Sari the midwife sits, and the kuyang:
// a floating head with big eyes, long black hair, dangling organs and two small arms,
// hovering outside the window. One three.js scene, posed per frame from the flow
// timeline (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus.
//
// ANTI-DEFECT (lessons from Kuntilanak + Pocong): NO mist cards anywhere; NO held props
// (the logbook, frangipani flower and note sit ON the desk, never in a hand); NO
// beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm window/porch lamp), never fog cards. The kuyang NEVER enters the
// building — it only hovers at the window threshold, then drifts back into the dark.
import * as THREE from "three";
import { Pen, bodyFront, SARI, KUYANG, Expr } from "./toon";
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

// ---- puskesmas layout ----
const HUT = { x: 0, z: -8 }; // puskesmas front wall (faces +z, toward the camera)
const BENCH = { x: -1.4, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const SARI_X = -1.4, KUYANG_X = 0.3; // Sari's seat on the bench; the kuyang floats at the window
const WINDOW = { x: 0.3, y: 1.7, z: -7.97 }; // big window centre (front-wall face z = -8)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. SIT_Z MUST stay -4.0 (pre-render checklist). */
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
  private kuyang = new Actor(this.root);
  private sari = new Actor(this.root);
  private lampBulb: THREE.Mesh; // flickers once in F4 (the porch lamp "berkedip sekali")
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private deskGroup = new THREE.Group();
  private windowMat: THREE.MeshBasicMaterial; // big window glow (warm at night, pale in the morning)
  private handprint = new THREE.Group(); // small handprint on the window glass, from inside (F12 only)
  private cradle = new THREE.Group(); // bassinet with the sleeping baby (F12 only)
  private kamboja = new THREE.Group(); // frangipani flower + note on the desk (morning, F11+)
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
    // warm porch-lamp light over the bench/desk (night flights only; off in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(-1.2, 2.3, -6.5);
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

    // ---- ground: dark night grass + dirt path to the puskesmas ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- the puskesmas: front wall (plaster) + flat roof slab + big window + delivery-room door ----
    // The wall faces the camera/road. The big window (2.2 x 1.8 m, centre 0.3, 1.7) is the hook —
    // the kuyang floats in front of it. The delivery-room door is right of the window.
    const wallM = lam("puskesmasWall", () => ({ map: plasterTex(), color: "#8a7a64" }));
    const walls = new THREE.Mesh(boxGeo(V(-4.5, 0, -8.5), V(4.5, 3.6, -8)), wallM);
    walls.castShadow = true; walls.receiveShadow = true;
    R.add(walls);
    // flat roof: one slab with a small overhang toward the road. It does NOT cast shadows
    // (Ajayy 23:20 "kotak biru" + 2026-12-10 02:02 "tiga pita biru diagonal"): a low-moon
    // shadow from a roof slab lands metres in front of the building and reads as a
    // floating blue slab, not a shadow.
    const roofM = lam("puskesmasRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 1.6), roofM);
    slab.position.set(0, 3.67, -8.25);
    slab.castShadow = false;
    R.add(slab);
    // green cross sign above the window (flat, no text — a health-centre marker)
    const crossM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.55, 0.25) });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.06), crossM);
    crossV.position.set(0.3, 3.15, -7.96);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.06), crossM);
    crossH.position.set(0.3, 3.15, -7.96);
    R.add(crossV, crossH);
    // big window: warm glow plane + dark wood frame + cross mullion + sill
    this.windowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.05, 0.42) });
    const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), this.windowMat);
    winGlow.position.set(WINDOW.x, WINDOW.y, WINDOW.z);
    R.add(winGlow);
    const frameM = new THREE.MeshLambertMaterial({ color: "#3a2a1a" });
    for (const [fx, fy, fw, fh] of [
      [WINDOW.x, WINDOW.y + 0.95, 2.4, 0.1], [WINDOW.x, WINDOW.y - 0.95, 2.4, 0.1],
      [WINDOW.x - 1.15, WINDOW.y, 0.1, 2.0], [WINDOW.x + 1.15, WINDOW.y, 0.1, 2.0],
    ] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.08), frameM);
      fr.position.set(fx, fy, -7.96);
      R.add(fr);
    }
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.05), frameM);
    mullV.position.set(WINDOW.x, WINDOW.y, -7.95);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.05), frameM);
    mullH.position.set(WINDOW.x, WINDOW.y, -7.95);
    R.add(mullV, mullH);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.22), new THREE.MeshLambertMaterial({ color: "#6a5a44" }));
    sill.position.set(WINDOW.x, WINDOW.y - 1.0, -7.9);
    R.add(sill);
    // small handprint on the window glass, FROM INSIDE (F12 cliffhanger): palm + 5 fingers,
    // dark smudge on the glow — built once, shown only in F12.
    const printM = new THREE.MeshBasicMaterial({ color: "#3a2f28", transparent: true, opacity: 0.85 });
    const palm = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), printM);
    palm.position.set(0, 0, 0);
    this.handprint.add(palm);
    for (let i = 0; i < 5; i++) {
      const ang = (-0.8 + i * 0.4);
      const finger = new THREE.Mesh(new THREE.CircleGeometry(0.027, 8), printM);
      finger.position.set(Math.sin(ang) * 0.11, 0.11 + Math.cos(ang) * 0.06, 0);
      this.handprint.add(finger);
    }
    // left window pane (x -0.1): Sari stands at x 0.9 in F12, so a print on the
    // right pane would hide behind her head (v1 defect) — but x -0.6 turned out
    // to be OUTSIDE the F12 frame (NDC -1.24, v2 defect). x -0.1 sits in the
    // left pane, ~7% inside the left frame edge, clear of Sari's head.
    this.handprint.position.set(-0.1, 1.15, -7.94);
    this.handprint.visible = false;
    R.add(this.handprint);
    // delivery-room door (dark wood, right of the window) + frame + small lamp above it
    const doorM = new THREE.MeshLambertMaterial({ color: "#4a3220" });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.08), doorM);
    door.position.set(3.1, 1.1, -7.96);
    R.add(door);
    for (const [fx, fy, fw, fh] of [
      [3.1, 2.25, 1.2, 0.1], [2.55, 1.1, 0.1, 2.3], [3.65, 1.1, 0.1, 2.3],
    ] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.08), frameM);
      fr.position.set(fx, fy, -7.96);
      R.add(fr);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.1, 0.6) }));
    knob.position.set(2.75, 1.05, -7.9);
    R.add(knob);
    // porch lamp: wall-mounted bracket + bulb + glow sprite beside the window (the lamp
    // that flickers once in F4, "lampu puskesmas berkedip sekali")
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(-1.6, 2.62, -7.7);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(-1.6, 2.52, -7.7);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(-1.6, 2.9, -7.7);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(-1.6, 2.52, -7.7); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- the bench (seat y 0.30) where Sari sits ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 1.5, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 1.5, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 1.3, BENCH.z - 0.2], [BENCH.x + 1.3, BENCH.z - 0.2], [BENCH.x - 1.3, BENCH.z + 0.2], [BENCH.x + 1.3, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);
    // ---- the guard desk (meja jaga) + logbook ON it (never held) ----
    const deskWood = lam("deskWood", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const deskTop = new THREE.Mesh(boxGeo(V(-3.5, 0.72, -5.75), V(-2.3, 0.78, -5.05)), deskWood);
    deskTop.castShadow = true; deskTop.receiveShadow = true;
    this.deskGroup.add(deskTop);
    for (const [lx, lz] of [[-3.4, -5.65], [-2.4, -5.65], [-3.4, -5.15], [-2.4, -5.15]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, 0.72, lz + 0.04)), deskWood);
      this.deskGroup.add(leg);
    }
    // open logbook (buku jaga) lying on the desk: two white pages
    for (const s of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.38), new THREE.MeshLambertMaterial({ color: "#efe8d0" }));
      page.position.set(-2.9 + s * 0.13, 0.795, -5.4);
      page.rotation.z = -s * 0.14;
      this.deskGroup.add(page);
    }
    R.add(this.deskGroup);
    // ---- frangipani flower + note ON the desk (morning, F11+): static props, never held ----
    // kamboja: 5 white petals (flattened spheres) around a yellow centre, on a green stem.
    // Petals use MeshBasicMaterial (unlit): Lambert petals read dark-brown in the morning
    // shade (v1 defect — the flower looked like a dark blob, not a white frangipani).
    const petalM = new THREE.MeshBasicMaterial({ color: "#f7f3e8" });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), petalM);
      petal.scale.set(1, 0.35, 0.55);
      petal.position.set(-2.6 + Math.cos(a) * 0.11, 0.82, -5.25 + Math.sin(a) * 0.11);
      petal.rotation.y = -a;
      this.kamboja.add(petal);
    }
    const centre = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: "#e8c45a" }));
    centre.position.set(-2.6, 0.83, -5.25);
    this.kamboja.add(centre);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), new THREE.MeshLambertMaterial({ color: "#3a6a2a" }));
    stem.position.set(-2.55, 0.8, -5.18); stem.rotation.z = 0.5;
    this.kamboja.add(stem);
    // note (catatan): small white paper, slightly rotated, under the flower
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.008, 0.28), new THREE.MeshLambertMaterial({ color: "#f2ede0" }));
    note.position.set(-2.62, 0.79, -5.28); note.rotation.y = 0.25;
    this.kamboja.add(note);
    this.kamboja.visible = false;
    R.add(this.kamboja);
    // ---- bassinet with the sleeping baby (F12 only): white cradle + tiny wrapped bundle ----
    const cradleM = new THREE.MeshLambertMaterial({ color: "#e8e2d2" });
    const basket = new THREE.Mesh(boxGeo(V(1.15, 0.35, -6.95), V(2.05, 0.75, -6.35)), cradleM);
    basket.castShadow = true;
    this.cradle.add(basket);
    for (const [lx, lz] of [[1.25, -6.85], [1.95, -6.85], [1.25, -6.45], [1.95, -6.45]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.35, lz + 0.03)), cradleM);
      this.cradle.add(leg);
    }
    // swaddled baby: white bundle + tiny head. Both use MeshBasicMaterial (unlit):
    // Lambert read the bundle as a brown loaf in the morning shade (v1 defect).
    const bundle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: "#f7f3e8" }));
    bundle.scale.set(1.6, 0.55, 0.9);
    bundle.position.set(1.6, 0.78, -6.65);
    this.cradle.add(bundle);
    const babyHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2d3a8" }));
    babyHead.position.set(1.32, 0.8, -6.65);
    this.cradle.add(babyHead);
    this.cradle.visible = false;
    R.add(this.cradle);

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

  /** Sari expressions per flight + frame (reactions land on the word) */
  private exprSari(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // introducing herself, writing in the logbook
      case 3: return "neutral"; // the birth that afternoon
      case 4: return f < 850 ? "neutral" : "nervous"; // lamp flickers once, then the sound
      case 5: return "shock"; // the head at the window
      case 6: return f < 1600 ? "shock" : "nervous"; // it whispers the baby's name
      case 7: return f < 1950 ? "shock" : "neutral"; // its eyes turn sad — fear softens
      case 8: return "neutral"; // quiet recognition
      case 9: return "neutral"; // "Ibunya meninggal saat melahirkan Sari."
      case 10: return "neutral"; // watching it drift away
      case 11: return "relief"; // morning: flower + note
      case 12: return f < 3050 ? "relief" : "nervous"; // baby sleeps — then the handprint
      default: return "neutral";
    }
  }

  /** Kuyang expressions per flight + frame: neutral stare, then the eyes turn sad (F7-) */
  private exprKuyang(id: number, f: number): Expr {
    switch (id) {
      case 7: return f < 1900 ? "neutral" : "pained"; // "matanya berubah. Bukan marah. Sedih."
      case 8: return "pained"; // the sad face, up close
      case 9: return "pained";
      case 10: return "pained"; // drifting back, still sad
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
    // lamp glow + light + window: on at night, off in the golden morning.
    // F4: ONE flicker as the lamp blinks once (f ~850, "lampu puskesmas berkedip sekali").
    // The bulb mesh itself must go DARK in the morning — v1 left it glowing yellow
    // (its Basic colour was set from `flick` only, which is 1 outside F4).
    const flick = id === 4 ? 1 - 0.85 * Math.exp(-(((f - 850) / 7) ** 2)) : 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const bulbK = light === "night" ? flick : 0.05;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * bulbK, 1.45 * bulbK, 0.45 * bulbK);
    if (light === "night") this.windowMat.color.setRGB(1.8 * flick, 1.05 * flick, 0.42 * flick);
    else this.windowMat.color.setRGB(1.15, 1.2, 1.25); // morning: pale daylight in the window
    // ---- morning props: kamboja + note on the desk (F11+), cradle (F12), handprint (F12) ----
    this.kamboja.visible = id >= 11;
    this.cradle.visible = id === 12;
    this.handprint.visible = id === 12;
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SARI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === KUYANG ? "kuy" : "sar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // KUYANG VEIL (Ep 11): the floating head's dangling organs + its ONLY two arms.
          // The face itself comes from bodyFront (bigEyes: two big eyes + mouth, long
          // black hair, pale skin — C15). This block adds ONLY what bodyFront cannot:
          // the organ mass hanging below the chin and the two small arms.
          // ORGANS: flat dark-red shapes (y 555-880) covering bodyFront's sit-torso
          // bean, so NO body reads below the head — a head with dangling entrails,
          // NOT a head on shoulders. Flat shapes only, NO particles.
          p.poly([[205, 555], [395, 555], [400, 720], [372, 880], [228, 880], [200, 720]], "#6a1f24", 4);
          // organ strands + lumps (flat, darker/lighter reds — fabric of the entrails)
          p.line([[250, 580], [246, 760]], "#4a1418", 10, false);
          p.line([[300, 580], [304, 800]], "#4a1418", 12, false);
          p.line([[350, 580], [356, 760]], "#4a1418", 10, false);
          p.ell(268, 660, 16, 22, "#7a2428", 2.5);
          p.ell(332, 700, 14, 20, "#7a2428", 2.5);
          p.ell(300, 820, 18, 16, "#5a181c", 2.5);
          // exactly TWO small arms, pale skin, thick enough to read (20u — the
          // "kecil" arms are still well above the 0.8x sit-leg threshold). The
          // kuyang's ONLY arms (hideArms: true suppresses bodyFront's pair, which
          // would be the "four arms" defect). F5: both arms sweep RIGHT toward the
          // delivery-room door (same two lines, ternary endpoints — the pre-render
          // checklist still counts exactly 2 lines ending at y778, pola Ep 9).
          const pointing = id === 5;
          p.line(pointing ? [[224, 610], [270, 660], [330, 778]] : [[224, 610], [222, 700], [252, 778]], "#f2ddd0", 20);
          p.line(pointing ? [[376, 610], [400, 660], [430, 778]] : [[376, 610], [378, 700], [348, 778]], "#f2ddd0", 20);
          p.dot(pointing ? 330 : 252, 778, 10, "#f2ddd0");
          p.dot(pointing ? 430 : 348, 778, 10, "#f2ddd0");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Kuyang: F1 hook silhouette at the window, F5-F8 at the window/door threshold, F10 retreat ----
    const showKuyang = id === 1 || id === 5 || id === 6 || id === 7 || id === 8 || id === 10;
    let kuyVisible = showKuyang;
    if (id === 10 && f >= 2520) kuyVisible = false; // drifted back into the dark
    this.kuyang.mesh.visible = kuyVisible;
    if (kuyVisible) {
      // F10: drifts slowly back toward the window and up, shrinking into the dark.
      // Retreat is CAPPED at z -7.9 (just in front of the wall face -8): v1 drifted
      // to -8.6, i.e. INSIDE the wall — the head clipped through the wall instead
      // of vanishing into the dark. Visibility ends at f 2520 regardless.
      const retreat = id === 10 ? smooth((f - 2439) / 80) : 0;
      const kz = id === 5 ? -6.9 : id === 6 ? -6.6 : id === 7 ? -6.4 : id === 8 ? -6.2 : id === 10 ? -6.4 - 1.5 * retreat : -6.9;
      const ky = 0.55 + (id === 10 ? 0.4 * retreat : 0);
      const sway = 0.03 * Math.sin(t * 1.1); // the head bobs gently as it hovers
      place(this.kuyang, KUYANG_X, ky + sway, kz, KUYANG, this.exprKuyang(id, f), 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
    }
    // ---- Sari: F2-F6 at the bench/desk, F7/F10 standing at the door, F9 alone, F11 morning desk, F12 by the cradle ----
    const showSari = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7 || id === 9 || id === 10 || id === 11 || id === 12;
    this.sari.mesh.visible = showSari;
    if (showSari) {
      if (id === 2 || id === 3 || id === 9 || id === 11) {
        // sitting on the bench (F3 leans toward the window at the end, F9/F11 sit and listen)
        const turnS = id === 3 ? 0.1 * smooth((f - 700) / 60) : 0;
        place(this.sari, SARI_X, SIT_Y, SIT_Z, SARI, this.exprSari(id, f), 51,
          { mode: "sit", yawOff: turnS });
      } else if (id === 4) {
        // sitting, turns toward the window as the sound comes (f 900-1033)
        const turnS = 0.35 * smooth((f - 900) / 60);
        place(this.sari, SARI_X, SIT_Y, SIT_Z, SARI, this.exprSari(id, f), 51,
          { mode: "sit", yawOff: turnS });
      } else if (id === 5 || id === 6) {
        // standing by the bench, stepped toward the window/kuyang (x -0.3, close to
        // the kuyang at x 0.3 — the 9:16 frame is too narrow for a 1.7 m gap, v1
        // put Sari half/out of frame in F5/F6)
        place(this.sari, -0.3, 0, -5.0, SARI, this.exprSari(id, f), 51,
          { mode: "stand", yawOff: 0.55 });
      } else if (id === 7 || id === 10) {
        // standing at the door, facing the kuyang at the threshold
        place(this.sari, -0.5, 0, -5.0, SARI, this.exprSari(id, f), 51,
          { mode: "stand", yawOff: 0.45 });
      } else {
        // F12: standing by the cradle, looking at the delivery room + window
        place(this.sari, 0.9, 0, -5.2, SARI, this.exprSari(id, f), 51,
          { mode: "stand", yawOff: -0.4 });
      }
    }
    this.pool.flush();
    if (kuyVisible) this.kuyang.bind();
    if (showSari) this.sari.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-1.4, 1.0, -4.3);
      case 3: return this.focus.set(-1.5, 0.9, -4.3);
      case 4: return this.focus.set(-0.9, 1.0, -4.6);
      case 5: return this.focus.set(-0.2, 1.3, -6.4);
      case 6: return this.focus.set(0, 1.3, -6.4);
      case 7: return this.focus.set(-0.1, 1.3, -5.8);
      case 8: return this.focus.set(0.3, 2.3, -6.4);
      case 9: return this.focus.set(-1.2, 1.0, -4.3);
      case 10: return this.focus.set(-0.1, 1.3, -6.2);
      case 11: return this.focus.set(-2.0, 0.9, -5.0);
      case 12: return this.focus.set(0.9, 1.2, -6.6);
      default: return this.focus.set(0, 2.5, -8);
    }
  }
}
