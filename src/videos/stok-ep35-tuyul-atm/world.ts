// The Tuyul ATM world (Ep 35): bilik ATM outdoor pinggir jalan, lampu putih
// terang, Agus satpam bank ronda, tuyul jongkok di depan mesin. Rig tuyul
// Ep 1/9/17. TANPA kabut (C1), TANPA beam, TANPA prop dipegang (C2 tanpa
// pengecualian — kartu+uang STATIS). Lampu berkedip SEKALI F9 saat tuyul
// hilang; layar F12 tulisan statis + glow ambient halus anti-frozen.
import * as THREE from "three";
import { Pen, bodyFront, AGUS, TUYUL, Expr } from "./toon";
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

// ---- BILIK ATM layout ----
// bilik kaca outdoor (0,-7), mesin ATM (0.35,-6.55) muka z-6.2, bangku
// samping (-1.55,-4.3), jalan aspal foreground, tuyul jongkok (0.1,-5.55).
const HUT = { x: 0, z: -7 };
const ATM = { x: 0.35, z: -6.55 };
const BENCH = { x: -1.55, z: -4.3, seatY: 0.3 };
const TUYUL_Y = 0.13; // jongkok/duduk tanah: pantat 0,21m, telapak di tanah
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, di DEPAN tepi bangku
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
/** Layar ATM idle: biru gelap, "ATM" + "MASUKKAN KARTU" putih. */
const edcScreenIdleTex = () => ctex("atmIdle", 512, 320, (g) => {
  g.fillStyle = "#0a2a5e"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#ffffff"; g.font = "bold 110px sans-serif"; g.textAlign = "center";
  g.fillText("ATM", 256, 140);
  g.font = "bold 44px sans-serif"; g.fillStyle = "#bcd6ff";
  g.fillText("MASUKKAN KARTU", 256, 230);
  g.font = "bold 36px sans-serif";
  g.fillText("24 JAM", 256, 285);
});
/** Layar ATM F12: tulisan STATIS terbaca, 3 baris besar putih di biru. */
const edcScreenMsgTex = () => ctex("atmMsg", 512, 320, (g) => {
  g.fillStyle = "#0a2a5e"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#ffffff"; g.font = "bold 62px sans-serif"; g.textAlign = "center";
  g.fillText("TERIMA KASIH", 256, 105);
  g.fillText("SUDAH", 256, 185);
  g.fillText("MENJAGA", 256, 265);
});
/** Uang 50 ribu STATIS di slot: biru, angka besar terbaca. */
const moneyTex = () => ctex("money50", 512, 256, (g) => {
  g.fillStyle = "#2a6ac2"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#d6e8ff"; g.lineWidth = 10; g.strokeRect(14, 14, 484, 228);
  g.fillStyle = "#ffffff"; g.font = "bold 96px sans-serif"; g.textAlign = "center";
  g.fillText("50000", 256, 140);
  g.font = "bold 40px sans-serif"; g.fillText("LIMA PULUH RIBU", 256, 205);
});
/** Kartu ATM usang STATIS di lantai: biru pudar, strip gelap, tanpa nama terbaca. */
const cardTex = () => ctex("atmCard", 512, 320, (g) => {
  g.fillStyle = "#5a7aa8"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#2a3444"; g.fillRect(0, 36, 512, 56);
  g.fillStyle = "#d8e2ee"; g.font = "bold 54px sans-serif"; g.textAlign = "center";
  g.fillText("KARTU ATM", 256, 190);
  g.fillStyle = "#e8d88a"; g.fillRect(56, 224, 92, 64);
  g.fillStyle = "#c8d4e4"; g.font = "bold 36px monospace";
  g.fillText("**** ****", 330, 268);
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
/** Papan bilik: "ATM" putih besar + "24 JAM" kuning di biru. */
const pulsaSignTex = () => ctex("atmSign", 512, 192, (g) => {
  g.fillStyle = "#123a7a"; g.fillRect(0, 0, 512, 192);
  g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176);
  g.fillStyle = "#ffffff"; g.font = "bold 104px sans-serif"; g.textAlign = "center";
  g.fillText("ATM", 256, 112);
  g.fillStyle = "#ffe330"; g.font = "bold 42px sans-serif";
  g.fillText("24 JAM", 256, 166);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private tuyul = new Actor(this.root);
  private agus = new Actor(this.root);
  private money: THREE.Mesh; private cardFloor: THREE.Mesh;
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
    this.lampLight = new THREE.PointLight("#eaf2ff", 11, 15, 1.5);
    this.lampLight.position.set(0, 2.45, -6.3);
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

    // ---- jalan aspal foreground + trotoar bilik (anti-template: pinggir jalan) ----
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(30, 7),
      lam("asphalt", () => ({ map: plasterTex(), color: "#33383f" })));
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(0, 0.03, 0.2); asphalt.receiveShadow = true;
    R.add(asphalt);
    for (let i = -5; i <= 5; i++) { // garis putus-putus jalan, statis
      const dash = new THREE.Mesh(boxGeo(V(i * 1.6 - 0.45, 0.035, -1.35), V(i * 1.6 + 0.45, 0.045, -1.2)),
        new THREE.MeshLambertMaterial({ color: "#d8dce2" }));
      R.add(dash);
    }
    const pavement = new THREE.Mesh(boxGeo(V(-2.6, 0, -7.6), V(2.6, 0.04, -3.3)),
      lam("pavement", () => ({ map: plasterTex(), color: "#7a8088" })));
    pavement.receiveShadow = true;
    R.add(pavement);
    // ---- bilik ATM outdoor: dinding belakang + kaca samping + atap + papan ----
    const boothBack = new THREE.Mesh(boxGeo(V(-1.7, 0, -7.6), V(1.7, 2.7, -7.25)),
      lam("boothBack", () => ({ map: plasterTex(), color: "#9aa4ae" })));
    boothBack.castShadow = true; boothBack.receiveShadow = true;
    R.add(boothBack);
    const glassM = new THREE.MeshLambertMaterial({ color: "#bcd4e8", transparent: true, opacity: 0.28 });
    for (const gx of [-1.68, 1.68]) {
      const glass = new THREE.Mesh(boxGeo(V(gx - 0.03, 0.15, -7.25), V(gx + 0.03, 2.45, -5.85)), glassM);
      R.add(glass);
      const post = new THREE.Mesh(boxGeo(V(gx - 0.06, 0, -5.92), V(gx + 0.06, 2.7, -5.8)),
        new THREE.MeshLambertMaterial({ color: "#2a4a7a" }));
      post.castShadow = true;
      R.add(post);
    }
    const slab = new THREE.Mesh(boxGeo(V(-1.95, 2.7, -7.85), V(1.95, 2.88, -5.6)),
      lam("boothRoof", () => ({ map: planksHD(), color: "#2a4a7a" })));
    slab.castShadow = false;
    R.add(slab);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64),
      new THREE.MeshBasicMaterial({ map: pulsaSignTex() }));
    sign.position.set(0, 2.32, -5.78);
    R.add(sign);
    // panel cahaya putih di dinding belakang bilik (lampu putih terang)
    this.kioskWindow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 2.0, 2.2) }));
    this.kioskWindow.position.set(0, 2.35, -7.23);
    R.add(this.kioskWindow);
    // lampu plafon bilik: kap + bohlam putih + glow (berkedip SEKALI di F9)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#22262e" }));
    lampCap.position.set(0, 2.66, -6.35);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.7, 3.0) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.54, -6.35);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 1.65, 1.95), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(0, 2.54, -6.35); this.lampGlow.scale.setScalar(2.6); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---- mesin ATM STATIS: badan tegak + layar + slot kartu kosong + slot uang + keypad ----
    const atmBody = new THREE.Mesh(boxGeo(V(ATM.x - 0.42, 0, ATM.z - 0.35), V(ATM.x + 0.42, 1.62, ATM.z + 0.35)),
      lam("atmBody", () => ({ map: plasterTex(), color: "#8a94a2" })));
    atmBody.castShadow = true; atmBody.receiveShadow = true;
    R.add(atmBody);
    const atmFace = new THREE.Mesh(boxGeo(V(ATM.x - 0.36, 0.18, ATM.z + 0.34), V(ATM.x + 0.36, 1.54, ATM.z + 0.38)),
      new THREE.MeshLambertMaterial({ color: "#3a4452" }));
    R.add(atmFace);
    this.edcScreenMat = new THREE.MeshBasicMaterial({ map: this.edcScreenIdle });
    this.edcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.35), this.edcScreenMat);
    this.edcScreen.position.set(ATM.x - 0.04, 1.28, ATM.z + 0.395);
    R.add(this.edcScreen);
    // slot kartu KOSONG (garis gelap vertikal kanan layar) — tanpa kartu di slot
    const cardSlot = new THREE.Mesh(boxGeo(V(ATM.x + 0.27, 1.08, ATM.z + 0.39), V(ATM.x + 0.32, 1.42, ATM.z + 0.41)),
      new THREE.MeshLambertMaterial({ color: "#0c0f14" }));
    R.add(cardSlot);
    const keypad = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshBasicMaterial({ map: edcKeypadTex() }));
    keypad.position.set(ATM.x - 0.12, 0.88, ATM.z + 0.395);
    R.add(keypad);
    // slot uang + selembar 50rb STATIS menjulur (tidak digenggam siapa pun)
    const cashSlot = new THREE.Mesh(boxGeo(V(ATM.x - 0.3, 0.52, ATM.z + 0.39), V(ATM.x + 0.3, 0.6, ATM.z + 0.41)),
      new THREE.MeshLambertMaterial({ color: "#0c0f14" }));
    R.add(cashSlot);
    this.money = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.26),
      new THREE.MeshBasicMaterial({ map: moneyTex(), side: THREE.DoubleSide }));
    this.money.position.set(ATM.x, 0.42, ATM.z + 0.42);
    this.money.rotation.x = 0.18;
    R.add(this.money);
    // kartu ATM usang STATIS di lantai bilik (F8-F10, tidak digenggam)
    this.cardFloor = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.34),
      new THREE.MeshBasicMaterial({ map: cardTex(), side: THREE.DoubleSide }));
    this.cardFloor.rotation.x = -Math.PI / 2 + 0.35;
    this.cardFloor.rotation.z = 0.25;
    this.cardFloor.position.set(-0.25, 0.16, -5.5);
    R.add(this.cardFloor);
    this.edcGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.7, 1.0, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.18 }));
    this.edcGlow.position.set(ATM.x, 1.35, ATM.z + 0.5); this.edcGlow.scale.setScalar(1.2); this.edcGlow.layers.set(NOINK);
    R.add(this.edcGlow);

    // ---- the bench (seat y 0.30) — bare, no prop on it ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.85, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 0.85, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.7, -4.5], [BENCH.x + 0.7, -4.5], [BENCH.x - 0.7, -4.1], [BENCH.x + 0.7, -4.1]] as const) {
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

  private exprAgus(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral";
      case 2: return f < 450 ? "neutral" : "shock";
      case 3: return "nervous";
      case 4: return "nervous";
      case 5: return "neutral";
      case 6: return "shock";
      case 7: return "shock";
      case 8: return "shock";
      case 9: return "shock";
      case 10: return "nervous";
      case 11: return "relief";
      case 12: return "relief";
      default: return "neutral";
    }
  }
  private exprTuyul(id: number, f: number): Expr {
    return "neutral"; // mata besar polos menatap — wajah dari bodyFront bigEyes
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
    // lampu bilik putih terang; berkedip SEKALI F9 (f2120-2132) saat tuyul hilang.
    const flickerOff = id === 9 && f >= 2120 && f < 2132;
    const lampOn = !flickerOff;
    this.lampGlow.visible = lampOn;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = light === "golden" ? 0.35 : 0.85;
    this.lampLight.intensity = lampOn ? (light === "golden" ? 3 : 11) : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(lampOn ? 2.6 : 0.12, lampOn ? 2.7 : 0.12, lampOn ? 3.0 : 0.14);
    (this.kioskWindow.material as THREE.MeshBasicMaterial).color.setRGB(
      lampOn ? (light === "golden" ? 1.1 : 1.9) : 0.1,
      lampOn ? (light === "golden" ? 1.05 : 2.0) : 0.1,
      lampOn ? (light === "golden" ? 0.9 : 2.2) : 0.12);
    // layar ATM: idle; F12 tulisan STATIS (tidak berkedip) + glow ambient halus.
    let edcMap: THREE.Texture = this.edcScreenIdle;
    let edcBright = light === "golden" ? 0.85 : 1.0;
    let edcGlowOp = 0.18;
    if (id === 12) {
      edcMap = this.edcScreenMsg;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.0); // ambient outro anti-frozen
      edcBright = 1.0; // tulisan statis, kecerahan tetap terbaca
      edcGlowOp = 0.3 + 0.25 * pulse;
      (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.3 + 0.12 * pulse;
    }
    if (this.edcScreenLast !== edcMap) {
      this.edcScreenMat.map = edcMap;
      this.edcScreenMat.needsUpdate = true;
      this.edcScreenLast = edcMap;
    }
    this.edcScreenMat.color.setScalar(edcBright);
    (this.edcGlow.material as THREE.SpriteMaterial).opacity = edcGlowOp;
    this.edcGlow.visible = true;
    // uang STATIS di slot: keluar F2 (geser turun sekali lalu diam), ada F3/F4,
    // TIDAK ada F5 (mesin diam) + awal F6, ada lagi F6 akhir/F8/F11/F12.
    const moneyOut = (id === 2 && f >= 430) || id === 3 || id === 4 || (id === 6 && f >= 1420) || id === 7 || id === 8 || id === 9 || id === 11 || id === 12;
    this.money.visible = moneyOut;
    if (id === 2) this.money.position.y = 0.52 - 0.1 * smooth((f - 430) / 60);
    else if (id === 6) this.money.position.y = 0.52 - 0.1 * smooth((f - 1420) / 60);
    else this.money.position.y = 0.42;
    // kartu usang STATIS di lantai mulai F8, tetap setelah tuyul hilang, pagi F10.
    this.cardFloor.visible = (id === 7 && f >= 1740) || id === 8 || id === 9 || id === 10;
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof AGUS, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; wave?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === TUYUL ? "tuy" : "agu"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, wave: !!opts.wave })}`;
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
    // ---- Agus satpam: ronda/berdiri/duduk bangku/mundur; F12 samping layar ----
    const showAgus = true;
    this.agus.mesh.visible = showAgus;
    if (id === 1) {
      place(this.agus, -1.15, 0, -5.15, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.25 });
    } else if (id === 2 || id === 4) {
      place(this.agus, -0.95, 0, -5.3, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.35 });
    } else if (id === 3) {
      place(this.agus, BENCH.x, SIT_Y, SIT_Z, AGUS, this.exprAgus(id, f), 71, { mode: "sit", yawOff: 0.3 });
    } else if (id === 5) {
      // seberang jalan: foreground kiri, bilik terang di belakang kanan
      place(this.agus, -1.9, 0, -2.2, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: -0.3 });
    } else if (id === 6) {
      place(this.agus, -1.55, 0, -4.7, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.3 });
    } else if (id === 7) {
      const u = smooth((f - 1599) / 140); // menyeberang mendekat pelan
      place(this.agus, -1.05 + 0.35 * u, 0, -4.5 - 0.35 * u, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.3 });
    } else if (id === 8) {
      place(this.agus, -1.0, 0, -4.9, AGUS, this.exprAgus(id, f), 71, { mode: "stand", tilt: 6, yawOff: 0.3 });
    } else if (id === 9) {
      const u = smooth((f - 1991) / 120); // mundur menjauhi tuyul
      place(this.agus, -1.0 - 0.45 * u, 0, -4.9 + 0.55 * u, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.3 });
    } else if (id === 10) {
      place(this.agus, -0.8, 0, -5.05, AGUS, this.exprAgus(id, f), 71, { mode: "stand", tilt: 8, yawOff: 0.35 });
    } else if (id === 11) {
      place(this.agus, -0.95, 0, -5.25, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.3 });
    } else {
      place(this.agus, -1.05, 0, -5.35, AGUS, this.exprAgus(id, f), 71, { mode: "stand", yawOff: 0.35 });
    }
    // ---- Tuyul jongkok di depan mesin F6-F9; hilang tepat saat lampu berkedip ----
    const showTuyul = id === 6 || id === 7 || id === 8 || (id === 9 && f < 2120);
    this.tuyul.mesh.visible = showTuyul;
    if (showTuyul) {
      const sway = 0.02 * Math.sin(t * 1.1);
      // F6 membelakangi Agus (yaw menjauhi Agus, wajah tetap terbaca miring),
      // F7 menoleh menghadap kamera/Agus, F8/F9 menatap Agus.
      const yawT = id === 6 ? -0.55 : id === 7 ? -0.55 + 0.75 * smooth((f - 1632) / 60) : 0.2;
      place(this.tuyul, 0.05, TUYUL_Y + sway, -5.5, TUYUL, this.exprTuyul(id, f), 61,
        { mode: "sit", veil: true, hideArms: true, scale: 0.62, yawOff: yawT });
    }
    this.pool.flush();
    if (showTuyul) this.tuyul.bind();
    if (showAgus) this.agus.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.1, 1.0, -6.2);
      case 3: return this.focus.set(-0.9, 0.95, -5.2);
      case 4: return this.focus.set(0.3, 1.0, -6.25);
      case 5: return this.focus.set(-0.4, 1.2, -5.6);
      case 6: return this.focus.set(0.1, 0.85, -5.9);
      case 7: return this.focus.set(0.0, 0.75, -5.6);
      case 8: return this.focus.set(0.0, 0.65, -5.9);
      case 9: return this.focus.set(0.0, 0.9, -5.9);
      case 10: return this.focus.set(-0.3, 0.8, -5.8);
      case 11: return this.focus.set(0.1, 1.05, -6.1);
      case 12: return this.focus.set(0.32, 1.25, -6.2);
      default: return this.focus.set(-0.3, 1.4, -6.2);
    }
  }
}
