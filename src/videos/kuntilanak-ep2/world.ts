// The Kuntilanak world — EPISODE 2 "Senter yang Menyala Sendiri": same moonlit village clearing,
// giant banyan tree and kuntilanak as Ep 1, plus Budi (Pak Darman's young son) and his sandals.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
import * as THREE from "three";
import { Pen, bodyFront, rightHandDesign, KUNTILANAK, BUDI, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, beamHD, cloudHD, rep } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { flat, rbox, dust, lightCone } from "./pbrkit";
import { FPS } from "./story";

type V3 = [number, number, number];
/** unit up vector (flashlight body orientation) */
const UP = new THREE.Vector3(0, 1, 0);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1: 4-frame blink every ~1.7 s (deterministic per character) */
const lidAt = (t: number, seed: number) => {
  const c = (((t + seed * 0.37) % 1.7) + 1.7) % 1.7;
  if (c >= 0.13) return 0;
  return [0.5, 1, 1, 0.5][Math.min(3, Math.floor(c / 0.0325))];
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- village layout ----
const TREE = new THREE.Vector3(0, 0, -10); // banyan tree centre
const PATH_X = 0.5;

const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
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
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private kuntilanak = new Actor(this.root);
  private budi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private tree = new THREE.Group();
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
  private flashBeam: THREE.Mesh; private flashGlow: THREE.Sprite; private flashBody: THREE.Mesh;
  private groundFlashBeam: THREE.Mesh; private groundFlashGlow: THREE.Sprite; private groundFlashBody: THREE.Mesh;
  private sandals = new THREE.Group();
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
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.55, 0.65, 0.85), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.moonDisc.renderOrder = -0.5; this.moonHalo.renderOrder = 5;
    for (const m of [this.moonDisc, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#0d1f38", "#0a1420", 0.7);
    this.moon = new THREE.DirectionalLight("#cfe0ff", 2.2);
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

    // ---- ground: dark night grass + dirt path to the tree ----
    const gtex = grassHD(); rep(gtex, 30, 30);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    // dirt path: unlit basic material so the night two-tone shader cannot tint it blue like a river
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 20),
      new THREE.MeshBasicMaterial({ color: "#3a2c1e" }));
    path.rotation.x = -Math.PI / 2; path.position.set(PATH_X, 0.02, -2); path.receiveShadow = true;
    R.add(path);

    // ---- the banyan tree ----
    const T = this.tree;
    T.position.copy(TREE);
    const barkM = lam("bark", () => ({ map: beamHD(), color: "#5a4632" }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 7, 10), barkM);
    trunk.position.set(0, 3.5, 0); trunk.castShadow = true; trunk.receiveShadow = true;
    const flare = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.7, 1.4, 10), barkM);
    flare.position.set(0, 0.7, 0); flare.castShadow = true;
    T.add(trunk, flare);
    // vertical bark ridges: break the trunk's flat blue plane in close-ups
    const ridgeM = lam("barkRidge", () => ({ color: "#2e2118" }));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.5;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.4, 0.12), ridgeM);
      ridge.position.set(Math.cos(a) * 1.45, 3.6, Math.sin(a) * 1.45);
      ridge.rotation.y = -a;
      T.add(ridge);
    }
    // branches
    const branchM = lam("branch", () => ({ map: beamHD(), color: "#4a3826" }));
    const branches: [THREE.Vector3, THREE.Vector3, number][] = [
      [V(0, 6.6, 0), V(-3.2, 8.8, -1.0), 0.34],
      [V(0, 6.8, 0), V(3.4, 8.6, 1.0), 0.34],
      [V(0, 7.0, 0), V(0.6, 9.2, -2.2), 0.3],
      [V(0, 6.4, 0), V(-1.2, 8.4, 2.4), 0.26],
    ];
    for (const [a, b, th] of branches) {
      const m = new THREE.Mesh(beamBetween(a, b, th), branchM);
      m.castShadow = true;
      T.add(m);
    }
    // canopy: flattened dark-green spheres (emissive floor so they never go pure black under backlight)
    const leafM = new THREE.MeshLambertMaterial({ color: "#1c3320", emissive: new THREE.Color("#0e2412") });
    const canopy: [number, number, number, number][] = [
      [0, 9.8, 0, 3.6], [-3.2, 9.0, -0.8, 2.8], [3.2, 9.0, 0.8, 2.8],
      [-1.6, 10.8, -1.2, 2.6], [1.6, 10.4, 1.0, 2.6], [0, 8.8, -2.4, 2.4], [0, 9.2, 2.2, 2.4],
    ];
    for (const [x, y, z, r] of canopy) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), leafM);
      s.position.set(x, y, z); s.scale.y = 0.62; s.castShadow = true;
      T.add(s);
    }
    // hanging aerial roots: thin pale cylinders from the canopy underside
    const rootM = lam("aerialRoot", () => ({ color: "#6a5a44" }));
    const aerial: [number, number, number][] = [
      [-2.6, 3.4, -0.6], [-1.4, 4.2, 1.4], [2.4, 3.8, -1.2], [1.2, 4.6, -2.0],
      [3.4, 3.2, 1.6], [-3.6, 3.0, 1.0], [0.4, 4.0, 2.6], [-0.6, 3.6, -2.8], [2.0, 3.0, 2.8],
    ];
    for (const [x, len, z] of aerial) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, len, 6), rootM);
      c.position.set(x, 7.6 - len / 2, z);
      T.add(c);
    }
    // faint ghost glow around the canopy (the tree is haunted)
    const treeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.25, 0.4, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 }));
    treeGlow.position.set(0, 7, 0); treeGlow.scale.setScalar(22); treeGlow.layers.set(NOINK);
    T.add(treeGlow);
    R.add(T);

    // ---- houses: box + pyramid roof + warm windows ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, lit: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall, () => ({ color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof", () => ({ color: "#2e2018" })));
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

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -8);
    R.add(this.fireflies.pts);

    // ---- flashlight (held by Pak Darman) + dropped flashlight (F6) ----
    // lightCone's axis is -y (apex at origin, base below); bake rotateX(-90 deg) so the beam
    // axis is +z, then aim with lookAt() — unambiguous, no euler sign guessing.
    this.flashBeam = lightCone(0.6, 5, "#ffe9a8", 0.25);
    this.flashBeam.geometry.rotateX(-Math.PI / 2);
    // NOINK: the beam cone must never be inked — its silhouette/crease edges render as thin
    // black "strings" when the cone points near the camera (Ep 1 F5 defect).
    this.flashBeam.layers.set(NOINK);
    this.flashBeam.visible = false;
    R.add(this.flashBeam);
    this.flashGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.4, 1.1, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flashGlow.scale.setScalar(1.6); this.flashGlow.layers.set(NOINK); this.flashGlow.visible = false;
    R.add(this.flashGlow);
    this.flashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.35, 8), new THREE.MeshLambertMaterial({ color: "#222226" }));
    this.flashBody.visible = false;
    R.add(this.flashBody);
    this.groundFlashBeam = lightCone(0.5, 4, "#ffe9a8", 0.25);
    this.groundFlashBeam.geometry.rotateX(-Math.PI / 2);
    this.groundFlashBeam.layers.set(NOINK);
    this.groundFlashBeam.visible = false;
    R.add(this.groundFlashBeam);
    this.groundFlashGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.4, 1.1, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.groundFlashGlow.scale.setScalar(1.4); this.groundFlashGlow.layers.set(NOINK); this.groundFlashGlow.visible = false;
    R.add(this.groundFlashGlow);
    this.groundFlashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.35, 8), new THREE.MeshLambertMaterial({ color: "#222226" }));
    this.groundFlashBody.visible = false;
    R.add(this.groundFlashBody);

    // ---- Budi's sandals, left under the tree (F7 closing wide only) ----
    // two flat sandals with a strap, lying right next to the dropped flashlight;
    // big + light tan so they still read in the closing wide (narrasi: "di sebelah sandal Budi")
    const sandalM = new THREE.MeshLambertMaterial({ color: "#8a6a44" });
    const strapM = new THREE.MeshLambertMaterial({ color: "#3a2a16" });
    const makeSandal = (x: number, z: number, ry: number) => {
      const g = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.78), sandalM);
      sole.position.y = 0.03;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.12), strapM);
      strap.position.set(0, 0.075, 0.1);
      g.add(sole, strap);
      g.position.set(x, 0.02, z); g.rotation.y = ry;
      return g;
    };
    this.sandals.add(makeSandal(1.5, -6.0, 0.25), makeSandal(1.95, -6.55, -0.35));
    this.sandals.visible = false;
    R.add(this.sandals);
  }

  /** Budi expressions per flight + frame (reactions land on the word) */
  private exprBudi(id: number, f: number): Expr {
    switch (id) {
      case 4: return f < 600 ? "neutral" : "nervous";
      case 6: return "shock";
      default: return "neutral";
    }
  }
  /** Budi position: walks in F2 (path toward the tree), stands at the tree base in F4, runs in F6 (toward camera) */
  private budiZ(id: number, f: number): number {
    if (id === 2) return 6 - 7 * clamp01((f - 231) / 112);
    if (id === 4) return -1;
    if (id === 6) return -2 + 8 * clamp01((f - 911) / 174);
    return -1;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, L = LIGHTS.night, K = LOOK.night;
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
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(14)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof KUNTILANAK, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand"; phase?: number; scale?: number; hairVeil?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed);
      const light = -2.1;
      const key = `F|${outfit === KUNTILANAK ? "kun" : "dar"}|${fkey({ expr, blink, light, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light, seed });
        if (opts.hairVeil) {
          // long black hair locks framing the face, tapered (wider at the crown, narrower
          // at the chin) so they read as hair, not black bars (design space 600x1000:
          // face centre ~ (300, 339), head half-width ~118)
          p.poly([[170, 230], [228, 228], [232, 330], [224, 430], [200, 430], [188, 330]], "#0d0d12", 4);
          p.poly([[372, 228], [430, 230], [412, 330], [400, 430], [376, 430], [368, 330]], "#0d0d12", 4);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- kuntilanak: F5 sitting on the highest branch, F6 behind Budi, F7 high in the tree ----
    // F5 position (0.6, 7.2, -5.5): whole body checked outside every canopy sphere
    // (head reaches y ~9.0; at (0.6, 7.6, -6.8) the head was still inside the main sphere, r 3.6).
    const showKun = id === 5 || id === 6 || id === 7;
    this.kuntilanak.mesh.visible = showKun;
    if (showKun) {
      if (id === 5) place(this.kuntilanak, 0.6, 7.2 + 0.1 * Math.sin(t * 1.1), -5.5, KUNTILANAK, "neutral", 31, { hairVeil: true });
      else if (id === 6) place(this.kuntilanak, 1.8, 0.5 + 0.1 * Math.sin(t * 1.3), this.budiZ(6, f) - 2.5, KUNTILANAK, "neutral", 31, { hairVeil: true });
      else place(this.kuntilanak, -3.0, 6.8 + 0.1 * Math.sin(t * 0.9), -7.0, KUNTILANAK, "neutral", 31, { hairVeil: true });
    }
    // ---- Budi: F2 walks to the tree, F4 stands at the tree base, F6 runs ----
    const showBudi = id === 2 || id === 4 || id === 6;
    this.budi.mesh.visible = showBudi;
    let bz = -1;
    let budiMode: "march" | "stroll" | "stand" = "stand";
    let budiPhase = 112 * 0.028;
    if (showBudi) {
      bz = this.budiZ(id, f);
      const walking = id === 2;
      budiMode = id === 6 ? "march" : walking ? "stroll" : "stand";
      budiPhase = id === 6 ? (f - 911) * 0.05 : walking ? (f - 231) * 0.028 : 112 * 0.028;
      place(this.budi, PATH_X, 0, bz, BUDI, this.exprBudi(id, f), 51, { mode: budiMode, phase: budiPhase, scale: 0.95 });
    }
    // ---- flashlight in Budi's right hand: F4 beam spins up to the top branch on its own, F6 dead ----
    // Anchored to the DRAWN right hand via rightHandDesign (mirrors bodyFront's arm math
    // incl. walk bob + sway, scale 0.95 like the card) so the flashlight swings with the arm
    // instead of floating at a fixed offset — the Ep 1 defect, must not repeat in Ep 2.
    const showHeldBody = id === 4 || id === 6;
    const showHeldBeam = id === 4;
    this.flashBeam.visible = showHeldBeam; this.flashGlow.visible = showHeldBeam; this.flashBody.visible = showHeldBody;
    if (showHeldBody) {
      const [hx, hy] = rightHandDesign(BUDI, { mode: budiMode, phase: budiPhase, seed: 51 });
      const yaw = Math.atan2(cam.position.x - PATH_X, cam.position.z - bz);
      const lx = (hx - 300) * SU * 0.95, ly = (975 - hy) * SU * 0.95;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const px = PATH_X + lx * Math.cos(yaw) + fx * 0.05;
      const py = ly;
      const pz = bz - lx * Math.sin(yaw) + fz * 0.05;
      this.flashBody.position.set(px, py, pz);
      this.flashGlow.position.set(px, py, pz);
      this.flashBeam.position.set(px, py, pz);
      if (id === 4) {
        // beam spins on its own: from the tree base up to the highest branch (f ~540-650)
        const spin = smooth((f - 540) / 110);
        const tx = 0 + 0.6 * spin, ty = 0.5 + 8.5 * spin, tz = -9 - 1.5 * spin;
        this.flashBeam.lookAt(tx, ty, tz);
        this.flashBody.quaternion.setFromUnitVectors(UP, this.v.set(tx - px, ty - py, tz - pz).normalize());
      } else {
        // F6: dead flashlight carried while running — point it forward-down along the run,
        // never leave the F4 (branch) orientation stuck on the body
        this.flashBody.quaternion.setFromUnitVectors(UP, this.v.set(0.2, -0.35, 1).normalize());
      }
    }
    // ---- dropped flashlight under the tree: F1 glow in the wide, F3 CU, F7 glow again ----
    const showGround = id === 1 || id === 3 || id === 7;
    this.groundFlashBeam.visible = showGround; this.groundFlashGlow.visible = showGround; this.groundFlashBody.visible = showGround;
    if (showGround) {
      this.groundFlashBody.position.set(0.8, 0.12, -6.5);
      this.groundFlashBody.rotation.set(0, 0, Math.PI / 2 - 0.1);
      this.groundFlashGlow.position.set(0.8, 0.14, -6.5);
      this.groundFlashBeam.position.set(0.8, 0.15, -6.5);
      this.groundFlashBeam.lookAt(0, 0.4, -9.5);
    }
    // ---- Budi's sandals left under the tree (F7 closing wide only) ----
    this.sandals.visible = id === 7;
    this.pool.flush();
    if (showKun) this.kuntilanak.bind();
    if (showBudi) this.budi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.5, 2, 0);
      case 3: return this.focus.set(0.5, 0.3, -7);
      case 4: return this.focus.set(0.5, 2, -6);
      case 5: return this.focus.set(0.6, 8.0, -5.5);
      case 6: return this.focus.set(0.5, 2, 0);
      case 7: return this.focus.set(0, 5, -10);
      default: return this.focus.set(0, 4, -10);
    }
  }
}
