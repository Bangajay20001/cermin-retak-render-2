// Terminal bus antarkota malam neon/sodium + fajar golden + interior bus.
// C1 tanpa kabut, tanpa beam/cone: pool cahaya = disc radial datar + glow.
// Genderuwo: siluet berbulu bergerigi, tepat 2 mata besar MERAH + tepat 2
// lengan tebal di atas lutut (veil, hideArms/hideLegs), kedip C16.
// Daun kering STATIS di meja kecil kondektur (tidak pernah dipegang),
// berubah abu antar-shot F12, daun baru statis F13. Bus DIAM selalu.
import * as THREE from "three";
import { Pen, bodyFront, DARSO47, GENDERUWO, Expr } from "./toon";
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

const BENCH = { x: -0.55, z: -4.35, seatY: 0.34 }; // bangku tunggu terminal
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.35; // -4.0, kartu di DEPAN tepi bangku (C10)
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();
const IX = 30; // zona interior bus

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
const plasterTex = () => ctex("plaster47", 256, 256, (g, r) => {
  g.fillStyle = "#eef0f2"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(70,90,110,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
const asphaltTex = () => ctex("asphalt47", 512, 512, (g, r) => {
  g.fillStyle = "#33363c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(200,205,215,0.13)" : "rgba(10,12,16,0.22)";
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
});
const poolTex = () => ctex("lampPool47", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,190,110,0.85)");
  gr.addColorStop(0.45, "rgba(255,160,80,0.38)");
  gr.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const signTex = () => ctex("sign47", 1024, 192, (g) => {
  g.fillStyle = "#123a3a"; g.fillRect(0, 0, 1024, 192);
  g.strokeStyle = "#e8b83a"; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = "#f4efe2"; g.font = "bold 118px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("TERMINAL", 512, 102);
});
const clockTex = () => ctex("clock47", 256, 256, (g) => {
  g.fillStyle = "#f4efe2"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.strokeStyle = "#22282e"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
    g.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.lineWidth = 7; g.stroke();
  }
  // hampir tengah malam / terlambat lima menit: jarum panjang di angka 1
  g.lineWidth = 13; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(162, 62); g.stroke();
  g.fillStyle = "#c0353a"; g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private genderuwo = new Actor(this.root);
  private darso = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight; private cabinLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.Mesh;
  private lampPool: THREE.Mesh; private poolMat: THREE.MeshBasicMaterial;
  private leaf = new THREE.Group(); private ash = new THREE.Group();
  private cabinStrips: THREE.Mesh[] = [];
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
    this.lampLight.position.set(-2.9, 3.1, -3.4);
    R.add(this.lampLight);
    this.cabinLight = new THREE.PointLight("#ffd9a0", 7, 12, 1.5);
    this.cabinLight.position.set(IX, 2.55, -2.6);
    R.add(this.cabinLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // ---------- EKSTERIOR TERMINAL ----------
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam("ground47", () => ({ map: gtex, color: "#2c362c" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, -10); ground.receiveShadow = true;
    R.add(ground);
    const atex = asphaltTex(); rep(atex, 12, 5);
    const apron = new THREE.Mesh(boxGeo(V(-14, -0.03, -8.2), V(14, 0.0, 4.5)), lam("apron47", () => ({ map: atex, color: "#ffffff" })));
    apron.castShadow = false; apron.receiveShadow = true; R.add(apron);
    // garis parkir kuning jalur bus (satu vanishing point apron)
    const lineM = new THREE.MeshBasicMaterial({ color: "#c8a83a" });
    for (const lx of [-4.1, 4.1]) {
      const ln = new THREE.Mesh(boxGeo(V(lx - 0.07, 0.005, -8.0), V(lx + 0.07, 0.012, 3.6)), lineM);
      ln.castShadow = false; R.add(ln);
    }
    for (let i = 0; i < 5; i++) {
      const dash = new THREE.Mesh(boxGeo(V(-1.9, 0.005, -3.2 + i * 1.5), V(1.9, 0.012, -3.05 + i * 1.5)), new THREE.MeshBasicMaterial({ color: "#b9bec2" }));
      dash.castShadow = false; R.add(dash);
    }
    this.poolMat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
    this.lampPool = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.7), this.poolMat);
    this.lampPool.rotation.x = -Math.PI / 2;
    this.lampPool.position.set(-2.4, 0.02, -3.2);
    this.lampPool.layers.set(NOINK);
    R.add(this.lampPool);
    // dinding terminal + loket tutup + jendela gelap
    const wall = new THREE.Mesh(boxGeo(V(-7.5, 0, -8.7), V(7.5, 4.1, -8.1)), new THREE.MeshBasicMaterial({ color: "#5f7a6e" }));
    wall.castShadow = false; wall.receiveShadow = true; R.add(wall);
    const trim = new THREE.Mesh(boxGeo(V(-7.5, 0, -8.12), V(7.5, 0.55, -8.06)), new THREE.MeshLambertMaterial({ color: "#2c4a44" }));
    trim.castShadow = false; R.add(trim);
    for (const wx of [-5.6, -4.3, 4.6, 5.9]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.25), new THREE.MeshBasicMaterial({ color: "#0c161e" }));
      win.position.set(wx, 2.15, -8.08); R.add(win);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.09, 0.06), new THREE.MeshLambertMaterial({ color: "#2c343c" }));
      fr.position.set(wx, 2.82, -8.06); fr.castShadow = false; R.add(fr);
    }
    // kanopi baja miring + tiang hijau (slab castShadow false, C13)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.1, 4.9), lam("canopy47", () => ({ map: roofHD("#2e4a44"), color: "#ffffff" })));
    slab.position.set(0, 3.62, -5.9); slab.rotation.x = 0.13; slab.castShadow = false; R.add(slab);
    const pillarM = new THREE.MeshLambertMaterial({ color: "#2e5a4e" });
    for (const px of [-5.8, -2.9, 2.9, 5.8]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.17, 3.45, 0.17), pillarM);
      p.position.set(px, 1.72, -3.75); p.castShadow = false; R.add(p);
    }
    // papan TERMINAL di tepi kanopi
    this.signMat = new THREE.MeshBasicMaterial({ map: signTex() });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.68), this.signMat);
    sign.position.set(0, 3.78, -3.62); R.add(sign);
    // jam dinding eksterior (kiri bus)
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.34, 28), new THREE.MeshBasicMaterial({ map: clockTex(), transparent: true }));
    clock.position.set(-4.95, 3.25, -8.05); R.add(clock);
    // bangku tunggu besi deret (seat biru)
    const seatM = new THREE.MeshBasicMaterial({ color: "#1e6a4e" });
    const ironM = new THREE.MeshLambertMaterial({ color: "#22282e" });
    const benchAt = (bx: number, bz: number) => {
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(boxGeo(V(bx - 0.85 + i * 0.45, BENCH.seatY - 0.03, bz - 0.24), V(bx - 0.46 + i * 0.45, BENCH.seatY + 0.04, bz + 0.24)), seatM);
        s.castShadow = true; s.receiveShadow = true; R.add(s);
        const bk = new THREE.Mesh(boxGeo(V(bx - 0.85 + i * 0.45, BENCH.seatY + 0.3, bz - 0.3), V(bx - 0.46 + i * 0.45, BENCH.seatY + 0.52, bz - 0.24)), seatM);
        bk.castShadow = false; R.add(bk);
      }
      for (const lx of [bx - 0.8, bx + 0.8]) {
        const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, bz - 0.18), V(lx + 0.04, BENCH.seatY - 0.03, bz + 0.18)), ironM);
        leg.castShadow = true; R.add(leg);
      }
    };
    benchAt(BENCH.x, BENCH.z);
    benchAt(3.55, BENCH.z);
    benchAt(-3.6, BENCH.z);
    // ---------- BUS DIAM (sisi menghadap kamera, pintu x=1.6) ----------
    const busBlue = new THREE.MeshBasicMaterial({ color: "#2a6ab0" });
    const busWhite = new THREE.MeshBasicMaterial({ color: "#dfe6ec" });
    const bodyLow = new THREE.Mesh(boxGeo(V(-3.7, 0.32, -7.05), V(3.7, 1.55, -5.95)), busBlue);
    bodyLow.castShadow = true; bodyLow.receiveShadow = true; R.add(bodyLow);
    const bodyUp = new THREE.Mesh(boxGeo(V(-3.7, 1.55, -7.05), V(3.7, 2.92, -5.95)), busWhite);
    bodyUp.castShadow = true; R.add(bodyUp);
    const stripe = new THREE.Mesh(boxGeo(V(-3.72, 1.42, -5.97), V(3.72, 1.58, -5.93)), new THREE.MeshBasicMaterial({ color: "#e8b83a" }));
    stripe.castShadow = false; R.add(stripe);
    const winM = new THREE.MeshBasicMaterial({ color: "#101c28" });
    for (let i = 0; i < 6; i++) {
      const wx = -3.15 + i * 1.08;
      if (wx > 0.9 && wx < 2.3) continue; // area pintu
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.78), winM);
      win.position.set(wx, 2.18, -5.93); R.add(win);
    }
    // pintu bus terbuka gelap + anak tangga
    const doorHole = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.25), new THREE.MeshBasicMaterial({ color: "#14202e" }));
    doorHole.position.set(1.6, 1.45, -5.92); R.add(doorHole);
    const doorFrameM = new THREE.MeshLambertMaterial({ color: "#1c3a5a" });
    for (const fx of [1.08, 2.12]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.35, 0.08), doorFrameM);
      fr.position.set(fx, 1.45, -5.9); fr.castShadow = false; R.add(fr);
    }
    const step = new THREE.Mesh(boxGeo(V(1.12, 0.08, -5.95), V(2.08, 0.3, -5.55)), ironM);
    step.castShadow = false; step.receiveShadow = true; R.add(step);
    for (const wx of [-2.5, 2.65]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 20), new THREE.MeshLambertMaterial({ color: "#14161c" }));
      wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.38, -5.9); wheel.castShadow = false; R.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 14), new THREE.MeshBasicMaterial({ color: "#9aa2a8" }));
      hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.38, -5.9); R.add(hub);
    }
    // lampu sodium terminal
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 8), ironM);
    pole.position.set(-3.4, 1.65, -3.4); pole.castShadow = false; R.add(pole);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb.position.set(-2.9, 3.18, -3.4); R.add(this.lampBulb);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), ironM);
    arm.position.set(-3.15, 3.28, -3.4); arm.castShadow = false; R.add(arm);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(-2.9, 3.18, -3.4); this.lampGlow.scale.setScalar(2.8); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---------- INTERIOR BUS (x=30) ----------
    const floorM = lam("floor47", () => ({ map: planksHD(), color: "#4a4238" }));
    const floor = new THREE.Mesh(boxGeo(V(IX - 2.3, -0.06, -5.6), V(IX + 2.3, 0.0, 2.6)), floorM);
    floor.castShadow = false; floor.receiveShadow = true; R.add(floor);
    const aisle = new THREE.Mesh(boxGeo(V(IX - 0.42, 0.005, -5.4), V(IX + 0.42, 0.015, 2.4)), new THREE.MeshLambertMaterial({ color: "#5a2e3a" }));
    aisle.castShadow = false; R.add(aisle);
    const backWall = new THREE.Mesh(boxGeo(V(IX - 2.3, 0, -5.7), V(IX + 2.3, 2.95, -5.45)), new THREE.MeshBasicMaterial({ color: "#7a8a92" }));
    backWall.castShadow = false; backWall.receiveShadow = true; R.add(backWall);
    const backWin = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), winM);
    backWin.position.set(IX, 2.25, -5.43); R.add(backWin);
    for (const sx of [IX - 2.3, IX + 2.3]) {
      const side = new THREE.Mesh(boxGeo(V(sx - 0.08, 0, -5.6), V(sx + 0.08, 2.95, 2.6)), new THREE.MeshBasicMaterial({ color: "#6a7a82" }));
      side.castShadow = false; R.add(side);
      for (let i = 0; i < 4; i++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.8), winM);
        win.position.set(sx + (sx < IX ? 0.09 : -0.09), 2.05, -4.3 + i * 1.55);
        win.rotation.y = sx < IX ? Math.PI / 2 : -Math.PI / 2;
        R.add(win);
      }
    }
    const ceil = new THREE.Mesh(boxGeo(V(IX - 2.3, 2.88, -5.6), V(IX + 2.3, 3.0, 2.6)), new THREE.MeshLambertMaterial({ color: "#c8ccc8" }));
    ceil.castShadow = false; R.add(ceil);
    for (const lz of [-3.9, -2.2, -0.5]) {
      const stripM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0), transparent: true, opacity: 0.9 });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 1.1), stripM);
      strip.position.set(IX, 2.86, lz); strip.castShadow = false; strip.layers.set(NOINK);
      this.cabinStrips.push(strip); R.add(strip);
    }
    // jok vinyl biru: bangku belakang panjang + deret samping lorong
    const jokM = new THREE.MeshBasicMaterial({ color: "#2a62b8" });
    const jokD = new THREE.MeshBasicMaterial({ color: "#1e4a8a" });
    const seatUnit = (cx: number, cz: number, w: number) => {
      const s = new THREE.Mesh(boxGeo(V(cx - w / 2, 0.42, cz - 0.26), V(cx + w / 2, 0.52, cz + 0.26)), jokM);
      s.castShadow = true; s.receiveShadow = true; R.add(s);
      const bk = new THREE.Mesh(boxGeo(V(cx - w / 2, 0.52, cz - 0.34), V(cx + w / 2, 1.28, cz - 0.24)), jokD);
      bk.castShadow = false; R.add(bk);
      const base = new THREE.Mesh(boxGeo(V(cx - w / 2 + 0.08, 0, cz - 0.2), V(cx + w / 2 - 0.08, 0.42, cz + 0.2)), ironM);
      base.castShadow = false; R.add(base);
    };
    seatUnit(IX, BENCH.z, 2.9); // bangku paling belakang
    seatUnit(IX - 1.55, -3.1, 1.25); for (const cz of [-3.1, -1.85]) seatUnit(IX + 1.55, cz, 1.25); // jok kiri -1.85 dihapus: membuka meja kondektur+daun
    // jam kabin gantung
    const clock2 = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), new THREE.MeshBasicMaterial({ map: clockTex(), transparent: true }));
    clock2.position.set(IX + 1.15, 2.35, -5.4); R.add(clock2);
    // meja kecil kondektur + daun STATIS / abu
    const tableM = lam("table47", () => ({ map: planksHD(), color: "#8a6a48" }));
    const top = new THREE.Mesh(boxGeo(V(IX - 1.55, 0.74, -2.95), V(IX - 0.85, 0.8, -2.3)), tableM);
    top.castShadow = true; top.receiveShadow = true; R.add(top);
    for (const [lx, lz] of [[IX - 1.48, -2.88], [IX - 0.92, -2.88], [IX - 1.48, -2.37], [IX - 0.92, -2.37]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.74, lz + 0.03)), ironM);
      leg.castShadow = false; R.add(leg);
    }
    const leafM = new THREE.MeshBasicMaterial({ color: "#c47a24", side: THREE.DoubleSide });
    const blade = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), leafM);
    blade.scale.set(0.55, 1.7, 1); blade.rotation.x = -Math.PI / 2; blade.rotation.z = 0.5;
    blade.position.set(0, 0.012, 0); this.leaf.add(blade);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.5), new THREE.MeshBasicMaterial({ color: "#7a4a16" }));
    vein.rotation.y = 0.5; vein.position.set(0, 0.02, 0); this.leaf.add(vein);
    this.leaf.position.set(IX - 1.2, 0.8, -2.62);
    R.add(this.leaf);
    const ashPile = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8), new THREE.MeshBasicMaterial({ color: "#8a8d90" }));
    ashPile.scale.set(0.62, 0.3, 0.95); ashPile.position.set(0, 0.015, 0); this.ash.add(ashPile);
    this.ash.position.set(IX - 1.2, 0.8, -2.62);
    this.ash.visible = false;
    R.add(this.ash);
  }

  private exprDarso(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral";
      case 6: return "shock";
      case 7: return "nervous";
      case 9: return "shock";
      case 11: return "shock";
      case 13: return f < 2800 ? "nervous" : "shock";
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
    // ambient: lampu sodium + neon papan + lampu kabin berdenyut halus (anti-freeze)
    const pulse = 0.82 + 0.1 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.7);
    this.lampGlow.material.opacity = night ? pulse : 0.25 * pulse; this.lampBulb.visible = true;
    this.lampLight.intensity = night ? 8 * pulse : 2.5 * pulse;
    this.poolMat.opacity = night ? 0.34 * pulse : 0.1 * pulse;
    this.signMat.color.setScalar(0.92 + 0.08 * Math.sin(t * 3.3));
    const cabinPulse = 0.88 + 0.12 * Math.sin(t * 2.6 + 1.0);
    this.cabinLight.intensity = 7 * cabinPulse;
    for (const s of this.cabinStrips) (s.material as THREE.MeshBasicMaterial).opacity = cabinPulse;
    // daun STATIS: ada F1/F6/F7/F9/F13, abu F12 (antar-shot, tidak dipegang)
    this.leaf.visible = id === 1 || id === 6 || id === 7 || id === 9 || id === 13;
    this.ash.visible = id === 12;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DARSO47, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; bow?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === GENDERUWO ? "gen" : "dar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: q(opts.tilt ?? 0, 4) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // VEIL GENDERUWO (pola Ep 6/21): siluet besar berbulu bergerigi
          // menutup seluruh kartu — wajah terlihat HANYA dua mata besar MERAH
          // + tepat 2 lengan tebal coklat di atas lutut (hideArms, C14/C15).
          // Hem bergerigi y860-945 di atas bangku/lantai, bukan kaki.
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [448, 750], [430, 800], [442, 860], [415, 905], [395, 868], [360, 930], [330, 880], [300, 945], [270, 880], [240, 930], [205, 868], [185, 905], [158, 860], [170, 800], [152, 750], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#1a1410", 4);
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#8a1414");
            p.stroke([[322, 452], [362, 452]], 5, "#8a1414");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#d21f1f", 2.5);
            p.ell(342, 452, 22, eyeRy, "#d21f1f", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // tepat 2 lengan tebal di atas lutut, tangan jelas (satu lapis saja)
          p.line([[224, 610], [222, 700], [252, 778]], "#5a4632", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#5a4632", 24);
          p.dot(252, 778, 12, "#5a4632");
          p.dot(348, 778, 12, "#5a4632");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(opts.bow ?? 0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Pak Darso: F2 duduk bangku tunggu (kaki duduk terlihat), F6/F7/F9/F13
    // interior dekat meja, F11 membeku di apron menatap terminal.
    const showDarso = id === 2 || id === 6 || id === 7 || id === 9 || id === 11 || id === 13;
    this.darso.mesh.visible = showDarso;
    if (showDarso) {
      const breathe = 0.008 * Math.sin(t * 1.6);
      if (id === 2) {
        place(this.darso, BENCH.x, SIT_Y + breathe, SIT_Z, DARSO47, this.exprDarso(id, f), 47, { mode: "sit", tilt: 3 });
      } else if (id === 11) {
        place(this.darso, -0.55, breathe, -2.55, DARSO47, this.exprDarso(id, f), 47, { mode: "stand", tilt: 2, yawOff: 0.3 });
      } else if (id === 7) {
        place(this.darso, IX - 0.75, breathe, -1.55, DARSO47, this.exprDarso(id, f), 47, { mode: "stand", tilt: 5, yawOff: -0.2 });
      } else {
        place(this.darso, IX - 0.55, breathe, -2.65, DARSO47, this.exprDarso(id, f), 47,
          { mode: "stand", tilt: id === 9 ? 8 : id === 13 ? 6 : 4 });
      }
    }
    // Genderuwo: F1/F5/F7/F8 duduk bangku belakang, F3 mendekati pintu,
    // F4 memenuhi pintu, F10 turun pintu lalu hilang ke gelap kanan.
    const showGenderuwo = id === 1 || id === 3 || id === 4 || id === 5 || id === 7 || id === 8 || id === 10;
    this.genderuwo.mesh.visible = showGenderuwo;
    if (showGenderuwo) {
      const sway = 0.012 * Math.sin(t * 0.9); // massa gelap bernapas halus
      if (id === 3) {
        const u = smooth((f - 369) / 167);
        place(this.genderuwo, -1.25 + 2.35 * u, sway + 0.02 * Math.abs(Math.sin(t * 2.2)), -4.75, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.22 });
      } else if (id === 4) {
        place(this.genderuwo, 1.6, -0.06 + sway, -5.55, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.28 });
      } else if (id === 10) {
        const u = smooth((f - 1907) / 171);
        place(this.genderuwo, 1.6 + 1.1 * u, -0.06 + sway + 0.02 * Math.abs(Math.sin(t * 2.2)), -5.55 + 0.7 * u, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.28 });
      } else {
        place(this.genderuwo, IX, SIT_Y + 0.02 + sway, SIT_Z, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.14 });
      }
    }
    this.pool.flush();
    if (showGenderuwo) this.genderuwo.bind();
    if (showDarso) this.darso.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.55, 1.0, -3.0);
      case 3: return this.focus.set(0.4, 1.1, -6.0);
      case 4: return this.focus.set(1.6, 1.1, -5.9);
      case 6: return this.focus.set(IX - 1.15, 1.0, -2.7);
      case 7: return this.focus.set(IX - 0.3, 1.05, -4.2);
      case 9: return this.focus.set(IX - 1.15, 1.05, -2.7);
      case 10: return this.focus.set(1.6, 1.05, -5.9);
      case 11: return this.focus.set(0.1, 1.15, -6.2);
      case 12: return this.focus.set(IX - 1.05, 0.8, -2.7);
      case 13: return this.focus.set(IX - 1.15, 1.0, -2.7);
      default: return this.focus.set(IX + 0.1, 0.95, SIT_Z);
    }
  }
}
