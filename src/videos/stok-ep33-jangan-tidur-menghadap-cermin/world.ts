// The "Jangan Tidur Menghadap Cermin" world (Ep 33, Pamali): ruang jaga kecil di ujung
// koridor rumah sakit — tempat tidur horizontal (kepala kiri, kaki mengarah cermin),
// cermin besar di dinding belakang kanan, pintu ke koridor di dinding kiri; koridor
// panjang satu vanishing point, lampu putih pucat, hujan pelan di jendela ujung,
// kursi roda ASLI terparkir diam dekat pintu ruang jaga.
// ANTI-DEFECT: NO fog/mist cards (C1), NO held props (tanpa pengecualian Ep 33),
// NO beams. Kursi roda di DALAM cermin berpindah ANTAR-SHOT saja (jauh F1/F2 ->
// dekat F5/F6 -> samping tempat tidur F8/F10), TIDAK didorong tangan: perempuan
// bergaun putih BERDIRI di belakangnya, kedua tangan di sisi badan jauh dari handle.
// Kursi roda koridor selalu diam + kosong; pagi (F12) ia menghadap pintu.
// Perempuan di cermin = wajah Lina 10 tahun lebih tua (veil: 2 mata besar C15 +
// tepat 2 lengan C14 hideArms; uban + garis lelah terungkap F9).
import * as THREE from "three";
import { Pen, bodyFront, LINA, KUNTILANAK, Expr } from "./toon";
import { lam, V, boxGeo, Batch } from "./build";
import { ctex, cloudHD, rep, planksHD, stoneHD } from "./paint";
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

// ---- layout: ONE small boarding-house room + upstairs corridor + terrace ----
// Room: x -2.5..+2.5, z -5.2..-2.5, open toward the camera (+z). Back wall z -5.2.
// Mirror on back wall right (x 0.35..1.85, y 0.85..2.55). Bed left, Lina sits at SIT_Z -4.0.
// The room door is in the shared left wall (x -2.5, z -4.0) and opens into the room.
// Corridor: x -4.6..-2.5, z +4..-8, doors on both walls, warm hanging lamps,
// far end wall z -8 with a small window. Terrace at the near end (z +4..+5.6):
// open arch, railing, night sky beyond.
const BENCH = { x: -1.3, z: -4.3, seatY: 0.5 }; // bed edge (Lina sits up in bed, SIT_Z in front)
const MIRROR = { x0: 0.35, x1: 1.85, y0: 0.85, y1: 2.55, z: -5.10 };
const REFLECT = { x: 1.1, y: 1.05, z: -5.05, scale: 0.58 }; // woman IN the mirror
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the stool, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)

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
/** moon direction (fixed in the world: low behind-left, so the disc is IN the terrace/window views) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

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
/** domestic wallpaper: warm cream with faint vertical stripes (the room's own identity —
 *  Ep 22 was bamboo, Ep 23 old dark corridor, Ep 24 cold neon: this room is WARM + domestic). */
const wallpaperTex = () => ctex("wallpaper", 256, 256, (g, r) => {
  g.fillStyle = "#cfe0d6"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = "rgba(90,140,125,0.20)"; g.fillRect(x, 0, 10, 256);
    g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(x + 14, 0, 4, 256);
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(80,110,100,0.08)" : "rgba(255,245,220,0.08)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
/** corridor floor tiles: pale checker with grout lines (one vanishing point down the hall). */
const tileTex = () => ctex("corrTile", 256, 256, (g) => {
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    g.fillStyle = (tx + ty) % 2 ? "#9db8ac" : "#c4d6cc";
    g.fillRect(tx * 128, ty * 128, 128, 128);
  }
  g.strokeStyle = "rgba(40,36,28,0.55)"; g.lineWidth = 4;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
/** floor mat under the bed (the "slab" of this episode —
 *  flat, castShadow=false, so it can never read as a floating blue box). */
const rugTex = () => ctex("rug", 256, 256, (g) => {
  g.fillStyle = "#5a7a72"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#33524a"; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238);
  g.strokeStyle = "#9db8ac"; g.lineWidth = 4; g.strokeRect(26, 26, 204, 204);
  g.fillStyle = "rgba(160,200,190,0.30)";
  g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill();
  g.fillStyle = "rgba(40,80,72,0.5)";
  g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private kuntilanak = new Actor(this.root);
  private reflection = new Actor(this.root);
  private lina = new Actor(this.root);
  private roomBulb: THREE.Mesh; // warm pendant bulb over the vanity
  private corrBulb1: THREE.Mesh; private corrBulb2: THREE.Mesh;
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private roomLight: THREE.PointLight; private corrLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private roomGlow: THREE.Sprite; private corrGlow1: THREE.Sprite; private corrGlow2: THREE.Sprite;
  private doorGroup = new THREE.Group(); // the room door, hinged at z -4.45 (opens into the room)
  private bedGroup = new THREE.Group(); // tempat tidur (dipindah pagi F11)
  private mirrorBack: THREE.Mesh; // panel belakang cermin (pagi: cermin menghadap dinding)
  private mirrorStreak: THREE.Mesh;
  private corrChair = new THREE.Group(); // kursi roda ASLI koridor (selalu diam + kosong)
  private mirrorChair = new THREE.Group(); // kursi roda DI DALAM cermin (pindah antar-shot)
  private rain = new THREE.Group(); // hujan pelan di jendela ujung koridor + jendela ruang jaga
  private winGlass: THREE.Mesh; private winMoon: THREE.Mesh;
  private farWin: THREE.Mesh; private farWinMoon: THREE.Mesh;
  private mirrorGlass: THREE.Mesh;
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
    // warm room pendant (the ONE warm point in the room at night) + warm corridor light
    this.roomLight = new THREE.PointLight("#dfeaff", 4, 10, 1.6);
    this.roomLight.position.set(0.2, 2.3, -3.8);
    R.add(this.roomLight);
    this.corrLight = new THREE.PointLight("#dfeaff", 4, 12, 1.6);
    this.corrLight.position.set(-3.55, 2.2, -1.5);
    R.add(this.corrLight);
    const cloudMaps = [0, 1, 2].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 3], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK); m.visible = false; // interior episode: no sky clouds through the ceiling
      this.clouds.push(m); R.add(m);
    }

    // ================= ROOM (x -2.5..+2.5, z -5.2..-2.5, open toward +z) =================
    const woodM = lam("roomWood", () => ({ map: planksHD(), color: "#6a4a30" }));
    const wallM = lam("roomWall", () => ({ map: wallpaperTex(), color: "#ffffff" }));
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 6.2),
      lam("roomFloor", () => ({ map: tileTex(), color: "#ffffff" })));
    roomFloor.rotation.x = -Math.PI / 2; roomFloor.position.set(0, 0, -2.1); roomFloor.receiveShadow = true;
    R.add(roomFloor);
    // back wall (wallpaper) + side walls
    const backWall = new THREE.Mesh(boxGeo(V(-2.5, 0, -5.2), V(2.5, 3.6, -5.12)), wallM);
    backWall.receiveShadow = true;
    R.add(backWall);
    const rightWall = new THREE.Mesh(boxGeo(V(2.5, 0, -5.2), V(2.58, 3.6, -2.5)), lam("roomWallR", () => ({ map: wallpaperTex(), color: "#dcebe2" })));
    rightWall.receiveShadow = true;
    R.add(rightWall);
    // left wall is the SHARED wall with the corridor (built in the corridor section below,
    // with the door opening at z -4.45..-3.55) — see "shared wall" there.
    // ---- rug under the vanity (the flat "slab": NEVER casts a shadow) ----
    const slab = new THREE.Mesh(boxGeo(V(-2.2, 0, -4.5), V(2.0, 0.012, -3.3)), lam("rug", () => ({ map: rugTex(), color: "#ffffff" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // ---- tempat tidur horizontal kiri: kepala kiri, kaki mengarah ke cermin ----
    const bedMetal = lam("bedMetal", () => ({ map: plasterTex(), color: "#8aa39a" }));
    const bedBase = new THREE.Mesh(boxGeo(V(-2.1, 0.12, -4.35), V(-0.1, 0.38, -3.45)), bedMetal);
    bedBase.castShadow = true; bedBase.receiveShadow = true;
    this.bedGroup.add(bedBase);
    for (const [lx, lz] of [[-2.0, -4.25], [-0.2, -4.25], [-2.0, -3.55], [-0.2, -3.55]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.035, 0, lz - 0.035), V(lx + 0.035, 0.14, lz + 0.035)), bedMetal);
      this.bedGroup.add(leg);
    }
    const mattress = new THREE.Mesh(boxGeo(V(-2.07, 0.38, -4.32), V(-0.13, 0.52, -3.48)),
      lam("mattress", () => ({ map: plasterTex(), color: "#eef2ee" })));
    mattress.receiveShadow = true;
    this.bedGroup.add(mattress);
    const pillow = new THREE.Mesh(boxGeo(V(-2.02, 0.52, -4.22), V(-1.55, 0.64, -3.58)),
      lam("pillow", () => ({ map: plasterTex(), color: "#ffffff" })));
    this.bedGroup.add(pillow);
    const blanket = new THREE.Mesh(boxGeo(V(-1.35, 0.52, -4.32), V(-0.13, 0.62, -3.48)),
      lam("blanket", () => ({ map: plasterTex(), color: "#2e6a7a" })));
    this.bedGroup.add(blanket);
    const headboard = new THREE.Mesh(boxGeo(V(-2.16, 0.38, -4.35), V(-2.08, 1.15, -3.45)), bedMetal);
    this.bedGroup.add(headboard);
    const footboard = new THREE.Mesh(boxGeo(V(-0.14, 0.38, -4.35), V(-0.06, 0.95, -3.45)), bedMetal);
    this.bedGroup.add(footboard);
    R.add(this.bedGroup);
    // ---- window on the right wall (framed panel + glass; night sky + moon dot, warm in the morning) ----
    // Frame proud of the wall face (x 2.44..2.5, wall face at 2.5) — flush = invisible (f70 v3).
    const winFrame = new THREE.Mesh(boxGeo(V(2.44, 1.28, -3.75), V(2.5, 2.22, -2.65)),
      lam("winFrame", () => ({ map: planksHD(), color: "#8a6242" })));
    R.add(winFrame);
    this.winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.78),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.04, 0.08, 0.18) }));
    this.winGlass.position.set(2.49, 1.75, -3.2); this.winGlass.rotation.y = -Math.PI / 2;
    R.add(this.winGlass);
    this.winMoon = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) }));
    this.winMoon.position.set(2.48, 1.95, -3.45); this.winMoon.rotation.y = -Math.PI / 2;
    R.add(this.winMoon);
    // ---- the BIG MIRROR on the back wall (STATIC — never held): gold frame + glass + streak ----
    // Gold frame (not dark wood): the night wall reads almost black, so the frame must be
    // LIGHT to outline the dark glass — otherwise the mirror itself is invisible (f70 v1/v2).
    // MeshBasicMaterial (UNLIT): a lam() frame's front face is in moon-shade and reads black.
    const frameM = new THREE.MeshBasicMaterial({ color: "#9db8ac" });
    const mTop = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y1, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y1 + 0.07, MIRROR.z + 0.02)), frameM);
    const mBot = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y0 - 0.07, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y0, MIRROR.z + 0.02)), frameM);
    const mL = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y0, MIRROR.z - 0.03), V(MIRROR.x0, MIRROR.y1, MIRROR.z + 0.02)), frameM);
    const mR = new THREE.Mesh(boxGeo(V(MIRROR.x1, MIRROR.y0, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y1, MIRROR.z + 0.02)), frameM);
    R.add(mTop, mBot, mL, mR);
    this.mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.x1 - MIRROR.x0, MIRROR.y1 - MIRROR.y0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.06, 0.08, 0.12) }));
    this.mirrorGlass.position.set((MIRROR.x0 + MIRROR.x1) / 2, (MIRROR.y0 + MIRROR.y1) / 2, MIRROR.z);
    R.add(this.mirrorGlass);
    // Small glint in the glass's top-right corner (v5: the 0.5 m streak read as a
    // giant white slash / beam across the whole mirror — keep it tiny or it dominates).
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.95, 1.0), transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.position.set(1.68, 2.3, MIRROR.z + 0.005); streak.rotation.z = 0.4;
    this.mirrorStreak = streak;
    R.add(streak);
    // panel belakang cermin: pagi F11 cermin menghadap dinding (panel ini yang terlihat)
    this.mirrorBack = new THREE.Mesh(boxGeo(V(MIRROR.x0, MIRROR.y0, MIRROR.z - 0.01), V(MIRROR.x1, MIRROR.y1, MIRROR.z + 0.03)),
      lam("mirrorBack", () => ({ map: planksHD(), color: "#7a6a58" })));
    this.mirrorBack.visible = false;
    R.add(this.mirrorBack);
    // ---- kursi roda (builder sama untuk koridor + di dalam cermin; STATIS, tidak dipegang) ----
    const mkChair = (seatCol: string) => {
      const g = new THREE.Group();
      const metalM = new THREE.MeshLambertMaterial({ color: "#5a646e" });
      const seatM = new THREE.MeshLambertMaterial({ color: seatCol });
      const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20);
      for (const side of [-1, 1] as const) {
        const wheel = new THREE.Mesh(wheelGeo, metalM);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(side * 0.26, 0.32, 0); g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), seatM);
        hub.rotation.z = Math.PI / 2; hub.position.set(side * 0.26, 0.32, 0); g.add(hub);
        const small = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), metalM);
        small.rotation.z = Math.PI / 2; small.position.set(side * 0.24, 0.1, 0.22); g.add(small);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), metalM);
        handle.rotation.x = Math.PI / 2 - 0.5; handle.position.set(side * 0.22, 1.02, -0.32); g.add(handle);
        const arm = new THREE.Mesh(boxGeo(V(side * 0.24 - 0.025, 0.68, -0.18), V(side * 0.24 + 0.025, 0.72, 0.18)), metalM);
        g.add(arm);
      }
      g.add(new THREE.Mesh(boxGeo(V(-0.24, 0.48, -0.2), V(0.24, 0.54, 0.22)), seatM));
      g.add(new THREE.Mesh(boxGeo(V(-0.24, 0.54, -0.25), V(0.24, 1.0, -0.2)), seatM));
      g.add(new THREE.Mesh(boxGeo(V(-0.2, 0.12, 0.22), V(0.2, 0.16, 0.34)), metalM));
      return g;
    };
    const cc = mkChair("#7a8a94"); this.corrChair.add(cc);
    this.corrChair.position.set(-3.0, 0, -3.0); this.corrChair.rotation.y = -0.25;
    R.add(this.corrChair);
    const mc = mkChair("#8a9aa4"); this.mirrorChair.add(mc);
    this.mirrorChair.position.set(0.72, 0.95, -5.02);
    R.add(this.mirrorChair);
    // ---- hujan pelan: garis tipis miring di jendela ujung koridor + jendela ruang jaga ----
    const rainM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.85, 1.0), transparent: true, opacity: 0.55 });
    for (let i = 0; i < 26; i++) {
      const rx = -3.85 + (i % 7) * 0.1, ry = 1.62 + Math.floor(i / 7) * 0.16;
      const drop = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.16), rainM);
      drop.position.set(rx, ry, -7.97); drop.rotation.z = 0.18; drop.userData.baseY = ry;
      this.rain.add(drop);
    }
    for (let i = 0; i < 18; i++) {
      const rz = -3.62 + (i % 6) * 0.16, ry = 1.42 + Math.floor(i / 6) * 0.26;
      const drop = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.16), rainM);
      drop.position.set(2.47, ry, rz); drop.rotation.y = -Math.PI / 2; drop.rotation.z = 0.18; drop.userData.baseY = ry;
      this.rain.add(drop);
    }
    R.add(this.rain);
    const roomCeil = new THREE.Mesh(boxGeo(V(-2.5, 3.6, -5.2), V(2.5, 3.68, 3.6)),
      lam("roomCeil", () => ({ map: plasterTex(), color: "#c8dcd0" })));
    R.add(roomCeil);
    // ---- identitas RS di dinding belakang: papan jadwal jaga + tanda palang ----
    const board = new THREE.Mesh(boxGeo(V(-2.05, 1.72, -5.1), V(-1.15, 2.32, -5.05)),
      new THREE.MeshBasicMaterial({ color: "#e8f0ec" }));
    R.add(board);
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.035),
        new THREE.MeshBasicMaterial({ color: "#3a7a72" }));
      line.position.set(-1.6, 2.18 - i * 0.13, -5.04); R.add(line);
    }
    const crossBg = new THREE.Mesh(boxGeo(V(-0.57, 2.07, -5.1), V(-0.23, 2.41, -5.05)),
      new THREE.MeshBasicMaterial({ color: "#f2f5f2" }));
    R.add(crossBg);
    const crossV = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.26), new THREE.MeshBasicMaterial({ color: "#c23a3a" }));
    crossV.position.set(-0.4, 2.24, -5.04); R.add(crossV);
    const crossH = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.085), new THREE.MeshBasicMaterial({ color: "#c23a3a" }));
    crossH.position.set(-0.4, 2.24, -5.04); R.add(crossH);
    // ---- pale white pendant lamp (cord + shade + bulb + glow) ----
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(0.2, 2.95, -3.8);
    R.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    shade.position.set(0.2, 2.28, -3.8);
    R.add(shade);
    const roomBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.5, 2.9) }));
    this.roomBulb = roomBulb;
    roomBulb.position.set(0.2, 2.2, -3.8);
    R.add(roomBulb);
    this.roomGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 1.7, 2.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
    this.roomGlow.position.set(0.2, 2.2, -3.8); this.roomGlow.scale.setScalar(0.65); this.roomGlow.layers.set(NOINK);
    R.add(this.roomGlow);

    // ================= SHARED WALL (x -2.5) + ROOM DOOR =================
    // The wall runs z +4..-8; the room door opening is z -4.45..-3.55, y 0..2.0.
    // Built in segments so the doorway is a real hole (the door panel swings in it).
    const sharedM = lam("sharedWall", () => ({ map: plasterTex(), color: "#c8dcd0" }));
    const segA = new THREE.Mesh(boxGeo(V(-2.58, 0, -5.2), V(-2.5, 3.6, -4.45)), sharedM);
    const segB = new THREE.Mesh(boxGeo(V(-2.58, 2.0, -4.45), V(-2.5, 3.6, -3.55)), sharedM);
    const segC = new THREE.Mesh(boxGeo(V(-2.58, 0, -3.55), V(-2.5, 3.6, 4)), sharedM);
    const segD = new THREE.Mesh(boxGeo(V(-2.58, 0, -8), V(-2.5, 3.6, -5.2)), sharedM);
    for (const s of [segA, segB, segC, segD]) { s.receiveShadow = true; R.add(s); }
    // door frame around the opening
    const doorFrameM = lam("doorFrame", () => ({ map: planksHD(), color: "#6a4a30" }));
    const dfTop = new THREE.Mesh(boxGeo(V(-2.6, 2.0, -4.5), V(-2.48, 2.08, -3.5)), doorFrameM);
    const dfL = new THREE.Mesh(boxGeo(V(-2.6, 0, -4.5), V(-2.48, 2.08, -4.42)), doorFrameM);
    const dfR = new THREE.Mesh(boxGeo(V(-2.6, 0, -3.58), V(-2.48, 2.08, -3.5)), doorFrameM);
    R.add(dfTop, dfL, dfR);
    // the door panel itself: hinged at (-2.5, 0, -4.45), swings INTO the room (+x) when opened.
    const doorM = lam("door", () => ({ map: planksHD(), color: "#4a7a72" }));
    const panel = new THREE.Mesh(boxGeo(V(-0.03, 0, 0), V(0.03, 2.0, 0.9)), doorM);
    panel.position.set(0, 0, 0.45);
    panel.castShadow = true;
    this.doorGroup.add(panel);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    doorKnob.position.set(0.06, 1.0, 0.78);
    this.doorGroup.add(doorKnob);
    this.doorGroup.position.set(-2.5, 0, -4.45);
    R.add(this.doorGroup);

    // ================= CORRIDOR (x -4.6..-2.5, z +4..-8) =================
    const corrWallM = lam("corrWall", () => ({ map: plasterTex(), color: "#aec6b8" }));
    const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 12.4),
      lam("corrFloor", () => ({ map: tileTex(), color: "#ffffff" })));
    // tile texture repeats along the hall (one vanishing point down the corridor)
    (corrFloor.material as THREE.MeshLambertMaterial).map!.repeat.set(1, 6);
    corrFloor.rotation.x = -Math.PI / 2; corrFloor.position.set(-3.55, 0, -2); corrFloor.receiveShadow = true;
    R.add(corrFloor);
    const corrLeft = new THREE.Mesh(boxGeo(V(-4.68, 0, -8), V(-4.6, 2.6, 4)), corrWallM);
    corrLeft.receiveShadow = true;
    R.add(corrLeft);
    const corrCeil = new THREE.Mesh(boxGeo(V(-4.6, 2.6, -8), V(-2.5, 2.66, 4)),
      lam("corrCeil", () => ({ map: plasterTex(), color: "#d8e4dc" })));
    R.add(corrCeil);
    // far end wall (z -8) with a small night window
    const farWall = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.08), V(-2.5, 2.6, -8)), corrWallM);
    farWall.receiveShadow = true;
    R.add(farWall);
    const farWin = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.09, 0.2) }));
    farWin.position.set(-3.55, 1.7, -7.99);
    this.farWin = farWin;
    R.add(farWin);
    const farWinMoon = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) }));
    farWinMoon.position.set(-3.75, 1.9, -7.98);
    this.farWinMoon = farWinMoon;
    R.add(farWinMoon);
    // other doors on the corridor walls (closed, static — other empty rooms).
    // Doors on x-plane walls are thin in x (0.06) and wide in z (0.9).
    const otherDoorM = lam("otherDoor", () => ({ map: planksHD(), color: "#5a8a80" }));
    for (const [dx, dz] of [[-4.58, -1.0], [-4.58, -5.5], [-2.52, -6.5]] as const) {
      const d = new THREE.Mesh(boxGeo(V(-0.03, 0, -0.45), V(0.03, 2.0, 0.45)), otherDoorM);
      d.position.set(dx, 0, dz);
      R.add(d);
    }
    // warm hanging lamps in the corridor (cords + shades + bulbs + glows)
    const mkCorrLamp = (z: number) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
      c.position.set(-3.55, 2.45, z);
      R.add(c);
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
      s.position.set(-3.55, 2.32, z);
      R.add(s);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.5, 2.9) }));
      b.position.set(-3.55, 2.25, z);
      R.add(b);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 1.7, 2.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
      gl.position.set(-3.55, 2.25, z); gl.scale.setScalar(0.9); gl.layers.set(NOINK);
      R.add(gl);
      return { b, gl };
    };
    const l1 = mkCorrLamp(1.0); this.corrBulb1 = l1.b; this.corrGlow1 = l1.gl;
    const l2 = mkCorrLamp(-4.0); this.corrBulb2 = l2.b; this.corrGlow2 = l2.gl;

    // ================= TERRACE (z +4..+5.6, open arch at z +4) =================
    const terFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8),
      lam("terFloor", () => ({ map: stoneHD(), color: "#8a8578" })));
    terFloor.rotation.x = -Math.PI / 2; terFloor.position.set(-3.55, 0.01, 4.8); terFloor.receiveShadow = true;
    R.add(terFloor);
  }

  /** Lina expressions per flight + frame */
  private exprLina(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral";
      case 3: return f < 605 ? "laugh" : "relief"; // tertawa dengar pamali, lalu lelah
      case 5: return f < 1180 ? "smile_closed" : "shock"; // memejamkan mata -> kursi lebih dekat
      case 6: return "shock";
      case 7: return "nervous"; // koridor kosong, kursi asli diam
      case 8: return f < 1880 ? "smile_closed" : "shock"; // berbaring lagi -> kursi di samping tempat tidur
      case 10: return "nervous";
      case 11: return "relief"; // pagi, tempat tidur dipindah
      case 12: return "nervous"; // kursi koridor menghadap pintu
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
    // ---- lamps: warm at night, off in the golden morning ----
    // Room pendant + corridor lamps are the warm points of the night interior;
    // in the morning they go dark and the window/far-window light takes over.
    const lampOn = light === "night" ? 1 : 0.04;
    this.roomGlow.visible = light === "night";
    (this.roomGlow.material as THREE.SpriteMaterial).opacity = 0.32 * lampOn;
    this.roomLight.intensity = light === "night" ? 4 : 0;
    (this.roomBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.3 * lampOn, 2.5 * lampOn, 2.9 * lampOn);
    this.corrGlow1.visible = light === "night";
    this.corrGlow2.visible = light === "night";
    (this.corrGlow1.material as THREE.SpriteMaterial).opacity = 0.45 * lampOn;
    (this.corrGlow2.material as THREE.SpriteMaterial).opacity = 0.45 * lampOn;
    this.corrLight.intensity = light === "night" ? 4 : 0;
    (this.corrBulb1.material as THREE.MeshBasicMaterial).color.setRGB(2.3 * lampOn, 2.5 * lampOn, 2.9 * lampOn);
    (this.corrBulb2.material as THREE.MeshBasicMaterial).color.setRGB(2.3 * lampOn, 2.5 * lampOn, 2.9 * lampOn);
    // window glass + moon dot: night sky in the glass, warm morning in the golden flight
    (this.winGlass.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.04, 0.08, 0.18) : new THREE.Color(1.0, 0.77, 0.49));
    this.winMoon.visible = light === "night";
    this.farWinMoon.visible = light === "night";
    (this.farWin.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.05, 0.09, 0.2) : new THREE.Color(1.0, 0.77, 0.49));
    (this.mirrorGlass.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.025, 0.04, 0.07) : new THREE.Color(0.23, 0.2, 0.16));
    // ---- pintu ruang jaga: tertutup; terbuka saat Lina menoleh ke koridor (F7) + pagi (F11/F12) ----
    let doorAng = 0;
    if (id === 7 || id === 12) doorAng = 1.1;
    else if (id === 11) doorAng = 0.5;
    this.doorGroup.rotation.y = doorAng;
    // ---- pagi: tempat tidur dipindah (geser ke kanan-depan), cermin menghadap dinding ----
    this.bedGroup.position.set(id === 11 ? 1.05 : 0, 0, id === 11 ? 0.62 : 0);
    this.mirrorBack.visible = id === 11;
    this.mirrorGlass.visible = id !== 11;
    this.mirrorStreak.visible = false;
    // ---- kursi roda koridor: selalu diam + kosong; pagi menghadap pintu ruang jaga ----
    this.corrChair.rotation.y = id === 12 ? -Math.PI / 2 : -0.6;
    // ---- hujan pelan di jendela (malam saja; pagi berhenti) ----
    this.rain.visible = light === "night";
    if (this.rain.visible) for (const d of this.rain.children) {
      const baseY = d.userData.baseY as number;
      d.position.y = baseY - ((t * 0.3 + baseY) % 0.28);
    }
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof LINA, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; roll?: number; older?: boolean; hairCover?: boolean; eyesClosed?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = opts.eyesClosed ? 1 : lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === KUNTILANAK ? "kun" : "lin"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, older: !!opts.older, hairCover: !!opts.hairCover })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // KUNTILANAK VEIL (Stok 50 Ep 13 — patokan C14/C15, pola pocong v2):
          // long black hair to the FLOOR, framing a pale face. The veil covers the
          // WHOLE card — the bodyFront face underneath (white bigEyes ovals) can never
          // peek out from any angle. The visible face is ONLY the pale oval + two big
          // DARK eyes drawn here (sit-mode geometry: face centre ~y452 — the same
          // coordinates as the pocong v2 veil, because she ALSO uses mode "sit" +
          // hideLegs + hideArms). Hand y 778 = checker arm pattern (exactly two p.line arms).
          const LAP_Y = 778;
          // Hair mass: crown + shoulders, falling to the waist (~y700).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [300, 715], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // Gaun putih: shoulders to the seat hem (design y ~660).
          p.poly([[180, 600], [220, 580], [300, 570], [380, 580], [420, 600], [440, 640], [430, 665], [300, 670], [170, 665], [160, 640]], "#f5f2ea", 3);
          // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES + a small smile.
          p.ell(300, 452, 62, 72, "#f7ead9", 2.5);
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
          // a small smile: a short upturned curve under the eyes
          p.stroke([[288, 512], [300, 520], [312, 512]], 3, "#7a2e2e");
          if (opts.hairCover) {
            // rambut panjang menutupi SEBAGIAN wajah (F6): panel rambut di sisi kanan
            // wajah + poni miring di dahi — kedua mata tetap terbaca (C15).
            p.poly([[330, 372], [378, 400], [388, 560], [352, 545], [340, 460]], "#0d0d12", 3);
            p.poly([[242, 392], [300, 362], [352, 388], [300, 404], [252, 410]], "#0d0d12", 3);
          }
          if (opts.older) {
            // wajah Lina 10 tahun lebih tua (F9/F10): uban di rambut + garis lelah
            // di bawah mata + garis dahi tipis. Wajah sama, hanya lebih tua.
            p.line([[228, 350], [218, 520]], "#b9c0c4", 7, false);
            p.line([[372, 350], [382, 520]], "#b9c0c4", 7, false);
            p.line([[262, 335], [255, 395]], "#b9c0c4", 5, false);
            p.stroke([[246, 494], [262, 499], [276, 494]], 3, "#b98a68");
            p.stroke([[326, 494], [340, 499], [356, 494]], 3, "#b98a68");
            
          }
          // Long skirt: the white gown continues from the seat hem to the floor
          // (design y ~950) — her feet are never drawn (gaun panjang menutupinya).
          p.poly([[210, 665], [390, 665], [400, 800], [395, 950], [205, 950], [200, 800]], "#f5f2ea", 3);
          // Long hair strands: two tapered panels falling BESIDE the skirt, all the
          // way to the floor (narasi: "rambutnya panjang, hitam, sampai ke lantai").
          p.poly([[205, 600], [235, 600], [232, 760], [228, 955], [200, 955], [195, 760]], "#0d0d12", 3);
          p.poly([[365, 600], [395, 600], [405, 760], [400, 955], [372, 955], [368, 760]], "#0d0d12", 3);
          // arms — perempuan di cermin: tepat DUA lengan, di SISI BADAN, tangan jauh
          // dari handle kursi roda (kursi TIDAK didorong tangan). Elbow lebar supaya
          // kedua lengan terbaca di samping kursi (C14). hideArms suppresses bodyFront.
          p.line([[215, 600], [150, 690], [170, 778]], "#f7ead9", 24);
          p.line([[385, 600], [450, 690], [430, 778]], "#f7ead9", 24);
          p.dot(170, 778, 12, "#f7ead9");
          p.dot(430, 778, 12, "#f7ead9");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), opts.roll ?? 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- perempuan di DALAM cermin + kursi roda cermin: posisi per flight (antar-shot) ----
    // F1/F2 jauh (kecil, kiri cermin) -> F5/F6 lebih dekat -> F8/F10 samping tempat
    // tidur (besar, kiri bawah cermin) -> F9 close-up wajah tua. F3/F4/F7/F11/F12: tidak ada.
    const mirrorPose: Record<number, { cx: number; cy: number; cs: number; wx: number; wy: number; ws: number; older: boolean; hairCover: boolean }> = {
      1: { cx: 0.78, cy: 0.92, cs: 0.62, wx: 1.2, wy: 1.12, ws: 0.55, older: false, hairCover: true },
      2: { cx: 0.78, cy: 0.92, cs: 0.62, wx: 1.2, wy: 1.12, ws: 0.55, older: false, hairCover: true },
      5: { cx: 0.82, cy: 0.9, cs: 0.8, wx: 1.3, wy: 1.05, ws: 0.68, older: false, hairCover: true },
      6: { cx: 0.82, cy: 0.9, cs: 0.8, wx: 1.3, wy: 1.05, ws: 0.68, older: false, hairCover: true },
      8: { cx: 0.6, cy: 0.82, cs: 1.0, wx: 1.16, wy: 0.95, ws: 0.8, older: false, hairCover: false },
      9: { cx: 0.6, cy: 0.76, cs: 1.05, wx: 1.34, wy: 0.92, ws: 0.9, older: true, hairCover: false },
      10: { cx: 0.6, cy: 0.82, cs: 1.0, wx: 1.16, wy: 0.95, ws: 0.8, older: true, hairCover: false },
    };
    const showReflection = id === 1 || id === 2 || id === 5 || id === 6 || id === 8 || id === 9 || id === 10;
    const mp = mirrorPose[id];
    this.mirrorChair.visible = showReflection;
    this.reflection.mesh.visible = showReflection;
    this.kuntilanak.mesh.visible = false;
    if (mp) {
      const sway = 0.012 * Math.sin(t * 0.9);
      this.mirrorChair.position.set(mp.cx, mp.cy, -5.02);
      this.mirrorChair.scale.set(mp.cs, mp.cs, mp.cs);
      this.mirrorChair.rotation.y = 0.45;
      place(this.reflection, mp.wx, mp.wy + sway, REFLECT.z, KUNTILANAK, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: mp.ws, older: mp.older, hairCover: mp.hairCover });
    }
    // ---- Lina ----
    const showLina = id !== 1 && id !== 4 && id !== 9;
    this.lina.mesh.visible = showLina;
    if (showLina) {
      const expr = this.exprLina(id, f);
      if (id === 2) {
        place(this.lina, -0.85, 0, -2.95, LINA, expr, 51, { mode: "stand", tilt: 2, scale: 1.05 });
      } else if (id === 3) {
        place(this.lina, BENCH.x, SIT_Y, SIT_Z, LINA, expr, 51, { mode: "sit", tilt: 2 });
      } else if (id === 5 || id === 8) {
        // berbaring di tempat tidur (roll, kepala kiri di bantal) lalu duduk saat membuka mata
        const openF = id === 5 ? 1180 : 1880;
        const u = smooth((f - openF) / 36);
        const roll = 1.32 * (1 - u); // kepala kiri di bantal, kaki kanan mengarah cermin
        const lx = -0.25 + (-1.3 - -0.25) * u;
        const ly = 0.62 * (1 - u);
        place(this.lina, lx, ly, SIT_Z, LINA, expr, 51,
          { mode: u > 0.5 ? "sit" : "stand", tilt: 2, roll, scale: 0.78 + 0.22 * u, eyesClosed: f < openF });
      } else if (id === 6 || id === 10) {
        place(this.lina, BENCH.x, SIT_Y, SIT_Z, LINA, expr, 51, { mode: "sit", tilt: 2 });
      } else if (id === 7) {
        // di ambang pintu ruang jaga, menoleh ke koridor: kursi asli diam + kosong
        place(this.lina, -2.95, 0, -4.0, LINA, expr, 51, { mode: "stand", tilt: 2, yawOff: 0.35 });
      } else if (id === 11) {
        place(this.lina, -0.9, 0, -2.75, LINA, expr, 51, { mode: "stand", tilt: 2, scale: 1.05 });
      } else if (id === 12) {
        place(this.lina, -2.95, 0, -4.0, LINA, expr, 51, { mode: "stand", tilt: 2, yawOff: 0.35 });
      }
    }
    this.pool.flush();
    if (mp) this.reflection.bind();
    if (showLina) this.lina.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(1.1, 1.7, -5.1);
      case 2: return this.focus.set(0.0, 1.25, -4.6);
      case 3: return this.focus.set(-1.3, 1.2, -4.0);
      case 4: return this.focus.set(-3.55, 1.25, -5.0);
      case 5: return this.focus.set(0.1, 1.3, -4.8);
      case 6: return this.focus.set(0.45, 1.4, -5.0);
      case 7: return this.focus.set(-3.1, 1.15, -3.6);
      case 8: return this.focus.set(0.1, 1.3, -4.8);
      case 9: return this.focus.set(1.1, 1.72, -5.1);
      case 10: return this.focus.set(0.45, 1.4, -5.0);
      case 11: return this.focus.set(0.0, 1.25, -4.6);
      case 12: return this.focus.set(-3.1, 1.15, -3.6);
      default: return this.focus.set(0.6, 1.5, -5.0);
    }
  }
}
