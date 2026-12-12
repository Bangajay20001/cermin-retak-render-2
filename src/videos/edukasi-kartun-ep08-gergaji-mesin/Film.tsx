import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK, Mood } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep08 edukasi kartun: "Gergaji Mesin untuk Melahirkan".
// TANPA adegan operasi/persalinan grafis: alat di meja, buku, diagram abstrak.
// Kamera DIAM per shot, benda dunia ter-anchor, prop memakai transform tangan.
export const FILM_FRAMES = 2778;
const G = 1560;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// posisi tangan persis matematika lengan Human di kit (prop-anchor rule)
const hand = (x: number, y: number, s: number, side: -1 | 1, angle: number, bend: number, bob = 0, facing: 1 | -1 = 1) => {
  const sx = side * 92, sy = -540 - bob + 26, len = 238;
  const r1 = (angle * Math.PI) / 180, r2 = ((angle + bend) * Math.PI) / 180;
  const ex = sx + Math.sin(r1) * len * 0.52, ey = sy + Math.cos(r1) * len * 0.52;
  const hx = ex + Math.sin(r2) * len * 0.48, hy = ey + Math.cos(r2) * len * 0.48;
  return { x: x + hx * s * facing, y: y + hy * s };
};
const HandDot: React.FC<{ p: { x: number; y: number }; s?: number; skin?: string }> = ({ p, s = 1, skin = "#f2c49b" }) => (
  <g><circle cx={p.x} cy={p.y} r={27 * s} fill={skin} stroke="#fff" strokeWidth={13 * s} />
  <circle cx={p.x} cy={p.y} r={27 * s} fill={skin} stroke={INK} strokeWidth={6 * s} /></g>
);

// ---------- latar ----------
const Vig: React.FC = () => (
  <g><defs><radialGradient id="vig" cx="50%" cy="42%" r="78%">
    <stop offset="58%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.36" />
  </radialGradient></defs><rect width={VW} height={VH} fill="url(#vig)" /></g>
);
const Dust: React.FC<{ f: number; tone?: string }> = ({ f, tone = "#ffe9c4" }) => (
  <g fill={tone}>{Array.from({ length: 26 }, (_, i) => (
    <circle key={i} cx={(hsh(i * 3) * 1080 + f * (0.4 + hsh(i) * 0.7)) % 1080}
      cy={180 + hsh(i * 7) * 1250 + Math.sin(f / 24 + i * 2) * 16} r={3 + hsh(i * 11) * 5} opacity={0.35} />
  ))}</g>
);
const Lamp: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <polygon points={`${x},${y - 70} ${x - 330},${y + 330} ${x + 330},${y + 330}`} fill="#ffdf8a" opacity={0.14 + Math.sin(f / 7) * 0.02} />
    <ellipse cx={x} cy={y + 322} rx={300} ry={34} fill="#ffdf8a" opacity={0.18} />
    <path d={`M ${x - 42},${y} L ${x + 42},${y} L ${x + 26},${y - 58} L ${x - 26},${y - 58} Z`} fill="#b8862e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <ellipse cx={x} cy={y - 92} rx={26} ry={44 + Math.sin(f / 6) * 5} fill="#ffb84d" stroke={INK} strokeWidth={5} />
    <ellipse cx={x} cy={y - 84} rx={12} ry={26} fill="#fff3b0" />
    <rect x={x - 58} y={y} width={116} height={18} rx={8} fill="#8a5f1e" stroke={INK} strokeWidth={5} />
    <rect x={x - 11} y={y + 18} width={22} height={312} fill="#5b4028" stroke={INK} strokeWidth={5} />
    <ellipse cx={x} cy={y + 338} rx={74} ry={16} fill="#5b4028" stroke={INK} strokeWidth={5} />
  </g>
);
// ruang belajar dokter Edinburgh 1780-an: jendela + atap kota + rak buku, semua diam
const Study: React.FC<{ f: number; warm?: boolean }> = ({ f, warm }) => (
  <g>
    <rect width={VW} height={VH} fill={warm ? "#4a3226" : "#33555c"} />
    {Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 160} y={0} width={76} height={1400} fill="#000" opacity={0.09} />)}
    {/* jendela kanan: langit senja + siluet Edinburgh */}
    <g>
      <rect x={700} y={150} width={320} height={560} rx={18} fill="#f7b267" stroke="#5b4028" strokeWidth={22} />
      <circle cx={930} cy={300} r={52} fill="#ffe9a8" />
      <path d="M700,710 L700,560 L770,500 L830,560 L880,470 L940,545 L1020,480 L1020,710 Z" fill="#5a3d5c" />
      <path d="M845,470 L845,390 L880,350 L915,390 L915,470 Z" fill="#4a3150" />
      <rect x={852} y={150} width={16} height={560} fill="#5b4028" /><rect x={700} y={420} width={320} height={16} fill="#5b4028" />
      <polygon points="860,430 380,1400 1080,1400" fill="#ffdf8a" opacity={0.1} />
    </g>
    {/* rak buku kiri */}
    <g>
      <rect x={36} y={170} width={300} height={760} rx={14} fill="#5b4028" stroke={INK} strokeWidth={7} />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x={58 + i * 38} y={212 + row * 248 + (hsh(i + row * 9) * 16)} width={30} height={196 - hsh(i * 3 + row) * 30}
              rx={5} fill={["#a63d40", "#2e6f8e", "#c9973a", "#4f772d", "#7b4b94", "#b5651d", "#38618c"][(i + row * 2) % 7]} stroke={INK} strokeWidth={4} />
          ))}
          <rect x={46} y={424 + row * 248} width={280} height={20} fill="#7a5a38" stroke={INK} strokeWidth={4} />
        </g>
      ))}
    </g>
    {/* lukisan + jam dinding diam */}
    <g><rect x={400} y={190} width={230} height={290} rx={12} fill="#e8dcc0" stroke="#8a5f1e" strokeWidth={16} />
      <circle cx={515} cy={300} r={58} fill="#f2c49b" stroke={INK} strokeWidth={6} />
      <path d="M440,480 Q515,380 590,480 Z" fill="#38618c" stroke={INK} strokeWidth={6} /></g>
    <rect x={0} y={1400} width={VW} height={520} fill="#6e4a2f" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M0,${1460 + i * 78} L1080,${1430 + i * 78}`} stroke="#54371f" strokeWidth={7} />)}
    <ellipse cx={540} cy={1640} rx={470} ry={120} fill="#a63d40" opacity={0.85} />
    <ellipse cx={540} cy={1640} rx={380} ry={88} fill="#c9574f" opacity={0.8} />
    <Dust f={f} />
  </g>
);
// bengkel 1830
const Workshop: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={VW} height={VH} fill="#7a4a35" />
    {Array.from({ length: 12 }, (_, r) => Array.from({ length: 5 }, (_, c) => (
      <rect key={`${r}-${c}`} x={c * 224 + (r % 2) * 110 - 60} y={r * 118} width={204} height={98} rx={8} fill={r % 2 ? "#86543c" : "#7f4f38"} stroke="#5f3826" strokeWidth={5} />
    )))}
    <g><rect x={730} y={140} width={290} height={460} rx={16} fill="#bfe3f2" stroke="#5b4028" strokeWidth={20} />
      <circle cx={940} cy={250} r={44} fill="#ffd94d" stroke={INK} strokeWidth={6} />
      <path d="M730,600 L820,470 L900,560 L1020,450 L1020,600 Z" fill="#4f772d" />
      <rect x={866} y={140} width={14} height={460} fill="#5b4028" /><rect x={730} y={360} width={290} height={14} fill="#5b4028" />
      <polygon points="875,370 420,1400 1080,1400" fill="#fff3b0" opacity={0.12} /></g>
    {/* papan perkakas diam */}
    <g><rect x={50} y={220} width={360} height={520} rx={16} fill="#8a6a44" stroke={INK} strokeWidth={7} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${130 + i * 110} 330)`}>
          <rect x={-12} y={0} width={24} height={170} rx={10} fill="#c9ccd4" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-26} r={30} fill="none" stroke="#c9ccd4" strokeWidth={17} />
        </g>
      ))}
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${150 + i * 150} 580)`}>
          <circle r={52} fill="none" stroke="#e8c33d" strokeWidth={20} strokeDasharray="22 14" />
          <circle r={16} fill="#8a5f1e" stroke={INK} strokeWidth={5} />
        </g>
      ))}</g>
    <rect x={0} y={1400} width={VW} height={520} fill="#5f4630" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M0,${1460 + i * 78} L1080,${1430 + i * 78}`} stroke="#46331f" strokeWidth={7} />)}
    <Dust f={f} />
  </g>
);
// hutan pinus 1920-an berlapis, matahari ter-anchor
const Pine: React.FC<{ x: number; y: number; s: number; tone?: string; f: number }> = ({ x, y, s, tone = "#2e6b3e", f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-22} y={-260} width={44} height={270} rx={12} fill="#6e4a2f" stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M ${-190 + i * 42},${-220 - i * 150} L 0,${-560 - i * 150} L ${190 - i * 42},${-220 - i * 150} Q 0,${-160 - i * 150} ${-190 + i * 42},${-220 - i * 150} Z`}
        fill={mix(tone, "#ffffff", i * 0.09)} stroke={INK} strokeWidth={6} strokeLinejoin="round"
        transform={`rotate(${Math.sin(f / 34 + x) * 0.7} 0 -220)`} />
    ))}
  </g>
);
const Forest: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7ec8f2" /><stop offset="60%" stopColor="#bfe8d8" /><stop offset="100%" stopColor="#e8f2c0" />
    </linearGradient></defs>
    <rect width={VW} height={VH} fill="url(#fsky)" />
    <polygon points="900,240 330,1560 1080,1560" fill="#ffe9a8" opacity={0.16} />
    <ellipse cx={700} cy={1560} rx={420} ry={44} fill="#ffe9a8" opacity={0.25} />
    <circle cx={900} cy={240} r={150} fill="#ffd94d" opacity={0.22} />
    <circle cx={900} cy={240} r={92} fill="#ffd94d" stroke={INK} strokeWidth={7} />
    <g fill="#fff" opacity={0.92}><ellipse cx={240} cy={230} rx={130} ry={46} /><ellipse cx={160} cy={256} rx={84} ry={36} /><ellipse cx={330} cy={256} rx={90} ry={38} /></g>
    <path d="M0,1180 Q300,1020 580,1130 Q850,1010 1080,1120 L1080,1560 L0,1560 Z" fill="#5d9448" opacity={0.75} />
    <Pine x={90} y={1280} s={0.85} tone="#3d7d4a" f={f} /><Pine x={1010} y={1260} s={0.9} tone="#3d7d4a" f={f + 20} />
    <Pine x={300} y={1330} s={0.65} tone="#4c8a52" f={f + 40} /><Pine x={820} y={1340} s={0.6} tone="#4c8a52" f={f + 9} />
    <rect x={0} y={1400} width={VW} height={520} fill="#4f7d38" />
    <path d="M0,1400 L1080,1400 L1080,1480 Q540,1420 0,1480 Z" fill="#5d9448" />
    {Array.from({ length: 46 }, (_, i) => {
      const x = hsh(i * 13) * 1080, y = 1460 + hsh(i * 7) * 400, sway = Math.sin(f / 18 + i) * 8;
      return <path key={i} d={`M ${x},${y} q ${sway},-44 ${sway * 1.6},-72 M ${x + 14},${y} q ${sway + 8},-36 ${sway * 1.6 + 16},-58`}
        stroke="#6fae4e" strokeWidth={7} fill="none" strokeLinecap="round" />;
    })}
    <Dust f={f} tone="#fff8d8" />
  </g>
);
const Table: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 640 }) => (
  <g>
    <ellipse cx={x} cy={y + 250} rx={w / 2 + 30} ry={30} fill="#000" opacity={0.2} />
    <rect x={x - w / 2 + 36} y={y + 40} width={44} height={215} fill="#5b4028" stroke={INK} strokeWidth={6} />
    <rect x={x + w / 2 - 80} y={y + 40} width={44} height={215} fill="#5b4028" stroke={INK} strokeWidth={6} />
    <rect x={x - w / 2} y={y} width={w} height={52} rx={14} fill="#8a5f36" stroke="#fff" strokeWidth={16} />
    <rect x={x - w / 2} y={y} width={w} height={52} rx={14} fill="#8a5f36" stroke={INK} strokeWidth={7} />
    <path d={`M ${x - w / 2 + 30},${y + 26} L ${x + w / 2 - 30},${y + 26}`} stroke="#6e4a2f" strokeWidth={6} strokeDasharray="46 30" />
  </g>
);
const Book: React.FC<{ x: number; y: number; s?: number; cover?: string }> = ({ x, y, s = 1, cover = "#a63d40" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 Q-130,-44 -240,-8 L-240,120 Q-130,84 0,128 Q130,84 240,120 L240,-8 Q130,-44 0,0 Z" fill="#f6ecd4" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
    <path d="M0,0 Q-130,-44 -240,-8 L-240,120 Q-130,84 0,128 Q130,84 240,120 L240,-8 Q130,-44 0,0 Z" fill="#f6ecd4" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M0,0 L0,128" stroke={INK} strokeWidth={6} />
    {[-52, -18, 16, 50].map((dy) => <g key={dy} stroke="#8a7a5c" strokeWidth={7} strokeLinecap="round">
      <path d={`M-205,${dy + 52} Q-110,${dy + 26} -28,${dy + 50}`} fill="none" />
      <path d={`M28,${dy + 50} Q110,${dy + 26} 205,${dy + 52}`} fill="none" /></g>)}
    <path d="M-240,120 Q-130,84 0,128 Q130,84 240,120 L240,146 Q130,110 0,154 Q-130,110 -240,146 Z" fill={cover} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; s?: number; bg?: string; fg?: string }> = ({ x, y, text, s = 1, bg = "#ffd94d", fg = "#3a2a18" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-text.length * 30 - 34} y={-58} width={text.length * 60 + 68} height={116} rx={26} fill={bg} stroke="#fff" strokeWidth={16} />
    <rect x={-text.length * 30 - 34} y={-58} width={text.length * 60 + 68} height={116} rx={26} fill={bg} stroke={INK} strokeWidth={7} />
    <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill={fg}>{text}</text>
  </g>
);
// diagram abstrak jalan lahir: dua lengkung + panah (bukan adegan grafis)
const Diagram: React.FC<{ x: number; y: number; s?: number; widen?: number; label?: string }> = ({ x, y, s = 1, widen = 0, label }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-250} y={-300} width={500} height={600} rx={24} fill="#f6ecd4" stroke="#fff" strokeWidth={20} />
    <rect x={-250} y={-300} width={500} height={600} rx={24} fill="#f6ecd4" stroke={INK} strokeWidth={8} />
    <circle cx={0} cy={-190} r={52} fill="#f2c49b" stroke={INK} strokeWidth={7} />
    <path d={`M ${-70 - widen},-110 Q ${-150 - widen},80 ${-56 - widen},230`} stroke="#a63d40" strokeWidth={34} fill="none" strokeLinecap="round" />
    <path d={`M ${70 + widen},-110 Q ${150 + widen},80 ${56 + widen},230`} stroke="#a63d40" strokeWidth={34} fill="none" strokeLinecap="round" />
    <path d="M0,-96 L0,196" stroke="#2e6f8e" strokeWidth={12} strokeDasharray="24 18" strokeLinecap="round" />
    <path d="M-34,168 L0,224 L34,168" stroke="#2e6f8e" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {widen > 4 && <g stroke="#4f772d" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-120,60 L-196,60 M-168,28 L-202,60 L-168,92" /><path d="M120,60 L196,60 M168,28 L202,60 L168,92" /></g>}
    {label && <text x={0} y={282} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={44} fill="#5b4028">{label}</text>}
  </g>
);
// dokter 1780-an: jas + wig putih (dua lengan dari Human)
const Doctor: React.FC<{
  x: number; y: number; s?: number; mood?: Mood; blink?: number; look?: [number, number];
  coat?: string; skin?: string; armL?: number; armR?: number; elbowL?: number; elbowR?: number;
  walk?: number; facing?: 1 | -1; bob?: number; sweat?: number;
}> = (p) => {
  const s = p.s ?? 1, hy = p.y - 672 * s - (p.bob ?? 0) * s;
  return (
    <g>
      <Human x={p.x} y={p.y} s={s} facing={p.facing} mood={p.mood} blink={p.blink} look={p.look}
        shirt={p.coat ?? "#38618c"} pants="#3a2f4a" hat="none" skin={p.skin}
        armL={p.armL} armR={p.armR} elbowL={p.elbowL} elbowR={p.elbowR} walk={p.walk} bob={p.bob} sweat={p.sweat} />
      {/* wig putih: gulungan samping + atas, tidak menutup mata */}
      <g fill="#e8e4da" stroke={INK} strokeWidth={5}>
        {[-118, -122, -116].map((dx, i) => <circle key={`l${i}`} cx={p.x + dx * s * (p.facing ?? 1)} cy={hy + (-30 + i * 62) * s} r={34 * s} />)}
        {[118, 122, 116].map((dx, i) => <circle key={`r${i}`} cx={p.x + dx * s * (p.facing ?? 1)} cy={hy + (-30 + i * 62) * s} r={34 * s} />)}
        {[-72, -24, 24, 72].map((dx, i) => <circle key={`t${i}`} cx={p.x + dx * s} cy={hy - 108 * s} r={38 * s} />)}
      </g>
      {/* dasi leher putih */}
      <path d={`M ${p.x - 34 * s},${hy + 116 * s} L ${p.x},${hy + 196 * s} L ${p.x + 34 * s},${hy + 116 * s} L ${p.x + 20 * s},${hy + 104 * s} L ${p.x},${hy + 150 * s} L ${p.x - 20 * s},${hy + 104 * s} Z`}
        fill="#fff" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};
// gergaji fleksibel: rantai bergigi melengkung di antara dua tangan + gagang kayu di tangan
const FlexSaw: React.FC<{ a: { x: number; y: number }; b: { x: number; y: number }; sag?: number; shift?: number; s?: number; skin?: string }> =
  ({ a, b, sag = 90, shift = 0, s = 1, skin }) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + sag;
    const pts = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24, u = 1 - t;
      return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y };
    });
    const d = `M ${a.x},${a.y} Q ${mx},${my} ${b.x},${b.y}`;
    return (
      <g>
        <path d={d} stroke="#fff" strokeWidth={34 * s} fill="none" strokeLinecap="round" />
        <path d={d} stroke="#9aa2b0" strokeWidth={19 * s} fill="none" strokeLinecap="round" strokeDasharray={`${16 * s} ${9 * s}`} strokeDashoffset={shift} />
        <path d={d} stroke="#5a6270" strokeWidth={6 * s} fill="none" strokeLinecap="round" strokeDasharray={`${16 * s} ${9 * s}`} strokeDashoffset={shift + 8} />
        {pts.filter((_, i) => i % 2 === 0).map((pt, i) => (
          <path key={i} d={`M ${pt.x - 9 * s},${pt.y + 8 * s} L ${pt.x},${pt.y + 26 * s} L ${pt.x + 9 * s},${pt.y + 8 * s} Z`} fill="#c9ccd4" stroke={INK} strokeWidth={3.5 * s} strokeLinejoin="round" />
        ))}
        {[a, b].map((p, i) => (
          <g key={i}>
            <rect x={p.x - 20 * s} y={p.y - 74 * s} width={40 * s} height={148 * s} rx={19 * s} fill="#a8703a" stroke="#fff" strokeWidth={14 * s} />
            <rect x={p.x - 20 * s} y={p.y - 74 * s} width={40 * s} height={148 * s} rx={19 * s} fill="#a8703a" stroke={INK} strokeWidth={6 * s} />
            <HandDot p={p} s={s} skin={skin} />
          </g>
        ))}
      </g>
    );
  };
// gergaji mesin modern dipegang dua tangan: badan di antara tangan, bilah ke kanan
const Chainsaw: React.FC<{ a: { x: number; y: number }; b: { x: number; y: number }; s?: number; shake?: number; shift?: number; skin?: string }> =
  ({ a, b, s = 1, shake = 0, shift = 0, skin }) => {
    const cx = (a.x + b.x) / 2 + shake, cy = (a.y + b.y) / 2;
    return (
      <g>
        {/* bilah + rantai */}
        <g transform={`translate(${cx + 120 * s} ${cy + 26 * s}) rotate(7)`}>
          <rect x={0} y={-34 * s} width={400 * s} height={68 * s} rx={34 * s} fill="#c9ccd4" stroke="#fff" strokeWidth={16 * s} />
          <rect x={0} y={-34 * s} width={400 * s} height={68 * s} rx={34 * s} fill="#c9ccd4" stroke={INK} strokeWidth={7 * s} />
          <rect x={8 * s} y={-42 * s} width={384 * s} height={84 * s} rx={42 * s} fill="none" stroke="#5a6270" strokeWidth={13 * s} strokeDasharray={`${18 * s} ${11 * s}`} strokeDashoffset={shift} />
          <path d={`M ${36 * s},0 L ${356 * s},0`} stroke="#8a929e" strokeWidth={7 * s} strokeLinecap="round" />
        </g>
        {/* badan mesin */}
        <g transform={`translate(${cx} ${cy})`}>
          <rect x={-150 * s} y={-96 * s} width={300 * s} height={192 * s} rx={44 * s} fill="#e8622c" stroke="#fff" strokeWidth={18 * s} />
          <rect x={-150 * s} y={-96 * s} width={300 * s} height={192 * s} rx={44 * s} fill="#e8622c" stroke={INK} strokeWidth={8 * s} />
          <circle cx={-52 * s} cy={6 * s} r={58 * s} fill="#c44a1e" stroke={INK} strokeWidth={7 * s} />
          <circle cx={-52 * s} cy={6 * s} r={24 * s} fill="#8a929e" stroke={INK} strokeWidth={6 * s} />
          {[-52, -16, 20].map((dy) => <path key={dy} d={`M ${38 * s},${dy * s} L ${118 * s},${dy * s}`} stroke={INK} strokeWidth={9 * s} strokeLinecap="round" opacity={0.55} />)}
          <rect x={-118 * s} y={-140 * s} width={150 * s} height={52 * s} rx={24 * s} fill="#3a3f4a" stroke={INK} strokeWidth={7 * s} />
        </g>
        {/* gagang tepat di tangan + tangan di atasnya */}
        <path d={`M ${a.x},${a.y} Q ${cx - 60 * s},${cy - 150 * s} ${cx + 30 * s},${cy - 96 * s}`} stroke="#3a3f4a" strokeWidth={30 * s} fill="none" strokeLinecap="round" />
        <path d={`M ${b.x},${b.y} L ${cx + 96 * s},${cy - 30 * s}`} stroke="#3a3f4a" strokeWidth={30 * s} fill="none" strokeLinecap="round" />
        <HandDot p={a} s={s} skin={skin} /><HandDot p={b} s={s} skin={skin} />
      </g>
    );
  };
const Bone: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-150,-34 a52,52 0 1,1 34,-62 a52,52 0 1,1 62,34 L150,34 a52,52 0 1,1 -34,62 a52,52 0 1,1 -62,-34 Z"
      fill="#f6ecd4" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
    <path d="M-150,-34 a52,52 0 1,1 34,-62 a52,52 0 1,1 62,34 L150,34 a52,52 0 1,1 -34,62 a52,52 0 1,1 -62,-34 Z"
      fill="#f6ecd4" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
  </g>
);
const Cradle: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(f / 26) * 2.4})`}>
    <path d="M-170,-70 L170,-70 L128,66 Q0,110 -128,66 Z" fill="#b5651d" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
    <path d="M-170,-70 L170,-70 L128,66 Q0,110 -128,66 Z" fill="#b5651d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <ellipse cx={0} cy={-70} rx={170} ry={34} fill="#f6d8e8" stroke={INK} strokeWidth={6} />
    <circle cx={-64} cy={-96} r={42} fill="#f6c9a8" stroke={INK} strokeWidth={6} />
    <circle cx={-78} cy={-104} r={7} fill={INK} /><circle cx={-50} cy={-104} r={7} fill={INK} />
    <path d="M-78,-82 Q-64,-72 -50,-82" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
    <path d="M-110,110 L110,110 M-80,66 L-96,110 M80,66 L96,110" stroke="#8a5f36" strokeWidth={20} strokeLinecap="round" />
  </g>
);
const shot = (i: number, render: (f: number, p: number) => React.ReactNode): ShotDef => ({
  from: i === 0 ? 0 : CUES[i] - 6,
  to: i === 17 ? FILM_FRAMES : CUES[i + 1] - 6,
  render,
});
const bob = (f: number, a = 5) => Math.sin(f / 16) * a;

const shots: ShotDef[] = [
  // 1 hook: dokter memegang gergaji fleksibel, buaian di latar
  shot(0, (f) => {
    const x = 440, y = G + 90, s = 1.12, b = bob(f, 4);
    const aL = -58 + Math.sin(f / 20) * 4, aR = 58 - Math.sin(f / 20) * 4;
    return (<g><Study f={f} warm />
      <g transform={`translate(540 300) scale(${pop(f, 6)})`}><Sign x={0} y={0} text="Edinburgh, 1780-an" s={0.78} /></g>
      <Cradle x={905} y={1020} s={0.68} f={f} />
      <Doctor x={x} y={y} s={s} mood="surprised" blink={blinkAt(f, 1)} look={[0, 8]} bob={b}
        armL={aL} armR={aR} elbowL={-18} elbowR={18} />
      <FlexSaw a={hand(x, y, s, -1, aL, -18, b)} b={hand(x, y, s, 1, aR, 18, b)} sag={120} shift={f * 2} s={s} />
      <Vig /></g>);
  }),
  // 2 lelucon internet tapi nyata: cap NYATA di buku
  shot(1, (f) => {
    const x = 350, y = G + 80, s = 1.05, b = bob(f);
    return (<g><Study f={f} />
      <Table x={720} y={1220} w={620} /><Book x={720} y={1120} s={1.05} />
      <g transform={`translate(720 1060) rotate(-12) scale(${pop(f, 52)})`}>
        <rect x={-190} y={-66} width={380} height={132} rx={20} fill="none" stroke="#c22e2e" strokeWidth={16} />
        <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={92} fill="#c22e2e">NYATA</text>
      </g>
      <Doctor x={x} y={y} s={s} mood="smug" blink={blinkAt(f, 2)} look={[12, 4]} bob={b}
        armL={-96} elbowL={-40} armR={96} elbowR={40} />
      <Lamp x={990} y={1250} f={f} /><Vig /></g>);
  }),
  // 3 Edinburgh 1780-an: dua dokter, satu berjalan masuk searah hadap
  shot(2, (f) => {
    const walkP = eio(ramp(f, 6, 78));
    const x = lerp(150, 400, walkP), walking = walkP < 1;
    return (<g><Study f={f} warm />
      <g transform={`translate(540 300) scale(${pop(f, 8)})`}><Sign x={0} y={0} text="1780-an" s={1.05} /></g>
      <Doctor x={x} y={G + 90} s={1.05} mood="worried" blink={blinkAt(f, 3)} look={[10, 2]}
        walk={walking ? f * 0.34 : 0} armL={-16} armR={16} elbowL={-14} elbowR={-14} />
      <Doctor x={790} y={G + 70} s={1.0} mood="worried" blink={blinkAt(f, 5)} look={[-10, 4]} coat="#7b4b94" skin="#e8b088" bob={bob(f + 30)}
        armL={-30} elbowL={-70} armR={30} elbowR={-70} />
      <Vig /></g>);
  }),
  // 4 masalah: diagram abstrak + dokter cemas (tanpa adegan grafis)
  shot(3, (f) => {
    const x = 330, y = G + 90, s = 1.08, b = bob(f, 4);
    return (<g><Study f={f} />
      {f < 95 ? <Diagram x={770} y={820} s={1.02} label="MACET" /> : <Diagram x={730} y={800} s={1.2} label="MACET" />}
      <Doctor x={x} y={y} s={s} mood="worried" blink={blinkAt(f, 4)} look={[12, -4]} bob={b} sweat={0.9}
        armL={-24} elbowL={-96} armR={88} elbowR={-16} />
      <HandDot p={hand(x, y, s, 1, 88, -16, b)} s={s} />
      <Lamp x={110} y={1250} f={f} /><Vig /></g>);
  }),
  // 5 Aitken & Jeffray merancang: meja blueprint rantai
  shot(4, (f) => {
    if (f < 72) {
      // beat "diremehkan": dokter lain menertawakan gergaji lentur seperti mainan
      const x = 330, y = G + 90, s = 1.06, b = bob(f, 3);
      const aL = -52, aR = 52;
      return (<g><Study f={f} warm />
        <Doctor x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 6)} look={[12, 6]} bob={b}
          armL={aL} armR={aR} elbowL={-16} elbowR={16} />
        <FlexSaw a={hand(x, y, s, -1, aL, -16, b)} b={hand(x, y, s, 1, aR, 16, b)} sag={104} shift={f * 2} s={s} />
        <Doctor x={830} y={G + 80} s={1.02} mood="smug" blink={blinkAt(f, 8)} look={[-12, 8]} coat="#7b4b94" skin="#e8b088"
          bob={Math.abs(Math.sin(f / 6)) * 12} armL={-118 + Math.sin(f / 5) * 16} elbowL={-30} armR={30} elbowR={-86} />
        <g transform={`translate(800 430) scale(${pop(f, 22)})`}><Sign x={0} y={0} text="MAINAN?" s={0.9} bg="#f6d8e8" /></g>
        <Vig /></g>);
    }
    return (<g><Study f={f} warm />
      <Table x={540} y={1240} w={760} />
      <g transform="translate(540 1130)">
        <rect x={-300} y={-120} width={600} height={240} rx={18} fill="#2e5f7a" stroke="#fff" strokeWidth={16} />
        <rect x={-300} y={-120} width={600} height={240} rx={18} fill="#2e5f7a" stroke={INK} strokeWidth={7} />
        <path d={`M-220,${-20 + Math.sin(f / 14) * 6} Q0,110 220,${-20 - Math.sin(f / 14) * 6}`} stroke="#ffe9a8" strokeWidth={15} fill="none" strokeDasharray="20 12" strokeLinecap="round" />
        <rect x={-248} y={-86} width={34} height={120} rx={16} fill="#a8703a" stroke={INK} strokeWidth={5} />
        <rect x={214} y={-86} width={34} height={120} rx={16} fill="#a8703a" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={-66} r={30} fill="none" stroke="#ffe9a8" strokeWidth={8} strokeDasharray="12 9" />
      </g>
      <Doctor x={215} y={G + 60} s={0.98} mood="determined" blink={blinkAt(f, 6)} look={[12, 8]} bob={bob(f)}
        armL={-18} elbowL={-20} armR={74} elbowR={-30} />
      <Doctor x={875} y={G + 60} s={0.98} mood="determined" blink={blinkAt(f, 8)} look={[-12, 8]} coat="#7b4b94" skin="#e8b088" bob={bob(f + 40)}
        armL={-74} elbowL={30} armR={18} elbowR={-20} />
      <Vig /></g>);
  }),
  // 6 close-up rantai bergigi dua gagang kayu
  shot(5, (f) => {
    const x = 540, y = G + 130, s = 1.24, b = bob(f, 3);
    const aL = -72 + Math.sin(f / 18) * 5, aR = 72 - Math.sin(f / 18) * 5;
    return (<g><Study f={f} />
      <Doctor x={x} y={y} s={s} mood="happy" blink={blinkAt(f, 7)} look={[0, 10]} bob={b}
        armL={aL} armR={aR} elbowL={-12} elbowR={12} />
      <FlexSaw a={hand(x, y, s, -1, aL, -12, b)} b={hand(x, y, s, 1, aR, 12, b)} sag={150} shift={f * 3} s={1.3} />
      <g transform={`translate(540 330) scale(${pop(f, 20)})`}><Sign x={0} y={0} text="RANTAI LENTUR" s={0.92} /></g>
      <Vig /></g>);
  }),
  // 7 digerakkan maju-mundur di ruang sempit (diagram balok)
  shot(6, (f) => {
    const x = 400, y = G + 90, s = 1.08, b = bob(f, 3);
    const osc = Math.sin(f / 7) * 13;
    const aL = -46 + osc, aR = 66 + osc;
    return (<g><Study f={f} warm />
      <g>
        <rect x={700} y={560} width={150} height={760} rx={20} fill="#8a929e" stroke="#fff" strokeWidth={16} />
        <rect x={700} y={560} width={150} height={760} rx={20} fill="#8a929e" stroke={INK} strokeWidth={7} />
        <rect x={920} y={560} width={150} height={760} rx={20} fill="#8a929e" stroke="#fff" strokeWidth={16} />
        <rect x={920} y={560} width={150} height={760} rx={20} fill="#8a929e" stroke={INK} strokeWidth={7} />
        <path d="M775,640 L775,1240 M995,640 L995,1240" stroke="#5a6270" strokeWidth={10} strokeDasharray="34 26" />
        <g stroke="#ffd94d" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${800 + Math.sin(f / 7) * 26},500 L ${920 + Math.sin(f / 7) * 26},500 M ${888 + Math.sin(f / 7) * 26},468 L ${928 + Math.sin(f / 7) * 26},500 L ${888 + Math.sin(f / 7) * 26},532`} />
        </g>
      </g>
      <Doctor x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 9)} look={[12, 8]} bob={b}
        armL={aL} armR={aR} elbowL={-20} elbowR={-6} />
      <FlexSaw a={hand(x, y, s, -1, aL, -20, b)} b={hand(x, y, s, 1, aR, -6, b)} sag={70} shift={f * 6} s={s} />
      <Lamp x={110} y={1250} f={f} /><Vig /></g>);
  }),
  // 8 Aitken melebarkan jalan lahir: diagram melebar
  shot(7, (f) => {
    const widen = eio(ramp(f, 26, 86)) * 62;
    return (<g><Study f={f} />
      <Diagram x={700} y={830} s={1.05} widen={widen} label="MELEBAR" />
      <Doctor x={300} y={G + 90} s={1.08} mood="happy" blink={blinkAt(f, 10)} look={[12, -2]} bob={bob(f)}
        armL={-20} elbowL={-24} armR={92} elbowR={-10} />
      <Cradle x={920} y={1420} s={0.66} f={f} />
      <Lamp x={110} y={1250} f={f} /><Vig /></g>);
  }),
  // 9 Jeffray memotong tulang sakit: ikon tulang di meja + rantai
  shot(8, (f) => {
    const x = 360, y = G + 80, s = 1.05, b = bob(f, 3);
    const osc = Math.sin(f / 8) * 9;
    const aL = -38 + osc, aR = 58 + osc;
    return (<g><Study f={f} warm />
      <Table x={760} y={1260} w={580} />
      <Bone x={760} y={1160} s={1.05} rot={-14} />
      <path d="M760,1030 L760,1290" stroke="#c22e2e" strokeWidth={9} strokeDasharray="20 16" strokeLinecap="round" />
      <Doctor x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 11)} look={[12, 10]} bob={b} coat="#7b4b94" skin="#e8b088"
        armL={aL} armR={aR} elbowL={-26} elbowR={-14} />
      <FlexSaw a={hand(x, y, s, -1, aL, -26, b)} b={hand(x, y, s, 1, aR, -14, b)} sag={86} shift={f * 5} s={s} skin="#e8b088" />
      <Vig /></g>);
  }),
  // 10 siapa pertama? dua dokter + tanda tanya + timbangan
  shot(9, (f) => (
    <g><Study f={f} />
      <g transform={`translate(540 560)`}>
        <path d="M0,300 L0,-190" stroke="#8a5f1e" strokeWidth={26} strokeLinecap="round" />
        <g transform={`rotate(${Math.sin(f / 22) * 6} 0 -190)`}>
          <path d="M-300,-190 L300,-190" stroke="#8a5f1e" strokeWidth={22} strokeLinecap="round" />
          {[-300, 300].map((dx) => (
            <g key={dx}><path d={`M${dx},-190 L${dx - 84},-40 M${dx},-190 L${dx + 84},-40`} stroke={INK} strokeWidth={7} />
              <path d={`M${dx - 104},-40 Q${dx},44 ${dx + 104},-40 Z`} fill="#e8c33d" stroke={INK} strokeWidth={7} strokeLinejoin="round" /></g>
          ))}
        </g>
        <path d="M-130,330 L130,330 L86,300 L-86,300 Z" fill="#8a5f1e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      </g>
      <g transform={`translate(540 250) scale(${pop(f, 16)})`}>
        <circle r={72} fill="#ffd94d" stroke="#fff" strokeWidth={16} /><circle r={72} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <text x={0} y={38} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#3a2a18">?</text>
      </g>
      <Doctor x={250} y={G + 80} s={1.02} mood="worried" blink={blinkAt(f, 12)} look={[10, -8]} bob={bob(f)}
        armL={-110} elbowL={-36} armR={26} elbowR={-80} />
      <Doctor x={830} y={G + 80} s={1.02} mood="worried" blink={blinkAt(f, 14)} look={[-10, -8]} coat="#7b4b94" skin="#e8b088" bob={bob(f + 34)}
        armL={-26} elbowL={80} armR={110} elbowR={36} />
      <Vig /></g>
  )),
  // 11 Heine 1830 osteotome engkol di bengkel
  shot(10, (f) => {
    const x = 340, y = G + 90, s = 1.08, b = bob(f, 3);
    const crank = f / 9;
    const aR = 62 + Math.sin(crank) * 17, eR = -34 + Math.cos(crank) * 22;
    const hp = hand(x, y, s, 1, aR, eR, b);
    const hub = { x: 612, y: 1110 };
    return (<g><Workshop f={f} />
      {f < 96 ? <g transform={`translate(540 300) scale(${pop(f, 8)})`}><Sign x={0} y={0} text="1830" s={1.05} /></g> : <g transform={`translate(540 300) scale(${pop(f, 96)})`}><Sign x={0} y={0} text="OSTEOTOME" s={0.95} /></g>}
      <Table x={780} y={1240} w={560} />
      {/* osteotome: kotak + roda gigi + rantai melingkar ke ikon tulang */}
      <g>
        <rect x={590} y={950} width={230} height={250} rx={34} fill="#b8862e" stroke="#fff" strokeWidth={18} />
        <rect x={590} y={950} width={230} height={250} rx={34} fill="#b8862e" stroke={INK} strokeWidth={8} />
        <circle cx={705} cy={1075} r={76} fill="none" stroke="#e8c33d" strokeWidth={30} strokeDasharray="26 16" strokeDashoffset={f * 3} />
        <circle cx={705} cy={1075} r={30} fill="#8a5f1e" stroke={INK} strokeWidth={6} />
        <path d="M820,1010 Q960,960 960,1090 Q960,1210 830,1170" stroke="#9aa2b0" strokeWidth={20} fill="none" strokeDasharray="17 10" strokeDashoffset={f * 6} strokeLinecap="round" />
        <Bone x={960} y={1085} s={0.52} rot={78} />
      </g>
      <Doctor x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 13)} look={[12, 8]} bob={b} coat="#4f772d"
        armL={-22} elbowL={-30} armR={aR} elbowR={eR} />
      {/* engkol: lengan engkol dari hub ke tangan yang menggambar */}
      <path d={`M ${hub.x},${hub.y} L ${hp.x},${hp.y}`} stroke="#3a3f4a" strokeWidth={26} strokeLinecap="round" />
      <circle cx={hub.x} cy={hub.y} r={24} fill="#8a929e" stroke={INK} strokeWidth={6} />
      <rect x={hp.x - 17} y={hp.y - 62} width={34} height={124} rx={17} fill="#a8703a" stroke={INK} strokeWidth={6} />
      <HandDot p={hp} s={s} />
      <Lamp x={110} y={1250} f={f} /><Vig /></g>);
  }),
  // 12 tetap alat bedah, bukan penebang: pohon disilang
  shot(11, (f) => (
    <g><Workshop f={f} />
      <Table x={420} y={1260} w={640} />
      <g>
        <rect x={300} y={990} width={240} height={240} rx={34} fill="#b8862e" stroke="#fff" strokeWidth={18} />
        <rect x={300} y={990} width={240} height={240} rx={34} fill="#b8862e" stroke={INK} strokeWidth={8} />
        <circle cx={420} cy={1110} r={72} fill="none" stroke="#e8c33d" strokeWidth={28} strokeDasharray="25 15" strokeDashoffset={f * 2} />
        <path d="M540,1040 Q660,1000 660,1120 Q660,1230 550,1190" stroke="#9aa2b0" strokeWidth={19} fill="none" strokeDasharray="16 10" strokeDashoffset={f * 4} strokeLinecap="round" />
      </g>
      <Pine x={900} y={1420} s={0.92} f={f} />
      <g transform={`translate(900 880) scale(${pop(f, 34)})`} stroke="#c22e2e" strokeWidth={34} strokeLinecap="round">
        <path d="M-120,-120 L120,120 M120,-120 L-120,120" />
      </g>
      <Doctor x={210} y={G + 70} s={0.98} mood="smug" blink={blinkAt(f, 15)} look={[12, 2]} bob={bob(f)} coat="#4f772d"
        armL={-96} elbowL={-44} armR={96} elbowR={44} />
      <Vig /></g>
  )),
  // 13 paten 1905: dokumen + cap + gelondong kayu
  shot(12, (f) => (
    <g><Workshop f={f} />
      <g transform="translate(470 800) rotate(-3)">
        <rect x={-300} y={-390} width={600} height={780} rx={22} fill="#f6ecd4" stroke="#fff" strokeWidth={20} />
        <rect x={-300} y={-390} width={600} height={780} rx={22} fill="#f6ecd4" stroke={INK} strokeWidth={8} />
        <text x={0} y={-268} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={86} fill="#3a2a18">PATEN</text>
        <text x={0} y={-172} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#a63d40">1905</text>
        <path d="M-190,40 Q0,150 190,40" stroke="#5a6270" strokeWidth={20} fill="none" strokeDasharray="20 12" strokeLinecap="round" />
        <rect x={-226} y={-24} width={36} height={128} rx={17} fill="#a8703a" stroke={INK} strokeWidth={6} />
        <rect x={190} y={-24} width={36} height={128} rx={17} fill="#a8703a" stroke={INK} strokeWidth={6} />
        {[-70, 0, 70].map((dy) => <path key={dy} d={`M-220,${210 + dy} L220,${210 + dy}`} stroke="#b8a888" strokeWidth={13} strokeLinecap="round" />)}
        <g transform={`translate(150 300) rotate(-14) scale(${pop(f, 58)})`}>
          <circle r={96} fill="none" stroke="#2e6f8e" strokeWidth={14} />
          <text x={0} y={22} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={58} fill="#2e6f8e">SAH</text>
        </g>
      </g>
      {/* gelondong kayu */}
      <g transform="translate(880 1330)">
        <rect x={-170} y={-86} width={340} height={172} rx={80} fill="#8a5f36" stroke="#fff" strokeWidth={16} />
        <rect x={-170} y={-86} width={340} height={172} rx={80} fill="#8a5f36" stroke={INK} strokeWidth={7} />
        <ellipse cx={168} cy={0} rx={52} ry={84} fill="#e3c49a" stroke={INK} strokeWidth={7} />
        <ellipse cx={168} cy={0} rx={30} ry={52} fill="none" stroke="#b5651d" strokeWidth={7} />
        <ellipse cx={168} cy={0} rx={13} ry={24} fill="none" stroke="#b5651d" strokeWidth={6} />
      </g>
      <Doctor x={190} y={G + 80} s={0.96} mood="happy" blink={blinkAt(f, 16)} look={[12, -6]} bob={bob(f)} coat="#4f772d"
        armL={-18} elbowL={-24} armR={104} elbowR={-28} />
      <Vig /></g>
  )),
  // 14 mesin praktis 1920-an Jerman: penebang berjalan masuk hutan membawa gergaji
  shot(13, (f) => {
    const walkP = eio(ramp(f, 4, 66));
    const x = lerp(240, 420, walkP), y = G + 90, s = 1.06;
    const walking = walkP < 1;
    const aL = 44, aR = 76;
    return (<g><Forest f={f} />
      <g transform={`translate(400 300) scale(${pop(f, 8)})`}><Sign x={0} y={0} text="1920-an" s={1.0} /></g>
      <Pine x={950} y={1500} s={1.12} f={f} />
      <Human x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 17)} look={[12, 6]}
        shirt="#c22e2e" pants="#2e4a6b" hat="straw" walk={walking ? f * 0.34 : 0}
        armL={aL} armR={aR} elbowL={-38} elbowR={-18} />
      <Chainsaw a={hand(x, y, s, -1, aL, -38)} b={hand(x, y, s, 1, aR, -18)} s={0.92} shake={walking ? Math.sin(f / 3) * 3 : Math.sin(f / 2) * 2} shift={f * 8} />
      <Vig /></g>);
  }),
  // 15 keturunan jauh: garis waktu tiga alat
  shot(14, (f) => (
    <g><Study f={f} warm />
      <path d="M110,760 L970,760" stroke="#ffd94d" strokeWidth={16} strokeLinecap="round" strokeDasharray="4 34" />
      {[190, 540, 890].map((x, i) => (
        <g key={x} transform={`translate(${x} 760) scale(${pop(f, 10 + i * 26)})`}>
          <circle r={150} fill="#f6ecd4" stroke="#fff" strokeWidth={18} />
          <circle r={150} fill="#f6ecd4" stroke={INK} strokeWidth={8} />
        </g>
      ))}
      <g transform={`translate(190 760) scale(${pop(f, 10)})`}>
        <path d="M-92,-26 Q0,66 92,-26" stroke="#5a6270" strokeWidth={17} fill="none" strokeDasharray="15 9" strokeLinecap="round" />
        <rect x={-112} y={-72} width={30} height={104} rx={15} fill="#a8703a" stroke={INK} strokeWidth={5} />
        <rect x={82} y={-72} width={30} height={104} rx={15} fill="#a8703a" stroke={INK} strokeWidth={5} />
      </g>
      <g transform={`translate(540 760) scale(${pop(f, 36)})`}>
        <rect x={-84} y={-84} width={168} height={168} rx={28} fill="#b8862e" stroke={INK} strokeWidth={7} />
        <circle r={52} fill="none" stroke="#e8c33d" strokeWidth={22} strokeDasharray="20 12" strokeDashoffset={f * 3} />
        <path d="M84,-40 Q150,0 84,52" stroke="#9aa2b0" strokeWidth={16} fill="none" strokeDasharray="14 9" strokeDashoffset={f * 5} />
      </g>
      <g transform={`translate(890 760) scale(${pop(f, 62)})`}>
        <rect x={-118} y={-62} width={170} height={124} rx={34} fill="#e8622c" stroke={INK} strokeWidth={7} />
        <rect x={44} y={-24} width={118} height={48} rx={24} fill="#c9ccd4" stroke={INK} strokeWidth={6} />
        <rect x={44} y={-30} width={118} height={60} rx={30} fill="none" stroke="#5a6270" strokeWidth={10} strokeDasharray="14 9" strokeDashoffset={f * 7} />
      </g>
      {[190, 540, 890].map((x, i) => (
        <text key={x} x={x} y={990} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={56} fill="#ffe9a8">
          {["1780-an", "1830", "1920-an"][i]}
        </text>
      ))}
      <Doctor x={340} y={G + 90} s={1.04} mood="happy" blink={blinkAt(f, 18)} look={[8, -10]} bob={bob(f)}
        armL={-24} elbowL={-30} armR={118} elbowR={-24} />
      <Human x={760} y={G + 90} s={1.04} mood="happy" blink={blinkAt(f, 20)} look={[-8, -10]}
        shirt="#c22e2e" pants="#2e4a6b" hat="straw" armL={-118} elbowL={24} armR={24} elbowR={-30} />
      <Vig /></g>
  )),
  // 16 rantai bergigi berputar: close-up bilah gergaji mesin
  shot(15, (f) => {
    const x = 300, y = G + 110, s = 1.16, b = bob(f, 3);
    const aL = 40, aR = 74;
    return (<g><Forest f={f} />
      <Pine x={1010} y={1520} s={1.2} f={f} />
      <Human x={x} y={y} s={s} mood="determined" blink={blinkAt(f, 19)} look={[12, 8]} bob={b}
        shirt="#c22e2e" pants="#2e4a6b" hat="straw" armL={aL} armR={aR} elbowL={-40} elbowR={-16} />
      <Chainsaw a={hand(x, y, s, -1, aL, -40, b)} b={hand(x, y, s, 1, aR, -16, b)} s={1.14}
        shake={Math.sin(f / 1.6) * 3.4} shift={f * 16} />
      {/* serbuk kayu di beat */}
      <g fill="#e3c49a">{Array.from({ length: 22 }, (_, i) => {
        const t = ((f * 2 + i * 17) % 60) / 60;
        return <circle key={i} cx={900 + t * 150 * Math.cos(i * 2.4)} cy={1180 + t * 190} r={5 + hsh(i) * 6} opacity={1 - t} />;
      })}</g>
      <Vig /></g>);
  }),
  // 17 penutup: pohon tumbang aman menjauh + buaian kecil pengingat asal-usul
  shot(16, (f) => {
    const x = 330, y = G + 90, s = 1.08, b = bob(f, 3);
    const aL = 42, aR = 74;
    const fall = eio(ramp(f, 52, 118)) * 74;
    return (<g><Forest f={f} />
      {/* tunggul diam ter-anchor */}
      <g transform="translate(880 1560)">
        <rect x={-58} y={-120} width={116} height={128} rx={16} fill="#8a5f36" stroke={INK} strokeWidth={7} />
        <ellipse cx={0} cy={-120} rx={58} ry={20} fill="#e3c49a" stroke={INK} strokeWidth={6} />
        <ellipse cx={0} cy={-120} rx={30} ry={11} fill="none" stroke="#b5651d" strokeWidth={5} />
      </g>
      <g transform={`rotate(${fall} 880 1440)`}><Pine x={880} y={1440} s={1.18} f={f} /></g>
      <Human x={x} y={y} s={s} mood="surprised" blink={blinkAt(f, 21)} look={[12, -6]} bob={b}
        shirt="#c22e2e" pants="#2e4a6b" hat="straw" armL={aL} armR={aR} elbowL={-40} elbowR={-16} />
      <Chainsaw a={hand(x, y, s, -1, aL, -40, b)} b={hand(x, y, s, 1, aR, -16, b)} s={0.98}
        shake={f < 52 ? Math.sin(f / 1.8) * 3 : 0} shift={f < 52 ? f * 14 : 52 * 14} />
      <g transform={`translate(180 420) scale(${pop(f, 96)})`}>
        <circle r={118} fill="#f6d8e8" stroke="#fff" strokeWidth={16} />
        <circle r={118} fill="#f6d8e8" stroke={INK} strokeWidth={7} />
      </g>
      <g transform={`translate(180 450) scale(${pop(f, 96) * 0.52})`}><Cradle x={0} y={0} s={1} f={f} /></g>
      <Vig /></g>);
  }),
  // 18 penutup debat komentar
  shot(17, (f) => (
    <g><Forest f={f} />
      <g transform={`translate(540 330) scale(${pop(f, 30)})`}><Sign x={0} y={0} text="DEBAT YUK" s={1.05} /></g>
      <Doctor x={300} y={G + 90} s={1.06} mood="happy" blink={blinkAt(f, 22)} look={[12, -4]} bob={bob(f)}
        armL={-24} elbowL={-30} armR={104} elbowR={-36} />
      <Human x={780} y={G + 90} s={1.06} mood="surprised" blink={blinkAt(f, 24)} look={[-12, -4]}
        shirt="#c22e2e" pants="#2e4a6b" hat="straw" armL={-104} elbowL={36} armR={24} elbowR={-30} />
      <Cradle x={540} y={1400} s={0.72} f={f} />
      <Vig /></g>
  )),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#33555c" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} y={1290} />
    </AbsoluteFill>
  );
};
