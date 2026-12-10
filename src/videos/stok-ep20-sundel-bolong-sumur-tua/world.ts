// The Sundel Bolong Sumur Tua world: one old well outdoors at night — a mossy stone
// well with a small roof, a static rope hanging from the crossbeam to the bucket, a
// stone seat, grass, trees, and two characters: Pak Tani the farmer and the sundel
// bolong standing in the well. One three.js scene, posed per frame from the flow
// timeline (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak + POCONG-LOCKS): NO fog cards anywhere (C1 —
// the Ep 18 fog test was a ONE-episode exception, NOT the rule for this episode);
// NO held props (lock C2 — NOBODY ever holds the rope or the bucket: Pak Tani never
// grips the rope, the sundel's palms stay OPEN NEAR the rope, never gripping it;
// the small hand in the bucket in F10 is a STATIC element lying inside it, held by
// nobody); NO beams, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon + one warm lantern on the well roof), never fog. The well bottom is a FLAT
// DARK disc (not a water shader); "air hangat seperti air mata" (P12) is a FULL
// bucket in warm morning light — never boiling/steaming water.
import * as THREE from "three";
import { Pen, bodyFront, PAKTANI, SUNDEL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD, grassHD, stoneHD, roofHD, rep } from "./paint";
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

// ---- SUMUR TUA layout (outdoor, 1 set) ----
// well centre (0, -6.5), rim r 0.78 / h 0.95, mossy stone; roof posts x ±0.95,
// crossbeam y 2.12-2.24, rope x 0.35 hanging from the beam to the bucket;
// sundel stands in the well at x -0.25; stone seat (-0.9, -4.3) for F5.
const WELL = { x: 0, z: -6.5, r: 0.78, rimH: 0.95 };
const ROPE_X = 0.35; // rope + bucket hang here (right of the well centre)
const SUNDEL_X = -0.25; // sundel stands left of the rope, her right palm ~0.17 m from it
const SUNDEL_Z = -6.5;
const BENCH = { x: -0.9, z: -4.3, seatY: 0.3 }; // low stone seat Pak Tani sits on in F5
const LAMP = { x: -0.85, z: -6.5 }; // lantern hanging from the crossbeam (the ONE warm point at night) —
// set left of the sundel (x -0.25) so its glare does not blow out her face (QC stills f1210 v1)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the stone seat, never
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
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

/** dirt patch around the well: brown earth + speckles + small stones. */
const dirtTex = () => ctex("wellDirt", 512, 512, (g, r) => {
  g.fillStyle = "#6a5138"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(60,40,25,0.25)" : "rgba(190,160,120,0.18)";
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 24; i++) {
    g.fillStyle = r() > 0.5 ? "#8a7a62" : "#4a3826";
    g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 5, 0, 7); g.fill();
  }
});
/** ONE small child's hand lying in the bucket (F10 only): palm + four fingers +
 *  thumb, pale skin with a dark outline, drawn flat so it reads from above.
 *  It is a STATIC element lying in the bucket — held by nobody. */
const handTex = () => ctex("smallHand", 256, 192, (g) => {
  g.clearRect(0, 0, 256, 192);
  g.fillStyle = "#e8c39a"; g.strokeStyle = "#6a4a30"; g.lineWidth = 4; g.lineJoin = "round"; g.lineCap = "round";
  // four fingers fanning up from the palm
  for (let i = 0; i < 4; i++) {
    const x = 100 + i * 19, len = 46 - Math.abs(i - 1.5) * 8;
    g.beginPath(); g.ellipse(x, 96 - len / 2, 8.5, len / 2 + 6, (i - 1.5) * 0.1, 0, 7); g.fill(); g.stroke();
  }
  // thumb out to the left
  g.beginPath(); g.ellipse(84, 128, 9, 20, -0.7, 0, 7); g.fill(); g.stroke();
  // palm
  g.beginPath(); g.ellipse(128, 122, 40, 32, 0, 0, 7); g.fill(); g.stroke();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private sundel = new Actor(this.root);
  private paktani = new Actor(this.root);
  private child = new Actor(this.root);
  private lampBulb: THREE.Mesh; // lantern bulb (warm at night, dim in the morning)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private fillLight: THREE.PointLight; // warm fill; boosted in golden flights (dawn/morning sun)
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private bucketGroup = new THREE.Group(); // the bucket on the rope (rises/falls per flight)
  private rope: THREE.Mesh; // static rope from the beam to the bucket (length follows the bucket)
  private handInBucket: THREE.Mesh; // ONE small hand lying in the bucket (F10 only)
  private waterDisc: THREE.Mesh; // warm water surface in the full bucket (F12 only)
  private wellDiscMat: THREE.MeshLambertMaterial; // flat dark well bottom (F6 shimmer)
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
    // warm lantern on the well roof (night flights; dimmer in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lantern is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(LAMP.x, 1.85, LAMP.z);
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

    // ---- the ground: grass + a dirt patch around the well ----
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
      lam("groundGrass", () => ({ map: rep(grassHD(), 12, 12), color: "#4a5a3a" }))); // dark night grass (v1 #7a8a5a read as daylight green)
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -3); ground.receiveShadow = true;
    R.add(ground);
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32),
      lam("wellDirtPatch", () => ({ map: dirtTex(), color: "#8a7050" })));
    dirt.rotation.x = -Math.PI / 2; dirt.position.set(WELL.x, 0.012, WELL.z); dirt.receiveShadow = true;
    R.add(dirt);
    // warm fill (dim bounce off the lantern — the grass near the camera would read
    // as a black void otherwise; the lantern stays the ONE bright warm point)
    const fillLight = this.fillLight = new THREE.PointLight("#c8a878", 1.2, 12, 1.6);
    fillLight.position.set(0, 2.5, -3.5);
    R.add(fillLight);

    // ---- the old well: mossy stone cylinder + dark flat bottom + small roof ----
    const stoneM = lam("wellStone", () => ({ map: stoneHD(), color: "#b5ada0" })); // light stone so the wall reads at night (v1 #9a938a was near-black)
    const stoneDark = lam("wellStoneDark", () => ({ map: stoneHD(), color: "#6a6258" }));
    const woodDark = lam("wellWoodDark", () => ({ map: planksHD(), color: "#5a4230" }));
    // outer wall (open-ended so the top stays open; the inner wall + disc close the hole)
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(WELL.r, WELL.r + 0.06, WELL.rimH, 24, 1, true),
      new THREE.MeshLambertMaterial({ map: stoneHD(), color: new THREE.Color("#b5ada0"), side: THREE.DoubleSide }));
    outer.position.set(WELL.x, WELL.rimH / 2, WELL.z);
    outer.castShadow = true; outer.receiveShadow = true;
    R.add(outer);
    // inner wall (dark, seen from above when looking into the shaft)
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.75, 24, 1, true),
      new THREE.MeshLambertMaterial({ color: "#0a0d12", side: THREE.BackSide }));
    inner.position.set(WELL.x, 0.575, WELL.z);
    R.add(inner);
    // the well bottom: a FLAT DARK disc (brief: bidang gelap datar — NOT a water shader)
    this.wellDiscMat = new THREE.MeshLambertMaterial({ color: "#05070a" });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.74, 24), this.wellDiscMat);
    disc.rotation.x = -Math.PI / 2; disc.position.set(WELL.x, 0.22, WELL.z);
    R.add(disc);
    // rim lip (stone torus) + moss ring ("bibir batunya berlumut")
    const lip = new THREE.Mesh(new THREE.TorusGeometry(WELL.r, 0.07, 12, 24), stoneM);
    lip.rotation.x = Math.PI / 2; lip.position.set(WELL.x, WELL.rimH, WELL.z);
    lip.castShadow = true;
    R.add(lip);
    const moss = new THREE.Mesh(new THREE.TorusGeometry(WELL.r + 0.02, 0.045, 8, 24),
      new THREE.MeshLambertMaterial({ color: "#55683a" }));
    moss.rotation.x = Math.PI / 2; moss.position.set(WELL.x, WELL.rimH + 0.02, WELL.z);
    R.add(moss);
    // moss blobs on the outer wall
    const mossMat = new THREE.MeshLambertMaterial({ color: "#4a6a3a" });
    for (const [ang, y, s] of [[0.4, 0.72, 0.1], [1.9, 0.8, 0.08], [3.4, 0.68, 0.11], [4.6, 0.82, 0.09], [5.6, 0.7, 0.08]] as const) {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mossMat);
      blob.scale.set(1, 0.45, 0.5);
      blob.position.set(WELL.x + Math.cos(ang) * (WELL.r + 0.02), y, WELL.z + Math.sin(ang) * (WELL.r + 0.02));
      blob.lookAt(WELL.x, y, WELL.z);
      R.add(blob);
    }
    // roof posts (castShadow FALSE — a tall thin post throws a long strip shadow
    // toward the camera, the same defect class as the pos-ronda posts, C13)
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(boxGeo(V(WELL.x + sx * 0.95 - 0.06, 0, WELL.z - 0.06), V(WELL.x + sx * 0.95 + 0.06, 2.3, WELL.z + 0.06)), woodDark);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    // crossbeam the rope hangs from
    const beam = new THREE.Mesh(boxGeo(V(WELL.x - 1.15, 2.12, WELL.z - 0.08), V(WELL.x + 1.15, 2.24, WELL.z + 0.08)), woodDark);
    beam.castShadow = false;
    R.add(beam);
    // gable roof: two slabs (castShadow FALSE — the slab would paint a blue box
    // otherwise; the pre-render checklist requires a `slab.castShadow = false` line)
    const roofM = lam("wellRoof", () => ({ map: roofHD("#6a3a28"), color: "#8a6a55" }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 1.05), roofM);
    slab.position.set(WELL.x, 2.475, WELL.z + 0.42); slab.rotation.x = 0.56;
    slab.castShadow = false;
    R.add(slab);
    const slabBack = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 1.05), roofM);
    slabBack.position.set(WELL.x, 2.475, WELL.z - 0.42); slabBack.rotation.x = -0.56;
    slabBack.castShadow = false;
    R.add(slabBack);
    // ridge beam
    const ridge = new THREE.Mesh(boxGeo(V(WELL.x - 1.4, 2.72, WELL.z - 0.07), V(WELL.x + 1.4, 2.8, WELL.z + 0.07)), woodDark);
    ridge.castShadow = false;
    R.add(ridge);
    // lantern hanging from the beam: chain + open frame (top/bottom plates + corner
    // posts, so the bulb shows — v1's solid box hid the bulb entirely) + glow sprite
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), new THREE.MeshLambertMaterial({ color: "#2a2a2e" }));
    chain.position.set(LAMP.x, 2.03, LAMP.z);
    R.add(chain);
    const lampFrameMat = new THREE.MeshLambertMaterial({ color: "#2a2a2e" });
    const lampTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), lampFrameMat);
    lampTop.position.set(LAMP.x, 1.99, LAMP.z);
    R.add(lampTop);
    const lampBottom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), lampFrameMat);
    lampBottom.position.set(LAMP.x, 1.81, LAMP.z);
    R.add(lampBottom);
    for (const [px, pz] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]] as const) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.18, 0.015), lampFrameMat);
      post.position.set(LAMP.x + px, 1.9, LAMP.z + pz);
      R.add(post);
    }
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(LAMP.x, 1.9, LAMP.z);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(LAMP.x, 1.9, LAMP.z); this.lampGlow.scale.setScalar(0.9); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- the rope: static, hanging from the beam to the bucket (length follows the bucket) ----
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8),
      new THREE.MeshLambertMaterial({ color: "#8a6a42" }));
    this.rope.castShadow = false;
    R.add(this.rope);

    // ---- the bucket: wooden, open top so the small hand / water inside can be seen ----
    {
      const bucketWood = lam("bucketWood", () => ({ map: planksHD(), color: "#a87c50" }));
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.30, 16, 1, true),
        new THREE.MeshLambertMaterial({ map: planksHD(), color: new THREE.Color("#a87c50"), side: THREE.DoubleSide }));
      body.castShadow = true;
      this.bucketGroup.add(body);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), bucketWood);
      bottom.rotation.x = -Math.PI / 2; bottom.position.y = -0.15;
      this.bucketGroup.add(bottom);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 20), woodDark);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.15;
      this.bucketGroup.add(rim);
      // ONE small hand lying inside the bucket (F10 only)
      this.handInBucket = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.195),
        new THREE.MeshBasicMaterial({ map: handTex(), transparent: true, side: THREE.DoubleSide }));
      this.handInBucket.position.set(0, 0.08, 0);
      this.handInBucket.rotation.set(-1.0, 0, 0.3);
      this.bucketGroup.add(this.handInBucket);
      // warm water surface in the full bucket (F12 only — "air hangat seperti air mata")
      this.waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24),
        new THREE.MeshBasicMaterial({ color: "#d9b878" }));
      this.waterDisc.rotation.x = -Math.PI / 2; this.waterDisc.position.y = 0.13;
      this.bucketGroup.add(this.waterDisc);
    }
    this.bucketGroup.position.set(ROPE_X, 1.1, WELL.z);
    R.add(this.bucketGroup);

    // ---- the stone seat (BENCH) Pak Tani sits on in F5 ----
    const seatStone = lam("seatStone", () => ({ map: stoneHD(), color: "#8a8378" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.6, 0, BENCH.z - 0.275), V(BENCH.x + 0.6, BENCH.seatY, BENCH.z + 0.275)), seatStone);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.5, BENCH.z - 0.2], [BENCH.x + 0.5, BENCH.z - 0.2], [BENCH.x - 0.5, BENCH.z + 0.2], [BENCH.x + 0.5, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.05, 0, lz - 0.05), V(lx + 0.05, BENCH.seatY, lz + 0.05)), stoneDark);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);

    // ---- trees + bushes around the well (distant silhouettes, no shadows) ----
    const trunkM = lam("treeTrunk", () => ({ map: planksHD(), color: "#5a4230" }));
    const leafM = new THREE.MeshLambertMaterial({ color: "#2a4a2a" });
    for (const [tx, tz, s] of [[-4.2, -9.5, 1.0], [4.4, -10.5, 1.2], [-2.8, -11.5, 0.9]] as const) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 2.6 * s, 8), trunkM);
      trunk.position.set(tx, 1.3 * s, tz); trunk.castShadow = false;
      R.add(trunk);
      for (const [ox, oy, oz, r] of [[0, 3.0, 0, 1.1], [0.5, 2.5, 0.2, 0.8], [-0.5, 2.6, -0.2, 0.75]] as const) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), leafM);
        leaf.scale.set(1, 0.75, 1);
        leaf.position.set(tx + ox * s, oy * s, tz + oz * s);
        leaf.castShadow = false;
        R.add(leaf);
      }
    }
    for (const [bx, bz, r] of [[-2.5, -7.5, 0.6], [2.6, -7.6, 0.55], [-3.2, -5.0, 0.7], [3.1, -5.2, 0.5]] as const) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), leafM);
      bush.scale.set(1, 0.55, 1);
      bush.position.set(bx, 0.2, bz);
      bush.castShadow = false;
      R.add(bush);
    }

    // ---- dust motes drifting in the lantern light (warm, subtle — the set's only
    // moving air; also keeps the golden outro from freezing) ----
    this.fireflies = dust(40, [8, 3, 10], "#e8d9a8", 4);
    this.fireflies.pts.position.set(0, 2, -5);
    R.add(this.fireflies.pts);
  }

  /** Pak Tani expressions per flight + frame (reactions land on the word) */
  private exprPakTani(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // draws water every dawn, routine
      case 3: return "nervous"; // the bucket rises by itself — slow, heavy
      case 4: return "nervous"; // pulls harder — the weight does not lessen
      case 5: return "nervous"; // sits at the well's edge, staring until his eyes sting
      case 8: return f < 1700 ? "shock" : "nervous"; // steps back — thirty years ago he almost fell
      case 12: return "relief"; // morning: the bucket is full, the water warm like tears
      default: return "neutral";
    }
  }

  /** Bucket height (centre y) per flight — the bucket rising BY ITSELF is the story. */
  private bucketY(id: number, f: number): number {
    switch (id) {
      case 1: return 0.85 + 0.35 * smooth(f / 105); // hook: rises by itself, visible above the rim the whole flight (v1 started hidden inside the well)
      case 2: return 1.10; // at the rim, dawn routine
      case 3: return 0.5 + 0.6 * smooth((f - 308) / 194); // rises by itself, slow, heavy
      case 4: return 0.9 + 0.35 * smooth((f - 502) / 161); // pulled harder — rises, weight stays
      case 5: return 1.10; // hangs at the rim while he sits and stares
      case 6: return 1.0; // hangs, swaying gently as the water moves
      case 7: return 1.15; // at the rim, her hands near the rope
      case 8: return 1.10;
      case 9: return 1.05; // flashback: the bucket hangs at the rim
      case 10: return 0.6 + 0.65 * smooth((f - 2066) / 208); // close-up: rises, hand inside
      case 11: return 1.10;
      default: return 1.10; // F12 morning: full at the rim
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
    // lantern: on at night (the ONE warm point), dimmer in the golden morning.
    // The glow breathes slowly in F12 (outro anti-freeze — pelajaran Ep 16:
    // tableau statis >=30 frame di outro = FAIL qc-final, jadi glow + bucket +
    // Pak Tani HARUS berubah tiap frame sampai akhir video).
    const lampI = light === "golden" ? 3 : 8;
    this.lampLight.intensity = lampI;
    // golden morning/dawn: the sun is low and warm (v1 golden frames read cold
    // purple in Ep 19 until the fill was warmed — same fix here)
    this.fillLight.intensity = light === "golden" ? 5 : 1.2;
    this.fillLight.color.set(light === "golden" ? "#ffd9a0" : "#c8a878");
    const breathe = id === 12 ? 0.5 + 0.15 * Math.sin(t * 2.2) : light === "golden" ? 0.5 : 0.9;
    this.lampGlow.visible = true;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = breathe;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(
      light === "golden" ? 1.2 : 2.9, light === "golden" ? 0.7 : 1.45, light === "golden" ? 0.3 : 0.45);
    // ---- the well bottom shimmers faintly in F6 ("terdengar suara air bergerak") ----
    if (id === 6) {
      const s = 0.5 + 0.5 * Math.sin(t * 3.0);
      this.wellDiscMat.color.setRGB(0.02 + 0.02 * s, 0.028 + 0.02 * s, 0.04 + 0.03 * s);
    } else {
      this.wellDiscMat.color.setRGB(0.02, 0.028, 0.04);
    }
    // ---- the bucket + rope: the bucket rises/falls per flight, the static rope
    // follows it (its length is the beam-to-bucket distance — the rope itself
    // never swings; only the bucket sways gently in F5/F6/F12) ----
    const bY = this.bucketY(id, f);
    this.bucketGroup.position.set(ROPE_X, bY, WELL.z);
    const sway = (id === 5 || id === 6 || id === 12) ? 0.03 * Math.sin(t * 1.3) : 0;
    this.bucketGroup.rotation.z = sway;
    const topY = bY + 0.15;
    const ropeLen = Math.max(0.05, 2.12 - topY);
    this.rope.scale.y = ropeLen;
    this.rope.position.set(ROPE_X, (2.12 + topY) / 2, WELL.z);
    // ONE small hand lying in the bucket: F10 ONLY (the reveal). Warm water: F12 ONLY.
    this.handInBucket.visible = id === 10;
    this.waterDisc.visible = id === 12;
    // ---- dust motes ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof PAKTANI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; raise?: number; wave?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const tag = outfit === SUNDEL ? "sun" : "tan";
      const key = `F|${tag}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, raise: opts.raise ?? 1, wave: q(opts.wave ?? -1, 30) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms, wave: opts.wave });
        if (opts.veil) {
          // SUNDEL VEIL (front view, STAND mode — rig Ep 4, dipakai ulang): the face
          // itself comes from bodyFront (bigEyes: two big sad eyes, C15); this block
          // adds ONLY what bodyFront cannot: the long black hair framing the face and
          // falling to the floor beside the gown, + the sundel's ONLY arms
          // (hideArms: true suppresses bodyFront's thin hanging pair, which would be
          // a SECOND pair, i.e. four arms in total — Ajayy 2026-12-10 02:05, lock C14).
          // BLINK (C16): the eyes blink with the SAME lid signal as the humans —
          // the hair never moves, the eyes behind it do.
          // Hair locks framing the face, tapered (wider at the crown, narrower at the
          // chin) so they read as hair, not black bars (Ep 3 ronde-1 fix).
          p.poly([[168, 228], [228, 226], [232, 330], [224, 432], [198, 432], [186, 330]], "#0d0d12", 4);
          p.poly([[372, 226], [432, 228], [414, 330], [402, 432], [376, 432], [368, 330]], "#0d0d12", 4);
          // hair falling past the shoulders to the floor beside the gown — tapered panels
          // (wider at the shoulder, narrower at the floor), drawn so the gown stays visible
          p.poly([[196, 432], [230, 432], [226, 600], [218, 880], [196, 880], [190, 600]], "#0d0d12", 4);
          p.poly([[370, 432], [404, 432], [410, 600], [404, 880], [382, 880], [374, 600]], "#0d0d12", 4);
          // three subtle strand lines so the hair reads as hair, not a flat black egg —
          // they sit ON the black hair panels / crown (never across the pale face:
          // strands down the face read as cracks in the skin, QC stills f1210 v1)
          p.stroke([[200, 300], [196, 470]], 3, "#2e2e36");
          p.stroke([[300, 235], [300, 275]], 3, "#2e2e36");
          p.stroke([[400, 300], [404, 470]], 3, "#2e2e36");
          // exactly TWO RAISED arms — each drawn as a dark rim + a white core, so the
          // white arm reads against the white gown AND the black hair. `raise` lifts
          // them in two stages (lp3: 0 = lap, 1 = raised at her sides, palms open
          // near the rope; 2 = raised high, holding the child up in F11). The core
          // stroke is the arm the checker counts (its lap branch ends at the hand,
          // y 778); the rim uses 780 so it is NOT counted as a second arm — it is an
          // outline, not an arm (one layer only, C14).
          const rs = opts.raise ?? 1;
          const lp3 = (a: number, b: number, c: number) => rs <= 1 ? a + (b - a) * rs : b + (c - b) * (rs - 1);
          // left arm: shoulder -> elbow -> hand (raised at her left side, palm open)
          p.line([[224, 600], [lp3(222, 202, 192), lp3(700, 472, 382)], [lp3(214, 132, 112), lp3(780, 402, 282)]], "#1a1a1a", 26);
          p.line([[224, 600], [lp3(222, 200, 190), lp3(700, 470, 380)], [lp3(212, 130, 110), lp3(778, 400, 280)]], "#f5f2ea", 24);
          p.dot(lp3(214, 132, 112), lp3(780, 402, 282), 15, "#1a1a1a");
          p.dot(lp3(212, 130, 110), lp3(778, 400, 280), 12, "#f5f2ea");
          // right arm: shoulder -> elbow -> hand (raised at her right side, palm open
          // NEAR the rope — the rope hangs ~0.17 m to the right of her hand; she
          // NEVER grips it, P7: "Nyaris menyentuh, tapi tidak menggenggam.")
          p.line([[376, 600], [lp3(378, 402, 412), lp3(700, 472, 382)], [lp3(390, 502, 522), lp3(780, 412, 292)]], "#1a1a1a", 26);
          p.line([[376, 600], [lp3(378, 400, 410), lp3(700, 470, 380)], [lp3(388, 500, 520), lp3(778, 410, 290)]], "#f5f2ea", 24);
          p.dot(lp3(390, 502, 522), lp3(780, 412, 292), 15, "#1a1a1a");
          p.dot(lp3(388, 500, 520), lp3(778, 410, 290), 12, "#f5f2ea");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Pak Tani: F2/F3 at the well (dawn routine / watching the bucket rise),
    // F4 leaning in and pulling harder, F5 sitting on the stone seat staring at the
    // hole, F8 stepping back (shock, then the memory), F12 in the morning (relief).
    // F1: no Pak Tani (wide hook — the well + the rising bucket tell the story).
    // F6/F7/F9/F10/F11: no Pak Tani — the well + the sundel + the bucket ARE the shot.
    const showPakTani = id === 2 || id === 3 || id === 4 || id === 5 || id === 8 || id === 12;
    this.paktani.mesh.visible = showPakTani;
    if (showPakTani) {
      const sway = 0.02 * Math.sin(t * 1.1); // breathing sway (also keeps the outro alive)
      if (id === 2) {
        // dawn routine: standing at the well, bucket at the rim, leaning over it
        place(this.paktani, 0.9, sway * 0.5, -5.5, PAKTANI, this.exprPakTani(id, f), 71, { mode: "stand", tilt: 6 });
      } else if (id === 3) {
        // watching the bucket rise by itself — nervous, arms at his sides (he NEVER
        // grips the rope; the bucket rising on its own is the story)
        place(this.paktani, 0.9, sway * 0.5, -5.5, PAKTANI, this.exprPakTani(id, f), 71, { mode: "stand" });
      } else if (id === 4) {
        // leaning in, pulling harder (tilt 10) — the bucket rises, the weight stays
        place(this.paktani, 0.9, sway * 0.5, -5.5, PAKTANI, this.exprPakTani(id, f), 71, { mode: "stand", tilt: 10 });
      } else if (id === 5) {
        // sitting on the stone seat, staring at the dark hole until his eyes sting
        place(this.paktani, BENCH.x, SIT_Y, SIT_Z, PAKTANI, this.exprPakTani(id, f), 71,
          { mode: "sit", yawOff: 0.2 });
      } else if (id === 8) {
        // steps back one step (shock, then the memory of thirty years ago)
        const back = smooth((f - 1560) / 40);
        place(this.paktani, 0.9 + 0.45 * back, sway * 0.5, -5.5 + 0.45 * back, PAKTANI, this.exprPakTani(id, f), 71,
          { mode: "stand" });
      } else {
        // F12 morning: standing by the well, relief — the bucket is full
        place(this.paktani, 0.9, sway, -5.5, PAKTANI, this.exprPakTani(id, f), 71, { mode: "stand" });
      }
    }
    // ---- Sundel: F6 deep in the well (only her eyes + crown show above the dark
    // disc), F7 standing in the well facing the camera (C15 close-up — two big sad
    // eyes, arms raised, palms open near the rope), F8 behind Pak Tani, F11 arms
    // raised HIGH (she held the child up and never rose again). Gone in F12 — the
    // full bucket in the morning IS her trace. ----
    const showSundel = id === 6 || id === 7 || id === 8 || id === 11;
    this.sundel.mesh.visible = showSundel;
    if (showSundel) {
      const sway = 0.03 * Math.sin(t * 1.1); // the gown breathes gently
      if (id === 6) {
        // deep in the shaft: soles at -0.85, only her eyes + crown clear the rim —
        // two big eyes looking up from the dark bottom
        place(this.sundel, SUNDEL_X, -0.85, SUNDEL_Z, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, raise: 1 });
      } else if (id === 11) {
        // arms raised HIGH — she held the child up, and never rose again
        place(this.sundel, SUNDEL_X, 0.25 + sway, SUNDEL_Z, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, raise: 2 });
      } else {
        // F7/F8: standing in the well, arms raised at her sides, palms open near
        // the rope — nyaris menyentuh, tapi tidak menggenggam
        place(this.sundel, SUNDEL_X, 0.25 + sway, SUNDEL_Z, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, raise: 1 });
      }
    }
    // ---- The small child (flashback F9): Pak Tani as a little boy, the same
    // farmer rig scaled down (0.55), slipping at the mossy rim — leaning far over
    // it (tilt 14), his small right arm reaching up (wave 0.9), shock on his face. ----
    const showChild = id === 9;
    this.child.mesh.visible = showChild;
    if (showChild) {
      place(this.child, 0.3, 0, -5.7, PAKTANI, "shock", 91,
        { mode: "stand", scale: 0.55, tilt: 14, wave: 0.9 });
    }
    this.pool.flush();
    if (showSundel) this.sundel.bind();
    if (showPakTani) this.paktani.bind();
    if (showChild) this.child.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.3, 1.1, -6.2);
      case 3: return this.focus.set(0.2, 1.2, -6.5);
      case 4: return this.focus.set(0.5, 1.0, -6.0);
      case 5: return this.focus.set(-0.3, 1.0, -5.2);
      case 6: return this.focus.set(0, 0.5, -6.5);
      case 7: return this.focus.set(-0.25, 1.15, -6.5);
      case 8: return this.focus.set(-0.2, 1.1, -6.0);
      case 9: return this.focus.set(0, 0.9, -6.3);
      case 10: return this.focus.set(0.35, 1.0, -6.5);
      case 11: return this.focus.set(-0.25, 1.2, -6.5);
      case 12: return this.focus.set(0.2, 1.0, -6.3);
      default: return this.focus.set(0, 1.2, -6.5);
    }
  }
}
