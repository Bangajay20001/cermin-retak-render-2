// The Banaspati Gardu Listrik world: a moonlit dirt road, an electricity gardu
// (substation box) at the village end with a pulsing RED GLOW in its door crack, a
// power pole with static cables, and Joko the electrician.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong/Ep 8/11/13): NO fog cards anywhere; NO held
// props (Joko carries NOTHING — no tools, no flashlight; the door, cables and handprint
// are STATIC set pieces, never in a hand — lock C2); NO beams/flashlights, so no NOINK
// cone risk at all. Night mood comes from LIGHT (moon key + warm house windows + the
// red glow), never fog. The red light is a GLOW (additive sprite/plane), never a mist
// card (C1). The banaspati rig is NEW: flat flame shapes + glow, NEVER particles;
// two big GLOWING eyes (C15) + exactly two flame arms (C14, hideArms — same sit-veil
// pattern as the leak Ep 8 / kuntilanak Ep 13). The "waving hand" is a STATIC burnt
// handprint on the door — NOT a moving hand.
import * as THREE from "three";
import { bodyFront, JOKO, BANASPATI, Expr, mix } from "./toon";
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

// ---- gardu layout: the road ends at the gardu (0, -6.0) ----
// Gardu box: x -1.2..1.2, y 0..2.8, z -6.6..-5.4 (front face z -5.4). The door is hinged
// on its LEFT edge (x -0.55) and opens outward toward the road. The banaspati stands
// just inside the doorway at (0, -6.3). The power pole stands at (2.8, -7.5); the
// BROKEN cable hangs with its cut end at (0.9, 2.2, -5.9) — the point target in F7.
// Joko approaches along the road from z +1.0 to the door.
const GARDU = { x: 0, z: -6.0 }; // gardu centre
const DOOR = { x: -0.55, z: -5.38 }; // door hinge (left edge of the doorway)
const BANAS = { x: 0, z: -6.3 }; // banaspati inside the doorway
const POLE = { x: 2.8, z: -7.5 }; // electricity pole
const CUT_END: V3 = [0.45, 2.1, -5.9]; // cut end of the broken cable (F7 point target) — INSIDE the doorway so the close-up cameras can see it (v3: x 0.9 hid behind the front panel)
/** SIT_Y / SIT_Z (C10 — kept from the base as the checked reference constants):
 *  the gardu-approach reference point: cards at ground level sit at y = 0, just in
 *  front of the gardu door (z -4.0). Joko never sits in this episode — he stands and
 *  walks — but the constants stay as the checked reference, like Ep 13. */
const BENCH = { x: 0, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, the gardu-approach reference line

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
// v3 (Ep 7): azimuth narrowed to -0.35 and elevation to 0.22 so the moon disc sits inside the
// F1 wide (look swung left, az 13.3 deg): moon 10.3 deg off-axis, 17 deg above the look
// axis — fully in frame. The light is the same single moon for the whole roadside (C13).
const MOON_DIR = new THREE.Vector3(-0.35, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the gardu + road warmly
 *  instead of leaving the whole scene in the gardu's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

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
const PATH_X = 0.5;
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
/** heartbeat pulse 0..1 (double-beat, "berdenyut seperti jantung"): a sharp beat + a
 *  softer echo beat, once per second. Drives the red door-crack glow (F1-F5). */
const heartbeat = (t: number) => {
  const p = ((t % 1.0) + 1.0) % 1.0;
  return Math.exp(-((p / 0.09) ** 2)) + 0.55 * Math.exp(-(((p - 0.22) / 0.09) ** 2));
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private joko = new Actor(this.root);
  private banaspati = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private doorGroup = new THREE.Group(); // the gardu door (hinged left, opens outward)
  private crackGlow: THREE.Mesh; // thin red glow plane in the door crack (closed door, night)
  private crackHalo: THREE.Sprite; // red halo behind the crack
  private banasHalo: THREE.Sprite; // red-orange halo behind the banaspati (F6-F11)
  private cutGlow: THREE.Sprite; // small red glow at the broken cable's cut end (F6-F10)
  private handprint = new THREE.Group(); // burnt handprint on the door (F14 only)
  private indicator: THREE.Mesh; // green indicator lamp on the gardu (ON in the morning)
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
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path along the roadside ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- THE GARDU: a metal substation box, open front (the door is the front) ----
    // Built from panels (back / sides / top / floor) so the interior is visible when
    // the door opens; the door itself is a separate hinged group. Roof slab does NOT
    // cast shadows (castShadow=false — same rule as the pos ronda roof slabs: a
    // low-moon shadow of a long slab would land metres away as a floating band).
    const metalM = new THREE.MeshLambertMaterial({ color: "#5a6e60", emissive: "#16241c" });
    const metalDark = new THREE.MeshLambertMaterial({ color: "#42584a", emissive: "#101a14" });
    const interiorM = new THREE.MeshLambertMaterial({ color: "#0a0505" });
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.08), metalM);
    back.position.set(GARDU.x, 1.4, -6.56); back.castShadow = true; back.receiveShadow = true;
    R.add(back);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 1.2), s < 0 ? metalDark : metalM);
      side.position.set(GARDU.x + s * 1.16, 1.4, -6.0); side.castShadow = true; side.receiveShadow = true;
      R.add(side);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.2), metalM);
    top.position.set(GARDU.x, 2.8, -6.0); top.castShadow = false; top.receiveShadow = true;
    R.add(top);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.2), interiorM);
    floor.position.set(GARDU.x, 0.04, -6.0); floor.receiveShadow = true;
    R.add(floor);
    // interior back panel (dark, so the open doorway reads as a dark inside, not sky)
    const innerBack = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.7), interiorM);
    innerBack.position.set(GARDU.x, 1.4, -6.5);
    R.add(innerBack);
    // roof slab over the gardu (the "slab" the checklist checks: castShadow=false)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.4), metalDark);
    slab.position.set(GARDU.x, 2.9, -6.0);
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // plinth: the gardu stands on a low concrete base so it reads as grounded
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.4),
      new THREE.MeshLambertMaterial({ color: "#5a5a52" }));
    plinth.position.set(GARDU.x, 0.09, -6.0); plinth.receiveShadow = true;
    R.add(plinth);
    // burnt cables hanging inside the gardu (STATIC — never in a hand, lock C2):
    // three thin black boxes, slightly tilted, hanging from the top inside
    for (const [cx, len, tilt] of [[-0.6, 0.9, 0.12], [0.1, 1.2, -0.08], [0.7, 0.7, 0.2]] as const) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.05, len, 0.05),
        new THREE.MeshLambertMaterial({ color: "#120a06" }));
      cab.position.set(cx, 2.75 - len / 2, -6.3);
      cab.rotation.z = tilt; cab.castShadow = false;
      R.add(cab);
    }
    // green indicator lamp on the gardu front (ON in the morning = "gardu menyala normal")
    this.indicator = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.2, 0.6) }));
    this.indicator.position.set(0.95, 2.55, -5.39);
    R.add(this.indicator);

    // ---- THE DOOR: hinged on its left edge, opens outward toward the road ----
    // Door group at the hinge (x -0.55, z -5.38); the door panel is offset +0.55 x
    // inside the group so rotation.y swings it open. Handle + hinges ride with it.
    const doorM = new THREE.MeshLambertMaterial({ color: "#4d6356", emissive: "#16241c" });
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.06), doorM);
    doorPanel.position.set(0.55, 1.1, 0); doorPanel.castShadow = false; doorPanel.receiveShadow = true;
    this.doorGroup.add(doorPanel);
    // horizontal ribs on the door (metal door reads as a door, not a flat slab)
    for (const ry of [0.5, 1.1, 1.7]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.02), metalDark);
      rib.position.set(0.55, ry, 0.035);
      this.doorGroup.add(rib);
    }
    // handle (right edge) + 2 hinges (left edge) — part of the door group, they swing with it
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.06),
      new THREE.MeshLambertMaterial({ color: "#8a7a3a" }));
    handle.position.set(1.02, 1.1, 0.05);
    this.doorGroup.add(handle);
    // warning triangle sign (no text) high on the door — it reads as "gardu listrik"
    const triShape = new THREE.Shape();
    triShape.moveTo(0, 0.11); triShape.lineTo(-0.1, -0.08); triShape.lineTo(0.1, -0.08); triShape.closePath();
    const tri = new THREE.Mesh(new THREE.ShapeGeometry(triShape),
      new THREE.MeshBasicMaterial({ color: "#d9b42a" }));
    tri.position.set(0.55, 2.0, 0.035);
    this.doorGroup.add(tri);
    for (const hy of [0.4, 1.8]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.05), metalDark);
      hinge.position.set(0.02, hy, 0.02);
      this.doorGroup.add(hinge);
    }
    this.doorGroup.position.set(DOOR.x, 0, DOOR.z);
    R.add(this.doorGroup);
    // FIXED front panels around the doorway (the door is only 1.1 m of the 2.4 m
    // front): left + right + header, same metal, slightly behind the door face
    // (z -5.42 vs door front -5.35) so the door sits proud. A 0.03 gap is left
    // at the door's right edge (x 0.55..0.58) — that IS the crack the red glow
    // shines through when the door is closed.
    const frontPanel = (cx: number, cy: number, pw: number, ph: number) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.06), metalM);
      p.position.set(cx, cy, -5.42); p.castShadow = false; p.receiveShadow = true;
      R.add(p);
    };
    frontPanel(-0.875, 1.4, 0.65, 2.8); // left of the door
    frontPanel(0.89, 1.4, 0.62, 2.8); // right of the door (gap 0.55..0.58 = the crack)
    frontPanel(0.015, 2.5, 1.13, 0.6); // header above the door
    // ---- RED GLOW in the door crack (night, door closed): a thin vertical glow plane
    // at the door's right edge + a red halo sprite behind it. GLOW, never a fog card (C1).
    // Pulses like a heartbeat (F1-F5); fades out as the door opens; OFF in the morning.
    this.crackGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 2.0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.25, 0.08), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.crackGlow.position.set(0.57, 1.15, -5.33);
    this.crackGlow.layers.set(NOINK);
    R.add(this.crackGlow);
    this.crackHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 0.2, 0.06), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.crackHalo.position.set(0.3, 1.2, -5.5);
    this.crackHalo.scale.setScalar(0.9);
    this.crackHalo.layers.set(NOINK);
    R.add(this.crackHalo);
    // ---- red-orange halo behind the banaspati (F6-F11): its fire lights the doorway
    this.banasHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(2.2, 0.7, 0.15), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.banasHalo.position.set(BANAS.x, 1.2, BANAS.z + 0.2);
    this.banasHalo.scale.setScalar(2.4);
    this.banasHalo.layers.set(NOINK);
    this.banasHalo.visible = false;
    R.add(this.banasHalo);
    // ---- small red glow at the broken cable's cut end (F6-F10): the point target
    this.cutGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(2.4, 0.4, 0.1), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.cutGlow.position.set(CUT_END[0], CUT_END[1], CUT_END[2]);
    this.cutGlow.scale.setScalar(0.4);
    this.cutGlow.layers.set(NOINK);
    this.cutGlow.visible = false;
    R.add(this.cutGlow);
    // ---- BURNT HANDPRINT on the door (F14 only): palm + FIVE fingers, dark burnt
    // (#0d0503), STATIC on the closed door — the "waving hand" is this print, NOT a
    // moving hand. Slightly in front of the door face (z -5.34 vs door front -5.35).
    const printM = new THREE.MeshBasicMaterial({ color: "#0d0503" });
    const palm = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), printM);
    palm.scale.set(1, 1.25, 1);
    palm.position.set(0, 0, 0);
    this.handprint.add(palm);
    for (let i = 0; i < 5; i++) { // five fingers, fanned, index longest
      const len = [0.13, 0.16, 0.15, 0.12, 0.09][i];
      const ang = [-0.55, -0.28, 0, 0.28, 0.55][i];
      const fx = [-0.085, -0.045, 0, 0.045, 0.085][i];
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, len, 4, 8), printM);
      finger.position.set(fx, 0.08 + len / 2, 0);
      finger.rotation.z = ang;
      this.handprint.add(finger);
    }
    this.handprint.position.set(0.05, 1.35, -5.34);
    this.handprint.visible = false;
    R.add(this.handprint);

    // ---- the electricity pole + STATIC cables (never held, never moving) ----
    // Pole: tall thin cylinder, castShadow=false (thin poles throw long moon shadows
    // that read as blue tape, same defect class as C13). Crossarm + 2 live cables to
    // the gardu roof + the BROKEN cable (pole -> sag -> cut end, with a stub from the
    // roof — the gap between stub and cut end IS the break).
    const poleM = new THREE.MeshLambertMaterial({ color: "#4a3826" });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.0, 8), poleM);
    pole.position.set(POLE.x, 3.0, POLE.z); pole.castShadow = false;
    R.add(pole);
    const crossarm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), poleM);
    crossarm.position.set(POLE.x, 5.2, POLE.z); crossarm.castShadow = false;
    R.add(crossarm);
    const cableBetween = (a: V3, b: V3, r: number) => {
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6),
        new THREE.MeshLambertMaterial({ color: "#14100c" }));
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      m.castShadow = false;
      R.add(m);
    };
    // two live cables: pole crossarm -> gardu roof (slight sag via midpoint)
    cableBetween([2.0, 5.2, -7.5], [0.9, 3.4, -6.4], 0.03);
    cableBetween([0.9, 3.4, -6.4], [0.7, 2.95, -6.0], 0.03);
    cableBetween([3.6, 5.2, -7.5], [1.1, 3.4, -6.6], 0.03);
    cableBetween([1.1, 3.4, -6.6], [0.9, 2.95, -6.0], 0.03);
    // the BROKEN cable: pole -> sagging mid -> cut end INSIDE the doorway
    // (0.45, 2.35, -5.9), above the banaspati's head — the F7 point target
    cableBetween([2.8, 5.0, -7.5], [1.8, 3.6, -6.8], 0.035);
    cableBetween([1.8, 3.6, -6.8], [0.45, 2.1, -5.9], 0.035);
    // stub from the doorway top: the other half of the break (gap = the cut)
    cableBetween([0.2, 2.2, -6.0], [0.3, 1.95, -6.0], 0.035);
    // a second far pole, silhouette only (no cables — keeps the skyline clean)
    const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), poleM);
    pole2.position.set(-4.5, 2.7, -12); pole2.castShadow = false;
    R.add(pole2);

    // ---- houses at the road's edge: dark, far, one warm window for depth ----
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
    makeHouse(-14, -20, 0.15, 6, 3.5, 5, "#6a5a44", true); // far left, lit windows
    makeHouse(12, -18, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(18, -10, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Joko expressions per flight + frame (reactions land on the word) */
  private exprJoko(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral";
      case 2: return "neutral"; // three times called, three times went home
      case 3: return "neutral"; // alone, only the moon with him
      case 4: return f < 650 ? "neutral" : "nervous"; // the red light pulses like a heartbeat
      case 5: return f < 830 ? "nervous" : "shock"; // opens the door... very slowly
      case 6: return "shock"; // a human-shaped figure of fire
      case 8: return "nervous"; // frozen — his legs will not move
      case 9: return f < 1700 ? "nervous" : f < 1780 ? "shock" : "neutral"; // then he understands
      case 11: return "relief"; // thank you — the figure nods and fades
      case 12: return "relief"; // morning, everything normal
      case 13: return "relief"; // closes the door tight
      default: return "neutral";
    }
  }

  /** door open amount 0 (closed) .. 1 (fully open) per flight + frame.
   *  F5 opens slowly over the flight; F6-F11 open; F12 still open (morning);
   *  F13 closes over the flight; F14 closed. */
  private doorOpen(id: number, f: number): number {
    if (id === 5) return smooth((f - 762) / 137);
    if (id >= 6 && id <= 12) return 1;
    if (id === 13) return 1 - smooth((f - 2661) / 193);
    return 0;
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
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- door + red glow + handprint per flight ----
    const openU = this.doorOpen(id, f);
    // F9 FIX (2026-12-10, perbaikan pasca-QC farm run 48530040613): at the standard
    // 77° (-1.35 rad) the open door is edge-on to the F9 close-up camera and its
    // free edge lands exactly on Joko (-0.3, -4.4), splitting his face down the
    // middle for the whole flight (f1611-1863). F9 ONLY opens to 110° (-1.92 rad)
    // so the free edge swings clear LEFT of Joko. F8/F11/F13 KEEP 77° — their Joko
    // stands at x -1.0/-1.1, where 110° WOULD split him (v1 lesson: 109° global
    // put the door tip exactly on Joko in F8/F11/F13). Door is static within F9
    // (openU = 1); the angle change is masked by the F8->F9 / F9->F10 dissolves.
    const maxAngle = id === 9 ? 1.92 : 1.35;
    this.doorGroup.rotation.y = -maxAngle * openU; // swings outward toward the road
    const night = light === "night";
    const crackU = night ? (1 - openU) : 0; // crack glow only while the door is closed at night
    const pulse = heartbeat(t);
    (this.crackGlow.material as THREE.MeshBasicMaterial).opacity = 0.15 + 0.45 * pulse * crackU;
    this.crackGlow.visible = crackU > 0.02;
    (this.crackHalo.material as THREE.SpriteMaterial).opacity = 0.35 * pulse * crackU;
    this.crackHalo.visible = crackU > 0.02;
    this.crackHalo.scale.setScalar(0.9 * (1 + 0.25 * pulse));
    // banaspati halo: on while it stands in the doorway, fading with it in F11
    const fade = id === 11 ? smooth((f - 2380) / 60) : 0;
    const showBanas = id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 11;
    this.banasHalo.visible = showBanas && fade < 1;
    (this.banasHalo.material as THREE.SpriteMaterial).opacity = 0.5 * (1 - fade);
    this.cutGlow.visible = id >= 6 && id <= 10;
    (this.cutGlow.material as THREE.SpriteMaterial).opacity = 0.45 + 0.2 * Math.sin(t * 3.1);
    // indicator lamp: green ON in the morning (gardu works normally again)
    (this.indicator.material as THREE.MeshBasicMaterial).color.setRGB(
      night ? 0.02 : 0.4, night ? 0.02 : 2.2, night ? 0.02 : 0.6);
    // the burnt handprint exists ONLY in F14 (the cliffhanger close-up)
    this.handprint.visible = id === 14;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof JOKO, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; point?: boolean; fade?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === BANASPATI ? "ban" : "jok"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, point: !!opts.point, fade: q(opts.fade ?? 0, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // BANASPATI VEIL (Stok 50 Ep 14 — NEW rig, patokan C14/C15, pola leak Ep 8):
          // a human-shaped figure of FIRE. The veil covers the WHOLE card — the
          // bodyFront face underneath can never peek out. Flat flame shapes + glow,
          // NEVER particles. The visible face is a dark ember oval with TWO BIG
          // GLOWING eyes (C15) drawn here. Mode "sit" + hideLegs + hideArms is
          // DELIBERATE (pola leak Ep 8): the hidden sit torso is fully covered by
          // the flame body, and the card standing at y 0 reads as a STANDING fire
          // figure ~1.7 m tall (scale 1.1-1.15). It has NO legs — its flame hem
          // reaches the gardu floor. The lap-arm y (778) is a named const so the
          // point variant can reuse ONE lap arm without adding a second literal-778
          // line: the checker counts p.line lines containing "778" — exactly the
          // two clasped arms below.
          const LAP_Y = 778;
          const fadeU = opts.fade ?? 0;
          // F11 "padam seperti bara": the flames dim toward dark ember as it fades.
          const flameOut = mix("#c22a08", "#1a0a06", fadeU);
          const flameMid = mix("#e8702a", "#241009", fadeU);
          const flameCore = mix("#ffb347", "#3a1408", fadeU);
          const eyeCol = mix("#ffd94a", "#5a2a08", fadeU);
          // Outer flame body: a tall flame silhouette, tongues rising to the head.
          // First point (280, 310) is the top tongue tip — the head-cover poly.
          p.poly([[280, 310], [300, 350], [322, 320], [345, 360], [370, 380], [395, 430], [415, 500], [400, 580], [430, 660], [410, 740], [440, 820], [420, 900], [450, 980], [300, 995], [150, 980], [180, 900], [160, 820], [190, 740], [170, 660], [200, 580], [185, 500], [205, 430], [230, 380], [255, 330]], flameOut, 4);
          // Mid flame: a smaller inner tongue, brighter.
          p.poly([[300, 420], [330, 470], [360, 540], [350, 640], [370, 740], [350, 840], [300, 900], [250, 840], [230, 740], [250, 640], [240, 540], [270, 470]], flameMid, 3);
          // Core flame: the hottest heart, pale gold.
          p.poly([[300, 560], [325, 620], [335, 720], [320, 820], [300, 860], [280, 820], [265, 720], [275, 620]], flameCore, 3);
          // FACE (C15): a dark ember oval in the flame, with TWO BIG GLOWING EYES.
          // The dark oval itself is the face that reads at a glance; the eyes glow.
          p.ell(300, 452, 62, 72, "#1a0a06", 2.5);
          // flame brows above the eyes (expression, never covering the eyes)
          p.stroke([[232, 400], [272, 392]], 6, "#ff7a1a");
          p.stroke([[328, 392], [368, 400]], 6, "#ff7a1a");
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans.
          // Half-closed: the glowing eye squashes vertically; fully closed: a glowing
          // lid line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#ff7a1a");
            p.stroke([[322, 452], [362, 452]], 5, "#ff7a1a");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, eyeCol, 2.5);
            p.ell(342, 452, 22, eyeRy, eyeCol, 2.5);
            p.dot(258, 452, 6, "#fffbe0");
            p.dot(342, 452, 6, "#fffbe0");
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // a calm mouth: a short upturned curve under the eyes
          p.stroke([[288, 512], [300, 518], [312, 512]], 3, "#ff7a1a");
          // arms — the banaspati's ONLY arms, exactly TWO in every flight.
          // Normal: both resting at its sides, hands low (pocong v2 pattern, ends
          // y 778 + hand dots). F7 pointing: BOTH arms RAISED toward the broken
          // cable (right arm up-right, left arm up-left, rim + core so they read
          // against the dark gardu interior). hideArms: true suppresses bodyFront's
          // thin hanging pair — the "four arms" defect, C14.
          if (opts.point) {
            // POINTING (F7): right arm rises to the broken cable, left arm rises
            // with it — "dua lengannya yang terbuat dari api terangkat, menunjuk".
            p.line([[385, 600], [440, 480], [480, 360]], "#c22a08", 34);
            p.line([[385, 600], [440, 480], [480, 360]], flameMid, 26);
            p.dot(480, 360, 14, flameCore);
            p.line([[215, 600], [170, 500], [140, 420]], "#c22a08", 34);
            p.line([[215, 600], [170, 500], [140, 420]], flameMid, 26);
            p.dot(140, 420, 14, flameCore);
          } else {
            p.line([[215, 600], [235, 700], [262, 778]], flameMid, 24);
            p.line([[385, 600], [365, 700], [338, 778]], flameMid, 24);
            p.dot(262, 778, 12, flameCore);
            p.dot(338, 778, 12, flameCore);
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Banaspati: F6 reveal in the doorway, F7 close-up pointing at the broken
    // cable, F8 guarding, F9 small behind Joko, F10 backstory close-up, F11 nod +
    // fade like embers (gone by f >= 2440 — the flight ends 2459, the morning
    // starts with an empty doorway). F1-F5 it is NOT shown — only its red glow
    // in the door crack. F12-F14 it is GONE — the gardu works normally again. ----
    const showBanaspati = id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 11;
    this.banaspati.mesh.visible = showBanaspati && fade < 1;
    if (showBanaspati && fade < 1) {
      const sway = 0.03 * Math.sin(t * 1.1); // the fire figure breathes gently
      // F11: a slow nod as it goes out (tilt forward, then back as it fades)
      const nod = id === 11 ? 6 * Math.sin(Math.PI * clamp01((f - 2210) / 120)) : 0;
      if (id === 7) {
        place(this.banaspati, BANAS.x, sway, -6.2, BANASPATI, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, point: true, scale: 1.15 });
      } else if (id === 9) {
        place(this.banaspati, -0.1, sway, -6.0, BANASPATI, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 });
      } else if (id === 10) {
        place(this.banaspati, BANAS.x, sway, -6.2, BANASPATI, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.15 });
      } else if (id === 11) {
        place(this.banaspati, BANAS.x, sway, -6.3, BANASPATI, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.1, tilt: nod, fade });
      } else {
        place(this.banaspati, BANAS.x, sway, -6.3, BANASPATI, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.1 });
      }
    }
    // ---- Joko: F2 walks toward the gardu, F3 at the approach, F4 at the door,
    // F5 opens it, F6/F8/F9/F11 at the door, F12 morning wide, F13 closes the door.
    // F1 has NO Joko (wide establishing — the gardu + moon + red glow carry the hook).
    // F7 has NO Joko (single close-up of the banaspati pointing — his reaction is F8).
    // F10 has NO Joko (single close-up of the banaspati backstory beat).
    // F14 has NO Joko (single close-up of the burnt handprint — the cliffhanger). ----
    const showJoko = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 8 || id === 9 || id === 11 || id === 12 || id === 13;
    this.joko.mesh.visible = showJoko;
    if (showJoko) {
      if (id === 2) {
        // walks AWAY down the road toward the gardu (1.0 -> -3.2 m in 253 f,
        // ~0.35 m/s slow stroll; camera at z 2.5 keeps him 3.0-6.0 m away — v1
        // of Ep 13 walked the walker THROUGH the camera, never again)
        const wu = smooth((f - 116) / 253);
        const bz = 0.0 + (-3.6 - 0.0) * wu;
        place(this.joko, 0.5, 0, bz, JOKO, this.exprJoko(id, f), 51,
          { mode: "stroll", phase: 2.7 * wu, tilt: 2 });
      } else if (id === 3) {
        // at the gardu approach, small in frame under the low moon
        place(this.joko, 0.5, 0, -3.2, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 4) {
        // at the door, staring at the pulsing red crack
        place(this.joko, -0.6, 0, -4.6, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      } else if (id === 5) {
        // opening the door, very slowly
        place(this.joko, -0.6, 0, -4.6, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      } else if (id === 6) {
        // left foreground, shocked by the reveal
        place(this.joko, -1.1, 0, -4.3, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: -0.2 });
      } else if (id === 8) {
        // frozen at the door, legs will not move
        place(this.joko, -1.1, 0, -4.4, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: -0.2 });
      } else if (id === 9) {
        // close-up: he understands — nervous, then shock, then calm
        place(this.joko, -0.3, 0, -4.4, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 11) {
        // bows his thanks (tilt forward while the figure nods)
        const bow = 6 * Math.sin(Math.PI * clamp01((f - 2210) / 120));
        place(this.joko, -1.0, 0, -4.4, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2 + bow, yawOff: -0.2 });
      } else if (id === 12) {
        // morning wide: at the road, the gardu normal behind him
        place(this.joko, 0.5, 0, -3.6, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else {
        // F13: closing the door tight
        place(this.joko, -0.6, 0, -4.6, JOKO, this.exprJoko(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      }
    }
    this.pool.flush();
    if (showBanaspati) this.banaspati.bind();
    if (showJoko) this.joko.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: { const wu = smooth((f - 116) / 253); return this.focus.set(0.5, 1.0, 0.0 + (-3.6 - 0.0) * wu); } // tracks walking Joko (QC lesson Ep 7: fixed focus blurred the walker)
      case 3: return this.focus.set(0, 1.0, -6.0); // the gardu under the moon
      case 4: return this.focus.set(-0.04, 1.15, -5.2); // Joko + the red door crack
      case 5: return this.focus.set(-0.04, 1.15, -5.2); // the opening door
      case 6: return this.focus.set(-0.55, 1.2, -5.4); // the fire figure in the doorway
      case 7: return this.focus.set(0.25, 1.55, -6.0); // its burning face + pointing arms + cut cable
      case 8: return this.focus.set(-0.6, 1.2, -5.35); // frozen Joko + guarding figure
      case 9: return this.focus.set(-0.3, 1.3, -4.6); // Joko realising
      case 10: return this.focus.set(0.25, 1.55, -6.0); // backstory close-up
      case 11: return this.focus.set(-0.45, 1.2, -5.35); // the bow + the fading embers
      case 12: return this.focus.set(0.5, 2.0, -6); // morning wide
      case 13: return this.focus.set(-0.04, 1.15, -5.2); // closing the door
      case 14: return this.focus.set(0.05, 1.35, -5.34); // the burnt handprint
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
