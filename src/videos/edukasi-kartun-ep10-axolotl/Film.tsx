import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, BigEyes, Mouth, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep10 edukasi kartun: "Hewan yang Menumbuhkan Otaknya" (axolotl).
// Visual saja; audio premix voice/voice.mp3 di-mux farm. Kamera DIAM per shot,
// benda dunia (perahu/pohon/tangki lab/bangunan) ter-anchor diam, axolotl
// berenang melewatinya searah hadap, bayangan kontak di dasar.
export const FILM_FRAMES = 2785;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;
const PINK = "#ffb7c9", PINKD = "#f28bab", GILL = "#ff5d8f", CREAM = "#ffe3ec";

// ---------- AXOLOTL sisi (berenang) ----------
// Origin = tengah badan. facing 1 = kepala ke kanan. legGrow 0..1 kaki depan atas tumbuh.
const AxoSide: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; f: number; mood?: "happy" | "sad" | "neutral" | "surprised";
  legGrow?: number; ghostLeg?: boolean; glow?: "brain" | "heart" | "spine" | "none"; blink?: number; sad?: boolean;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, f = p.f;
  const bob = Math.sin(f / 16) * 12;
  const tailSway = Math.sin(f / 9) * 26;
  const gillSway = Math.sin(f / 11) * 10;
  const paddle = Math.sin(f / 8) * 16;
  const grow = p.legGrow ?? 1;
  const leg = (hx: number, hy: number, ang: number, len: number, tone: string, toes = true) => {
    const ex = hx + Math.cos(ang) * len, ey = hy + Math.sin(ang) * len;
    return (
      <g strokeLinecap="round" fill="none">
        <path d={`M ${hx},${hy} Q ${(hx + ex) / 2},${(hy + ey) / 2 + 14} ${ex},${ey}`} stroke="#fff" strokeWidth={40} />
        <path d={`M ${hx},${hy} Q ${(hx + ex) / 2},${(hy + ey) / 2 + 14} ${ex},${ey}`} stroke={tone} strokeWidth={26} />
        {toes && [-0.5, 0, 0.5].map((a, i) => (
          <path key={i} d={`M ${ex},${ey} l ${Math.cos(ang + a) * 30},${Math.sin(ang + a) * 30}`} stroke={tone} strokeWidth={13} />
        ))}
      </g>
    );
  };
  return (
    <g transform={`translate(${p.x} ${p.y + bob}) scale(${s * fc} ${s})`}>
      {/* ekor + sirip */}
      <path d={`M -190,0 Q -330,${-70 + tailSway} -430,${10 + tailSway * 1.4} Q -320,${86 + tailSway} -185,44 Z`}
        fill={mix(PINK, "#ff8fb3", 0.55)} stroke="#fff" strokeWidth={22} strokeLinejoin="round" opacity={0.95} />
      <path d={`M -190,0 Q -330,${-70 + tailSway} -430,${10 + tailSway * 1.4} Q -320,${86 + tailSway} -185,44 Z`}
        fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d={`M -210,6 Q -320,${tailSway} -408,${12 + tailSway * 1.4}`} stroke={PINKD} strokeWidth={10} fill="none" strokeLinecap="round" />
      {/* kaki belakang + depan bawah (jauh) */}
      {leg(-120, 78, 2.25 + paddle / 60, 105, PINKD)}
      {leg(120, 84, 1.15 - paddle / 60, 100, PINKD)}
      {/* badan */}
      <ellipse cx={-10} cy={10} rx={235} ry={128} fill={PINK} stroke="#fff" strokeWidth={26} />
      <ellipse cx={-10} cy={10} rx={235} ry={128} fill={PINK} stroke={INK} strokeWidth={8} />
      <ellipse cx={-30} cy={66} rx={170} ry={56} fill={CREAM} opacity={0.85} />
      <ellipse cx={-70} cy={-58} rx={120} ry={40} fill="#fff" opacity={0.35} />
      {p.glow === "spine" && (
        <g>
          <path d="M 150,-38 Q -20,-66 -210,-6" stroke="#ffe330" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.95} />
          {[-160, -90, -20, 50, 115].map((cx, i) => <circle key={i} cx={cx} cy={-44 + Math.abs(cx) / 14} r={17} fill="#fff3a0" stroke="#e8a33d" strokeWidth={5} />)}
        </g>
      )}
      {p.glow === "heart" && (
        <g transform={`translate(88 26) scale(${1 + Math.sin(f / 6) * 0.1})`}>
          <circle r={72} fill="#ff8fb3" opacity={0.35} />
          <path d="M0,44 C -64,-6 -44,-58 0,-30 C 44,-58 64,-6 0,44 Z" fill="#ff3d6e" stroke="#fff" strokeWidth={12} strokeLinejoin="round" />
          <path d="M0,44 C -64,-6 -44,-58 0,-30 C 44,-58 64,-6 0,44 Z" fill="#ff3d6e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
      )}
      {/* kaki depan atas: yang tumbuh kembali */}
      {p.ghostLeg && (
        <g opacity={0.55} strokeDasharray="12 10">
          <path d="M 150,66 Q 196,128 238,168" stroke="#7dd8ff" strokeWidth={26} fill="none" strokeLinecap="round" />
        </g>
      )}
      {grow > 0.03
        ? leg(150, 66, 0.95 + paddle / 70, 40 + grow * 92, PINK, grow > 0.55)
        : <circle cx={162} cy={78} r={24} fill={PINK} stroke={INK} strokeWidth={6} />}
      {grow > 0.03 && grow < 0.99 && (
        <g fill="#fff3a0">
          {[0, 1, 2, 3].map((i) => {
            const a = f / 12 + i * 1.57, rr = 62 + Math.sin(f / 7 + i) * 12;
            const cx = 150 + Math.cos(0.95) * (40 + grow * 92) + Math.cos(a) * rr * 0.7;
            const cy = 66 + Math.sin(0.95) * (40 + grow * 92) + Math.sin(a) * rr * 0.55;
            return <path key={i} d={`M ${cx},${cy - 20} l 6,14 l 14,6 l -14,6 l -6,14 l -6,-14 l -14,-6 l 14,-6 Z`} opacity={0.9} />;
          })}
        </g>
      )}
      {/* insang berbulu (3 tangkai per sisi, bergoyang) */}
      {[0, 1, 2].map((i) => {
        const bx = 196, by = -58 + i * 52, sway = gillSway * (1 + i * 0.25);
        const ex = bx - 118, ey = by - 62 + i * 44 + sway;
        return (
          <g key={i} strokeLinecap="round" fill="none">
            <path d={`M ${bx},${by} Q ${bx - 70},${by - 30 + sway} ${ex},${ey}`} stroke="#fff" strokeWidth={34} />
            <path d={`M ${bx},${by} Q ${bx - 70},${by - 30 + sway} ${ex},${ey}`} stroke={GILL} strokeWidth={20} />
            {Array.from({ length: 6 }, (_, k) => {
              const t = 0.25 + k * 0.13, px = bx + (ex - bx) * t, py = by + (ey - by) * t;
              return <path key={k} d={`M ${px},${py} q ${-16 - k * 2},${-26 + sway * 0.4} ${-34 - k * 3},${-30 + sway * 0.5}`} stroke={mix(GILL, "#ffffff", 0.25)} strokeWidth={9} />;
            })}
          </g>
        );
      })}
      {/* kepala */}
      <ellipse cx={238} cy={-16} rx={148} ry={122} fill={PINK} stroke="#fff" strokeWidth={26} />
      <ellipse cx={238} cy={-16} rx={148} ry={122} fill={PINK} stroke={INK} strokeWidth={8} />
      <ellipse cx={196} cy={-78} rx={74} ry={34} fill="#fff" opacity={0.4} />
      {p.glow === "brain" && (
        <g transform="translate(222 -74)">
          <circle r={66} fill="#ffd9ec" opacity={0.55} />
          <path d="M-46,18 a30,30 0 1,1 14,-54 a34,34 0 1,1 52,-6 a28,28 0 1,1 22,44 q-44,20 -88,16 Z"
            fill="#ff8fc7" stroke="#c94f8d" strokeWidth={7} strokeLinejoin="round" />
          <path d="M-30,-16 q18,-14 34,0 M-8,14 q20,-10 36,4" stroke="#c94f8d" strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* mata besar */}
      <ellipse cx={292} cy={-34} rx={34} ry={42 * (p.blink ?? 1)} fill="#fff" stroke={INK} strokeWidth={7} />
      {(p.blink ?? 1) > 0.25 && <g><circle cx={300} cy={-30} r={19} fill={INK} /><circle cx={307} cy={-39} r={7} fill="#fff" /></g>}
      <path d={p.sad ? "M 258,-92 q 34,-16 66,-4" : "M 258,-96 q 34,-20 68,-8"} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
      {/* senyum khas axolotl */}
      {p.mood === "surprised"
        ? <ellipse cx={348} cy={36} rx={17} ry={22} fill="#8a3550" stroke={INK} strokeWidth={6} />
        : <path d={p.sad ? "M 292,58 Q 330,36 366,52" : "M 288,34 Q 332,74 372,30"} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />}
      <ellipse cx={252} cy={38} rx={26} ry={15} fill="#ff8fb3" opacity={0.65} />
      <circle cx={366} cy={-2} r={6} fill={INK} opacity={0.7} />
    </g>
  );
};

// ---------- AXOLOTL depan (close-up) ----------
const AxoFront: React.FC<{ x: number; y: number; s?: number; f: number; mood?: "happy" | "sad" | "surprised" | "neutral"; brain?: boolean }> =
  ({ x, y, s = 1, f, mood = "happy", brain }) => {
    const bob = Math.sin(f / 16) * 10;
    return (
      <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
        {/* badan + ekor bawah */}
        <path d="M-150,150 Q0,110 150,150 Q190,330 60,430 Q0,462 -60,430 Q-190,330 -150,150 Z" fill={PINK} stroke="#fff" strokeWidth={26} strokeLinejoin="round" />
        <path d="M-150,150 Q0,110 150,150 Q190,330 60,430 Q0,462 -60,430 Q-190,330 -150,150 Z" fill={PINK} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <ellipse cx={0} cy={290} rx={96} ry={120} fill={CREAM} opacity={0.9} />
        {/* dua lengan kecil melambai pelan */}
        {[-1, 1].map((side) => {
          const wave = Math.sin(f / 10 + (side > 0 ? 0 : 2)) * 14;
          return (
            <g key={side} strokeLinecap="round" fill="none">
              <path d={`M ${side * 140},210 Q ${side * 235},${250 + wave} ${side * 268},${196 + wave}`} stroke="#fff" strokeWidth={52} />
              <path d={`M ${side * 140},210 Q ${side * 235},${250 + wave} ${side * 268},${196 + wave}`} stroke={PINK} strokeWidth={36} />
              {[-18, 0, 18].map((o, i) => (
                <path key={i} d={`M ${side * 268},${196 + wave} l ${side * 34},${o - 12}`} stroke={PINK} strokeWidth={15} />
              ))}
            </g>
          );
        })}
        {/* insang dua sisi */}
        {[-1, 1].map((side) => [0, 1, 2].map((i) => {
          const bx = side * 205, by = -96 + i * 78, sway = Math.sin(f / 11 + i + side) * 12;
          const ex = side * 348, ey = by - 66 + i * 58 + sway;
          return (
            <g key={`${side}-${i}`} strokeLinecap="round" fill="none">
              <path d={`M ${bx},${by} Q ${side * 300},${by - 36 + sway} ${ex},${ey}`} stroke="#fff" strokeWidth={42} />
              <path d={`M ${bx},${by} Q ${side * 300},${by - 36 + sway} ${ex},${ey}`} stroke={GILL} strokeWidth={26} />
              {Array.from({ length: 6 }, (_, k) => {
                const t = 0.25 + k * 0.13, px = bx + (ex - bx) * t, py = by + (ey - by) * t;
                return <path key={k} d={`M ${px},${py} q ${side * 20},${-30 + sway * 0.4} ${side * 44},${-34 + sway * 0.5}`} stroke={mix(GILL, "#ffffff", 0.25)} strokeWidth={11} />;
              })}
            </g>
          );
        }))}
        {/* kepala bulat besar */}
        <ellipse cx={0} cy={0} rx={252} ry={208} fill={PINK} stroke="#fff" strokeWidth={28} />
        <ellipse cx={0} cy={0} rx={252} ry={208} fill={PINK} stroke={INK} strokeWidth={9} />
        <ellipse cx={-92} cy={-118} rx={110} ry={48} fill="#fff" opacity={0.4} />
        {brain && (
          <g transform="translate(0 -128)">
            <circle r={84} fill="#ffd9ec" opacity={0.6} />
            <path d="M-58,24 a38,38 0 1,1 18,-68 a42,42 0 1,1 64,-8 a34,34 0 1,1 28,54 q-56,26 -110,22 Z"
              fill="#ff8fc7" stroke="#c94f8d" strokeWidth={8} strokeLinejoin="round" />
            <path d="M-38,-20 q22,-18 42,0 M-10,18 q24,-12 44,4" stroke="#c94f8d" strokeWidth={7} fill="none" strokeLinecap="round" />
          </g>
        )}
        <BigEyes x={0} y={-16} gap={88} r={56} look={[6, 2]} blink={blinkAt(f, 3)} mood={mood === "neutral" ? "neutral" : mood} />
        <Mouth x={0} y={86} mood={mood === "neutral" ? "happy" : mood} w={110} />
        <ellipse cx={-158} cy={64} rx={40} ry={22} fill="#ff8fb3" opacity={0.7} />
        <ellipse cx={158} cy={64} rx={40} ry={22} fill="#ff8fb3" opacity={0.7} />
      </g>
    );
  };

// ---------- latar ----------
const Defs: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
    </linearGradient>
    <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
      <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.32" />
    </radialGradient>
  </defs>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Bubbles: React.FC<{ f: number; n?: number; y0?: number; y1?: number }> = ({ f, n = 30, y0 = 200, y1 = 1750 }) => (
  <g fill="none" stroke="#dff6ff" strokeWidth={4}>
    {Array.from({ length: n }, (_, i) => {
      const span = y1 - y0;
      const y = y1 - mod(hsh(i * 7 + 2) * span + f * (1.6 + (i % 4) * 0.55), span);
      const x = 40 + hsh(i * 3 + 1) * 1000 + Math.sin(f / 18 + i * 2) * 14;
      const r = 5 + (i % 4) * 4;
      return <g key={i} opacity={0.35 + (i % 3) * 0.18}><circle cx={x} cy={y} r={r} /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.28} fill="#fff" stroke="none" /></g>;
    })}
  </g>
);
const Plants: React.FC<{ f: number; base?: number; tone?: string; front?: boolean }> = ({ f, base = 1760, tone = "#1f9d6b", front }) => (
  <g strokeLinecap="round" fill="none">
    {Array.from({ length: front ? 12 : 18 }, (_, i) => {
      const x = (i / ((front ? 12 : 18) - 1)) * 1180 - 50 + (hsh(i * 11 + (front ? 5 : 0)) - 0.5) * 60;
      const h = (front ? 300 : 430) * (0.65 + hsh(i * 5) * 0.6);
      const sway = Math.sin(f / 22 + i * 1.3) * 26;
      return (
        <g key={i}>
          <path d={`M ${x},${base} Q ${x + sway * 0.4},${base - h * 0.55} ${x + sway},${base - h}`} stroke={tone} strokeWidth={front ? 20 : 15} opacity={front ? 0.95 : 0.8} />
          <path d={`M ${x + 26},${base} Q ${x + 26 - sway * 0.3},${base - h * 0.4} ${x + 26 - sway * 0.7},${base - h * 0.72}`} stroke={mix(tone, "#ffffff", 0.22)} strokeWidth={front ? 15 : 11} opacity={0.85} />
        </g>
      );
    })}
  </g>
);
const SandyBottom: React.FC<{ y?: number; tone?: string }> = ({ y = 1680, tone = "#e8d29a" }) => (
  <g>
    <path d={`M0,${y} Q 270,${y - 56} 540,${y - 18} Q 810,${y + 22} 1080,${y - 34} L1080,1920 L0,1920 Z`} fill={tone} />
    {Array.from({ length: 34 }, (_, i) => (
      <ellipse key={i} cx={hsh(i * 13) * 1080} cy={y + 40 + hsh(i * 7) * 190} rx={14 + hsh(i) * 34} ry={7} fill="#000" opacity={0.1} />
    ))}
    {[120, 880, 560].map((x, i) => (
      <g key={i} transform={`translate(${x} ${y + 26})`}>
        <path d="M-96,26 Q-80,-42 0,-52 Q86,-40 96,26 Z" fill="#8a97a8" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <ellipse cx={-26} cy={-26} rx={34} ry={13} fill="#c3cedd" opacity={0.8} />
      </g>
    ))}
  </g>
);
// bawah air: kerucut cahaya matahari dari permukaan (diam ter-anchor) + kolam cahaya di dasar
const Underwater: React.FC<{ f: number; id: string; dark?: boolean }> = ({ f, id, dark }) => (
  <g>
    <Defs id={id} top={dark ? "#0d5e7d" : "#19a7c9"} mid={dark ? "#0a4a68" : "#0f7fa8"} bot={dark ? "#06334d" : "#0a5d84"} />
    <rect width={VW} height={VH} fill={`url(#${id})`} />
    <polygon points="700,-40 900,-40 1180,1720 420,1720" fill="#fff7c4" opacity={0.13} />
    <polygon points="180,-40 300,-40 560,1720 60,1720" fill="#fff7c4" opacity={0.09} />
    <ellipse cx={760} cy={1710} rx={430} ry={54} fill="#fff7c4" opacity={0.16} />
    {Array.from({ length: 8 }, (_, i) => (
      <path key={i} d={`M ${i * 150 - 40},64 q 60,-30 120,0 q 60,30 120,0`} stroke="#bff0ff" strokeWidth={9} fill="none" opacity={0.5} strokeLinecap="round" />
    ))}
    <Plants f={f} base={1740} tone={dark ? "#14684a" : "#1f9d6b"} />
    <SandyBottom tone={dark ? "#c9b183" : "#e8d29a"} />
  </g>
);
// perahu trajinera warna-warni ter-anchor
const Boat: React.FC<{ x: number; y: number; s?: number; hull?: string; canopy?: string }> = ({ x, y, s = 1, hull = "#e84d7d", canopy = "#ffd94d" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={86} rx={330} ry={26} fill="#000" opacity={0.18} />
    <path d="M-340,0 L340,0 L272,84 L-272,84 Z" fill={hull} stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
    <path d="M-340,0 L340,0 L272,84 L-272,84 Z" fill={hull} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-340,0 L340,0 L322,30 L-322,30 Z" fill={mix(hull, "#ffffff", 0.3)} />
    {[-240, -120, 0, 120, 240].map((fx, i) => (
      <g key={i}><circle cx={fx} cy={56} r={17} fill={["#ffd94d", "#fff", "#7dd8ff", "#ffb7c9", "#a8e063"][i]} stroke={INK} strokeWidth={4} /><circle cx={fx} cy={56} r={6} fill="#e87a2d" /></g>
    ))}
    <g stroke={INK} strokeWidth={10} strokeLinecap="round"><path d="M-250,0 L-250,-150 M250,0 L250,-150" /></g>
    <path d="M-320,-150 Q0,-300 320,-150 L320,-116 Q0,-248 -320,-116 Z" fill={canopy} stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
    <path d="M-320,-150 Q0,-300 320,-150 L320,-116 Q0,-248 -320,-116 Z" fill={canopy} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    {[-220, -110, 0, 110, 220].map((fx, i) => (
      <circle key={i} cx={fx} cy={-168 - Math.cos(fx / 220 * 1.2) * 34} r={15} fill={["#ff5d8f", "#fff", "#ff8a3d", "#fff", "#ff5d8f"][i]} stroke={INK} strokeWidth={4} />
    ))}
    <rect x={-190} y={-92} width={380} height={52} rx={14} fill="#fff7e8" stroke={INK} strokeWidth={6} />
    <text x={0} y={-54} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={44} fill="#8a3550">XOCHIMILCO</text>
  </g>
);
const Tree: React.FC<{ x: number; y: number; s?: number; f: number; tone?: string }> = ({ x, y, s = 1, f, tone = "#2e9d5b" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 Q-10,-170 4,-300" stroke="#7a5a38" strokeWidth={40} fill="none" strokeLinecap="round" />
    <path d="M0,-210 Q-90,-280 -150,-270 M2,-260 Q90,-330 155,-315" stroke="#7a5a38" strokeWidth={24} fill="none" strokeLinecap="round" />
    {[-160, -70, 20, 110, 175].map((cx, i) => (
      <ellipse key={i} cx={cx + Math.sin(f / 28 + i * 2) * 5} cy={-330 - (i % 2) * 46} rx={104} ry={66} fill={tone} opacity={0.95} />
    ))}
    {[-110, 0, 95].map((cx, i) => (
      <ellipse key={i} cx={cx + Math.sin(f / 24 + i) * 5} cy={-386 - (i % 2) * 30} rx={76} ry={46} fill={mix(tone, "#ffffff", 0.2)} opacity={0.92} />
    ))}
  </g>
);
// kanal permukaan + bawah air (split): matahari/perahu/pohon/chinampa diam ter-anchor
const Canal: React.FC<{ f: number; id: string; sunset?: boolean; dry?: boolean; narrow?: boolean }> = ({ f, id, sunset, dry, narrow }) => {
  const wl = narrow ? 1180 : 980; // garis air
  return (
    <g>
      <Defs id={id} top={sunset ? "#3a4a7d" : "#2f9be8"} mid={sunset ? "#e87a4d" : "#8fd8ff"} bot={sunset ? "#ffd98a" : "#eaf9ff"} />
      <rect width={VW} height={VH} fill={`url(#${id})`} />
      {/* matahari ter-anchor + kerucut + kolam cahaya di air */}
      <polygon points={`880,230 ${880 - 520},${wl} ${880 + 220},${wl}`} fill="#ffe9a8" opacity={0.14} />
      <ellipse cx={720} cy={wl + 26} rx={380} ry={36} fill="#ffe9a8" opacity={0.25} />
      <circle cx={880} cy={230} r={148} fill="#ffd94d" opacity={0.2} />
      <circle cx={880} cy={230} r={90} fill={sunset ? "#ffb84d" : "#ffd94d"} stroke={INK} strokeWidth={7} />
      <circle cx={852} cy={200} r={18} fill="#fff3b0" opacity={0.9} />
      <g fill="#fff" opacity={0.92}>
        <ellipse cx={230} cy={220} rx={118} ry={42} /><ellipse cx={152} cy={238} rx={78} ry={32} /><ellipse cx={312} cy={238} rx={84} ry={34} />
        <ellipse cx={560} cy={140} rx={84} ry={30} /><ellipse cx={630} cy={154} rx={60} ry={24} />
      </g>
      {/* chinampa: pulau kebun berlapis */}
      <path d={`M0,${wl - 210} L430,${wl - 210} L470,${wl} L0,${wl} Z`} fill={dry ? "#b98d4e" : "#3fae62"} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M1080,${wl - 260} L700,${wl - 260} L650,${wl} L1080,${wl} Z`} fill={dry ? "#a87f42" : "#2e9d5b"} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {!dry && [0, 1, 2, 3].map((i) => (
        <g key={i} stroke="#1f7a45" strokeWidth={9} strokeLinecap="round">
          <path d={`M ${40 + i * 96},${wl - 196} q 10,-52 26,-72 M ${64 + i * 96},${wl - 196} q -4,-48 -22,-68`} fill="none" />
          <circle cx={52 + i * 96} cy={wl - 272} r={15} fill={["#ff5d8f", "#ffd94d", "#ff8a3d", "#fff"][i]} stroke={INK} strokeWidth={4} />
        </g>
      ))}
      <Tree x={120} y={wl - 196} s={0.78} f={f} tone={dry ? "#8a7a3f" : "#2e9d5b"} />
      <Tree x={972} y={wl - 246} s={0.66} f={f} tone={dry ? "#7d6e38" : "#27854e"} />
      {/* air kanal + bawah air */}
      <rect x={0} y={wl} width={VW} height={VH - wl} fill={sunset ? "#14607f" : "#1293b8"} />
      <rect x={0} y={wl} width={VW} height={VH - wl} fill="#0a5d84" opacity={0.35} />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M ${i * 165 - 30},${wl + 8} q 55,-22 110,0 q 55,22 110,0`} stroke="#bff0ff" strokeWidth={8} fill="none" opacity={0.55} strokeLinecap="round" />
      ))}
      <Plants f={f} base={1760} tone={dry ? "#5d7d3c" : "#1f9d6b"} />
      <SandyBottom />
      <Boat x={540} y={wl - 66} s={0.92} hull={dry ? "#b85d7d" : "#e84d7d"} canopy={dry ? "#d9b84d" : "#ffd94d"} />
    </g>
  );
};
// laboratorium modern: tangki + lampu diam ter-anchor
const Lab: React.FC<{ f: number; id: string }> = ({ f, id }) => (
  <g>
    <Defs id={id} top="#d9ecf7" mid="#b8dcef" bot="#8fc3dd" />
    <rect width={VW} height={VH} fill={`url(#${id})`} />
    {/* jendela + matahari kecil ter-anchor */}
    <rect x={720} y={120} width={300} height={380} rx={18} fill="#aee3ff" stroke="#fff" strokeWidth={16} />
    <rect x={720} y={120} width={300} height={380} rx={18} fill="#aee3ff" stroke={INK} strokeWidth={7} />
    <circle cx={936} cy={212} r={46} fill="#ffd94d" stroke={INK} strokeWidth={6} />
    <path d="M870,120 L870,500 M720,310 L1020,310" stroke="#fff" strokeWidth={12} />
    {/* papan grafik */}
    <rect x={60} y={130} width={430} height={330} rx={18} fill="#ffffff" stroke={INK} strokeWidth={7} />
    <path d="M110,400 L200,320 L280,350 L370,230 L450,190" stroke="#ff5d8f" strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {[110, 200, 280, 370, 450].map((x, i) => <circle key={i} cx={x} cy={[400, 320, 350, 230, 190][i]} r={13} fill="#2f9be8" stroke={INK} strokeWidth={4} />)}
    <g stroke="#c9d8e4" strokeWidth={6}><path d="M100,250 L460,250 M100,320 L460,320 M100,390 L460,390" /></g>
    {/* lampu lab ter-anchor + kerucut + kolam cahaya di meja */}
    <polygon points="540,150 300,1330 800,1330" fill="#fff3a0" opacity={0.16} />
    <ellipse cx={550} cy={1336} rx={330} ry={40} fill="#fff3a0" opacity={0.3} />
    <path d="M540,0 L540,110" stroke={INK} strokeWidth={12} />
    <path d="M440,190 L640,190 L586,104 L494,104 Z" fill="#ffd94d" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
    <path d="M440,190 L640,190 L586,104 L494,104 Z" fill="#ffd94d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <circle cx={540} cy={196} r={30} fill="#fff7c4" stroke={INK} strokeWidth={6} />
    {/* lantai + meja */}
    <rect x={0} y={1420} width={VW} height={500} fill="#7fb2cc" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${i * 200},1420 L ${i * 200 - 80},1920`} stroke="#6a9db8" strokeWidth={8} />)}
    <rect x={70} y={1326} width={940} height={52} rx={14} fill="#5b7d94" stroke={INK} strokeWidth={7} />
    <rect x={130} y={1378} width={44} height={330} fill="#4a6a80" stroke={INK} strokeWidth={6} />
    <rect x={906} y={1378} width={44} height={330} fill="#4a6a80" stroke={INK} strokeWidth={6} />
    {/* tangki kaca ter-anchor di meja */}
    <rect x={210} y={760} width={660} height={566} rx={30} fill="#bff0ff" opacity={0.4} stroke="#fff" strokeWidth={20} />
    <rect x={210} y={760} width={660} height={566} rx={30} fill="none" stroke={INK} strokeWidth={8} />
    <path d="M226,830 q 80,-26 160,0 q 80,26 160,0 q 80,-26 160,0 q 80,26 148,0" stroke="#dff6ff" strokeWidth={10} fill="none" opacity={0.8} strokeLinecap="round" />
    <ellipse cx={540} cy={1296} rx={300} ry={30} fill="#e8d29a" />
    <Plants f={f} base={1310} tone="#1f9d6b" />
    {/* labu kimia di meja */}
    {[140, 940].map((x, i) => (
      <g key={i} transform={`translate(${x} 1326)`}>
        <path d="M-18,-150 L18,-150 L18,-92 L62,0 L-62,0 L-18,-92 Z" fill={i ? "#a8e063" : "#ff8fc7"} opacity={0.85} stroke="#fff" strokeWidth={12} strokeLinejoin="round" />
        <path d="M-18,-150 L18,-150 L18,-92 L62,0 L-62,0 L-18,-92 Z" fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={-16} cy={-34 + Math.sin(f / 8 + i * 3) * 6} r={10} fill="#fff" opacity={0.8} />
        <circle cx={18} cy={-58 + Math.cos(f / 9 + i) * 6} r={8} fill="#fff" opacity={0.8} />
      </g>
    ))}
  </g>
);
const Label: React.FC<{ x: number; y: number; text: string; scale: number; fill?: string; fs?: number }> =
  ({ x, y, text, scale, fill = "#fff7e8", fs = 64 }) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-text.length * fs * 0.34 - 34} y={-fs * 0.78} width={text.length * fs * 0.68 + 68} height={fs * 1.56} rx={26} fill={fill} stroke="#fff" strokeWidth={16} />
      <rect x={-text.length * fs * 0.34 - 34} y={-fs * 0.78} width={text.length * fs * 0.68 + 68} height={fs * 1.56} rx={26} fill={fill} stroke={INK} strokeWidth={8} />
      <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={fs} fill="#3a2a18">{text}</text>
    </g>
  );
const Sparkles: React.FC<{ f: number; cx: number; cy: number; r?: number; n?: number }> = ({ f, cx, cy, r = 300, n = 8 }) => (
  <g fill="#fff3a0">
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + f / 40, rr = r * (0.82 + Math.sin(f / 9 + i * 2) * 0.16);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.72, sc = 0.7 + Math.sin(f / 6 + i * 1.7) * 0.35;
      return <path key={i} transform={`translate(${x} ${y}) scale(${sc})`} d="M0,-30 l8,22 l22,8 l-22,8 l-8,22 l-8,-22 l-22,-8 l22,-8 Z" opacity={0.92} />;
    })}
  </g>
);
const DNA: React.FC<{ x: number; y: number; h: number; f: number; s?: number }> = ({ x, y, h, f, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {Array.from({ length: 26 }, (_, i) => {
      const t = i / 25, yy = -h / 2 + t * h, ph = t * Math.PI * 5 + f / 26;
      const x1 = Math.sin(ph) * 92, x2 = -x1;
      return (
        <g key={i}>
          <path d={`M ${x1},${yy} L ${x2},${yy}`} stroke="#7dd8ff" strokeWidth={11} strokeLinecap="round" opacity={0.85} />
          <circle cx={x1} cy={yy} r={21} fill="#ff5d8f" stroke="#fff" strokeWidth={7} />
          <circle cx={x2} cy={yy} r={21} fill="#ffd94d" stroke="#fff" strokeWidth={7} />
        </g>
      );
    })}
  </g>
);
const SCI = { shirt: "#ffffff", pants: "#3a6ea8", hat: "none" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});

const shots: ShotDef[] = [
  // 1 hook: close-up depan, otak bercahaya
  shot(0, (f) => (
    <g>
      <Underwater f={f} id="a1" />
      <AxoFront x={540} y={760} s={1.12} f={f} mood="happy" brain />
      <Sparkles f={f} cx={540} cy={620} r={380} />
      <Label x={540} y={252} text="Xochimilco, Meksiko" scale={pop(f, 10)} fs={70} fill="#fff7e8" />
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a1" />
    </g>
  )),
  // 2 kanal Xochimilco: axolotl berenang ke kanan melewati perahu diam
  shot(1, (f) => {
    const x = lerp(240, 760, eio(ramp(f, 0, 128)));
    return (
      <g>
        <Canal f={f} id="a2" />
        <Human x={172} y={778} s={0.5} shirt="#e87a2d" pants="#3a6ea8" hat="straw" mood="smug" blink={blinkAt(f, 21)} look={[10, 8]} armR={118} elbowR={-18} armL={-30} />
        <Label x={560} y={330} text="cuma hewan kecil?" scale={pop(f, 40)} fs={58} fill="#ffffff" />
        <ellipse cx={x} cy={1648} rx={270} ry={30} fill="#000" opacity={0.2} />
        <AxoSide x={x} y={1330} s={0.86} f={f} blink={blinkAt(f, 2)} />
        <Bubbles f={f} y0={1030} /><Vig id="a2" />
      </g>
    );
  }),
  // 3 wajah senyum + insang berbulu close-up
  shot(2, (f) => (
    <g>
      <Underwater f={f} id="a3" />
      <AxoFront x={540} y={790} s={1.22} f={f} mood="happy" />
      {[0, 1, 2].map((i) => (
        <path key={i} transform={`translate(${150 + i * 390} ${330 + Math.sin(f / 12 + i * 2) * 16}) scale(${pop(f, 30 + i * 22)})`}
          d="M0,34 C -52,-8 -34,-50 0,-26 C 34,-50 52,-8 0,34 Z" fill="#ff5d8f" stroke="#fff" strokeWidth={10} strokeLinejoin="round" />
      ))}
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a3" />
    </g>
  )),
  // 4 tidak pernah dewasa: kecil + besar bentuk sama, berenang searah
  shot(3, (f) => {
    const x = lerp(300, 700, eio(ramp(f, 0, 150)));
    return (
      <g>
        <Underwater f={f} id="a4" />
        <ellipse cx={x} cy={1560} rx={300} ry={32} fill="#000" opacity={0.2} />
        <AxoSide x={x} y={1080} s={0.95} f={f} blink={blinkAt(f, 4)} />
        <AxoSide x={x - 330} y={1400} s={0.5} f={f + 30} blink={blinkAt(f, 9)} />
        <Label x={540} y={330} text="selalu muda" scale={pop(f, 46)} />
        <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a4" />
      </g>
    );
  }),
  // 5 kaki hilang, tidak panik: tangki lab, kaki kecil + bayangan putus-putus (tanpa luka)
  shot(4, (f) => (
    <g>
      <Lab f={f} id="a5" />
      <ellipse cx={540} cy={1288} rx={250} ry={24} fill="#000" opacity={0.18} />
      <AxoSide x={540} y={1040} s={0.78} f={f} legGrow={0.12} ghostLeg blink={blinkAt(f, 5)} />
      <Bubbles f={f} n={18} y0={800} y1={1300} /><Vig id="a5" />
    </g>
  )),
  // 6 sel kembali muda: sel-sel bercahaya berkumpul di kaki kecil
  shot(5, (f) => (
    <g>
      <Lab f={f} id="a6" />
      <ellipse cx={500} cy={1288} rx={250} ry={24} fill="#000" opacity={0.18} />
      <AxoSide x={500} y={1040} s={0.78} f={f} legGrow={0.22} blink={blinkAt(f, 6)} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + f / 30;
        const rr = lerp(300, 96, eio(ramp(f, 8, 96))) + Math.sin(f / 8 + i) * 10;
        const cx = 648 + Math.cos(a) * rr, cy = 1128 + Math.sin(a) * rr * 0.78;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={30} fill="#a8e063" opacity={0.9} stroke="#fff" strokeWidth={7} />
            <circle cx={cx} cy={cy} r={12} fill="#2e9d5b" />
          </g>
        );
      })}
      <Sparkles f={f} cx={648} cy={1128} r={150} n={6} />
      <Bubbles f={f} n={16} y0={800} y1={1300} /><Vig id="a6" />
    </g>
  )),
  // 7 blastema
  shot(6, (f) => (
    <g>
      <Lab f={f} id="a7" />
      <ellipse cx={500} cy={1288} rx={250} ry={24} fill="#000" opacity={0.18} />
      <AxoSide x={500} y={1040} s={0.78} f={f} legGrow={0.34} blink={blinkAt(f, 7)} />
      <g transform={`translate(676 1146) scale(${pop(f, 14) * (1 + Math.sin(f / 7) * 0.05)})`}>
        <circle r={86} fill="#a8e063" opacity={0.4} />
        {[[0, 0, 44], [-42, 22, 32], [40, 26, 34], [-24, -34, 30], [30, -30, 32], [0, 44, 30]].map(([cx, cy, r], i) => (
          <g key={i}><circle cx={cx} cy={cy} r={r} fill="#b8ec7d" stroke="#fff" strokeWidth={8} /><circle cx={cx} cy={cy} r={r * 0.42} fill="#2e9d5b" /></g>
        ))}
      </g>
      <Label x={540} y={560} text="BLASTEMA" scale={pop(f, 52)} fill="#e6ffd9" />
      <Bubbles f={f} n={16} y0={800} y1={1300} /><Vig id="a7" />
    </g>
  )),
  // 8 kaki tumbuh lengkap dalam shot (tulang, otot, saraf, kulit)
  shot(7, (f) => {
    const grow = lerp(0.34, 1, eio(ramp(f, 16, 138)));
    return (
      <g>
        <Underwater f={f} id="a8" />
        <ellipse cx={520} cy={1560} rx={310} ry={34} fill="#000" opacity={0.2} />
        <AxoSide x={520} y={1020} s={1.0} f={f} legGrow={grow} blink={blinkAt(f, 8)} />
        {["tulang", "otot", "saraf", "kulit"].map((t, i) => (
          <Label key={t} x={168 + i * 248} y={360} text={t} scale={pop(f, 34 + i * 28)} fs={52}
            fill={["#ffffff", "#ffd9d9", "#fff3a0", "#ffe3ec"][i]} />
        ))}
        <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a8" />
      </g>
    );
  }),
  // 9 tanpa bekas luka, minggu sampai bulan
  shot(8, (f) => (
    <g>
      <Underwater f={f} id="a9" />
      <ellipse cx={520} cy={1560} rx={310} ry={34} fill="#000" opacity={0.2} />
      <AxoSide x={520} y={1040} s={1.0} f={f} legGrow={1} blink={blinkAt(f, 10)} />
      <g transform={`translate(856 430) scale(${pop(f, 24)})`}>
        <circle r={74} fill="#7dd87d" stroke="#fff" strokeWidth={15} />
        <circle r={74} fill="#7dd87d" stroke={INK} strokeWidth={8} />
        <path d="M-40,2 L-10,34 L46,-36" stroke="#fff" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Label x={430} y={430} text="minggu → bulan" scale={pop(f, 56)} fs={58} />
      <Sparkles f={f} cx={700} cy={1160} r={150} n={6} />
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a9" />
    </g>
  )),
  // 10 sumsum tulang belakang + retina
  shot(9, (f) => (
    <g>
      <Underwater f={f} id="a10" />
      <ellipse cx={470} cy={1560} rx={300} ry={32} fill="#000" opacity={0.2} />
      <AxoSide x={470} y={1060} s={0.96} f={f} glow="spine" blink={blinkAt(f, 11)} />
      <g transform={`translate(872 420) scale(${pop(f, 58)})`}>
        <circle r={128} fill="#fff" stroke="#fff" strokeWidth={18} />
        <circle r={128} fill="#fff" stroke={INK} strokeWidth={8} />
        <circle r={76} fill="#7dd8ff" stroke={INK} strokeWidth={7} />
        <circle r={36} fill={INK} /><circle cx={-24} cy={-28} r={14} fill="#fff" />
        <path d="M-96,64 Q0,116 96,64" stroke="#ff5d8f" strokeWidth={13} fill="none" strokeLinecap="round" />
      </g>
      <Label x={330} y={420} text="sumsum + retina" scale={pop(f, 30)} fs={56} />
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a10" />
    </g>
  )),
  // 11 jantung dibangun ulang
  shot(10, (f) => (
    <g>
      <Underwater f={f} id="a11" />
      <ellipse cx={520} cy={1560} rx={310} ry={34} fill="#000" opacity={0.2} />
      <AxoSide x={520} y={1040} s={1.0} f={f} glow="heart" blink={blinkAt(f, 12)} />
      <Sparkles f={f} cx={608} cy={1066} r={190} n={7} />
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a11" />
    </g>
  )),
  // 12 neuron otak baru berfungsi
  shot(11, (f) => (
    <g>
      <Underwater f={f} id="a12" dark />
      <AxoFront x={540} y={830} s={1.08} f={f} mood="surprised" brain />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + f / 46;
        const x = 540 + Math.cos(a) * 400, y = 700 + Math.sin(a) * 300;
        const on = ramp(f, 18 + i * 7, 30 + i * 7);
        return (
          <g key={i} opacity={0.25 + on * 0.75}>
            <path d={`M 540,700 L ${x},${y}`} stroke="#7dd8ff" strokeWidth={6} opacity={0.6} />
            <circle cx={x} cy={y} r={17 + on * 9} fill="#ffe330" stroke="#fff" strokeWidth={6} />
          </g>
        );
      })}
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#0f5d3e" /><Vig id="a12" />
    </g>
  )),
  // 13 batasnya: otak baru tidak persis sama
  shot(12, (f) => (
    <g>
      <Underwater f={f} id="a13" />
      <AxoFront x={540} y={920} s={0.94} f={f} mood="neutral" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${540 + side * 252} 400) scale(${pop(f, side < 0 ? 20 : 44)})`}>
          <path d={side < 0
            ? "M-70,30 a46,46 0 1,1 22,-82 a50,50 0 1,1 76,-10 a40,40 0 1,1 34,64 q-66,32 -132,28 Z"
            : "M-64,36 a42,42 0 1,1 30,-74 a56,56 0 1,1 62,-22 a36,36 0 1,1 40,58 q-60,40 -132,38 Z"}
            fill="#ff8fc7" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
          <path d={side < 0
            ? "M-70,30 a46,46 0 1,1 22,-82 a50,50 0 1,1 76,-10 a40,40 0 1,1 34,64 q-66,32 -132,28 Z"
            : "M-64,36 a42,42 0 1,1 30,-74 a56,56 0 1,1 62,-22 a36,36 0 1,1 40,58 q-60,40 -132,38 Z"}
            fill="#ff8fc7" stroke="#c94f8d" strokeWidth={7} strokeLinejoin="round" />
        </g>
      ))}
      <text x={540} y={452} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={110} fill="#ffe330" stroke={INK} strokeWidth={3}
        opacity={ramp(f, 62, 76)}>≠</text>
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a13" />
    </g>
  )),
  // 14 genom raksasa 10x manusia
  shot(13, (f) => (
    <g>
      <Lab f={f} id="a14" />
      <DNA x={400} y={920} h={880} f={f} s={1.15} />
      <Human x={800} y={1330} s={0.52} {...SCI} mood="surprised" blink={blinkAt(f, 13)} look={[-10, -8]} armL={-128} elbowL={-24} armR={40} />
      <Label x={400} y={330} text="genom 10× manusia" scale={pop(f, 40)} fs={60} fill="#e3f4ff" />
      <Vig id="a14" />
    </g>
  )),
  // 15 ilmuwan dunia mempelajari (dua manusia, tepat dua lengan)
  shot(14, (f) => (
    <g>
      <Lab f={f} id="a15" />
      <ellipse cx={540} cy={1288} rx={250} ry={24} fill="#000" opacity={0.18} />
      <AxoSide x={540} y={1040} s={0.78} f={f} blink={blinkAt(f, 14)} />
      <Human x={150} y={1730} s={0.72} {...SCI} mood="happy" blink={blinkAt(f, 15)} look={[10, -6]} armR={104} elbowR={-30} armL={-24} />
      <Human x={936} y={1730} s={0.72} facing={-1} {...SCI} mood="surprised" blink={blinkAt(f, 16)} look={[-10, -6]} armR={118} elbowR={-70} armL={-24} />
      <g transform={`translate(540 420) scale(${pop(f, 34)})`}>
        <circle r={104} fill="#2f9be8" stroke="#fff" strokeWidth={15} />
        <circle r={104} fill="#2f9be8" stroke={INK} strokeWidth={8} />
        <path d="M-70,-40 q40,-30 74,-6 q-16,36 -52,34 q-34,-2 -22,-28 Z M28,26 q44,-16 66,14 q-20,34 -58,26 q-30,-10 -8,-40 Z M-58,48 q30,-8 40,18 q-22,24 -46,8 q-12,-16 6,-26 Z" fill="#3fae62" />
        <ellipse cx={0} cy={0} rx={104} ry={38} fill="none" stroke="#bff0ff" strokeWidth={6} opacity={0.8} />
      </g>
      <Label x={540} y={208} text="laboratorium berjalan" scale={pop(f, 66)} fs={58} fill="#e6ffd9" />
      <Bubbles f={f} n={16} y0={800} y1={1300} /><Vig id="a15" />
    </g>
  )),
  // 16 terancam punah di alam liar
  shot(15, (f) => {
    const x = lerp(660, 430, eio(ramp(f, 0, 130)));
    return (
      <g>
        <Canal f={f} id="a16" sunset />
        <ellipse cx={x} cy={1648} rx={240} ry={28} fill="#000" opacity={0.2} />
        <AxoSide x={x} y={1350} s={0.8} facing={-1} f={f} sad mood="sad" blink={blinkAt(f, 17)} />
        <g transform={`translate(856 470) scale(${pop(f, 44)})`}>
          <polygon points="0,-96 88,62 -88,62" fill="#ffd94d" stroke="#fff" strokeWidth={15} strokeLinejoin="round" />
          <polygon points="0,-96 88,62 -88,62" fill="#ffd94d" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <text x={0} y={44} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={96} fill="#3a2a18">!</text>
        </g>
        <Bubbles f={f} y0={1030} /><Vig id="a16" />
      </g>
    );
  }),
  // 17 bisa menumbuhkan segalanya kecuali rumahnya
  shot(16, (f) => (
    <g>
      <Canal f={f} id="a17" dry />
      <ellipse cx={540} cy={1648} rx={260} ry={30} fill="#000" opacity={0.2} />
      <AxoSide x={540} y={1340} s={0.86} f={f} sad mood="sad" blink={blinkAt(f, 18)} />
      <g transform={`translate(540 470) scale(${pop(f, 50)})`} opacity={1 - ramp(f, 78, 118) * 0.72}>
        <path d="M-110,70 L-110,-30 L0,-118 L110,-30 L110,70 Z" fill="#fff7e8" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
        <path d="M-110,70 L-110,-30 L0,-118 L110,-30 L110,70 Z" fill="#fff7e8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <polygon points="-138,-26 0,-140 138,-26 104,-26 0,-104 -104,-26" fill="#e84d4d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d="M-24,70 L-24,6 Q0,-16 24,6 L24,70 Z" fill="#7dd8ff" stroke={INK} strokeWidth={6} />
      </g>
      <Bubbles f={f} y0={1030} /><Vig id="a17" />
    </g>
  )),
  // 18 kanal menyusut, kota membesar (bangunan diam ter-anchor, senja)
  shot(17, (f) => {
    const x = lerp(330, 690, eio(ramp(f, 0, 170)));
    return (
      <g>
        <Defs id="a18" top="#3a4a7d" mid="#e87a4d" bot="#ffd98a" />
        <rect width={VW} height={VH} fill="url(#a18)" />
        <circle cx={180} cy={300} r={76} fill="#ffb84d" stroke={INK} strokeWidth={7} />
        <polygon points="180,300 60,1180 560,1180" fill="#ffe9a8" opacity={0.13} />
        {/* gedung kota ter-anchor */}
        {[[40, 560, 210], [262, 400, 190], [650, 470, 200], [862, 330, 190]].map(([bx, bh, bw], i) => (
          <g key={i}>
            <rect x={bx} y={1180 - bh} width={bw} height={bh} fill={["#5b6e8c", "#4a5d7d", "#64779a", "#42536f"][i]} stroke={INK} strokeWidth={7} />
            {Array.from({ length: 18 }, (_, k) => (
              <rect key={k} x={bx + 24 + (k % 3) * 58} y={1180 - bh + 34 + Math.floor(k / 3) * 74} width={34} height={42}
                fill={(k + i) % 3 === 0 ? "#ffe9a8" : "#2c3a52"} opacity={0.95} />
            ))}
          </g>
        ))}
        <rect x={0} y={1180} width={VW} height={740} fill="#0f6d94" />
        <rect x={0} y={1180} width={VW} height={740} fill="#0a5d84" opacity={0.35} />
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M ${i * 165 - 30},1188 q 55,-22 110,0 q 55,22 110,0`} stroke="#bff0ff" strokeWidth={8} fill="none" opacity={0.5} strokeLinecap="round" />
        ))}
        <Plants f={f} base={1760} tone="#5d7d3c" />
        <SandyBottom tone="#c9b183" />
        <Boat x={300} y={1114} s={0.62} hull="#b85d7d" canopy="#d9b84d" />
        <ellipse cx={x} cy={1648} rx={240} ry={28} fill="#000" opacity={0.2} />
        <AxoSide x={x} y={1400} s={0.78} f={f} sad mood="sad" blink={blinkAt(f, 19)} />
        <Bubbles f={f} y0={1220} /><Vig id="a18" />
      </g>
    );
  }),
  // 19 penutup debat (amandemen ricks clips)
  shot(18, (f) => (
    <g>
      <Underwater f={f} id="a19" />
      <AxoFront x={540} y={920} s={0.98} f={f} mood="happy" />
      <Label x={272} y={400} text="TIM MENIRU" scale={pop(f, 36)} fs={56} fill="#e6ffd9" />
      <Label x={808} y={400} text="TIM ALAM" scale={pop(f, 86)} fs={56} fill="#e3f4ff" />
      <g transform={`translate(540 620) scale(${pop(f, 130)})`}>
        <circle r={62} fill="#ffd94d" stroke="#fff" strokeWidth={14} />
        <circle r={62} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={88} fill="#3a2a18">?</text>
      </g>
      <Bubbles f={f} /><Plants f={f} base={1830} front tone="#157a4e" /><Vig id="a19" />
    </g>
  )),
];
// Cut lebih sering (±2-3 dtk, amandemen): shot panjang dibelah dua, paruh kedua
// framing lebih dekat (kamera tetap DIAM per sub-shot, kontinuitas animasi utuh).
const cutShots: ShotDef[] = shots.flatMap((s) => {
  const dur = s.to - s.from;
  if (dur <= 115) return [s];
  const half = Math.floor(dur / 2);
  return [
    { from: s.from, to: s.from + half, render: s.render },
    { from: s.from + half, to: s.to, render: (f: number, p: number) => (
      <g transform="translate(-65 -115) scale(1.12)">{s.render(f + half, p)}</g>
    ) },
  ];
});

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f7fa8" }}>
      <Shots f={f} shots={cutShots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
