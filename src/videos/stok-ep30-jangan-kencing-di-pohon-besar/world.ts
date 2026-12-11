// The Jangan Kencing di Pohon Besar world: a fish-pond (tambak) at dawn —
// rectangular water plots divided by earthen dikes (pematang) running to one
// vanishing point, a bamboo hut (saung) on the left plot, and one huge old tree
// at the right plot's edge. Pakde the pond farmer walks the dike; the pale
// tall penunggu stands under the tree. Subuh/pagi (golden) dominates; night is
// only the flashback + the three receding nights. One three.js scene, posed
// per frame from the flow timeline (story.ts). Implements FlowWorld.
//
// ANTI-DEFECT: NO fog cards (C1); NO held props at all (no exception Ep 30);
// NO beams/flashlights. The urination act is NEVER drawn (F3 = Pakde standing
// still under the tree). Penunggu rig = tall pale robe + two big dark eyes
// (C15) + exactly two long arms (C14, hideArms + veil, pocong v2 pattern);
// he does NOT blink ("menatapnya tanpa berkedip" + cliffhanger eyes).
// WATER LEVEL is a story beat and stays consistent across shots:
// penuh -0.18 (F1-F4) -> surut -0.45 (F5) -> -0.68 (F6-F7) -> -0.85 (F8-F10)
// -> naik -0.85..-0.35 (F11) -> hampir penuh -0.22 (F12). Mud banks show as
// the water drops. ANTI-TEMPLATE: tambak subuh/pagi, nothing like Ep 29
// (tanjakan), Ep 28 (lobi), Ep 26 (alun-alun malam).
import * as THREE from "three";
import { Pen, bodyFront, PAKDE, PENUNGGU, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD, water } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile, FLIGHTS } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16): close-up 7-frame blink ~1.2 s; wide 4-frame ~1.7 s. */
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
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- tambak layout ----
// Main pematang along x=0 (top y=0, width 1.8), z +8..-18 -> vanishing point.
// Water plots both sides, mud floor y=-0.95. Cross dikes at z=-6.5 and -12.5.
// Pohon besar (2.6,-9.5) right plot edge; saung (-3.4,-7.5) left; bangku
// bambu (-0.9,-4.9) at the left plot edge where Pakde sits on night three.
const POHON = { x: 2.6, z: -9.5 };
const PENUNGGU_SPOT = { x: 2.1, z: -8.2 }; // under the branches, in front of the trunk
const SAUNG = { x: -3.4, z: -7.5 };
const BENCH = { x: -0.45, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the bench front face
/** water level per flight (story beat — consistent across shots, see header) */
const waterLevel = (id: number, f: number): number => {
  switch (id) {
    case 5: return -0.45;
    case 6: case 7: return -0.68;
    case 8: case 9: case 10: return -0.85;
    case 11: { const fl = FLIGHTS[10]; return -0.85 + 0.5 * smooth((f - fl.a) / (fl.b - fl.a)); }
    case 12: return -0.22;
    default: return -0.18; // F1-F4 penuh sampai pematang
  }
};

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
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();
/** wet dike earth: brown base + darker wet patches + pale dry specks */
const dikeTex = () => ctex("dike", 256, 256, (g, r) => {
  g.fillStyle = "#6a5138"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256, rad = 14 + r() * 42;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.45 ? "rgba(52,38,24,0.5)" : "rgba(140,112,76,0.4)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(40,30,18,0.35)" : "rgba(170,140,100,0.3)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
/** pond mud floor: dark wet mud with cracks */
const mudTex = () => ctex("mud", 256, 256, (g, r) => {
  g.fillStyle = "#453322"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) {
    const x = r() * 256, y = r() * 256, rad = 16 + r() * 48;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(30,20,12,0.55)" : "rgba(104,80,52,0.4)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(24,16,10,0.6)"; g.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    let x = r() * 256, y = r() * 256;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.lineTo(x, y); }
    g.stroke();
  }
});
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#5f7350"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(110,138,84,0.65)" : "rgba(28,38,20,0.65)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});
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
  private penunggu = new Actor(this.root);
  private pakde = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLightSaung: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private sunGlow: THREE.Sprite;
  private canopy = new THREE.Group();
  private lampGlowSaung: THREE.Sprite;
  private lampBulbSaung: THREE.Mesh;
  private waterL: THREE.Mesh; private waterR: THREE.Mesh;
  private waterMat: THREE.MeshBasicMaterial;
  private fishes: THREE.Group[] = [];
  private footprints: THREE.Group;
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, K = LOOK.night;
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
    // dawn glow in the east (right-back) for golden flights
    this.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(2.2, 1.25, 0.55), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.95 }));
    this.sunGlow.position.set(46, 7, -120); this.sunGlow.scale.setScalar(95);
    this.sunGlow.frustumCulled = false; this.sunGlow.layers.set(NOINK); this.sunGlow.renderOrder = 4;
    R.add(this.sunGlow);
    this.hemi = new THREE.HemisphereLight("#0a1830", "#070d16", 0.55);
    this.moon = new THREE.DirectionalLight("#d6e4ff", 2.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // saung lamp (night only) — the one warm point on the left plot
    this.lampLightSaung = new THREE.PointLight("#ff9e3e", 6, 12, 1.6);
    this.lampLightSaung.position.set(SAUNG.x, 1.9, SAUNG.z + 0.7);
    R.add(this.lampLightSaung);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- far ground + distant hills + coconut palms (depth layers) ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.97, -10); ground.receiveShadow = true;
    R.add(ground);
    const hillM = new THREE.MeshBasicMaterial({ color: "#24382e" });
    for (const [hx, hz, hw, hh] of [[-38, -70, 60, 9], [30, -85, 80, 12], [0, -110, 130, 15]] as const) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), hillM);
      hill.position.set(hx, -1, hz); hill.scale.set(hw, hh, 14);
      R.add(hill);
    }
    const palmM = new THREE.MeshBasicMaterial({ color: "#2a4a2e" });
    const trunkM = lam("palmTrunk", () => ({ map: barkTex(), color: "#8a7a5e" }));
    for (const [px, pz, ph] of [[-11, -22, 7], [12, -26, 8], [-16, -34, 9], [18, -38, 10], [7, -20, 6]] as const) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, ph, 7), trunkM);
      tr.position.set(px, ph / 2 - 0.9, pz); tr.rotation.z = 0.06; tr.castShadow = false;
      R.add(tr);
      for (let i = 0; i < 6; i++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6, 6), palmM);
        const ang = (i / 6) * Math.PI * 2;
        frond.position.set(px + Math.cos(ang) * 1.05, ph - 0.75, pz + Math.sin(ang) * 1.05);
        frond.rotation.set(Math.sin(ang) * 1.15, 0, -Math.cos(ang) * 1.15);
        R.add(frond);
      }
    }

    // ---- tambak: mud floors, water, dikes ----
    const mudT = mudTex(); rep(mudT, 8, 8);
    const mudM = lam("mud", () => ({ map: mudT, color: "#ffffff" }));
    for (const sx of [-1, 1]) {
      const mud = new THREE.Mesh(new THREE.PlaneGeometry(15, 30), mudM);
      mud.rotation.x = -Math.PI / 2; mud.position.set(sx * 8.4, -0.95, -6); mud.receiveShadow = true;
      R.add(mud);
    }
    const waterT = water(); rep(waterT, 5, 10);
    this.waterMat = new THREE.MeshBasicMaterial({ map: waterT, color: "#7a9ab5" });
    const mkWater = (sx: number) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(15, 30), this.waterMat);
      w.rotation.x = -Math.PI / 2; w.position.set(sx * 8.4, -0.18, -6); w.receiveShadow = true;
      R.add(w);
      return w;
    };
    this.waterL = mkWater(-1); this.waterR = mkWater(1);
    const dikeT = dikeTex(); rep(dikeT, 2, 14);
    const dikeM = lam("dike", () => ({ map: dikeT, color: "#ffffff" }));
    const dikeGrassT = grassHD(); rep(dikeGrassT, 1, 20);
    const dikeGrassM = lam("dikeGrass", () => ({ map: dikeGrassT, color: "#5a7a4a" }));
    // main pematang: earthen box, grassy top strip
    const mainDike = new THREE.Mesh(boxGeo(V(-0.9, -0.95, -18), V(0.9, -0.02, 8)), dikeM);
    mainDike.castShadow = false; mainDike.receiveShadow = true;
    R.add(mainDike);
    const dikeTop = new THREE.Mesh(boxGeo(V(-0.9, -0.02, -18), V(0.9, 0, 8)), dikeGrassM);
    dikeTop.castShadow = false; dikeTop.receiveShadow = true;
    R.add(dikeTop);
    // cross dikes dividing the plots (layered vanishing lines)
    for (const cz of [-6.5, -12.5]) {
      const cross = new THREE.Mesh(boxGeo(V(-16, -0.95, cz - 0.55), V(16, -0.04, cz + 0.55)), dikeM);
      cross.castShadow = false; cross.receiveShadow = true;
      R.add(cross);
      const crossTop = new THREE.Mesh(boxGeo(V(-16, -0.04, cz - 0.55), V(16, -0.01, cz + 0.55)), dikeGrassM);
      crossTop.castShadow = false; crossTop.receiveShadow = true;
      R.add(crossTop);
    }
    // grass tufts along the dike edges
    const tuftM = new THREE.MeshBasicMaterial({ color: "#3e6a30" });
    const tuftM2 = new THREE.MeshBasicMaterial({ color: "#4e7d3a" });
    let seedN = 7;
    const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09 + rnd() * 0.07, 0.26 + rnd() * 0.22, 6), i % 3 ? tuftM : tuftM2);
      tuft.position.set(side * (0.78 + rnd() * 0.14), 0.1, 5 - rnd() * 20);
      tuft.castShadow = false;
      R.add(tuft);
    }
    // bamboo stakes + a small sluice gate in the right plot (tambak signature)
    const bambooM = lam("bamboo", () => ({ map: planksHD(), color: "#b8a86a" }));
    for (const [bx, bz] of [[3.4, -4.6], [3.9, -5.4], [4.4, -6.2], [-2.6, -3.8], [-3.1, -4.7]] as const) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 7), bambooM);
      stake.position.set(bx, -0.25, bz); stake.castShadow = false;
      R.add(stake);
    }
    const sluice = new THREE.Group();
    for (const sx of [-0.35, 0.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.09), bambooM);
      post.position.set(sx, 0.1, 0); post.castShadow = false;
      sluice.add(post);
    }
    const gate = new THREE.Mesh(boxGeo(V(-0.35, -0.5, -0.04), V(0.35, 0.25, 0.04)),
      lam("sluiceGate", () => ({ map: planksHD(), color: "#7a5a3a" })));
    gate.castShadow = false;
    sluice.add(gate);
    sluice.position.set(-1.35, 0, -6.5);
    R.add(sluice);

    // earthen mound under the big tree (tepi tambak): top y=0 like the dike,
    // so Pakde/penunggu stand on ground, never in the water
    const mound = new THREE.Mesh(boxGeo(V(1.1, -0.95, -11.2), V(4.3, -0.02, -7.6)), dikeM);
    mound.castShadow = false; mound.receiveShadow = true;
    R.add(mound);
    const moundTop = new THREE.Mesh(boxGeo(V(1.1, -0.02, -11.2), V(4.3, 0, -7.6)), dikeGrassM);
    moundTop.castShadow = false; moundTop.receiveShadow = true;
    R.add(moundTop);

    // ---- pohon besar: thick trunk, low branches, wide canopy, surface roots ----
    // SHADOW (C13): canopy/trunk do NOT cast (low light -> long band failure).
    const barkM = lam("treeBark", () => ({ map: barkTex(), color: "#ffffff" }));
    const leafMats = [
      new THREE.MeshBasicMaterial({ color: "#2e5a26" }),
      new THREE.MeshBasicMaterial({ color: "#3a6a2e" }),
      new THREE.MeshBasicMaterial({ color: "#46783a" }),
    ];
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.58, 7, 10), barkM);
    trunk.position.set(POHON.x, 3.5, POHON.z); trunk.castShadow = false; trunk.receiveShadow = true;
    R.add(trunk);
    for (const [rx, rz, ry, rw] of [[0.65, -0.35, 0.2, 0.95], [-0.6, 0.3, 0.22, 0.85], [0.1, 0.65, 0.18, 0.75], [-0.15, -0.7, 0.16, 0.65], [0.85, 0.45, 0.14, 0.65]] as const) {
      const root = new THREE.Mesh(boxGeo(V(POHON.x + rx - rw / 2, 0, POHON.z + rz - 0.18), V(POHON.x + rx + rw / 2, ry, POHON.z + rz + 0.18)), barkM);
      root.castShadow = false; root.receiveShadow = true;
      R.add(root);
    }
    const brs: [V3, V3, number][] = [
      [[POHON.x, 4.4, POHON.z], [POHON.x - 2.5, 5.6, POHON.z + 0.9], 0.15],
      [[POHON.x, 4.9, POHON.z], [POHON.x + 2.7, 6.0, POHON.z - 0.5], 0.15],
      [[POHON.x, 5.5, POHON.z], [POHON.x + 0.3, 6.7, POHON.z + 1.5], 0.11],
      [[POHON.x, 3.9, POHON.z], [POHON.x - 1.9, 4.7, POHON.z + 1.7], 0.12],
    ];
    for (const [a, b, r] of brs) {
      const br = new THREE.Mesh(branchGeo(new THREE.Vector3(...a), new THREE.Vector3(...b), r), barkM);
      br.castShadow = false;
      R.add(br);
    }
    const canopyBlobs: [number, number, number, number][] = [
      [POHON.x, 7.6, POHON.z, 3.2], [POHON.x - 2.0, 6.9, POHON.z + 0.6, 2.3],
      [POHON.x + 2.4, 7.1, POHON.z - 0.5, 2.5], [POHON.x, 8.7, POHON.z, 2.1],
      [POHON.x - 0.8, 8.0, POHON.z + 1.2, 1.7], [POHON.x + 1.4, 8.2, POHON.z - 1.2, 1.7],
    ];
    canopyBlobs.forEach(([cx, cy, cz, r], ci) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMats[ci % 3]);
      c.position.set(cx, cy, cz); c.scale.y = 0.62; c.castShadow = false;
      this.canopy.add(c);
    });
    R.add(this.canopy);

    // ---- saung bambu: stilts over the left plot, platform, pitched roof, lamp ----
    const saungWood = lam("saungWood", () => ({ map: planksHD(), color: "#8a6a44" }));
    const saungDark = lam("saungDark", () => ({ map: planksHD(), color: "#5a4230" }));
    for (const [px, pz] of [[-0.95, -0.8], [0.95, -0.8], [-0.95, 0.8], [0.95, 0.8]] as const) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.6, 0.11), saungDark);
      post.position.set(SAUNG.x + px, 0.35, SAUNG.z + pz); post.castShadow = false;
      R.add(post);
    }
    const platform = new THREE.Mesh(boxGeo(V(SAUNG.x - 1.1, 0.55, SAUNG.z - 0.95), V(SAUNG.x + 1.1, 0.65, SAUNG.z + 0.95)), saungWood);
    platform.castShadow = false; platform.receiveShadow = true;
    R.add(platform);
    const saungBack = new THREE.Mesh(boxGeo(V(SAUNG.x - 1.0, 0.65, SAUNG.z - 0.95), V(SAUNG.x + 1.0, 1.95, SAUNG.z - 0.85)),
      lam("saungWall", () => ({ map: planksHD(), color: "#a8845a" })));
    saungBack.castShadow = false; saungBack.receiveShadow = true;
    R.add(saungBack);
    const roofM = lam("saungRoof", () => ({ map: roofHD("#4a3423"), color: "#ffffff" }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 2.3), roofM);
    slab.position.set(SAUNG.x - 0.62, 2.28, SAUNG.z); slab.rotation.z = 0.42; slab.castShadow = false;
    R.add(slab);
    const slab2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 2.3), roofM);
    slab2.position.set(SAUNG.x + 0.62, 2.28, SAUNG.z); slab2.rotation.z = -0.42; slab2.castShadow = false;
    R.add(slab2);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(SAUNG.x, 2.0, SAUNG.z + 0.7);
    R.add(cord);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    cap.position.set(SAUNG.x, 1.84, SAUNG.z + 0.7);
    R.add(cap);
    this.lampBulbSaung = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulbSaung.position.set(SAUNG.x, 1.74, SAUNG.z + 0.7);
    R.add(this.lampBulbSaung);
    this.lampGlowSaung = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlowSaung.position.set(SAUNG.x, 1.74, SAUNG.z + 0.7); this.lampGlowSaung.scale.setScalar(2.2); this.lampGlowSaung.layers.set(NOINK);
    R.add(this.lampGlowSaung);

    // ---- bangku bambu at the plot edge (seat top 0.34 = sit height, C10) ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.8, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 0.8, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    R.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.65, BENCH.z - 0.18], [BENCH.x + 0.65, BENCH.z - 0.18], [BENCH.x - 0.65, BENCH.z + 0.18], [BENCH.x + 0.65, BENCH.z + 0.18]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      R.add(leg);
    }

    // ---- fish (F6 gelisah): silver-blue bodies jumping in the right plot ----
    const fishM = new THREE.MeshBasicMaterial({ color: "#b8c8d4" });
    const fishFinM = new THREE.MeshBasicMaterial({ color: "#7a94a8" });
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), fishM);
      body.scale.set(1.9, 0.75, 0.45);
      g.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 6), fishFinM);
      tail.position.set(-0.36, 0, 0); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.35;
      g.add(tail);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: "#221627" }));
      eye.position.set(0.2, 0.04, 0.06);
      g.add(eye);
      g.visible = false;
      this.fishes.push(g);
      R.add(g);
    }

    // ---- wet footprints on the dike behind Pakde (F4 only) ----
    this.footprints = new THREE.Group();
    const fpM = new THREE.MeshBasicMaterial({ color: "#2e2114", transparent: true, opacity: 0.75 });
    for (let i = 0; i < 7; i++) {
      const fp = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), fpM);
      fp.rotation.x = -Math.PI / 2;
      fp.scale.set(0.75, 1.5, 1);
      fp.position.set((i % 2 ? 0.16 : -0.16), 0.012, -5.1 - i * 0.52);
      this.footprints.add(fp);
    }
    this.footprints.visible = false;
    R.add(this.footprints);
  }

  private exprPakde(id: number, f: number): Expr {
    switch (id) {
      case 3: return f < 560 ? "neutral" : "nervous"; // diam, lalu gelisah
      case 4: return f < 850 ? "nervous" : "shock"; // menoleh: jalan kosong
      case 5: return "shock"; // air surut
      case 6: return "nervous"; // ikan gelisah
      case 7: return f < 1470 ? "shock" : "nervous"; // sadar
      case 8: return f < 1790 ? "nervous" : "shock"; // sosok itu berdiri
      case 10: return "relief"; // mengucapkan permisi
      case 12: return f < 2920 ? "neutral" : "nervous"; // mata itu masih mengawasi
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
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
    // ---- sky, fog, moon/sun sprites, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const night = light === "night";
    this.moonDisc.visible = night; this.moonHalo.visible = night;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    this.sunGlow.visible = !night;
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].lookAt(cam.position.x, this.clouds[i].position.y, cam.position.z);
    }
    // ---- saung lamp: night only ----
    this.lampGlowSaung.material.opacity = night ? 0.9 : 0;
    this.lampBulbSaung.visible = night;
    this.lampLightSaung.intensity = night ? 6 : 0;
    // ---- water level (story beat) + colour by light; gentle shimmer offset ----
    const wl = waterLevel(id, f);
    this.waterL.position.y = wl; this.waterR.position.y = wl;
    this.waterMat.color.set(night ? "#33506e" : "#e0aa76");
    if (this.waterMat.map) this.waterMat.map.offset.set(0.01 * Math.sin(t * 0.35), 0.008 * Math.cos(t * 0.27));
    // ---- canopy: soft tremble in F8/F9/F12 (the watching tree), still otherwise ----
    if (id === 8 || id === 9 || id === 12) {
      this.canopy.rotation.z = 0.01 * Math.sin(t * 1.2);
      this.canopy.rotation.x = 0.007 * Math.sin(t * 0.95 + 1);
    } else {
      this.canopy.rotation.z = 0; this.canopy.rotation.x = 0;
    }
    // ---- fish jumping gelisah (F6; a couple of ripples-jumps in F5 too) ----
    const showFish = id === 6;
    this.fishes.forEach((g, i) => {
      g.visible = showFish;
      if (!showFish) return;
      const cyc = (t * 0.55 + i * 0.37) % 1; // each fish jumps ~every 1.8 s, staggered
      const jump = Math.sin(cyc * Math.PI);
      const fx = 1.5 + (i % 3) * 0.5 + 0.35 * cyc;
      const fz = -4.8 - i * 0.4;
      g.position.set(fx, wl + 0.02 + jump * 0.42, fz);
      g.scale.setScalar(0.62);
      g.rotation.z = (0.5 - cyc) * 1.5;
      g.rotation.y = -0.25;
    });
    // ---- footprints behind Pakde (F4) ----
    this.footprints.visible = id === 4;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof PAKDE, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; nod?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      // C16 blink for Pakde; the penunggu NEVER blinks (narration + cliffhanger)
      const blink = opts.veil ? 0 : lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const nod = opts.nod ?? 0;
      const key = `F|${outfit === PENUNGGU ? "pen" : "pak"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, nod: q(nod, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // PENUNGGU VEIL: tall pale robe covering the whole card (stand-mode
          // geometry), long dark hair framing a pale face, TWO BIG DARK EYES
          // that never blink, exactly TWO long pale arms at his sides.
          // Robe: shoulders -> hem at the ground, slight taper.
          p.poly([[212, 400], [238, 348], [300, 330], [362, 348], [388, 400], [402, 560], [416, 760], [428, 965], [300, 978], [172, 965], [184, 760], [198, 560]], "#cfd8c8", 4);
          // robe shading folds
          p.line([[252, 470], [244, 940]], "#aebba4", 7, false);
          p.line([[348, 470], [356, 940]], "#aebba4", 7, false);
          p.line([[300, 500], [300, 950]], "#bcc8b2", 6, false);
          // long dark hair mass behind/around the face, falling to the chest
          p.poly([[222, 300], [238, 232], [272, 205], [300, 218], [328, 205], [362, 232], [378, 300], [386, 420], [368, 520], [352, 430], [248, 430], [232, 520], [214, 420]], "#14161c", 4);
          // FACE (C15): pale oval + TWO BIG DARK EYES, no blink, small still mouth.
          // nod shifts the face down (F11 anggukan perlahan).
          const eye = 318 + nod; const fy = eye;
          p.ell(300, fy, 60, 70, "#eef2e4", 2.5);
          p.line([[242, 268 + nod], [238, 400 + nod]], "#14161c", 11, false);
          p.line([[358, 268 + nod], [362, 400 + nod]], "#14161c", 11, false);
          p.ell(258, fy, 23, 29, "#221627", 2.5);
          p.ell(342, fy, 23, 29, "#221627", 2.5);
          p.dot(251, fy - 10, 3.5, "#ffffff");
          p.dot(335, fy - 10, 3.5, "#ffffff");
          p.stroke([[290, fy + 56], [310, fy + 56]], 3, "#5a4a42");
          // exactly TWO long arms at his sides (the penunggu's ONLY arms, C14):
          // thick pale lines shoulder -> hand, clear hand dots. Drawn over the
          // robe, lighter than the robe so they READ.
          p.line([[222, 430], [204, 610], [198, 778]], "#eef2e4", 26);
          p.line([[378, 430], [396, 610], [402, 778]], "#eef2e4", 26);
          p.dot(198, 778, 13, "#eef2e4");
          p.dot(402, 778, 13, "#eef2e4");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    const fl = FLIGHTS[id - 1];
    const prog = clamp01((f - fl.a) / (fl.b - fl.a));
    // ---- Pakde ----
    const showPakde = id !== 9 && id !== 11;
    this.pakde.mesh.visible = showPakde;
    if (showPakde) {
      const expr = this.exprPakde(id, f);
      if (id === 1) {
        place(this.pakde, 1.7, 0, -8.0, PAKDE, expr, 71, { mode: "stand" });
      } else if (id === 2) {
        // berjalan di pematang menuju tambak (slow approach along the dike)
        place(this.pakde, 0, 0, -2.5 - 1.3 * prog, PAKDE, expr, 71, { mode: "stroll", phase: t * 0.55 });
      } else if (id === 3) {
        // berdiri diam di bawah pohon besar (buang air TIDAK digambar)
        place(this.pakde, 1.8, 0, -7.9, PAKDE, expr, 71, { mode: "stand", tilt: 3 });
      } else if (id === 4) {
        // pulang di pematang, lalu menoleh (tilt + shock) — jalan belakang kosong
        const walking = f < 850;
        place(this.pakde, 0, 0, walking ? -5.3 + 0.9 * prog : -4.55, PAKDE, expr, 71,
          { mode: walking ? "stroll" : "stand", phase: t * 0.55, tilt: walking ? 0 : 5 });
      } else if (id === 5) {
        place(this.pakde, 0.9, 0, -4.3, PAKDE, expr, 71, { mode: "stand", tilt: 7 });
      } else if (id === 6) {
        place(this.pakde, 0.9, 0, -5.2, PAKDE, expr, 71, { mode: "stand", tilt: 7 });
      } else if (id === 7) {
        place(this.pakde, 0, 0, -5.0, PAKDE, expr, 71, { mode: "stand", tilt: 3 });
      } else if (id === 8) {
        // duduk di bangku bambu tepi tambak, kaki terlihat (C10), menatap pohon
        place(this.pakde, BENCH.x, SIT_Y, SIT_Z, PAKDE, expr, 71, { mode: "sit" });
      } else if (id === 10) {
        // pagi: berdiri di bawah ranting, menunduk dalam-dalam (bow deepens)
        place(this.pakde, 1.6, 0, -7.7, PAKDE, expr, 71, { mode: "stand", tilt: 8 + 7 * smooth(prog) });
      } else {
        // F12 subuh di pematang
        place(this.pakde, -0.7, 0, -4.3, PAKDE, expr, 71, { mode: "stand", tilt: 2 });
      }
    }
    // ---- Penunggu: F8 reveal (from "Di bawah rantingnya" f1778), F9 close-up,
    // F11 nodding from behind the trunk, F12 watching eyes cliffhanger ----
    const showPenunggu = (id === 8 && f >= 1778) || id === 9 || id === 11 || id === 12;
    this.penunggu.mesh.visible = showPenunggu;
    if (showPenunggu) {
      const sway = 0.015 * Math.sin(t * 0.8); // barely breathes — he only waits
      if (id === 11) {
        // dari balik pohon: half-hidden by the trunk, slow nod (face dips)
        const nod = 16 * Math.sin(clamp01((f - 2620) / 130) * Math.PI);
        place(this.penunggu, 3.15, sway, -8.7, PENUNGGU, "neutral", 81,
          { mode: "stand", veil: true, hideArms: true, scale: 1.3, nod });
      } else if (id === 12) {
        place(this.penunggu, 2.35, sway, -8.7, PENUNGGU, "neutral", 81,
          { mode: "stand", veil: true, hideArms: true, scale: 1.3 });
      } else {
        place(this.penunggu, PENUNGGU_SPOT.x, sway, PENUNGGU_SPOT.z, PENUNGGU, "neutral", 81,
          { mode: "stand", veil: true, hideArms: true, scale: 1.3 });
      }
    }
    this.pool.flush();
    if (showPenunggu) this.penunggu.bind();
    if (showPakde) this.pakde.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0, 1.0, -3.5);
      case 3: return this.focus.set(1.9, 1.1, -8.0);
      case 4: return this.focus.set(0, 1.0, -4.8);
      case 5: return this.focus.set(0.9, 0.8, -4.3);
      case 6: return this.focus.set(1.6, 0.4, -5.0);
      case 7: return this.focus.set(0, 1.1, -5.0);
      case 8: return this.focus.set(0.7, 1.1, -7.0);
      case 9: return this.focus.set(2.1, 1.35, -8.2);
      case 10: return this.focus.set(1.8, 1.1, -7.9);
      case 11: return this.focus.set(2.9, 1.2, -8.6);
      case 12: return this.focus.set(0.8, 1.1, -7.4);
      default: return this.focus.set(0.4, 1.6, -8); // F1 wide
    }
  }
}
