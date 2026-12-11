// Pangkalan becak tepi alun-alun (senja/malam/pagi) + jalan lama rumah tua.
// C1 tanpa kabut, tanpa beam/cone: pool cahaya = disc radial datar + glow.
// Penumpang hantu pucat bersarung: wajah terbaca 2 mata besar + tepat 2 lengan
// di pangkuan (veil sarung, hideArms/hideLegs), kedip C16; F10 satu lengan
// menunjuk (tetap tepat 2 lengan). Becak STATIS tidak dikayuh; sarung terlipat
// + uang receh statis F15, jok basah statis F16. Tanpa prop dipegang.
import * as THREE from "three";
import { Pen, bodyFront, DARSO50, PENUMPANG, Expr } from "./toon";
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

const BENCH = { x: 0, z: -4.35, seatY: 0.34 }; // jok penumpang becak
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.35; // -4.0, kartu di DEPAN tepi jok (C10), kaki terlihat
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
const pavingTex = () => ctex("paving50", 512, 512, (g, r) => {
  g.fillStyle = "#4a4c50"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? "#53565c" : "#45484e";
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(210,215,225,0.10)" : "rgba(8,10,14,0.20)";
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
});
const poolTex = () => ctex("lampPool50", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,190,110,0.85)");
  gr.addColorStop(0.45, "rgba(255,160,80,0.38)");
  gr.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const signTex = () => ctex("sign50", 1024, 192, (g) => {
  g.fillStyle = "#1e3a2e"; g.fillRect(0, 0, 1024, 192);
  g.strokeStyle = "#e8b83a"; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = "#f4efe2"; g.font = "bold 104px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("ALUN-ALUN", 512, 102);
});
const sarungTex = () => ctex("sarung50", 256, 256, (g) => {
  g.fillStyle = "#2e5a5e"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 32) {
    g.fillStyle = "rgba(232,184,58,0.55)"; g.fillRect(i, 0, 5, 256); g.fillRect(0, i, 256, 5);
    g.fillStyle = "rgba(122,42,58,0.55)"; g.fillRect(i + 16, 0, 8, 256); g.fillRect(0, i + 16, 256, 8);
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private penumpang = new Actor(this.root);
  private darso = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.Mesh;
  private becakGlow: THREE.Sprite;
  private lampPool: THREE.Mesh; private poolMat: THREE.MeshBasicMaterial;
  private alun = new THREE.Group(); private jalan = new THREE.Group();
  private coins = new THREE.Group(); private folded = new THREE.Group();
  private wet: THREE.Mesh; private wetMat: THREE.MeshBasicMaterial;
  private signMat: THREE.MeshBasicMaterial;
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
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 16, 1.6);
    this.lampLight.position.set(-2.6, 3.0, -3.2);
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
    // ---------- TANAH PAVING ALUN-ALUN ----------
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam("ground50", () => ({ map: gtex, color: "#2c362c" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, -10); ground.receiveShadow = true;
    R.add(ground);
    const ptex = pavingTex(); rep(ptex, 10, 6);
    const apron = new THREE.Mesh(boxGeo(V(-12, -0.03, -9.5), V(12, 0.0, 4.5)), lam("apron50", () => ({ map: ptex, color: "#ffffff" })));
    apron.castShadow = false; apron.receiveShadow = true; R.add(apron);
    this.poolMat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
    this.lampPool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), this.poolMat);
    this.lampPool.rotation.x = -Math.PI / 2;
    this.lampPool.position.set(-1.9, 0.02, -3.4);
    this.lampPool.layers.set(NOINK);
    R.add(this.lampPool);
    const ironM = new THREE.MeshLambertMaterial({ color: "#22282e" });
    // ---------- ZONA ALUN-ALUN: warung tutup + gerbang + beringin ----------
    const A = this.alun; R.add(A);
    const warungCols = ["#6e5a44", "#5e6a5a", "#6a4a4a", "#54606e"];
    for (let i = 0; i < 4; i++) {
      const wx = -5.4 + i * 3.6;
      const body = new THREE.Mesh(boxGeo(V(wx - 1.55, 0, -9.4), V(wx + 1.55, 2.5, -8.6)), new THREE.MeshBasicMaterial({ color: warungCols[i] }));
      body.castShadow = false; body.receiveShadow = true; A.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.09, 1.5), lam("wroof50" + i, () => ({ map: roofHD("#7a3a2e"), color: "#ffffff" })));
      roof.position.set(wx, 2.72, -8.95); roof.rotation.x = 0.22; roof.castShadow = false; A.add(roof);
      const shutter = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), new THREE.MeshBasicMaterial({ color: "#39424c" }));
      shutter.position.set(wx, 1.05, -8.58); A.add(shutter);
      for (let sLine = 0; sLine < 6; sLine++) {
        const ln = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.035, 0.02), ironM);
        ln.position.set(wx, 0.35 + sLine * 0.28, -8.56); ln.castShadow = false; A.add(ln);
      }
    }
    // gerbang besi alun-alun: 2 tiang + balok papan + pintu terbuka miring
    const pillarM = new THREE.MeshBasicMaterial({ color: "#7a7264" });
    for (const px of [-2.7, 2.7]) {
      const p = new THREE.Mesh(boxGeo(V(px - 0.22, 0, -8.05), V(px + 0.22, 3.3, -7.65)), pillarM);
      p.castShadow = false; A.add(p);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 4), new THREE.MeshBasicMaterial({ color: "#2e4a44" }));
      cap.position.set(px, 3.55, -7.85); cap.rotation.y = Math.PI / 4; cap.castShadow = false; A.add(cap);
    }
    const beam = new THREE.Mesh(boxGeo(V(-2.7, 3.05, -8.0), V(2.7, 3.3, -7.7)), ironM);
    beam.castShadow = false; A.add(beam);
    this.signMat = new THREE.MeshBasicMaterial({ map: signTex() });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.64), this.signMat);
    sign.position.set(0, 3.62, -7.82); A.add(sign);
    for (const side of [-1, 1]) {
      const gate = new THREE.Group();
      for (let b = 0; b < 7; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.05), ironM);
        bar.position.set(side * (0.25 + b * 0.32), 1.15, 0); bar.castShadow = false; gate.add(bar);
      }
      for (const gy of [0.35, 1.95]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 0.05), ironM);
        rail.position.set(side * 1.2, gy, 0); rail.castShadow = false; gate.add(rail);
      }
      gate.position.set(side * 2.45, 0, -7.85);
      gate.rotation.y = side * -0.55; // pintu gerbang terbuka
      A.add(gate);
    }
    // beringin kiri
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.6, 8), new THREE.MeshLambertMaterial({ color: "#4a3626" }));
    trunk.position.set(-4.6, 1.3, -6.4); trunk.castShadow = false; A.add(trunk);
    const leafM = new THREE.MeshBasicMaterial({ color: "#1e4028" });
    for (const [lx, ly, lz, lr] of [[-4.6, 3.5, -6.4, 1.5], [-5.6, 3.0, -6.2, 1.05], [-3.6, 3.1, -6.6, 1.1]] as const) {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(lr, 12, 9), leafM);
      blob.position.set(lx, ly, lz); blob.scale.y = 0.72; blob.castShadow = false; A.add(blob);
    }
    // ---------- ZONA JALAN LAMA: lampu redup deret + rumah tua ----------
    const J = this.jalan; J.visible = false; R.add(J);
    const road = new THREE.Mesh(boxGeo(V(-3.4, 0.005, -9.5), V(3.4, 0.02, 2.0)), new THREE.MeshBasicMaterial({ color: "#2c2f36" }));
    road.castShadow = false; J.add(road);
    for (let i = 0; i < 4; i++) {
      const dash = new THREE.Mesh(boxGeo(V(-0.07, 0.025, -8.6 + i * 2.4), V(0.07, 0.032, -7.7 + i * 2.4)), new THREE.MeshBasicMaterial({ color: "#8a8d90" }));
      dash.castShadow = false; J.add(dash);
    }
    for (const [lx, lz] of [[-3.1, -7.6], [3.1, -6.2], [-3.1, -4.6]] as const) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.0, 8), ironM);
      pole.position.set(lx, 1.5, lz); pole.castShadow = false; J.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.95, 0.4) }));
      bulb.position.set(lx, 3.05, lz); J.add(bulb);
    }
    // rumah tua gelap kanan
    const house = new THREE.Mesh(boxGeo(V(2.2, 0, -9.6), V(6.4, 3.1, -8.4)), new THREE.MeshBasicMaterial({ color: "#4e463c" }));
    house.castShadow = false; J.add(house);
    const hroof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.1, 2.0), lam("hroof50", () => ({ map: roofHD("#4a2e28"), color: "#ffffff" })));
    hroof.position.set(4.3, 3.55, -9.0); hroof.rotation.x = 0.3; hroof.castShadow = false; J.add(hroof);
    for (const wx of [3.1, 4.4, 5.6]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), new THREE.MeshBasicMaterial({ color: "#0a1016" }));
      win.position.set(wx, 1.85, -8.38); J.add(win);
    }
    const hdoor = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), new THREE.MeshBasicMaterial({ color: "#241a12" }));
    hdoor.position.set(4.35, 0.95, -8.38); J.add(hdoor);
    for (let b = 0; b < 9; b++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.05), ironM);
      bar.position.set(2.3 + b * 0.5, 0.52, -7.9); bar.castShadow = false; J.add(bar);
    }
    const frail = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.06, 0.05), ironM);
    frail.position.set(4.3, 1.02, -7.9); frail.castShadow = false; J.add(frail);
    // ---------- BECAK STATIS (jok BENCH, kanopi teal, roda samping) ----------
    const jokM = new THREE.MeshBasicMaterial({ color: "#7a2436" });
    const jokD = new THREE.MeshBasicMaterial({ color: "#5a1a28" });
    const seat = new THREE.Mesh(boxGeo(V(-1.18, BENCH.seatY - 0.09, BENCH.z - 0.28), V(1.18, BENCH.seatY, BENCH.z + 0.28)), jokM);
    seat.castShadow = true; seat.receiveShadow = true; R.add(seat);
    const back = new THREE.Mesh(boxGeo(V(-1.18, BENCH.seatY, BENCH.z - 0.42), V(1.18, 1.08, BENCH.z - 0.28)), jokD);
    back.castShadow = false; R.add(back);
    const baseBox = new THREE.Mesh(boxGeo(V(-1.05, 0.06, BENCH.z - 0.24), V(1.05, BENCH.seatY - 0.09, BENCH.z + 0.24)), new THREE.MeshBasicMaterial({ color: "#1e4a4e" }));
    baseBox.castShadow = false; R.add(baseBox);
    for (const sx of [-1.24, 1.24]) {
      const arm = new THREE.Mesh(boxGeo(V(sx - 0.05, 0.62, BENCH.z - 0.3), V(sx + 0.05, 0.7, BENCH.z + 0.32)), ironM);
      arm.castShadow = false; R.add(arm);
    }
    // footrest rendah di bawah kaki duduk
    const foot = new THREE.Mesh(boxGeo(V(-1.1, -0.015, -3.95), V(1.1, 0.015, -3.55)), ironM);
    foot.castShadow = false; foot.receiveShadow = true; R.add(foot);
    // kanopi melengkung: slab tengah + sisi miring (castShadow false, C13)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.07, 1.15), lam("canopy50", () => ({ map: roofHD("#1e5a5e"), color: "#ffffff" })));
    slab.position.set(0, 2.02, BENCH.z - 0.05); slab.castShadow = false; R.add(slab);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 1.15), lam("canopy50w", () => ({ map: roofHD("#1e5a5e"), color: "#ffffff" })));
      wing.position.set(side * 1.55, 1.88, BENCH.z - 0.05); wing.rotation.z = side * -0.5; wing.castShadow = false; R.add(wing);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 8), ironM);
      pole.position.set(side * 1.28, 1.35, BENCH.z - 0.38); pole.castShadow = false; R.add(pole);
    }
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.08, 0.05), new THREE.MeshBasicMaterial({ color: "#e8b83a" }));
    frontLip.position.set(0, 2.0, BENCH.z + 0.53); frontLip.castShadow = false; R.add(frontLip);
    // roda samping besar + roda depan kecil + rangka
    for (const sx of [-1.38, 1.38]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.09, 22), new THREE.MeshLambertMaterial({ color: "#14161c" }));
      wheel.rotation.z = Math.PI / 2; wheel.position.set(sx, 0.44, BENCH.z); wheel.castShadow = false; R.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.11, 14), new THREE.MeshBasicMaterial({ color: "#c8a83a" }));
      hub.rotation.z = Math.PI / 2; hub.position.set(sx, 0.44, BENCH.z); R.add(hub);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 1.0), new THREE.MeshBasicMaterial({ color: "#1e5a5e" }));
      guard.position.set(sx, 0.92, BENCH.z); guard.castShadow = false; R.add(guard);
    }
    const fwheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 20), new THREE.MeshLambertMaterial({ color: "#14161c" }));
    fwheel.rotation.z = Math.PI / 2; fwheel.position.set(1.02, 0.3, -3.35); fwheel.castShadow = false; R.add(fwheel);
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 0.07), ironM);
    fork.position.set(1.02, 0.62, -3.42); fork.rotation.x = 0.25; fork.castShadow = false; R.add(fork);
    // sadel + setang pengayuh di belakang jok (becak diam, tidak dikayuh)
    const saddle = new THREE.Mesh(boxGeo(V(-0.24, 0.92, -5.35), V(0.24, 1.0, -5.05)), new THREE.MeshBasicMaterial({ color: "#3a2416" }));
    saddle.castShadow = false; R.add(saddle);
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.05), ironM);
    hbar.position.set(0, 1.18, -4.95); hbar.castShadow = false; R.add(hbar);
    // lampu becak kecil depan
    const blamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.6, 0.6) }));
    blamp.position.set(1.02, 0.98, -3.48); R.add(blamp);
    this.becakGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 0.95, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
    this.becakGlow.position.set(1.02, 0.98, -3.48); this.becakGlow.scale.setScalar(1.15); this.becakGlow.layers.set(NOINK);
    R.add(this.becakGlow);
    // lampu taman sodium kiri
    const lpole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.1, 8), ironM);
    lpole.position.set(-3.0, 1.55, -3.2); lpole.castShadow = false; R.add(lpole);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb.position.set(-2.6, 3.05, -3.2); R.add(this.lampBulb);
    const larm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), ironM);
    larm.position.set(-2.82, 3.14, -3.2); larm.castShadow = false; R.add(larm);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(-2.6, 3.05, -3.2); this.lampGlow.scale.setScalar(2.6); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---------- PROP STATIS: uang receh + sarung terlipat (F15), jok basah (F16) ----------
    const coinM = new THREE.MeshBasicMaterial({ color: "#d8b84a" });
    const coinM2 = new THREE.MeshBasicMaterial({ color: "#b9bec2" });
    let seedC = 7;
    const rndC = () => { seedC = (seedC * 16807) % 2147483647; return seedC / 2147483647; };
    for (let i = 0; i < 44; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045 + rndC() * 0.025, 0.045 + rndC() * 0.025, 0.012, 12), i % 3 ? coinM : coinM2);
      c.position.set(0.52 + (rndC() - 0.5) * 1.05, BENCH.seatY + 0.014 + rndC() * 0.045, BENCH.z + 0.1 + (rndC() - 0.5) * 0.3);
      c.rotation.y = rndC() * 3; c.castShadow = false; this.coins.add(c);
    }
    this.coins.visible = false; R.add(this.coins);
    const foldM = new THREE.MeshBasicMaterial({ map: sarungTex() });
    const fold1 = new THREE.Mesh(boxGeo(V(0.22, BENCH.seatY + 0.07, BENCH.z - 0.2), V(0.86, BENCH.seatY + 0.17, BENCH.z + 0.2)), foldM);
    fold1.castShadow = false; this.folded.add(fold1);
    const fold2 = new THREE.Mesh(boxGeo(V(0.3, BENCH.seatY + 0.17, BENCH.z - 0.15), V(0.78, BENCH.seatY + 0.24, BENCH.z + 0.15)), foldM);
    fold2.castShadow = false; this.folded.add(fold2);
    this.folded.visible = false; R.add(this.folded);
    this.wetMat = new THREE.MeshBasicMaterial({ color: "#140a10", transparent: true, opacity: 0.95 });
    this.wet = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), this.wetMat);
    this.wet.rotation.x = -Math.PI / 2; this.wet.scale.set(1.35, 0.7, 1);
    this.wet.position.set(0.52, BENCH.seatY + 0.006, BENCH.z + 0.17);
    const sheen = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), new THREE.MeshBasicMaterial({ color: "#9fc4d8", transparent: true, opacity: 0.45 }));
    sheen.position.set(-0.08, 0.004, 0.05); sheen.scale.set(1.3, 0.45, 1);
    this.wet.add(sheen);
    this.wet.visible = false; R.add(this.wet);
  }

  private exprDarso(id: number, f: number): Expr {
    switch (id) {
      case 1: return "smile_closed"; // tidur
      case 2: return "neutral";
      case 3: return f < 455 ? "neutral" : "smile_closed"; // lalu tertidur
      case 4: return "shock";
      case 6: return "nervous";
      case 7: return "nervous";
      case 12: return "shock";
      case 13: return "nervous";
      case 14: return "shock";
      case 15: return f < 2475 ? "dazed" : "shock";
      case 16: return f < 2789 ? "nervous" : "shock";
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * 1.35 * (1 + 0.03 * Math.sin(t * 1.7)); // ambient halus anti-freeze semua shot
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
    // ambient: lampu sodium + papan + lampu becak berdenyut halus (anti-freeze)
    const pulse = 0.82 + 0.1 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.7);
    this.lampGlow.material.opacity = night ? pulse : 0.22 * pulse; this.lampBulb.visible = true;
    this.lampLight.intensity = night ? 8 * pulse : 2.5 * pulse;
    this.poolMat.opacity = night ? 0.34 * pulse : 0.1 * pulse;
    this.signMat.color.setScalar(0.92 + 0.08 * Math.sin(t * 3.3));
    this.becakGlow.material.opacity = night ? 0.55 + 0.18 * Math.sin(t * 3.1 + 0.7) : 0.15;
    // zona latar per flight: jalan lama F7-F11, alun-alun selain itu
    const onJalan = id >= 7 && id <= 11;
    this.jalan.visible = onJalan;
    this.alun.visible = !onJalan;
    // prop statis antar-shot: receh+sarung terlipat F15, jok basah F16
    this.coins.visible = id === 15;
    this.folded.visible = id === 15;
    this.wet.visible = id === 16;
    if (id === 16) this.wetMat.opacity = 0.82 + 0.1 * Math.sin(t * 2.4); // kilau basah ambient

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DARSO50, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; bow?: number; point?: boolean; forceBlink?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = opts.forceBlink ?? lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === PENUMPANG ? "pen" : "dar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: q(opts.tilt ?? 0, 4), point: !!opts.point })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // VEIL SARUNG PENUMPANG: wajah pucat terbaca (2 mata besar gelap,
          // kedip C16) + badan sarung kotak menutup pangkuan + tepat 2 lengan
          // pucat di pangkuan (hideArms/hideLegs, C14/C15). F10: lengan kanan
          // menunjuk rumah tua — tetap tepat 2 lengan, satu lapis saja.
          p.poly([[196, 560], [404, 560], [448, 945], [152, 945]], "#2e5a5e", 4);
          p.clip([[196, 560], [404, 560], [448, 945], [152, 945]], () => {
            for (let gx = 180; gx <= 440; gx += 44) p.stroke([[gx, 540], [gx - 18, 960]], 7, "rgba(232,184,58,0.65)");
            for (let gy = 600; gy <= 940; gy += 56) p.stroke([[140, gy], [460, gy]], 10, "rgba(122,42,58,0.6)");
          });
          p.poly([[196, 560], [404, 560], [448, 945], [152, 945]], null, 4);
          // wajah pucat + rambut hitam belah tengah
          p.ell(300, 435, 104, 124, "#e8e4da", 4);
          p.ell(300, 338, 104, 56, "#14161c", 3);
          p.ell(300, 388, 92, 46, "#e8e4da", 0);
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 6, "#14161c");
            p.stroke([[322, 452], [362, 452]], 6, "#14161c");
          } else {
            const eyeRy = 28 * (1 - blink);
            p.ell(258, 452, 21, eyeRy, "#14161c", 2.5);
            p.ell(342, 452, 21, eyeRy, "#14161c", 2.5);
            p.dot(251, 443, 3.5, "#ffffff");
            p.dot(335, 443, 3.5, "#ffffff");
          }
          p.stroke([[240, 408], [276, 402]], 6, "#14161c");
          p.stroke([[324, 402], [360, 408]], 6, "#14161c");
          p.stroke([[282, 522], [318, 522]], 5, "#5a4a4a");
          // tepat 2 lengan: pangkuan (atau kanan menunjuk di F10)
          p.line([[218, 600], [216, 700], [252, 778]], "#d8d2c4", 24);
          if (opts.point) {
            p.line([[382, 600], [452, 566], [508, 548]], "#d8d2c4", 24);
            p.dot(508, 548, 12, "#d8d2c4");
          } else {
            p.line([[382, 600], [384, 700], [348, 778]], "#d8d2c4", 24);
            p.dot(348, 778, 12, "#d8d2c4");
          }
          p.dot(252, 778, 12, "#d8d2c4");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(opts.bow ?? 0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Pak Darso duduk jok becak semua flight (kaki duduk terlihat di footrest);
    // F1/F3 rebah tidur tilt, F12 gemetar, F13 memutar kaki menjauhi gerbang.
    const showDarso = true;
    this.darso.mesh.visible = showDarso;
    if (showDarso) {
      const breathe = 0.008 * Math.sin(t * 1.6);
      const tremble = id === 12 ? 0.012 * Math.sin(t * 31) : 0;
      let tilt = 3, yawOff = 0, dx = -0.52;
      if (id === 1) tilt = 13;
      else if (id === 2) tilt = 4;
      else if (id === 3) tilt = 6 + 9 * smooth((f - 341) / 177);
      else if (id === 4) tilt = -3;
      else if (id === 13) { const u = smooth((f - 2159) / 111); yawOff = 0.85 * u; dx = -0.52 - 0.14 * u; tilt = 5; }
      else if (id === 15) tilt = -2;
      place(this.darso, dx + tremble, SIT_Y + breathe, SIT_Z, DARSO50, this.exprDarso(id, f), 50,
        { mode: "sit", tilt, yawOff, forceBlink: (id === 1 || (id === 3 && f >= 455)) ? 1 : undefined });
    }
    // Penumpang: F1 hook sudah duduk, F4-F11 perjalanan; hilang F14 dst.
    const showPenumpang = id === 1 || id === 4 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 11;
    this.penumpang.mesh.visible = showPenumpang;
    if (showPenumpang) {
      const sway = id === 8 ? 0 : 0.008 * Math.sin(t * 0.9); // F8 tidak bergerak (narasi)
      place(this.penumpang, 0.52, SIT_Y + 0.01 + sway, SIT_Z, PENUMPANG, "neutral", 63,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.04, point: id === 10 });
    }
    this.pool.flush();
    if (showPenumpang) this.penumpang.bind();
    if (showDarso) this.darso.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.2, 1.0, -4.5);
      case 3: return this.focus.set(-0.52, 0.9, SIT_Z);
      case 5: case 8: case 9: case 11: return this.focus.set(0.52, 1.0, SIT_Z);
      case 7: case 12: return this.focus.set(-0.52, 0.95, SIT_Z);
      case 10: return this.focus.set(0.4, 1.1, -5.0);
      case 13: return this.focus.set(-0.5, 0.75, SIT_Z);
      case 15: return this.focus.set(0.1, 0.85, SIT_Z);
      case 16: return this.focus.set(0.3, 0.8, SIT_Z);
      default: return this.focus.set(0, 0.95, SIT_Z);
    }
  }
}
