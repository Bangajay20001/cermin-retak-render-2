// The Dutchman world: moonlit sea, the ghost ship (lofted curved hull, NOT boxes), the captain
// and his ghost crew as flat ink cards with BIG ricksclips eyes, the letter, and the mirage
// diagram board. One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
import * as THREE from "three";
import { Pen, bodyFront, CAPTAIN, GHOST, GHOST2, Expr } from "./toon";
import { lam, V } from "./build";
import { ctex, planksHD, beamHD, waterNear, waterFar, cloudHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./dcast";
import { flat, rbox, dust } from "./pbrkit";
import { FPS } from "./story";

type V3 = [number, number, number];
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

// ---- ship layout (ship group at (0, 0, -6), length along X, bow +x) ----
const SHIP_Z = -6;
const deckY = (x: number) => 1.0 + 0.55 * (x / 7) ** 2;
const halfW = (x: number) => 1.7 * Math.pow(Math.max(0.02, 1 - (x / 7.4) ** 2), 0.6);
const hullDepth = (x: number) => 2.3 * (0.6 + 0.4 * (1 - (x / 7) ** 2));

/** lofted hull: 25 stations, U-shaped half-ellipse sections — genuinely curved, no boxes */
const buildHull = () => {
  const NX = 25, NP = 13;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < NX; i++) {
    const x = -7 + (14 * i) / (NX - 1), dy = deckY(x), d = hullDepth(x), w = halfW(x);
    for (let j = 0; j < NP; j++) {
      const ph = (Math.PI * j) / (NP - 1);
      pos.push(x, dy - d * Math.sin(ph), w * Math.cos(ph));
      uv.push(((x + 7) / 14) * 6, j / (NP - 1));
    }
  }
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NP - 1; j++) {
    const a = i * NP + j, b = (i + 1) * NP + j;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** deck ribbon following the sheer */
const buildDeck = () => {
  const NX = 25, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < NX; i++) {
    const x = -7 + (14 * i) / (NX - 1), y = deckY(x) + 0.03, w = halfW(x) * 0.94;
    pos.push(x, y, -w, x, y, w);
    uv.push(((x + 7) / 14) * 6, 0, ((x + 7) / 14) * 6, 1);
  }
  for (let i = 0; i < NX - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** bulwark: vertical strip along one deck edge */
const buildBulwark = (side: number) => {
  const NX = 25, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < NX; i++) {
    const x = -7 + (14 * i) / (NX - 1), y = deckY(x), w = halfW(x) * 0.98 * side;
    pos.push(x, y, w, x, y + 0.55, w);
    uv.push(((x + 7) / 14) * 6, 0, ((x + 7) / 14) * 6, 1);
  }
  for (let i = 0; i < NX - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
/** a billowed sail: curved plane, pale ghost canvas */
const buildSail = (w: number, h: number) => {
  const g = new THREE.PlaneGeometry(w, h, 8, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, 0.55 * Math.sin(Math.PI * (x / w + 0.5)) * Math.sin(Math.PI * (y / h + 0.5)));
  }
  g.computeVertexNormals();
  return g;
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
const mistTex = () => ctex("mist", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.6, "rgba(255,255,255,0.28)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

/** the mirage diagram: sun + bent light (CAHAYA), inverted ship above the sea (FATAMORGANA),
 *  wavy reflection below (PANTULAN). Big bold labels, all horizontal, nothing mirrored. */
const diagramTex = () => ctex("mirageDiagram", 1600, 1000, (g) => {
  const bg = g.createLinearGradient(0, 0, 0, 1000);
  bg.addColorStop(0, "#0d2440"); bg.addColorStop(0.55, "#0a1a30"); bg.addColorStop(0.62, "#12324e"); bg.addColorStop(1, "#081426");
  g.fillStyle = bg; g.fillRect(0, 0, 1600, 1000);
  // stars
  g.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 40; i++) { const x = (i * 397) % 1600, y = (i * 173) % 420; g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill(); }
  // sun + rays (CAHAYA)
  g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(300, 180, 100, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(255,233,168,0.85)"; g.lineWidth = 10; g.lineCap = "round";
  for (let a = 0; a < 8; a++) { const an = (a / 8) * Math.PI * 2 + 0.2; g.beginPath(); g.moveTo(300 + Math.cos(an) * 125, 180 + Math.sin(an) * 125); g.lineTo(300 + Math.cos(an) * 168, 180 + Math.sin(an) * 168); g.stroke(); }
  // bent light rays from the sun down to the sea surface
  g.strokeStyle = "rgba(207,228,255,0.9)"; g.lineWidth = 8;
  for (const [x0, x1] of [[560, 980], [700, 1080]] as const) {
    g.beginPath(); g.moveTo(x0, 300); g.lineTo(x1, 560); g.lineTo(x1 + 40, 700); g.stroke();
  }
  // sea line
  g.strokeStyle = "#7fb2d9"; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 560); g.lineTo(1520, 560); g.stroke();
  // the mirage: an inverted ghost ship ABOVE the sea line (pale, semi-transparent).
  // Drawn upright in local coords, then flipped: hull crescent + two masts + sails.
  g.save(); g.globalAlpha = 0.85; g.translate(1150, 520); g.scale(1, -1);
  g.strokeStyle = "#b9d4ea"; g.fillStyle = "#b9d4ea"; g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(-180, -10); g.quadraticCurveTo(-120, 25, 0, 25); g.quadraticCurveTo(120, 25, 180, -10); g.lineTo(150, -28); g.lineTo(-150, -28); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-60, -28); g.lineTo(-60, -140); g.moveTo(50, -28); g.lineTo(50, -150); g.stroke();
  g.beginPath(); g.moveTo(-130, -120); g.lineTo(10, -120); g.lineTo(-60, -40); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-10, -140); g.lineTo(110, -140); g.lineTo(50, -50); g.closePath(); g.fill();
  g.restore();
  // the reflection on the water (PANTULAN): wavy lines below the sea line
  g.strokeStyle = "rgba(185,212,234,0.75)"; g.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const y = 595 + i * 23, w = 420 - i * 60;
    g.beginPath(); g.moveTo(1150 - w / 2, y);
    g.quadraticCurveTo(1150 - w / 4, y + 14, 1150, y); g.quadraticCurveTo(1150 + w / 4, y - 14, 1150 + w / 2, y); g.stroke();
  }
  // labels: big bold white with dark outline; FATAMORGANA in ricksclips yellow
  const label = (txt: string, x: number, y: number, size: number, col: string) => {
    g.font = `900 ${size}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 14; g.strokeStyle = "#101826"; g.strokeText(txt, x, y);
    g.fillStyle = col; g.fillText(txt, x, y);
  };
  label("CAHAYA", 300, 360, 96, "#ffffff");
  label("FATAMORGANA", 1150, 170, 104, "#ffe330");
  label("PANTULAN", 1150, 730, 96, "#ffffff");
});
/** a sealed letter: white envelope, red wax seal, address lines */
const letterDraw = (p: Pen) => {
  p.poly([[10, 30], [190, 30], [190, 150], [10, 150]], "#f2ead8", 6);
  p.stroke([[10, 30], [100, 105], [190, 30]], 5);
  p.stroke([[60, 120], [140, 120]], 4);
  p.ell(100, 105, 16, 16, "#a02c2c", 3);
  p.ell(100, 105, 8, 8, "#c04545", 0);
};

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.4);
  wc = mix(wc, wCrest, mk.r * 0.35);
  wc = mix(wc, wGlint, mk.b * (0.15 + 0.25 * wf));
  diffuseColor.rgb = wc;`;

/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private captain = new Actor(this.root);
  private crew: Actor[] = [new Actor(this.root), new Actor(this.root), new Actor(this.root), new Actor(this.root)];
  private letter = new Fx(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private WU: Record<string, THREE.IUniform>;
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private ship = new THREE.Group();
  private flag: THREE.Mesh; private flagBase: Float32Array;
  private clouds: THREE.Mesh[] = [];
  private mists: Fx[] = [];
  private foam: Fx[] = [];
  private dustObj: ReturnType<typeof dust>;
  private board = new THREE.Group();
  private boardLight: THREE.PointLight;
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
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 6); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- sea (bridge river shader, retuned for the night sea) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "sea1";
    const seaGeo = new THREE.PlaneGeometry(1600, 1600, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(seaGeo, waterM);
    sea.position.set(0, 0, SHIP_Z); sea.receiveShadow = true;
    R.add(sea);

    // ---- the ghost ship ----
    const S = this.ship;
    S.position.set(0, 0, SHIP_Z);
    const hullM = lam("hullWood", () => ({ map: planksHD(), color: "#6a5138" }));
    const deckM = lam("deckWood", () => ({ map: planksHD(), color: "#7a5c3e" }));
    const sparM = lam("sparWood", () => ({ map: beamHD(), color: "#4a3826" }));
    const hull = new THREE.Mesh(buildHull(), hullM);
    hull.castShadow = true; hull.receiveShadow = true;
    const deck = new THREE.Mesh(buildDeck(), deckM);
    deck.receiveShadow = true;
    const bwM = lam("bulwarkWood", () => ({ map: beamHD(), color: "#5a4632" }));
    const bw1 = new THREE.Mesh(buildBulwark(1), bwM), bw2 = new THREE.Mesh(buildBulwark(-1), bwM);
    bw1.castShadow = true; bw2.castShadow = true;
    S.add(hull, deck, bw1, bw2);
    // stern transom (narrow: the lofted stern is only ~0.9 m wide at x=-7)
    const transom = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.5), lam("transomWood", () => ({ map: beamHD(), color: "#4a3826", side: THREE.DoubleSide })));
    transom.position.set(-7.02, 0.9, 0); transom.rotation.y = -Math.PI / 2;
    S.add(transom);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.6, 0.7) }));
    lantern.position.set(-7.35, 2.3, 0);
    const lanternHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.2, 0.8, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    lanternHalo.position.copy(lantern.position); lanternHalo.scale.setScalar(3.2); lanternHalo.layers.set(NOINK);
    S.add(lantern, lanternHalo);
    // masts, yards, sails (pale ghost canvas: emissive so the camera side never goes black under the backlight moon)
    const sailM = new THREE.MeshLambertMaterial({ color: "#c3cede", side: THREE.DoubleSide, emissive: new THREE.Color("#5a6a84") });
    const masts: [number, number][] = [[-4.5, 7], [0, 9.5], [4.5, 7]];
    for (const [mx, mh] of masts) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, mh, 8), sparM);
      mast.position.set(mx, deckY(mx) + mh / 2, 0); mast.castShadow = true;
      S.add(mast);
    }
    const yards: [number, number, number][] = [[-4.5, 5.0, 3.8], [0, 6.0, 5.0], [0, 8.2, 3.6], [4.5, 5.0, 3.8]];
    for (const [yx, yy, yl] of yards) {
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, yl, 6), sparM);
      yard.rotation.z = Math.PI / 2; yard.position.set(yx, deckY(yx) + yy, 0);
      S.add(yard);
    }
    // sails hang BELOW their yards: [centre-x, centre-y above deck, width, height]
    const sails: [number, number, number, number][] = [
      [0, 4.5, 4.6, 3.0],    // main course (below the 6.0 yard)
      [0, 7.3, 3.2, 1.8],    // main topsail (below the 8.2 yard)
      [-4.5, 3.8, 3.6, 2.4], // mizzen course (below the 5.0 yard)
      [4.5, 3.8, 3.6, 2.4],  // fore course (below the 5.0 yard)
    ];
    for (const [sx, sy, sw, sh] of sails) {
      const sail = new THREE.Mesh(buildSail(sw, sh), sailM);
      sail.position.set(sx, deckY(sx) + sy, 0); sail.castShadow = true;
      S.add(sail);
    }
    // bowsprit
    const sprit = new THREE.Mesh(beamBetween(V(6.6, deckY(6.6) + 0.4, 0), V(10.6, deckY(6.6) + 2.6, 0), 0.14), sparM);
    S.add(sprit);
    // tattered black flag on the main mast (waved in update)
    const flagGeo = new THREE.PlaneGeometry(1.3, 0.8, 12, 1);
    this.flagBase = (flagGeo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
    this.flag = new THREE.Mesh(flagGeo, new THREE.MeshLambertMaterial({ color: "#14141c", side: THREE.DoubleSide }));
    this.flag.position.set(0.65, deckY(0) + 9.3, 0);
    S.add(this.flag);
    // ghost glow halo around the whole ship + dust (the lightShaft was REMOVED: its 9 sheets drew dark ink
    // outlines across every wide shot — the InkPass outlines any long thin plane in the air)
    const shipGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.35, 0.5, 0.65), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
    shipGlow.position.set(0, 4, 0); shipGlow.scale.setScalar(26); shipGlow.layers.set(NOINK);
    S.add(shipGlow);
    this.dustObj = dust(110, [36, 10, 24], "#8fb2d9", 4);
    this.dustObj.pts.position.set(0, 4, 0);
    S.add(this.dustObj.pts);
    R.add(S);

    // ---- mist + foam ----
    // mist: soft sprites with the radial texture straight on the soft material —
    // do NOT route through the Pool/bind (bind() would overwrite soft.map with a blank canvas)
    const mistT = mistTex();
    for (let i = 0; i < 6; i++) {
      const fx = new Fx(R);
      fx.use(true);
      fx.soft.map = mistT;
      fx.soft.opacity = 0.22;
      this.mists.push(fx);
    }
    for (let i = 0; i < 4; i++) {
      const fx = new Fx(R);
      this.foam.push(fx);
    }

    // ---- mirage diagram board (place: x = 60) ----
    const B = this.board;
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), lam("backdrop", () => ({ color: "#0a1626" })));
    backdrop.position.set(60, 5, -2);
    B.add(backdrop);
    const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ map: diagramTex() }));
    boardMesh.position.set(60, 2.6, 0);
    B.add(boardMesh);
    const frame = rbox(8.3, 5.3, 0.12, flat("#3a2c1e", 0.8), 0.03);
    frame.position.set(60, 2.6, -0.08);
    B.add(frame);
    this.boardLight = new THREE.PointLight("#cfe0ff", 40, 25, 1.5);
    this.boardLight.position.set(60, 3, 6);
    B.add(this.boardLight);
    B.visible = false;
    R.add(B);
  }

  /** captain / crew expressions per flight + frame (reactions land on the word) */
  private exprCaptain(id: number, f: number): Expr {
    switch (id) {
      case 2: return f < 255 ? "neutral" : "stern";
      case 3: return f < 458 ? "nervous" : "stern";
      case 4: return f < 640 ? "shock" : "stern";
      default: return "neutral";
    }
  }
  private exprCrew(id: number, f: number, i: number): Expr {
    switch (id) {
      case 1: return "nervous";
      case 3: return f < 458 ? "nervous" : "shock";
      case 4: return "shock";
      case 5: return i === 3 ? "nervous" : "dazed";
      case 7: return "nervous";
      default: return "neutral";
    }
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
    // ---- sea colours + drift ----
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- ship bob / roll / pitch + flag wave ----
    this.ship.position.y = 0.12 * Math.sin(t * 0.9);
    this.ship.rotation.z = 0.012 * Math.sin(t * 0.7);
    this.ship.rotation.x = 0.008 * Math.sin(t * 0.55);
    const fp = this.flag.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) {
      const bx = this.flagBase[i * 3], u = (bx + 0.65) / 1.3;
      fp.setZ(i, 0.22 * u * Math.sin(t * 5 - u * 5));
    }
    fp.needsUpdate = true;
    this.dustObj.update(t, 1920);
    // ---- mist drift (soft sprites across the sea) ----
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (let i = 0; i < this.mists.length; i++) {
      const fx = this.mists[i];
      const mx = -24 + i * 9 + Math.sin(t * 0.12 + i * 1.7) * 3;
      const mz = SHIP_Z + ((i * 7) % 18) - 9;
      const inView = this.frustum.intersectsSphere(this.sph.set(this.v.set(mx, 1.0, mz), 6));
      fx.mesh.visible = inView;
      if (!inView) continue;
      fx.mesh.position.set(mx, 0.9 + (i % 3) * 0.35, mz);
      fx.mesh.quaternion.copy(cam.quaternion);
      fx.mesh.scale.set(13 + (i % 3) * 4, 5 + (i % 2) * 2, 1);
    }
    // ---- foam rings at the waterline ----
    for (let i = 0; i < this.foam.length; i++) {
      const fx = this.foam[i];
      const u = ((t * 0.28 + i * 0.25) % 1);
      const sx = [-1.9, 1.9, -0.5, 0.5][i], sz = SHIP_Z + [-3.5, -2.5, -8.5, -9.5][i];
      fx.r = this.pool.req(`ring${q(u, 30)}`, 600, 600, 1, (p) => {
        // expanding pale foam ring (drawn straight on the canvas: Pen.ell only strokes in ink)
        const g = p.g, a = q(u, 30), r0 = 250 * (0.3 + 0.7 * a);
        g.strokeStyle = "rgba(207,228,255,0.85)"; g.lineWidth = 12;
        g.beginPath(); g.ellipse(300, 300, r0, r0, 0, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = "rgba(207,228,255,0.4)"; g.lineWidth = 6;
        g.beginPath(); g.ellipse(300, 300, r0 * 0.82, r0 * 0.82, 0, 0, Math.PI * 2); g.stroke();
      });
      fx.use(false);
      fx.mesh.visible = true;
      fx.mesh.position.set(sx + Math.sin(t * 0.8 + i) * 0.2, 0.05, sz);
      fx.mesh.rotation.set(-Math.PI / 2, 0, 0);
      fx.mesh.scale.set(2.2 * (0.5 + u), 2.2 * (0.5 + u), 1);
    }
    // ---- diagram board: only in flight 6 ----
    this.board.visible = id === 6;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof CAPTAIN, expr: Expr, seed: number, scale = 1) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / scale;
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed);
      const light = -2.1;
      const key = `F|${outfit === CAPTAIN ? "cap" : outfit === GHOST ? "g1" : "g2"}|${fkey({ expr, blink, light, seed })}`;
      a.r = this.pool.req(key, w, h, k, (p) => bodyFront(p, outfit, { mode: "stand", expr, blink, bigEyes: true, light, seed }));
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(scale, scale, scale);
      a.mesh.castShadow = false;
    };
    // captain on deck (rides the ship group: add ship bob offset)
    const bobY = this.ship.position.y;
    place(this.captain, 1.5, deckY(1.5) + bobY, SHIP_Z + 0.8, CAPTAIN, this.exprCaptain(id, f), 11);
    const crewPos: [number, number, number][] = [[-3.6, deckY(-3.6), SHIP_Z - 1.2], [3.5, deckY(3.5), SHIP_Z], [-4.5, deckY(-4.5), SHIP_Z - 0.5], [0.8, deckY(0.8), SHIP_Z + 1.8]];
    const crewOut = [GHOST, GHOST2, GHOST, GHOST2];
    crewPos.forEach(([x, y, z], i) => place(this.crew[i], x, y + bobY, z, crewOut[i], this.exprCrew(id, f, i), 21 + i, 0.96));
    // the letter, in the fourth crewman's hand (flight 5, second half only)
    const showLetter = id === 5 && f >= 900;
    this.letter.mesh.visible = showLetter;
    if (showLetter) {
      this.letter.r = this.pool.req("letter", 200, 180, 1, letterDraw);
      this.letter.use(false);
      this.letter.mesh.position.set(0.8 + 0.30, deckY(0.8) + bobY + 1.02 + 0.02 * Math.sin(t * 2), SHIP_Z + 2.1);
      this.letter.mesh.quaternion.copy(cam.quaternion);
      this.letter.mesh.rotateZ(0.15);
      this.letter.mesh.scale.set(0.34, 0.3, 1);
    }
    this.pool.flush();
    this.captain.bind();
    for (const c of this.crew) c.bind();
    if (showLetter) this.letter.bind();
    for (const fx of this.foam) fx.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: case 3: return this.focus.set(1.5, 2.7, SHIP_Z + 0.8);
      case 5: return this.focus.set(f >= 900 ? 0.8 : 0, f >= 900 ? 2.3 : 4, f >= 900 ? SHIP_Z + 1.8 : SHIP_Z);
      case 6: return this.focus.set(60, 2.6, 0);
      default: return this.focus.set(0, 4, SHIP_Z);
    }
  }
}
