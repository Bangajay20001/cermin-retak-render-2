// Teras rumah kosong perumahan ujung kompleks, malam lampu jalan redup +
// pagi golden (set sama). C1 tanpa kabut, tanpa beam/cone: pool cahaya lampu
// jalan = disc radial datar di aspal + glow sprite, bukan cone.
// Pocong duduk bangku teras: hem kafan terlipat di atas bangku, 0 kaki
// (hideLegs), tepat 2 mata besar gelap + tepat 2 lengan terlipat di pangkuan
// (veil, hideArms — C14/C15), statis menunggu, kedip C16, kepala menunduk
// membalas salam F9 (tilt). Sandal jepit = prop STATIS tersusun rapi di depan
// pintu (hanya pagi F13), tidak pernah dipegang. Tanpa prop dipegang sama
// sekali — tanpa pengecualian.
import * as THREE from "three";
import { Pen, bodyFront, DEDI, POCONG, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, blinkForFlight, BlinkProfile, clamp01, smooth } from "./story";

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
const BENCH = { x: 1.85, z: -4.35, seatY: 0.34 }; // bangku kayu panjang teras, seat top 0.38
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.35; // -4.0, kartu pocong di DEPAN tepi bangku (C10)
const DOOR = { x: -1.2, z: -7.95 };
const LAMP = { x: -2.9, z: -2.2 };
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
const plasterTex = () => ctex("plaster40", 256, 256, (g, r) => {
  g.fillStyle = "#eef0f2"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(70,90,110,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
const tileTex = () => ctex("tile40", 512, 512, (g, r) => {
  g.fillStyle = "#6a6e72"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(30,34,38,0.20)" : "rgba(190,196,200,0.16)";
    g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 50, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(24,28,32,0.6)"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
});
const asphaltTex = () => ctex("asphalt40", 512, 512, (g, r) => {
  g.fillStyle = "#33363c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(200,205,215,0.13)" : "rgba(10,12,16,0.22)";
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
});
const poolTex = () => ctex("lampPool40", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,190,110,0.85)");
  gr.addColorStop(0.45, "rgba(255,160,80,0.38)");
  gr.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const plateTex = () => ctex("plate17", 192, 128, (g) => {
  g.fillStyle = "#1e3a4a"; g.fillRect(0, 0, 192, 128);
  g.strokeStyle = "#e8e2d2"; g.lineWidth = 7; g.strokeRect(7, 7, 178, 114);
  g.fillStyle = "#f4efe2"; g.font = "bold 74px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("17", 96, 68);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private pocong = new Actor(this.root);
  private dedi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.Mesh;
  private lampPool: THREE.Mesh; private poolMat: THREE.MeshBasicMaterial;
  private sandals = new THREE.Group();
  private dryPlant: THREE.Group;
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
    // lampu jalan: satu-satunya titik hangat malam (redup, pool di aspal)
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(LAMP.x + 0.55, 3.05, LAMP.z);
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
    // tanah + jalan aspal kompleks (satu vanishing point: jalan menyempit ke ujung)
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam("ground40", () => ({ map: gtex, color: "#33402f" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -10); ground.receiveShadow = true;
    R.add(ground);
    const atex = asphaltTex(); rep(atex, 10, 3);
    const road = new THREE.Mesh(boxGeo(V(-16, -0.03, -3.35), V(16, 0.0, 3.2)), lam("road40", () => ({ map: atex, color: "#ffffff" })));
    road.castShadow = false; road.receiveShadow = true; R.add(road);
    // garis tepi jalan + trotoar sempit depan pagar
    const curb = new THREE.Mesh(boxGeo(V(-16, 0, -3.62), V(16, 0.07, -3.35)), new THREE.MeshLambertMaterial({ color: "#7a7e82" }));
    curb.castShadow = false; curb.receiveShadow = true; R.add(curb);
    const lineM = new THREE.MeshBasicMaterial({ color: "#c8c2a8" });
    for (let i = 0; i < 7; i++) {
      const dash = new THREE.Mesh(boxGeo(V(-9 + i * 3, 0.005, 0.55), V(-7.6 + i * 3, 0.012, 0.68)), lineM);
      dash.castShadow = false; R.add(dash);
    }
    // pool cahaya lampu jalan: disc radial DATAR di aspal (bukan cone/beam)
    this.poolMat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
    this.lampPool = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.6), this.poolMat);
    this.lampPool.rotation.x = -Math.PI / 2;
    this.lampPool.position.set(LAMP.x + 0.7, 0.02, LAMP.z + 0.15);
    this.lampPool.layers.set(NOINK);
    R.add(this.lampPool);
    // lantai teras ubin abu + anak tangga ke pagar
    const tt = tileTex(); rep(tt, 7, 4);
    const teras = new THREE.Mesh(boxGeo(V(-4.2, -0.18, -8.0), V(4.2, TERAS_Y, -3.9)), lam("teras40", () => ({ map: tt, color: "#ffffff" })));
    teras.castShadow = false; teras.receiveShadow = true;
    R.add(teras);
    const stepM = lam("step40", () => ({ map: tileTex(), color: "#b9bec2" }));
    const step1 = new THREE.Mesh(boxGeo(V(-1.9, 0, -3.9), V(-0.1, 0.1, -3.55)), stepM);
    step1.castShadow = false; step1.receiveShadow = true; R.add(step1);
    // dinding rumah abu-biru pucat + lis bawah gelap (satu vanishing point teras)
    const wall = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.6), V(4.6, 3.7, -8.0)), lam("wall40", () => ({ map: plasterTex(), color: "#aebfcc" })));
    wall.castShadow = false; wall.receiveShadow = true; R.add(wall);
    const trim = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.02), V(4.6, 0.5, -7.96)), new THREE.MeshLambertMaterial({ color: "#3a4a56" }));
    trim.castShadow = false; R.add(trim);
    // rumah tetangga gelap kiri-kanan (lampunya padam semua)
    for (const nx of [-8.6, 8.6]) {
      const nb = new THREE.Mesh(boxGeo(V(nx - 3.4, 0, -9.2), V(nx + 3.4, 3.4, -8.4)), lam("nb40" + nx, () => ({ map: plasterTex(), color: "#5a6a76" })));
      nb.castShadow = false; R.add(nb);
      const nr = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.12, 2.6), lam("nbr40" + nx, () => ({ map: roofHD("#33241e"), color: "#ffffff" })));
      nr.position.set(nx, 3.85, -8.9); nr.rotation.x = 0.42; nr.castShadow = false; R.add(nr);
      for (const wx of [nx - 1.6, nx + 1.2]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), new THREE.MeshBasicMaterial({ color: "#0c141e" }));
        win.position.set(wx, 1.8, -8.38); R.add(win);
      }
    }
    // atap rumah + atap teras (castShadow false: bayangan slab = pita, C13)
    const roofM = lam("roof40", () => ({ map: roofHD("#3a2c26"), color: "#ffffff" }));
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.12, 3.2), roofM);
    roof.position.set(0, 4.15, -8.5); roof.rotation.x = 0.42; roof.castShadow = false; R.add(roof);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.09, 4.6), roofM);
    slab.position.set(0, 3.35, -6.0); slab.rotation.x = 0.16; slab.castShadow = false; R.add(slab);
    // tiang teras (castShadow false, preseden C13)
    const pillarM = lam("pillar40", () => ({ map: planksHD(), color: "#5a6a72" }));
    for (const px of [-3.3, 3.3]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.16), pillarM);
      p.position.set(px, TERAS_Y + 1.55, -4.3); p.castShadow = false; R.add(p);
    }
    // pintu GELAP (kosong, tidak pernah menyala) + kusen + gagang + plat nomor 17
    const doorM = lam("door40", () => ({ map: planksHD(), color: "#3c4650" }));
    const door = new THREE.Mesh(boxGeo(V(DOOR.x - 0.5, TERAS_Y, -8.0), V(DOOR.x + 0.5, TERAS_Y + 2.15, -7.9)), doorM);
    door.castShadow = false; R.add(door);
    const frameM = new THREE.MeshLambertMaterial({ color: "#2c343c" });
    for (const fx of [DOOR.x - 0.58, DOOR.x + 0.58]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.1), frameM);
      fr.position.set(fx, TERAS_Y + 1.15, -7.92); fr.castShadow = false; R.add(fr);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: "#9aa2a8" }));
    knob.position.set(DOOR.x + 0.36, TERAS_Y + 1.05, -7.84); R.add(knob);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ map: plateTex() }));
    plate.position.set(DOOR.x + 0.95, 1.95, -7.96); R.add(plate);
    // jendela GELAP tengah + kusen + gorden tertutup separuh
    const winDark = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.3), new THREE.MeshBasicMaterial({ color: "#0a121c" }));
    winDark.position.set(0.6, 1.85, -7.97); R.add(winDark);
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), new THREE.MeshLambertMaterial({ color: "#6a7a84" }));
    curtain.position.set(0.32, 1.85, -7.95); R.add(curtain);
    for (const [wx, wy, ww, wh] of [[0.6, 2.55, 1.45, 0.1], [0.6, 1.15, 1.45, 0.1], [-0.08, 1.85, 0.1, 1.45], [1.28, 1.85, 0.1, 1.45], [0.6, 1.85, 0.06, 1.3]] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.08), frameM);
      fr.position.set(wx, wy, -7.94); fr.castShadow = false; R.add(fr);
    }
    // pagar besi rendah depan teras, gerbang terbuka di tengah-kiri
    const ironM = new THREE.MeshLambertMaterial({ color: "#22282e" });
    const fenceRun = (x0: number, x1: number) => {
      for (let x = x0; x <= x1; x += 0.28) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.035), ironM);
        bar.position.set(x, 0.42, -3.55); bar.castShadow = false; R.add(bar);
      }
      for (const ry of [0.78, 0.3]) {
        const rail = new THREE.Mesh(boxGeo(V(x0 - 0.05, ry, -3.57), V(x1 + 0.05, ry + 0.05, -3.53)), ironM);
        rail.castShadow = false; R.add(rail);
      }
    };
    fenceRun(-4.1, -2.05);
    fenceRun(0.05, 0.85);
    fenceRun(2.85, 4.1); // bukaan carport depan bangku: pocong tidak tertutup pagar
    // daun gerbang terbuka miring ke dalam
    const gate = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.035), ironM);
      bar.position.set(i * 0.28, 0.42, 0); bar.castShadow = false; gate.add(bar);
    }
    for (const ry of [0.78, 0.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 0.04), ironM);
      rail.position.set(0.84, ry, 0); rail.castShadow = false; gate.add(rail);
    }
    gate.position.set(-2.0, 0, -3.55); gate.rotation.y = -0.85;
    R.add(gate);
    // bangku kayu panjang teras (pocong duduk di atasnya)
    const woodM = lam("bench40", () => ({ map: planksHD(), color: "#8a6a48" }));
    const woodD = lam("benchLeg40", () => ({ map: planksHD(), color: "#66492c" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.85, BENCH.seatY - 0.04, BENCH.z - 0.28), V(BENCH.x + 0.85, BENCH.seatY + 0.04, BENCH.z + 0.28)), woodM);
    seat.castShadow = true; seat.receiveShadow = true; R.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.72, BENCH.z - 0.2], [BENCH.x + 0.72, BENCH.z - 0.2], [BENCH.x - 0.72, BENCH.z + 0.2], [BENCH.x + 0.72, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, TERAS_Y, lz - 0.04), V(lx + 0.04, BENCH.seatY - 0.04, lz + 0.04)), woodD);
      leg.castShadow = true; R.add(leg);
    }
    for (const lx of [BENCH.x - 0.78, BENCH.x + 0.78]) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), woodD);
      bp.position.set(lx, TERAS_Y + 0.66, BENCH.z - 0.27); bp.castShadow = false; R.add(bp);
    }
    const back = new THREE.Mesh(boxGeo(V(BENCH.x - 0.85, TERAS_Y + 0.82, BENCH.z - 0.31), V(BENCH.x + 0.85, TERAS_Y + 0.98, BENCH.z - 0.23)), woodM);
    back.castShadow = false; R.add(back);
    const back2 = new THREE.Mesh(boxGeo(V(BENCH.x - 0.85, TERAS_Y + 0.58, BENCH.z - 0.31), V(BENCH.x + 0.85, TERAS_Y + 0.68, BENCH.z - 0.23)), woodM);
    back2.castShadow = false; R.add(back2);
    // tiang lampu jalan + lengan + kap + bohlam + glow (tanpa cone/beam)
    const poleM = new THREE.MeshLambertMaterial({ color: "#2c343c" });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 8), poleM);
    pole.position.set(LAMP.x, 1.6, LAMP.z); pole.castShadow = false; R.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.06), poleM);
    arm.position.set(LAMP.x + 0.28, 3.18, LAMP.z); arm.castShadow = false; R.add(arm);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.17, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    cap.position.set(LAMP.x + 0.55, 3.16, LAMP.z); cap.castShadow = false; R.add(cap);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb.position.set(LAMP.x + 0.55, 3.04, LAMP.z); R.add(this.lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(LAMP.x + 0.55, 3.04, LAMP.z); this.lampGlow.scale.setScalar(2.8); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // pot kering + tanaman layu teras (ambient: goyang halus pagi/malam)
    this.dryPlant = new THREE.Group();
    const potM = new THREE.MeshLambertMaterial({ color: "#8a5a42" });
    const dryM = new THREE.MeshBasicMaterial({ color: "#7a6a3a" });
    for (const [px, pz] of [[-3.7, -4.7], [3.7, -4.7]] as const) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 10), potM);
      pot.position.set(px, TERAS_Y + 0.17, pz); pot.castShadow = false; R.add(pot);
      for (let i = 0; i < 5; i++) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.55, 5), dryM);
        stem.position.set(px + (i - 2) * 0.07, TERAS_Y + 0.58, pz);
        stem.rotation.z = (i - 2) * 0.22; stem.castShadow = false;
        this.dryPlant.add(stem);
      }
    }
    R.add(this.dryPlant);
    // sepasang sandal jepit biru STATIS tersusun rapi menghadap keluar di depan
    // pintu (hanya pagi F13) — tidak pernah dipegang, tidak bergerak
    const soleM = new THREE.MeshBasicMaterial({ color: "#2456c8" });
    const strapM = new THREE.MeshBasicMaterial({ color: "#7ab0f0" });
    for (const sx of [-0.14, 0.14]) {
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14), soleM);
      sole.scale.set(1, 1, 1.9); sole.position.set(sx, 0.02, 0); this.sandals.add(sole);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), strapM);
      strap.position.set(sx, 0.04, 0.07); strap.rotation.y = Math.PI / 2; this.sandals.add(strap);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6), strapM);
      post.position.set(sx, 0.06, 0.16); this.sandals.add(post);
    }
    this.sandals.position.set(DOOR.x, TERAS_Y, -7.45);
    this.sandals.visible = false;
    R.add(this.sandals);
  }

  private exprDedi(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral";
      case 3: return "nervous";
      case 4: return "nervous";
      case 5: return "neutral";
      case 6: return "shock";
      case 8: return "shock";
      case 9: return "nervous";
      case 10: return "shock";
      case 11: return "neutral";
      case 12: return "nervous";
      case 13: return f < 2923 ? "nervous" : "shock";
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * (light === "golden" ? 1 + 0.03 * Math.sin(t * 1.7) : 1); // ambient pagi halus anti-freeze outro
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
    // ambient: lampu jalan redup berdenyut halus (anti-freeze), pagi mati
    const pulse = 0.82 + 0.1 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.7);
    this.lampGlow.material.opacity = night ? pulse : 0; this.lampBulb.visible = night;
    this.lampLight.intensity = night ? 8 * pulse : 0;
    this.poolMat.opacity = night ? 0.52 * pulse : 0;
    this.lampPool.visible = night;
    this.dryPlant.rotation.z = 0.012 * Math.sin(t * 1.3);
    this.sandals.visible = id === 13;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DEDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; bow?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === POCONG ? "poc" : "ded"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: q(opts.tilt ?? 0, 4) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // VEIL KAFAN pocong duduk bangku (pola Ep12): kain kepala + simpul besar
          // di atas, lipatan kain, tali gelap bawah dagu memisah kain kepala/badan,
          // hem terlipat di tepi depan bangku (bawah y860) — BUKAN kaki (hideLegs,
          // 0 kaki). Wajah = DUA MATA BESAR GELAP di kain + catchlight (C15),
          // kedip C16 sama dengan manusia. Lengan HANYA 2 lengan tebal terlipat
          // rapi di pangkuan (hideArms — C14, satu lapis saja).
          p.poly([[205, 380], [240, 342], [300, 332], [360, 342], [395, 380], [408, 450], [398, 530], [370, 585], [300, 598], [230, 585], [202, 530], [192, 450]], "#f2ede0", 4);
          p.ell(300, 318, 40, 24, "#f2ede0", 3.5);
          p.ell(300, 292, 14, 18, "#f2ede0", 3);
          p.line([[300, 304], [300, 338]], "#d8d0ba", 4);
          p.line([[258, 370], [252, 550]], "#cfc7b0", 3, false);
          p.line([[342, 370], [348, 550]], "#cfc7b0", 3, false);
          p.line([[228, 390], [222, 540]], "#cfc7b0", 2.5, false);
          p.line([[372, 390], [378, 540]], "#cfc7b0", 2.5, false);
          p.line([[240, 410], [236, 530]], "#f7f3e8", 6, false);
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
          p.band([[215, 590], [385, 590]], "#8a6a42", 13, 1.5);
          // hem kafan terlipat di atas bangku (digambar SEBELUM lengan)
          p.poly([[228, 752], [372, 752], [408, 860], [192, 860]], "#f2ede0", 4);
          p.band([[205, 840], [395, 840]], "#ddd5c0", 10, 1.5);
          // tepat 2 lengan tebal terlipat rapi di pangkuan, tangan di atas hem
          p.line([[224, 610], [222, 700], [252, 778]], "#efe9da", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#efe9da", 24);
          p.dot(252, 778, 12, "#efe9da");
          p.dot(348, 778, 12, "#efe9da");
          // jahitan tengah torso (menghapus kancing bodyFront — kafan tanpa kancing)
          p.line([[300, 595], [300, 752]], "#f2ede0", 16, false);
          p.line([[300, 620], [300, 748]], "#cfc7b0", 3, false);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(opts.bow ?? 0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Dedi satpam: patroli jalan depan rumah, berhenti, salam, pergi, pagi kembali
    const showDedi = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 8 || id === 9 || id === 10 || id === 11 || id === 12 || id === 13;
    this.dedi.mesh.visible = showDedi;
    if (showDedi) {
      const breathe = 0.008 * Math.sin(t * 1.6);
      if (id === 2) {
        const u = smooth((f - 100) / 261);
        place(this.dedi, -1.7 + 2.1 * u, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stroll", phase: 2.2 * u });
      } else if (id === 3) {
        place(this.dedi, -0.15, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 3, yawOff: 0.25 });
      } else if (id === 4) {
        place(this.dedi, -0.6, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 5 });
      } else if (id === 5) {
        const u = smooth((f - 777) / 232);
        place(this.dedi, -2.2 + 2.0 * u, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stroll", phase: 1.9 * u });
      } else if (id === 6) {
        const u = smooth((f - 1009) / 83); // lewat lalu langkah berhenti sendiri ~f1092
        place(this.dedi, -0.35 + 0.45 * u, breathe, -2.7, DEDI, this.exprDedi(id, f), 73,
          u < 1 ? { mode: "stroll", phase: 0.5 * u } : { mode: "stand", tilt: 4 });
      } else if (id === 8) {
        place(this.dedi, -0.2, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 2 });
      } else if (id === 9) {
        const bow = smooth((f - 1840) / 58); // mengucapkan salam: kepala menunduk
        place(this.dedi, -0.1, breathe, -2.7, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 3 + 11 * bow });
      } else if (id === 10) {
        const back = smooth((f - 2032) / 40);
        const run = smooth((f - 2072) / 122);
        place(this.dedi, -0.1 - 0.35 * back + 3.6 * run, breathe, -2.7, DEDI, this.exprDedi(id, f), 73,
          run > 0 ? { mode: "stroll", phase: 3.2 * run } : { mode: "stand", tilt: 6 });
      } else if (id === 11) {
        place(this.dedi, -0.35, breathe, -2.9, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 4, yawOff: 0.2 });
      } else if (id === 12) {
        place(this.dedi, 0.75, breathe, -2.85, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: 6, yawOff: 0.3 });
      } else {
        place(this.dedi, -2.25, breathe, -7.1, DEDI, this.exprDedi(id, f), 73, { mode: "stand", tilt: f < 2923 ? 8 : 2, yawOff: -0.3 });
      }
    }
    // Pocong: F1 hook, F6 two-shot, F7 close, F9 menunduk membalas salam.
    // Selain itu bangku KOSONG (pagi F11-F13 teras kosong lagi).
    const showPoc = id === 1 || id === 6 || id === 7 || id === 9;
    this.pocong.mesh.visible = showPoc;
    if (showPoc) {
      const sway = 0.012 * Math.sin(t * 0.9); // kafan bernapas sangat halus, tetap statis menunggu
      const bowP = id === 9 ? smooth((f - 1910) / 70) : 0; // kepala menunduk perlahan
      place(this.pocong, BENCH.x, SIT_Y + 0.02 + sway, SIT_Z, POCONG, "neutral", 61,
        { mode: "sit", scale: 0.95, shroudVeil: true, hideLegs: true, hideArms: true, bow: 0.16 * bowP }); // bow mesh, BUKAN tilt (tilt membuka wajah bodyFront di sisi veil)
    }
    this.pool.flush();
    if (showPoc) this.pocong.bind();
    if (showDedi) this.dedi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.3, 1.0, -3.0);
      case 3: return this.focus.set(0.2, 1.1, -6.0);
      case 4: return this.focus.set(-0.6, 1.05, -2.7);
      case 5: return this.focus.set(-1.0, 1.0, -3.6);
      case 6: return this.focus.set(0.7, 1.0, -4.5);
      case 8: return this.focus.set(-0.2, 1.05, -2.7);
      case 9: return this.focus.set(0.75, 1.0, -4.4);
      case 10: return this.focus.set(0.35, 1.0, -2.8);
      case 11: return this.focus.set(0.15, 1.0, -3.6);
      case 12: return this.focus.set(1.25, 0.95, -4.2);
      case 13: return this.focus.set(-1.05, 0.62, -7.5);
      default: return this.focus.set(BENCH.x, 0.95, SIT_Z);
    }
  }
}
