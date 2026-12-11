// Teras rumah bidan desa, malam lampu pintu hangat + pagi golden (set sama).
// NO mist (C1), NO beam. Bundel kain digendong wewe = pengecualian PROP-ANCHOR
// (preseden Ep 26): bundel + tangan SATU fase rock. Tas bidan statis di tangga,
// kain pagi terlipat statis di meja teras — tidak pernah dipegang.
// Wewe: rambut panjang sampai tanah, 2 mata besar gelap (C15), tepat 2 lengan
// tebal (C14, hideArms), kedip C16. F3 membelakangi: rambut belakang tanpa wajah,
// bundel mengintip di sisi badan, lengan melingkari ke bundel (kontak terjaga).
import * as THREE from "three";
import { Pen, bodyFront, BIDAN, WEWE, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, blinkForFlight, BlinkProfile } from "./story";

const q = (v: number, n = 120) => Math.round(v * n) / n;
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

const TERAS_Y = 0; // lantai teras = y0 (telapak di lantai, C10)
const WEWE_SPOT = { x: 2.35, z: -6.5 };
const DOOR = { x: -1.4, z: -7.95 };
const TABLE = { x: -2.7, z: -4.6 };
const BENCH = { x: -1.9, z: -4.35, seatY: 0.3 }; // kursi teras
const CHAIR = BENCH;
// kursi duduk: kartu di lantai teras di DEPAN tepi kursi (C10), kaki terlihat
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.35; // -4.0, kartu di DEPAN tepi kursi
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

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
const plasterTex = () => ctex("plaster38", 256, 256, (g, r) => {
  g.fillStyle = "#f2ede6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,80,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
const tileTex = () => ctex("tile38", 512, 512, (g, r) => {
  g.fillStyle = "#7a6a58"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(40,32,24,0.20)" : "rgba(200,180,150,0.16)";
    g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 50, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(30,24,18,0.6)"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
});
const signTex = () => ctex("signBidan", 512, 160, (g) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#2f5f6a"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = "#2f5f6a"; g.font = "bold 72px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("BU BIDAN", 256, 84);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private wewe = new Actor(this.root);
  private bidan = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.Mesh;
  private foldedCloth = new THREE.Group();
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, K = LOOK.night;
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
    // lampu di atas pintu: satu-satunya titik hangat malam
    this.lampLight = new THREE.PointLight("#ff9e3e", 9, 15, 1.6);
    this.lampLight.position.set(DOOR.x, 2.75, -7.3);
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
    // tanah halaman + jalan batu
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam("ground38", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -10); ground.receiveShadow = true;
    R.add(ground);
    const stoneM = new THREE.MeshLambertMaterial({ color: "#8a7f6e" });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.05, 10), stoneM);
      s.position.set(-0.7 + (i % 2) * 0.25 - 0.12, 0.025, -2.3 + i * 0.8); s.castShadow = false; s.receiveShadow = true;
      R.add(s);
    }
    // lantai teras ubin + anak tangga
    const tt = tileTex(); rep(tt, 7, 4);
    const teras = new THREE.Mesh(boxGeo(V(-4.2, -0.18, -8.0), V(4.2, TERAS_Y, -3.9)), lam("teras38", () => ({ map: tt, color: "#ffffff" })));
    teras.castShadow = false; teras.receiveShadow = true;
    R.add(teras);
    const stepM = lam("step38", () => ({ map: tileTex(), color: "#cbb99e" }));
    const step1 = new THREE.Mesh(boxGeo(V(-1.7, 0, -3.9), V(0.3, 0.12, -3.45)), stepM);
    step1.castShadow = false; step1.receiveShadow = true; R.add(step1);
    const step2 = new THREE.Mesh(boxGeo(V(-1.7, 0, -3.45), V(0.3, 0.06, -3.05)), stepM);
    step2.castShadow = false; step2.receiveShadow = true; R.add(step2);
    // dinding rumah plaster krem + lis teal bawah (satu vanishing point teras)
    const wall = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.6), V(4.6, 3.7, -8.0)), lam("wall38", () => ({ map: plasterTex(), color: "#d8c8a8" })));
    wall.castShadow = false; wall.receiveShadow = true; R.add(wall);
    const trim = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.02), V(4.6, 0.55, -7.96)), new THREE.MeshLambertMaterial({ color: "#2f5f6a" }));
    trim.castShadow = false; R.add(trim);
    // atap rumah + atap teras (castShadow false: bayangan slab = pita, C13)
    const roofM = lam("roof38", () => ({ map: roofHD("#4a2e22"), color: "#ffffff" }));
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.12, 3.2), roofM);
    roof.position.set(0, 4.15, -8.5); roof.rotation.x = 0.42; roof.castShadow = false; R.add(roof);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.09, 4.6), roofM);
    slab.position.set(0, 3.35, -6.0); slab.rotation.x = 0.16; slab.castShadow = false; R.add(slab);
    // tiang teras (castShadow false, preseden C13)
    const pillarM = lam("pillar38", () => ({ map: planksHD(), color: "#7a5a3a" }));
    for (const px of [-3.3, 3.3]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.16), pillarM);
      p.position.set(px, TERAS_Y + 1.55, -4.3); p.castShadow = false; R.add(p);
    }
    // pintu kayu + kusen + gagang
    const doorM = lam("door38", () => ({ map: planksHD(), color: "#6a4630" }));
    const door = new THREE.Mesh(boxGeo(V(DOOR.x - 0.5, TERAS_Y, -8.0), V(DOOR.x + 0.5, TERAS_Y + 2.15, -7.9)), doorM);
    door.castShadow = false; R.add(door);
    const frameM = new THREE.MeshLambertMaterial({ color: "#4a3423" });
    for (const fx of [DOOR.x - 0.58, DOOR.x + 0.58]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.1), frameM);
      fr.position.set(fx, TERAS_Y + 1.15, -7.92); fr.castShadow = false; R.add(fr);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    knob.position.set(DOOR.x + 0.36, TERAS_Y + 1.05, -7.84); R.add(knob);
    // lampu di atas pintu: kap + bohlam + glow (tanpa cone/beam)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    cap.position.set(DOOR.x, 2.88, -7.72); cap.castShadow = false; R.add(cap);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb.position.set(DOOR.x, 2.76, -7.72); R.add(this.lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(DOOR.x, 2.76, -7.65); this.lampGlow.scale.setScalar(2.6); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // jendela hangat kanan + kusen + tirai
    const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.0, 0.42) }));
    winGlow.position.set(1.7, 1.85, -7.97); R.add(winGlow);
    for (const [wx, wy, ww, wh] of [[1.7, 2.52, 1.35, 0.1], [1.7, 1.18, 1.35, 0.1], [1.05, 1.85, 0.1, 1.4], [2.35, 1.85, 0.1, 1.4], [1.7, 1.85, 0.06, 1.25]] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.08), frameM);
      fr.position.set(wx, wy, -7.94); fr.castShadow = false; R.add(fr);
    }
    // papan BU BIDAN statis samping pintu
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.33), new THREE.MeshBasicMaterial({ map: signTex() }));
    sign.position.set(-2.75, 2.15, -7.96); R.add(sign);
    // meja teras + kursi kayu
    const woodM = lam("table38", () => ({ map: planksHD(), color: "#a87c52" }));
    const woodD = lam("tableLeg38", () => ({ map: planksHD(), color: "#7a5636" }));
    const top = new THREE.Mesh(boxGeo(V(TABLE.x - 0.55, TERAS_Y + 0.62, TABLE.z - 0.35), V(TABLE.x + 0.55, TERAS_Y + 0.7, TABLE.z + 0.35)), woodM);
    top.castShadow = true; top.receiveShadow = true; R.add(top);
    for (const [lx, lz] of [[TABLE.x - 0.45, TABLE.z - 0.25], [TABLE.x + 0.45, TABLE.z - 0.25], [TABLE.x - 0.45, TABLE.z + 0.25], [TABLE.x + 0.45, TABLE.z + 0.25]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, TERAS_Y, lz - 0.04), V(lx + 0.04, TERAS_Y + 0.62, lz + 0.04)), woodD);
      leg.castShadow = true; R.add(leg);
    }
    const seat = new THREE.Mesh(boxGeo(V(CHAIR.x - 0.3, TERAS_Y + 0.3, CHAIR.z - 0.28), V(CHAIR.x + 0.3, TERAS_Y + 0.38, CHAIR.z + 0.28)), woodM);
    seat.castShadow = true; seat.receiveShadow = true; R.add(seat);
    for (const [lx, lz] of [[CHAIR.x - 0.24, CHAIR.z - 0.2], [CHAIR.x + 0.24, CHAIR.z - 0.2], [CHAIR.x - 0.24, CHAIR.z + 0.2], [CHAIR.x + 0.24, CHAIR.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.035, TERAS_Y, lz - 0.035), V(lx + 0.035, TERAS_Y + 0.3, lz + 0.035)), woodD);
      leg.castShadow = true; R.add(leg);
    }
    for (const lx of [CHAIR.x - 0.26, CHAIR.x + 0.26]) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), woodD);
      bp.position.set(lx, TERAS_Y + 0.65, CHAIR.z - 0.26); bp.castShadow = false; R.add(bp);
    }
    const back = new THREE.Mesh(boxGeo(V(CHAIR.x - 0.3, TERAS_Y + 0.78, CHAIR.z - 0.3), V(CHAIR.x + 0.3, TERAS_Y + 0.95, CHAIR.z - 0.22)), woodM);
    back.castShadow = false; R.add(back);
    // tas bidan STATIS di anak tangga (tidak dipegang): badan coklat + flap + gagang + palang putih
    const bag = new THREE.Group();
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.24), new THREE.MeshBasicMaterial({ color: "#7a4a2e" }));
    bagBody.position.y = 0.18; bag.add(bagBody);
    const bagFlap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.26), new THREE.MeshBasicMaterial({ color: "#5d3822" }));
    bagFlap.position.y = 0.38; bag.add(bagFlap);
    const bagHandle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: "#4a2e1a" }));
    bagHandle.position.y = 0.43; bag.add(bagHandle);
    const crossM = new THREE.MeshBasicMaterial({ color: "#f4efe2" });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.01), crossM); c1.position.set(0, 0.18, 0.13); bag.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.01), crossM); c2.position.set(0, 0.18, 0.13); bag.add(c2);
    bag.position.set(-0.15, 0.12, -3.62); bag.rotation.y = 0.25;
    R.add(bag);
    // kain terlipat rapi STATIS di meja (hanya F12): tumpukan krem + garis lipatan
    const clothM = new THREE.MeshBasicMaterial({ color: "#e8dcc2" });
    const clothM2 = new THREE.MeshBasicMaterial({ color: "#d8c8a4" });
    const cl1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.44), clothM2); cl1.position.y = 0.045; this.foldedCloth.add(cl1);
    const cl2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.4), clothM); cl2.position.y = 0.135; this.foldedCloth.add(cl2);
    const cl3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.36), clothM2); cl3.position.y = 0.22; this.foldedCloth.add(cl3);
    const foldM = new THREE.MeshBasicMaterial({ color: "#b8a67e" });
    for (const fy of [0.09, 0.18]) {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.015, 0.01), foldM);
      fl.position.set(0, fy, 0.21); this.foldedCloth.add(fl);
    }
    this.foldedCloth.position.set(TABLE.x - 0.05, TERAS_Y + 0.7, TABLE.z);
    this.foldedCloth.visible = false;
    R.add(this.foldedCloth);
    // pot tanaman teras
    const potM = new THREE.MeshLambertMaterial({ color: "#a85a3a" });
    const leafM = new THREE.MeshBasicMaterial({ color: "#2e5a26" });
    const leafM2 = new THREE.MeshBasicMaterial({ color: "#3a6a2e" });
    for (const [px, pz] of [[-3.7, -4.6], [3.7, -4.6], [3.55, -7.3]] as const) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 10), potM);
      pot.position.set(px, TERAS_Y + 0.17, pz); pot.castShadow = false; R.add(pot);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), leafM);
      leaf.position.set(px, TERAS_Y + 0.58, pz); leaf.scale.y = 0.8; leaf.castShadow = false; R.add(leaf);
      const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), leafM2);
      leaf2.position.set(px + 0.18, TERAS_Y + 0.78, pz); leaf2.castShadow = false; R.add(leaf2);
    }
  }

  private exprBidan(id: number, f: number): Expr {
    switch (id) {
      case 2: return f < 330 ? "neutral" : "nervous";
      case 4: return "nervous";
      case 6: return "shock";
      case 9: return "shock";
      case 10: return "neutral";
      case 11: return "nervous";
      case 12: return "nervous";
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
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);
    const night = light === "night";
    this.lampGlow.material.opacity = night ? 0.9 : 0; this.lampBulb.visible = night;
    this.lampLight.intensity = night ? 9 : 0;
    this.foldedCloth.visible = id === 12;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof BIDAN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; backHair?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; rock?: number; rockX?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const rock = opts.rock ?? 0;
      const rockX = opts.rockX ?? 0;
      const key = `F|${outfit === WEWE ? "wew" : "bid"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, back: !!opts.backHair, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, rock: q(rock, 24), rockX: q(rockX, 24) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // rambut panjang sampai tanah menutup seluruh kartu
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [448, 750], [430, 800], [440, 850], [420, 900], [430, 940], [410, 965], [300, 975], [190, 965], [170, 940], [180, 900], [160, 850], [170, 800], [152, 750], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          p.ell(300, 480, 155, 200, "#0d0d12", 0);
          if (!opts.backHair) {
            // wajah pucat keriput + DUA MATA BESAR GELAP basah (catchlight) + kedip C16
            p.ell(300, 452, 62, 72, "#e8d5c0", 2.5);
            p.line([[238, 380], [232, 520]], "#0d0d12", 10, false);
            p.line([[362, 380], [368, 520]], "#0d0d12", 10, false);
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
            // keriput: garis dahi + bawah mata + pipi
            p.stroke([[262, 408], [300, 402], [338, 408]], 2.5, "#b89a7e");
            p.stroke([[240, 488], [258, 494], [276, 488]], 2.5, "#b89a7e");
            p.stroke([[324, 488], [342, 494], [360, 488]], 2.5, "#b89a7e");
            p.stroke([[288, 512], [300, 518], [312, 512]], 3, "#5a1e28");
          } else {
            // membelakangi: helai rambut punggung, TANPA wajah
            p.line([[262, 340], [252, 700]], "#1c1c26", 8, false);
            p.line([[300, 330], [300, 760]], "#1c1c26", 8, false);
            p.line([[338, 340], [348, 700]], "#1c1c26", 8, false);
          }
          // BUNDEL KAIN digendong — PROP-ANCHOR: bundel + tangan SATU fase rock.
          // Depan: bundel di pangkuan. Belakang: bundel lebih lebar mengintip
          // kedua sisi badan (digendong di depan, terlihat dari belakang).
          const bw = opts.backHair ? 92 : 58;
          p.ell(300 + rockX, 668 + rock, bw, 44, "#8a7a5a", 3);
          p.line([[300 - bw + 6 + rockX, 648 + rock], [300 + bw - 6 + rockX, 648 + rock]], "#6a5a42", 3, false);
          p.line([[300 - bw + 12 + rockX, 686 + rock], [300 + bw - 12 + rockX, 686 + rock]], "#6a5a42", 3, false);
          if (!opts.backHair) p.dot(300 + rockX, 628 + rock, 6, "#6a5a42");
          // tepat 2 lengan tebal, tangan menempel bundel di semua fase rock
          const hx = opts.backHair ? 96 : 38;
          p.line([[215, 600], [235 + rockX * 0.5, 635 + rock * 0.5], [300 - hx + rockX, 778 - 72 + rock]], "#e8c9a8", 24);
          p.line([[385, 600], [365 + rockX * 0.5, 635 + rock * 0.5], [300 + hx + rockX, 778 - 72 + rock]], "#e8c9a8", 24);
          p.dot(300 - hx + rockX, 706 + rock, 12, "#e8c9a8");
          p.dot(300 + hx + rockX, 706 + rock, 12, "#e8c9a8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Bu Bidan: F2/F4/F6 di tangga teras, F9 mundur ke pintu, F10/F11 duduk kursi
    // pagi (kaki duduk terlihat C10), F12 berdiri samping meja menatap kain.
    const showBidan = [2, 4, 6, 9, 10, 11, 12].includes(id);
    this.bidan.mesh.visible = showBidan;
    if (showBidan) {
      if (id === 9) {
        place(this.bidan, -0.9, TERAS_Y, -5.2, BIDAN, this.exprBidan(id, f), 71, { mode: "stand", tilt: 2 });
      } else if (id === 10 || id === 11) {
        place(this.bidan, CHAIR.x, SIT_Y, SIT_Z, BIDAN, this.exprBidan(id, f), 71, { mode: "sit", tilt: id === 11 ? 6 : 0 });
      } else if (id === 12) {
        place(this.bidan, -1.85, TERAS_Y, -4.05, BIDAN, this.exprBidan(id, f), 71, { mode: "stand", tilt: 8 });
      } else if (id === 4) {
        place(this.bidan, -0.2, TERAS_Y, -3.95, BIDAN, this.exprBidan(id, f), 71, { mode: "stand", tilt: 2 });
      } else {
        place(this.bidan, -0.7, TERAS_Y, -3.95, BIDAN, this.exprBidan(id, f), 71, { mode: "stand" });
      }
    }
    // Wewe: F1 hook, F3 membelakangi, F4 bg kecil, F5/F7/F8 menghadap,
    // F9 hilang saat Bu Bidan berkedip (f>=1965).
    const showWewe = [1, 3, 4, 5, 7, 8].includes(id) || (id === 9 && f < 1965);
    this.wewe.mesh.visible = showWewe;
    if (showWewe) {
      const sway = 0.02 * Math.sin(t * 0.9);
      const rockAmp = id === 7 ? 0.25 : id === 5 ? 0.5 : 1;
      const rockPh = Math.sin(t * 1.1);
      place(this.wewe, WEWE_SPOT.x, TERAS_Y + sway, WEWE_SPOT.z, WEWE, "neutral", 61,
        { mode: "sit", shroudVeil: true, backHair: id === 3, hideLegs: true, hideArms: true, rock: rockAmp * 10 * rockPh, rockX: rockAmp * 6 * rockPh });
    }
    this.pool.flush();
    if (showWewe) this.wewe.bind();
    if (showBidan) this.bidan.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: case 4: case 6: return this.focus.set(-0.7, 1.05, -3.95);
      case 9: return this.focus.set(0.6, 1.0, -6.0);
      case 10: case 11: return this.focus.set(CHAIR.x, 0.95, SIT_Z);
      case 12: return this.focus.set(TABLE.x, 0.85, TABLE.z);
      default: return this.focus.set(WEWE_SPOT.x, 1.0, WEWE_SPOT.z);
    }
  }
}
