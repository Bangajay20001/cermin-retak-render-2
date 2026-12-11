// Kelas SD malam hujan + pagi golden (set sama). C1 tanpa kabut, tanpa
// cone cahaya: lampu kuning di atas papan tulis = bohlam + glow sprite +
// point light, bukan cone. Hujan = garis rintik animasi di kaca jendela.
// Bantal = prop STATIS (bangku belakang -> CUT meja guru -> CUT bangku
// belakang), pulpen STATIS di meja, lembar jawaban baru STATIS pagi.
// Tanpa prop dipegang sama sekali — tanpa pengecualian.
// Anak duduk di atas bantal di meja guru: kedua kaki menggantung di depan
// meja (telapak di atas lantai), tepat 2 mata besar (bodyFront bigEyes) +
// tepat 2 lengan tebal terlipat di pangkuan (veil, hideArms — C14/C15),
// kedip C16. Bu Sari guru honorer, mata besar, kedip; tertidur = mata
// tertutup + kepala miring ke bantal.
import * as THREE from "three";
import { Pen, bodyFront, SARI_GURU, TUYUL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, rep, planksHD } from "./paint";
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

// Meja guru x=0.15 z=-4.75, permukaan y=0.78. Bantal di meja x=0.55.
// BENCH = dudukan bantal di tepi depan meja; kartu anak di depannya,
// kaki menggantung. Bangku paling belakang foreground kanan x=1.85 z=-1.75.
const BENCH = { x: 0.55, z: -4.35, seatY: 0.92 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.35; // -4.0, kartu anak di DEPAN tepi meja
const DESK = { x: 0.15, z: -4.75, topY: 0.78 };
const BACK_BENCH = { x: 1.85, z: -1.75, seatY: 0.42 };
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

const haloTex = () => ctex("halo42", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const plasterTex = () => ctex("plaster42", 256, 256, (g, r) => {
  g.fillStyle = "#f2ead8"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,70,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
const tileTex = () => ctex("tile42", 512, 512, (g, r) => {
  g.fillStyle = "#9aa39b"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(40,60,55,0.16)" : "rgba(220,228,220,0.14)";
    g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 50, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(40,55,50,0.55)"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
});
const boardTex = () => ctex("board42", 1024, 512, (g, r) => {
  g.fillStyle = "#274d3d"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(230,240,230,${0.03 + r() * 0.05})`;
    g.beginPath(); g.ellipse(r() * 1024, r() * 512, 30 + r() * 90, 8 + r() * 22, r() * 0.6 - 0.3, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(245,248,240,0.92)"; g.textAlign = "left";
  g.font = "bold 64px sans-serif"; g.fillText("KELAS 5A", 56, 96);
  g.font = "52px sans-serif";
  g.fillText("Ulangan Matematika", 56, 182);
  g.fillText("12 x 8 = ....", 56, 272);
  g.fillText("45 : 5 = ....", 56, 352);
  g.fillText("7 + 6 x 3 = ....", 56, 432);
  g.strokeStyle = "rgba(245,248,240,0.7)"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(56, 118); g.lineTo(430, 118); g.stroke();
});
const paperTex = (key: string, fresh: boolean) => ctex(key, 256, 340, (g, r) => {
  g.fillStyle = fresh ? "#fffdf2" : "#efe8d2"; g.fillRect(0, 0, 256, 340);
  g.strokeStyle = "rgba(90,110,160,0.45)"; g.lineWidth = 2;
  for (let y = 64; y < 320; y += 30) { g.beginPath(); g.moveTo(22, y); g.lineTo(234, y); g.stroke(); }
  g.strokeStyle = fresh ? "rgba(30,30,60,0.95)" : "rgba(60,60,70,0.75)"; g.lineWidth = fresh ? 5 : 3.5;
  g.lineCap = "round";
  // coretan nama di baris atas (lembar baru: nama bukan murid mana pun)
  g.beginPath();
  let x = 30; const y0 = 44;
  g.moveTo(x, y0);
  while (x < (fresh ? 190 : 150)) { x += 12 + r() * 10; g.lineTo(x, y0 - 8 + r() * 16); }
  g.stroke();
  for (let row = 0; row < (fresh ? 5 : 7); row++) {
    g.beginPath(); let px = 30; const py = 92 + row * 30;
    g.moveTo(px, py);
    while (px < 150 + r() * 70) { px += 10 + r() * 12; g.lineTo(px, py - 5 + r() * 10); }
    g.stroke();
  }
});
const pillowTex = () => ctex("pillow42", 256, 256, (g, r) => {
  g.fillStyle = "#a63a4a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(70,20,30,0.14)" : "rgba(255,220,210,0.10)";
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }
  g.fillStyle = "#e8d9b8";
  for (const y of [36, 64, 192, 220]) g.fillRect(0, y, 256, 10);
  g.fillStyle = "rgba(232,217,184,0.85)";
  for (let x = 24; x < 256; x += 48) { g.beginPath(); g.arc(x, 128, 9, 0, 7); g.fill(); }
});
const clockTex = () => ctex("clock42", 256, 256, (g) => {
  g.fillStyle = "#f6f1e2"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.strokeStyle = "#33302e"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 114, 0, 7); g.stroke();
  g.fillStyle = "#33302e";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92, i % 3 === 0 ? 9 : 5, 0, 7); g.fill();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private tuyul = new Actor(this.root);
  private sari = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private lampGlow: THREE.Sprite; private lampBulbs: THREE.Mesh[] = [];
  private pillow = new THREE.Group();
  private newSheet: THREE.Mesh;
  private rain = new THREE.Group(); private rainDrops: THREE.Mesh[] = [];
  private paneNight: THREE.Mesh; private paneMorning: THREE.Mesh;
  private sunPatch: THREE.Mesh; private sunPatchMat: THREE.MeshBasicMaterial;
  private clockMin: THREE.Mesh; private clockHour: THREE.Mesh;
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
    this.hemi = new THREE.HemisphereLight("#0a1830", "#070d16", 0.55);
    this.moon = new THREE.DirectionalLight("#d6e4ff", 2.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // lampu kuning di atas papan tulis: satu-satunya titik hangat malam
    this.lampLight = new THREE.PointLight("#ffb347", 9, 13, 1.5);
    this.lampLight.position.set(-0.85, 2.92, -6.55);
    R.add(this.lampLight);

    // lantai ubin kelas + dinding belakang krem lis teal + dinding samping
    const tt = tileTex(); rep(tt, 8, 8);
    const floor = new THREE.Mesh(boxGeo(V(-6, -0.18, -7.4), V(6, 0, 2.6)), lam("floor42", () => ({ map: tt, color: "#77847a" })));
    floor.castShadow = false; floor.receiveShadow = true; R.add(floor);
    const wallM = lam("wall42", () => ({ map: plasterTex(), color: "#e6dcc4" }));
    const wall = new THREE.Mesh(boxGeo(V(-6, 0, -7.6), V(6, 3.6, -7.2)), wallM);
    wall.castShadow = false; wall.receiveShadow = true; R.add(wall);
    const wains = new THREE.Mesh(boxGeo(V(-6, 0, -7.22), V(6, 1.05, -7.14)), new THREE.MeshLambertMaterial({ color: "#2f5f5a" }));
    wains.castShadow = false; R.add(wains);
    for (const sx of [-4.6, 4.6]) {
      const side = new THREE.Mesh(boxGeo(V(sx - 0.2, 0, -7.4), V(sx + 0.2, 3.6, 2.6)), wallM);
      side.castShadow = false; R.add(side);
      const sw = new THREE.Mesh(boxGeo(V(sx - 0.22, 0, -7.4), V(sx + 0.22, 1.05, 2.6)), new THREE.MeshLambertMaterial({ color: "#2f5f5a" }));
      sw.castShadow = false; R.add(sw);
    }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 10.5), new THREE.MeshLambertMaterial({ color: "#6e6350" }));
    slab.position.set(0, 3.62, -2.4); slab.castShadow = false; R.add(slab);

    // papan tulis hijau + bingkai kayu + kapur statis di lis bawah
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.35), new THREE.MeshBasicMaterial({ map: boardTex() }));
    board.position.set(-0.85, 2.08, -7.12); R.add(board);
    const frameM = lam("frame42", () => ({ map: planksHD(), color: "#7a5a38" }));
    for (const [fx, fy, fw, fh] of [[-0.85, 2.8, 3.56, 0.09], [-0.85, 1.36, 3.56, 0.09], [-2.6, 2.08, 0.09, 1.53], [0.9, 2.08, 0.09, 1.53]] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.07), frameM);
      fr.position.set(fx, fy, -7.1); fr.castShadow = false; R.add(fr);
    }
    const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    chalk.rotation.z = Math.PI / 2; chalk.position.set(-1.9, 1.42, -7.02); R.add(chalk);
    // lampu kuning di atas papan: batang + 2 bohlam + glow (tanpa cone)
    const barM = new THREE.MeshLambertMaterial({ color: "#2c343c" });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.05), barM);
    bar.position.set(-0.85, 3.02, -6.95); bar.castShadow = false; R.add(bar);
    for (const bx of [-1.55, -0.15]) {
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), barM);
      stem.position.set(bx, 3.12, -7.05); R.add(stem);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.85, 0.55) }));
      bulb.position.set(bx, 2.94, -6.95); R.add(bulb); this.lampBulbs.push(bulb);
    }
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.9, 1.15, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    this.lampGlow.position.set(-0.85, 2.94, -6.9); this.lampGlow.scale.set(3.4, 1.7, 1); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // jendela besar kanan: kaca malam hujan / pagi golden + kusen + hujan rintik
    this.paneNight = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.5), new THREE.MeshBasicMaterial({ color: "#16283e" }));
    this.paneNight.position.set(2.05, 2.05, -7.14); R.add(this.paneNight);
    this.paneMorning = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.5), new THREE.MeshBasicMaterial({ color: "#f7c873" }));
    this.paneMorning.position.set(2.05, 2.05, -7.13); this.paneMorning.visible = false; R.add(this.paneMorning);
    for (const [fx, fy, fw, fh] of [[2.05, 2.84, 1.7, 0.1], [2.05, 1.26, 1.7, 0.1], [1.24, 2.05, 0.1, 1.68], [2.86, 2.05, 0.1, 1.68], [2.05, 2.05, 0.06, 1.5], [2.05, 2.05, 1.55, 0.06]] as const) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.08), frameM);
      fr.position.set(fx, fy, -7.08); fr.castShadow = false; R.add(fr);
    }
    const dropM = new THREE.MeshBasicMaterial({ color: "#9fc4e4", transparent: true, opacity: 0.45 });
    for (let i = 0; i < 42; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06 + (i % 4) * 0.018, 0.005), dropM);
      d.position.set(1.38 + ((i * 37) % 130) / 100, 1.4 + ((i * 53) % 130) / 100, -7.05);
      d.rotation.z = 0.08;
      this.rainDrops.push(d); this.rain.add(d);
    }
    R.add(this.rain);
    // bercak cahaya pagi dari jendela di lantai (ambient outro)
    this.sunPatchMat = new THREE.MeshBasicMaterial({ map: haloTex(), color: new THREE.Color(1.2, 0.8, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    this.sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), this.sunPatchMat);
    this.sunPatch.rotation.x = -Math.PI / 2; this.sunPatch.position.set(1.4, 0.015, -5.4);
    this.sunPatch.layers.set(NOINK); R.add(this.sunPatch);

    // jam dinding kiri + poster angka statis
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ map: clockTex(), transparent: true }));
    clock.position.set(-3.35, 2.65, -7.1); R.add(clock);
    const handM = new THREE.MeshBasicMaterial({ color: "#26221e" });
    this.clockHour = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.01), handM);
    this.clockHour.geometry.translate(0, 0.07, 0); this.clockHour.position.set(-3.35, 2.65, -7.06); R.add(this.clockHour);
    this.clockMin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.23, 0.01), handM);
    this.clockMin.geometry.translate(0, 0.1, 0); this.clockMin.position.set(-3.35, 2.65, -7.05); R.add(this.clockMin);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.1), new THREE.MeshBasicMaterial({ map: ctex("poster42", 256, 340, (g) => {
      g.fillStyle = "#f3e5c3"; g.fillRect(0, 0, 256, 340);
      g.fillStyle = "#a63a4a"; g.font = "bold 92px sans-serif"; g.textAlign = "center";
      g.fillText("123", 128, 120);
      g.fillStyle = "#2f5f5a"; g.fillText("456", 128, 225);
      g.fillStyle = "#c98a2c"; g.fillText("789", 128, 330);
    }) }));
    poster.position.set(-3.35, 1.55, -7.12); R.add(poster);

    // deret meja-bangku murid kayu (satu vanishing point ke papan tulis)
    const deskWood = lam("deskWood42", () => ({ map: planksHD(), color: "#b08d63" }));
    const deskLeg = lam("deskLeg42", () => ({ map: planksHD(), color: "#8a6242" }));
    const studentDesk = (x: number, z: number, book: string | null) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(boxGeo(V(-0.62, 0.68, -0.3), V(0.62, 0.74, 0.3)), deskWood);
      top.castShadow = false; top.receiveShadow = true; g.add(top);
      const seat = new THREE.Mesh(boxGeo(V(-0.62, 0.38, 0.52), V(0.62, 0.44, 0.86)), deskWood);
      seat.castShadow = false; seat.receiveShadow = true; g.add(seat);
      for (const [lx, lz, ly] of [[-0.52, -0.22, 0.68], [0.52, -0.22, 0.68], [-0.52, 0.22, 0.68], [0.52, 0.22, 0.68], [-0.52, 0.6, 0.38], [0.52, 0.6, 0.38], [-0.52, 0.8, 0.38], [0.52, 0.8, 0.38]] as const) {
        const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, ly, lz + 0.04)), deskLeg);
        leg.castShadow = false; g.add(leg);
      }
      if (book) {
        const bk = new THREE.Mesh(boxGeo(V(-0.28, 0.74, -0.14), V(0.02, 0.79, 0.16)), new THREE.MeshLambertMaterial({ color: book }));
        bk.castShadow = false; g.add(bk);
      }
      g.position.set(x, 0, z); R.add(g);
      return g;
    };
    studentDesk(-2.05, -3.35, "#3f6fb5");
    studentDesk(2.15, -3.35, "#a63a4a");
    studentDesk(-2.15, -1.7, null);
    // bangku paling belakang (foreground kanan) — bantal tinggal di sini
    studentDesk(BACK_BENCH.x, BACK_BENCH.z - 0.69, null);

    // meja guru + panel depan + kursi guru di belakangnya
    const tTop = new THREE.Mesh(boxGeo(V(DESK.x - 1.0, 0.72, DESK.z - 0.38), V(DESK.x + 1.0, DESK.topY, DESK.z + 0.38)), deskWood);
    tTop.castShadow = false; tTop.receiveShadow = true; R.add(tTop);
    const tFront = new THREE.Mesh(boxGeo(V(DESK.x - 0.92, 0.06, DESK.z + 0.24), V(DESK.x + 0.92, 0.72, DESK.z + 0.34)), deskWood);
    tFront.castShadow = false; tFront.receiveShadow = true; R.add(tFront);
    for (const lx of [DESK.x - 0.9, DESK.x + 0.9]) {
      const side = new THREE.Mesh(boxGeo(V(lx - 0.05, 0, DESK.z - 0.34), V(lx + 0.05, 0.72, DESK.z + 0.34)), deskLeg);
      side.castShadow = false; R.add(side);
    }
    const chairSeat = new THREE.Mesh(boxGeo(V(-0.95, 0.42, -5.62), V(-0.25, 0.48, -5.12)), deskWood);
    chairSeat.castShadow = false; R.add(chairSeat);
    const chairBack = new THREE.Mesh(boxGeo(V(-0.95, 0.78, -5.66), V(-0.25, 1.08, -5.58)), deskWood);
    chairBack.castShadow = false; R.add(chairBack);
    for (const [lx, lz] of [[-0.88, -5.55], [-0.32, -5.55], [-0.88, -5.18], [-0.32, -5.18]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.035, 0, lz - 0.035), V(lx + 0.035, 0.42, lz + 0.035)), deskLeg);
      leg.castShadow = false; R.add(leg);
    }

    // tumpukan lembar jawaban STATIS di meja + pulpen STATIS di sampingnya
    for (let i = 0; i < 5; i++) {
      const sh = new THREE.Mesh(boxGeo(V(-0.72 + i * 0.012, DESK.topY + i * 0.008, DESK.z - 0.24), V(-0.3 + i * 0.012, DESK.topY + 0.008 + i * 0.008, DESK.z + 0.24)),
        new THREE.MeshLambertMaterial({ color: i === 4 ? "#ffffff" : "#e9e0c8" }));
      sh.castShadow = false; R.add(sh);
    }
    const topSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.48), new THREE.MeshBasicMaterial({ map: paperTex("paper42", false) }));
    topSheet.rotation.x = -Math.PI / 2; topSheet.rotation.z = 0.06;
    topSheet.position.set(-0.48, DESK.topY + 0.052, DESK.z); R.add(topSheet);
    const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), new THREE.MeshBasicMaterial({ color: "#2456c8" }));
    penBody.rotation.z = Math.PI / 2; penBody.rotation.y = -0.5;
    penBody.position.set(-0.08, DESK.topY + 0.025, DESK.z + 0.18); R.add(penBody);
    const penTip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 8), new THREE.MeshBasicMaterial({ color: "#d8dde2" }));
    penTip.rotation.z = Math.PI / 2; penTip.rotation.y = -0.5;
    penTip.position.set(0.07, DESK.topY + 0.025, DESK.z + 0.1); R.add(penTip);
    // lembar jawaban BARU pagi (statis, muncul antar-shot F16)
    this.newSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), new THREE.MeshBasicMaterial({ map: paperTex("paperFresh42", true) }));
    this.newSheet.rotation.x = -Math.PI / 2; this.newSheet.rotation.z = -0.14;
    this.newSheet.position.set(-0.32, DESK.topY + 0.07, DESK.z + 0.02);
    this.newSheet.visible = false; R.add(this.newSheet);

    // bantal kecil STATIS (marun garis krem) — posisi berpindah antar-shot saja
    const pilM = lam("pillow42m", () => ({ map: pillowTex(), color: "#ffffff" }));
    const pil = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), pilM);
    pil.scale.set(0.64, 0.27, 0.5); pil.castShadow = false; pil.receiveShadow = true;
    this.pillow.add(pil);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.01, 6, 32), new THREE.MeshBasicMaterial({ color: "#e8d9b8" }));
    seam.rotation.x = Math.PI / 2; seam.scale.set(0.64, 0.5, 1); this.pillow.add(seam);
    R.add(this.pillow);
  }

  private exprSari(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // tertidur (mata tertutup paksa)
      case 2: return "neutral";
      case 3: return "nervous";
      case 4: return "neutral";
      case 5: return "nervous";
      case 6: return "neutral"; // tertidur di atas bantal
      case 7: return "pained";
      case 8: return "shock";
      case 9: return "shock";
      case 10: return "shock";
      case 11: return "nervous";
      case 12: return "pained";
      case 13: return "nervous";
      case 14: return "relief";
      case 15: return "nervous";
      case 16: return f < 2760 ? "nervous" : "shock";
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI * (light === "golden" ? 1 + 0.03 * Math.sin(t * 1.7) : 1);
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
    const night = light === "night";
    // ambient: lampu kuning berdenyut halus malam, mati pagi; hujan rintik
    // mengalir di kaca malam, berhenti pagi; jam dinding berjalan pelan.
    const pulse = 0.86 + 0.09 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 5.7);
    this.lampGlow.material.opacity = night ? 0.72 * pulse : 0;
    for (const b of this.lampBulbs) b.visible = night;
    this.lampLight.intensity = night ? 9 * pulse : 0;
    this.rain.visible = night;
    if (night) for (let i = 0; i < this.rainDrops.length; i++) {
      const d = this.rainDrops[i];
      const speed = 0.16 + (i % 5) * 0.045;
      d.position.y = 1.38 + (((i * 53) % 130) / 100 - t * speed % 1.32 + 1.32) % 1.32;
    }
    this.paneNight.visible = night; this.paneMorning.visible = !night;
    this.sunPatchMat.opacity = night ? 0 : 0.4 + 0.07 * Math.sin(t * 1.4);
    this.clockMin.rotation.z = -(t * 0.05) % (Math.PI * 2) - 2.4;
    this.clockHour.rotation.z = -5.9 - t * 0.004;
    this.newSheet.visible = id === 16;
    // bantal STATIS per shot: bangku belakang (F2-F5, F13, F15) atau meja
    // guru (F1, F6-F12); F14/F16 bantal di bangku belakang (di luar frame meja)
    const pillowOnDesk = id === 1 || (id >= 6 && id <= 12);
    if (pillowOnDesk) this.pillow.position.set(BENCH.x, DESK.topY + 0.1, DESK.z + 0.05);
    else this.pillow.position.set(BACK_BENCH.x, BACK_BENCH.seatY + 0.12, BACK_BENCH.z);
    this.pillow.rotation.y = pillowOnDesk ? 0.12 : -0.08;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SARI_GURU, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; look?: number; yawOff?: number; bow?: number; eyesClosed?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = opts.eyesClosed ? 1 : lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === TUYUL ? "tuy" : "sar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: q(opts.tilt ?? 0, 4), headTilt: q(opts.headTilt ?? 0, 4), look: q(opts.look ?? 0, 4) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, look: opts.look ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // Lengan anak HANYA 2 lengan tebal terlipat di pangkuan (hideArms —
          // C14, satu lapis saja), tangan di atas pangkuan. Wajah = bodyFront
          // bigEyes: tepat 2 mata besar + kedip C16 (C15).
          p.line([[234, 642], [224, 718], [258, 778]], "#d9c9a8", 23);
          p.line([[366, 642], [376, 718], [342, 778]], "#d9c9a8", 23);
          p.dot(258, 778, 12, "#f0d0a8");
          p.dot(342, 778, 12, "#f0d0a8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(opts.bow ?? 0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    const breathe = 0.008 * Math.sin(t * 1.6);
    const sleepBob = 0.006 * Math.sin(t * 0.9);
    // Bu Sari: duduk di kursi guru di belakang meja (kartu di depan kursi,
    // kaki di bawah meja), berdiri di bangku belakang F5/F13/F15.
    const showSari = true;
    this.sari.mesh.visible = showSari;
    if (showSari) {
      const sitDesk = (expr: Expr, extra: object = {}) =>
        place(this.sari, -0.45, 0.14 + breathe, -4.95, SARI_GURU, expr, 47, { mode: "sit", scale: 0.92, ...extra });
      if (id === 1 || id === 6) {
        // tertidur miring ke arah bantal di meja, mata tertutup
        place(this.sari, -0.18, 0.14 + sleepBob, -4.9, SARI_GURU, this.exprSari(id, f), 47,
          { mode: "sit", scale: 0.92, tilt: 15, headTilt: 7, bow: 0.1, eyesClosed: true });
      } else if (id === 2 || id === 3 || id === 4) {
        sitDesk(this.exprSari(id, f), { tilt: 5, headTilt: 6, look: -0.3 });
      } else if (id === 5) {
        place(this.sari, 1.02, breathe, -1.95, SARI_GURU, this.exprSari(id, f), 47,
          { mode: "stand", scale: 0.92, tilt: 4, look: 0.7, yawOff: 0.25 });
      } else if (id === 7) {
        const wake = smooth((f - 1030) / 70);
        sitDesk(this.exprSari(id, f), { tilt: 13 - 10 * wake, headTilt: 7 - 5 * wake, look: 0.6 * wake });
      } else if (id === 13 || id === 15) {
        place(this.sari, 1.02, breathe, -1.95, SARI_GURU, this.exprSari(id, f), 47,
          { mode: "stand", scale: 0.92, tilt: 3, look: 0.7, yawOff: 0.25 });
      } else if (id === 14) {
        place(this.sari, -0.35, breathe, -4.35, SARI_GURU, this.exprSari(id, f), 47,
          { mode: "stand", scale: 0.92, tilt: 2 });
      } else {
        sitDesk(this.exprSari(id, f), { tilt: id === 12 ? 8 : 3, look: 0.7 });
      }
    }
    // Anak: duduk di atas bantal di meja (F1, F8-F12) kaki menggantung di
    // depan meja; duduk di bantal bangku belakang F13. Selain itu tidak ada.
    const showTuyul = id === 1 || (id >= 8 && id <= 13);
    this.tuyul.mesh.visible = showTuyul;
    if (showTuyul) {
      const sway = 0.01 * Math.sin(t * 0.9); // diam, napas sangat halus
      if (id === 13) {
        place(this.tuyul, BACK_BENCH.x - 0.07, 0.3 + sway, BACK_BENCH.z + 0.32, TUYUL, "neutral", 61,
          { mode: "sit", scale: 0.58, veil: true, hideArms: true, look: -0.4 });
      } else {
        // tatap bantal di bawahnya (F10 awal) lalu bangku belakang (F10 akhir)
        const gaze = id === 10 ? (f < 1705 ? { headTilt: 9, look: -0.2 } : { headTilt: -7, look: 0.9 }) : { look: -0.5 };
        place(this.tuyul, BENCH.x, 0.66 + sway, SIT_Z, TUYUL, "neutral", 61,
          { mode: "sit", scale: 0.58, veil: true, hideArms: true, ...gaze });
      }
    }
    this.pool.flush();
    if (showTuyul) this.tuyul.bind();
    if (showSari) this.sari.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.35, 1.0, -4.6);
      case 3: return this.focus.set(0.6, 1.55, -6.5);
      case 4: return this.focus.set(-0.35, 0.85, -4.7);
      case 5: return this.focus.set(1.7, 0.85, -2.2);
      case 6: return this.focus.set(0.0, 1.0, -4.6);
      case 7: return this.focus.set(-0.45, 1.05, -4.6);
      case 8: return this.focus.set(0.25, 1.05, -4.5);
      case 9: return this.focus.set(0.55, 1.0, -4.3);
      case 10: return this.focus.set(0.7, 0.95, -3.8);
      case 11: return this.focus.set(0.1, 1.05, -4.6);
      case 12: return this.focus.set(-0.5, 1.05, -4.6);
      case 13: return this.focus.set(1.65, 0.8, -2.0);
      case 14: return this.focus.set(0.2, 1.0, -4.7);
      case 15: return this.focus.set(1.8, 0.75, -1.9);
      case 16: return this.focus.set(-0.3, 0.85, -4.7);
      default: return this.focus.set(0.35, 1.05, -4.4);
    }
  }
}
