import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, eout, pop, keys, clamp01, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, VOICE_END } from "./words";

// Ep5 "Cokelat Meleleh Melahirkan Microwave" — visual only, audio premixed in voice/voice.mp3
// Line start frames: 12 131 274 371 492 562 680 776 861 949 1066 1166 1245 1352 1468 1570, voice end 1672
export const FILM_FRAMES = 1738;
const G = 1500; // ground

const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const Dust: React.FC<{ f: number; c?: string }> = ({ f, c = "#ffe9c4" }) => (
  <g fill={c}>{Array.from({ length: 30 }, (_, i) => (
    <circle key={i} cx={((i * 173 + f * (0.3 + (i % 5) * 0.1)) % 1140) - 30}
      cy={260 + ((i * 211 + Math.sin(f / 40 + i) * 24) % 1080)} r={1.6 + (i % 3)} opacity={0.07 + (i % 4) * 0.04} />
  ))}</g>
);

const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig5" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.8" />
    </radialGradient>
    <linearGradient id="labWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3d4a63" /><stop offset="55%" stopColor="#2c3750" /><stop offset="100%" stopColor="#222b40" />
    </linearGradient>
    <linearGradient id="dayWin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#bfe0f2" /><stop offset="100%" stopColor="#e8f3e2" />
    </linearGradient>
    <linearGradient id="cone5" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.32" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool5" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.36" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow5" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.6" /><stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="kitchenNight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1d2a4a" /><stop offset="100%" stopColor="#141d33" />
    </linearGradient>
    <linearGradient id="shopDay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#8fc3e8" /><stop offset="70%" stopColor="#cfe4ef" /><stop offset="100%" stopColor="#e9e2c8" />
    </linearGradient>
  </defs></svg>
);

// hanging lab lamp = the one motivated light: cone + pool
const Lamp: React.FC<{ x: number; y?: number }> = ({ x, y = 300 }) => (
  <g>
    <polygon points={`${x - 70},${y + 46} ${x - 430},${G + 30} ${x + 430},${G + 30}`} fill="url(#cone5)" />
    <ellipse cx={x} cy={G + 30} rx={420} ry={58} fill="url(#pool5)" />
    <rect x={x - 5} y={0} width={10} height={y} fill="#141a28" />
    <path d={`M ${x - 96},${y + 52} L ${x + 96},${y + 52} L ${x + 40},${y - 6} L ${x - 40},${y - 6} Z`} fill="#1d5c4d" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <circle cx={x} cy={y + 58} r={26} fill="#ffe9b0" />
    <circle cx={x} cy={y + 58} r={110} fill="url(#glow5)" />
  </g>
);

// 1945 radar lab: layered wall, tall daylight windows, pipes, shelves, tiled floor. scroll parallaxes.
const Lab: React.FC<{ f: number; scroll?: number; lampX?: number }> = ({ f, scroll = 0, lampX = 540 }) => {
  const off = ((scroll % 540) + 540) % 540;
  return (
    <g>
      <rect width={VW} height={VH} fill="url(#labWall)" />
      {/* far windows with daylight + distant rooftops */}
      {[-1, 0, 1, 2].map((u) => { const x = u * 540 - off * 0.35; return (
        <g key={u}>
          <rect x={x + 60} y={180} width={300} height={560} fill="url(#dayWin)" stroke="#141a28" strokeWidth={10} />
          <path d={`M ${x + 60},640 L ${x + 160},540 L ${x + 250},610 L ${x + 360},530 L ${x + 360},740 L ${x + 60},740 Z`} fill="#7d94a8" opacity={0.55} />
          <circle cx={x + 290} cy={280} r={42} fill="#fff3c4" opacity={0.9} />
          <path d={`M ${x + 210},180 L ${x + 210},740 M ${x + 60},365 L ${x + 360},365 M ${x + 60},552 L ${x + 360},552`} stroke="#141a28" strokeWidth={8} />
        </g>); })}
      {/* wall panels + pipes */}
      <path d="M0,820 L1080,820 M0,1080 L1080,1080" stroke="#000" strokeWidth={4} opacity={0.25} />
      <rect x={0} y={96} width={VW} height={26} fill="#57657e" stroke="#141a28" strokeWidth={5} />
      <rect x={0} y={140} width={VW} height={16} fill="#46536b" stroke="#141a28" strokeWidth={4} />
      {[140, 540, 940].map((x) => <rect key={x} x={x} y={86} width={22} height={80} fill="#6b7a94" stroke="#141a28" strokeWidth={4} />)}
      {/* shelf with bottles/jars (mid layer) */}
      <g>
        <rect x={36} y={952} width={330} height={18} fill="#4a3a28" stroke={INK} strokeWidth={5} />
        {[70, 140, 215, 285].map((x, i) => (
          <g key={x}>
            <rect x={x} y={952 - 78 - (i % 2) * 26} width={44} height={78 + (i % 2) * 26} rx={8}
              fill={["#7fb069", "#e0a458", "#6aa8c8", "#c86a6a"][i]} opacity={0.85} stroke={INK} strokeWidth={4} />
            <rect x={x + 12} y={952 - 96 - (i % 2) * 26} width={20} height={20} fill="#39415f" stroke={INK} strokeWidth={3} />
          </g>))}
      </g>
      {/* floor */}
      <rect y={G} width={VW} height={VH - G} fill="#2a3247" />
      <rect y={G} width={VW} height={26} fill="#39445e" />
      {Array.from({ length: 10 }, (_, i) => { const x = i * 150 - ((scroll * 1.1) % 150); return (
        <path key={i} d={`M ${x},${G + 30} L ${x - 60},${VH}`} stroke="#1c2336" strokeWidth={5} />); })}
      <path d={`M0,${G + 150} L1080,${G + 150} M0,${G + 300} L1080,${G + 300}`} stroke="#1c2336" strokeWidth={5} />
      <Lamp x={lampX} />
      <Dust f={f} />
    </g>
  );
};

// magnetron / radar machine: riveted cabinet, dials, glowing tube window, cables, hum rings
const Magnetron: React.FC<{ x: number; y?: number; s?: number; f: number; waves?: number }> =
  ({ x, y = G, s = 1, f, waves = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={230} ry={22} fill="#000" opacity={0.3} />
    <rect x={-210} y={-640} width={420} height={640} rx={26} fill="#4d5a72" stroke={INK} strokeWidth={8} />
    <rect x={-210} y={-640} width={420} height={86} rx={26} fill="#3c475e" stroke={INK} strokeWidth={6} />
    <text x={0} y={-582} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={800} fontSize={44} letterSpacing={6} fill="#e8d9a8">RADAR</text>
    {/* glowing tube window */}
    <rect x={-150} y={-520} width={300} height={210} rx={18} fill="#2a1e12" stroke={INK} strokeWidth={7} />
    <rect x={-150} y={-520} width={300} height={210} rx={18} fill="#ffb347" opacity={0.35 + 0.15 * Math.sin(f / 6)} />
    <g stroke="#ffd98a" strokeWidth={7} fill="none" opacity={0.9}>
      <path d="M-110,-350 q30,-120 60,0 q30,-120 60,0 q30,-120 60,0 q30,-120 60,0" />
    </g>
    <circle cx={0} cy={-415} r={120} fill="url(#glow5)" opacity={0.7 + 0.2 * Math.sin(f / 6)} />
    {/* dials + switches */}
    {[-120, 0, 120].map((dx, i) => (
      <g key={dx}>
        <circle cx={dx} cy={-240} r={44} fill="#e8e4d4" stroke={INK} strokeWidth={6} />
        <path d={`M ${dx},${-240} L ${dx + 30 * Math.sin(f / 30 + i * 2)},${-240 - 30 * Math.cos(f / 30 + i * 2)}`} stroke="#c8402e" strokeWidth={6} strokeLinecap="round" />
        <circle cx={dx} cy={-240} r={7} fill={INK} />
      </g>))}
    {[-140, -70, 0, 70, 140].map((dx, i) => (
      <circle key={dx} cx={dx} cy={-150} r={13} fill={i % 2 ? "#e8a812" : "#7fb069"} stroke={INK} strokeWidth={4}
        opacity={0.6 + 0.4 * Math.abs(Math.sin(f / 10 + i))} />))}
    <rect x={-160} y={-110} width={320} height={56} rx={10} fill="#39445e" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${-140 + i * 40},-104 L ${-140 + i * 40},-60`} stroke="#222b40" strokeWidth={6} />)}
    {/* rivets + feet + cable */}
    {[[-190, -620], [190, -620], [-190, -24], [190, -24]].map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r={8} fill="#2c3549" stroke={INK} strokeWidth={3} />)}
    <path d="M210,-90 q90,30 70,90" stroke="#141a28" strokeWidth={13} fill="none" strokeLinecap="round" />
    {waves > 0 && <g fill="none" stroke="#ffd98a" strokeWidth={8} strokeLinecap="round">
      {[0, 1, 2].map((i) => { const t = ((f / 26 + i / 3) % 1); return (
        <path key={i} d={`M ${-240 - t * 60},${-470} q ${-46 - t * 30},${55} 0,110`} opacity={(1 - t) * waves} />); })}
    </g>}
  </g>
);

// chocolate bar, melt 0..1 (drips grow)
const Choc: React.FC<{ x: number; y: number; s?: number; melt?: number; rot?: number }> =
  ({ x, y, s = 1, melt = 0, rot = -8 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-70,60 L-70,-130 L70,-130 L70,60 L46,60 q-6,26 -22,8 q-14,-16 -26,4 q-12,20 -26,2 q-14,-18 -26,4 q-12,18 -20,0 Z"
      fill="#5a3420" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <g fill="#6e4228" stroke="#3d2212" strokeWidth={4}>
      {[-46, 0, 46].map((dx) => [-96, -44, 8].map((dy) => (
        <rect key={`${dx}${dy}`} x={dx - 19} y={dy - 20} width={38} height={40} rx={7} />)))}
    </g>
    {/* foil wrapper at top */}
    <path d="M-74,-128 L74,-128 L84,-176 L40,-158 L8,-184 L-30,-160 L-66,-182 Z" fill="#c8cfdf" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-74,-128 L74,-128 L70,-104 L-70,-104 Z" fill="#c8402e" stroke={INK} strokeWidth={5} />
    {/* melt drips */}
    {melt > 0.05 && <g fill="#5a3420" stroke={INK} strokeWidth={4}>
      <path d={`M-40,58 q4,${30 + melt * 70} 12,${34 + melt * 74} q10,-4 8,-${34 + melt * 74} Z`} />
      <path d={`M18,58 q3,${18 + melt * 46} 10,${22 + melt * 50} q9,-4 7,-${22 + melt * 50} Z`} />
      <ellipse cx={-14} cy={96 + melt * 84} rx={13} ry={9} opacity={melt} />
    </g>}
  </g>
);

const Popcorn: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <g fill="#fff6df" stroke={INK} strokeWidth={4.5}>
      <circle cx={-16} cy={-6} r={17} /><circle cx={14} cy={-12} r={19} /><circle cx={0} cy={10} r={16} /><circle cx={-2} cy={-24} r={14} />
    </g>
    <ellipse cx={2} cy={16} rx={9} ry={12} fill="#e0a458" stroke={INK} strokeWidth={3.5} />
  </g>
);

const Spencer: React.FC<{ f: number; x: number; s?: number; mood?: any; walk?: number; facing?: 1 | -1;
  armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number]; headTilt?: number; ground?: number; holdR?: React.ReactNode }> =
  ({ f, x, s = 1.7, mood = "neutral", walk, facing = 1, armL, armR, elbowL, elbowR, look = [0, 0], headTilt = 0, ground = G, holdR }) => (
    <Figure x={x} y={ground} s={s} facing={facing} coat="#7a4a2e" labCoat hair="tuft" glasses mood={mood}
      look={look} blink={blinkAt(f, 5)} walk={walk} armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR}
      headTilt={headTilt} holdR={holdR} />
  );

const Colleague: React.FC<{ f: number; x: number; s?: number; mood?: any; armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number] }> =
  ({ f, x, s = 1.6, mood = "neutral", armL, armR, elbowL, elbowR, look = [0, 0] }) => (
    <Figure x={x} y={G} s={s} facing={-1} coat="#2e6e5e" coatDark="#1e4d3f" hair="tuft" mood={mood}
      look={look} blink={blinkAt(f, 9)} armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR} />
  );

// big readable in-scene label
const BigText: React.FC<{ x: number; y: number; t: string; size?: number; color?: string; popAt?: number; f: number }> =
  ({ x, y, t, size = 120, color = "#ffe9b0", popAt = 0, f }) => {
    const k = pop(f, popAt, 12); if (k <= 0) return null;
    return <text x={x} y={y} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size}
      fill={color} stroke={INK} strokeWidth={size / 14} paintOrder="stroke" transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>{t}</text>;
  };

const Steam: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <g stroke="#e8f2ff" strokeWidth={7 * s} fill="none" strokeLinecap="round" opacity={0.75}>
    {[-34, 0, 34].map((dx, i) => (
      <path key={dx} d={`M ${x + dx * s},${y} q ${14 * s},${-40 * s} ${Math.sin(f / 12 + i * 2) * 16 * s},${-84 * s} q ${-12 * s},${-38 * s} ${6 * s},${-72 * s}`} />))}
  </g>
);

// microwave box (big fridge-size or small modern), door glow
const MicroBox: React.FC<{ x: number; y?: number; w: number; h: number; f: number; open?: number; modern?: boolean }> =
  ({ x, y = G, w, h, f, open = 0, modern = false }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={8} rx={w * 0.58} ry={20} fill="#000" opacity={0.3} />
    <rect x={-w / 2} y={-h} width={w} height={h} rx={modern ? 26 : 14} fill={modern ? "#39415f" : "#5d6a82"} stroke={INK} strokeWidth={8} />
    <rect x={-w / 2 + 26} y={-h + 30} width={w * 0.66} height={h - 110} rx={12} fill="#1c1408" stroke={INK} strokeWidth={6} />
    <rect x={-w / 2 + 26} y={-h + 30} width={w * 0.66} height={h - 110} rx={12} fill="#ffb347"
      opacity={(modern ? 0.55 : 0.4) + 0.14 * Math.sin(f / 7)} />
    {/* plate + food inside */}
    <ellipse cx={-w / 2 + 26 + w * 0.33} cy={-86} rx={w * 0.24} ry={20} fill="#e8e4d4" stroke={INK} strokeWidth={5} />
    <path d={`M ${-w * 0.32},-92 q ${w * 0.14},-64 ${w * 0.3},0 Z`} fill="#e0a458" stroke={INK} strokeWidth={5} />
    <Steam x={-w / 2 + 26 + w * 0.33} y={-150} f={f} s={w / 520} />
    {/* door swung open */}
    {open > 0.02 && <g transform={`translate(${-w / 2 + 20} ${-h + 26}) scale(${open} 1)`}>
      <rect x={-w * 0.5} y={0} width={w * 0.5} height={h - 100} rx={12} fill="#46536b" stroke={INK} strokeWidth={7} opacity={0.96} />
      <rect x={-w * 0.5 + 22} y={24} width={w * 0.5 - 60} height={h - 160} rx={10} fill="#ffb347" opacity={0.5} stroke={INK} strokeWidth={5} />
    </g>}
    {/* control panel */}
    <rect x={w / 2 - w * 0.24} y={-h + 30} width={w * 0.19} height={h - 110} rx={10} fill={modern ? "#222b40" : "#46536b"} stroke={INK} strokeWidth={5} />
    <circle cx={w / 2 - w * 0.145} cy={-h + 110} r={w * 0.055} fill="#e8e4d4" stroke={INK} strokeWidth={5} />
    <path d={`M ${w / 2 - w * 0.145},${-h + 110} l ${w * 0.04},${-w * 0.035}`} stroke="#c8402e" strokeWidth={6} strokeLinecap="round" />
    {[0, 1, 2].map((i) => <rect key={i} x={w / 2 - w * 0.21} y={-h + 190 + i * 58} width={w * 0.13} height={34} rx={8}
      fill={modern && i === 0 ? "#7fe0a8" : "#39445e"} stroke={INK} strokeWidth={4} />)}
    {!modern && <text x={0} y={-h + 2} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={800} fontSize={34} letterSpacing={4} fill="#e8d9a8">RADARANGE</text>}
  </g>
);

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10);
  const fadeOut = 1 - ramp(f, FILM_FRAMES - 18, FILM_FRAMES - 2);
  const B = [0, 128, 271, 368, 489, 559, 677, 773, 858, 946, 1063, 1163, 1242, 1349, 1465, 1567, FILM_FRAMES];
  const shot = (i: number, render: (sf: number) => React.ReactNode, z1 = 1.06, fx = 540, fy = 1000): ShotDef =>
    ({ from: B[i], to: B[i + 1], z0: 1, z1, fx, fy, render: (sf) => render(sf) });

  const shots: ShotDef[] = [
    // 1 hook: melted chocolate pulled from pocket, radar humming behind, camera near-still
    shot(0, (sf) => (
      <g><Lab f={f} lampX={420} /><Magnetron x={830} s={0.92} f={f} waves={0.8} />
        <Spencer f={f} x={330} s={2.05} mood={sf < 26 ? "neutral" : "surprised"} look={[9, 6]}
          armR={keys(sf, [[0, 18], [40, 72], [90, 78]])} elbowR={-38} armL={-14}
          holdR={<Choc x={16} y={-24} s={0.78} melt={ramp(sf, 20, 95)} />} />
        <BigText f={sf} popAt={58} x={330} y={330} t="MELELEH?!" size={92} color="#ffd98a" />
      </g>), 1.05, 400, 980),
    // 2 1945: Spencer walks right past the radar (bg parallax left), year pops on "1945"
    shot(1, (sf) => (
      <g><Lab f={f} scroll={sf * 3.2} lampX={700} /><Magnetron x={800} s={1.0} f={f} waves={0.6} />
        <Spencer f={f} x={keys(sf, [[0, 250], [143, 470]])} s={1.75} mood="neutral" walk={f * 0.3} look={[7, 0]} />
        <BigText f={sf} popAt={18} x={300} y={330} t="1945" size={150} />
      </g>), 1.04, 540, 1000),
    // 3 Raytheon: sign + blueprint desk, colleague
    shot(2, (sf) => (
      <g><Lab f={f} lampX={540} />
        <rect x={190} y={330} width={700} height={130} rx={16} fill="#1d3a5c" stroke={INK} strokeWidth={8} />
        <text x={540} y={420} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={86} letterSpacing={8} fill="#ffe9b0">RAYTHEON</text>
        {/* desk with blueprint */}
        <rect x={330} y={G - 300} width={470} height={34} fill="#4a3a28" stroke={INK} strokeWidth={6} />
        <rect x={360} y={G - 266} width={26} height={266} fill="#3a2c1e" /><rect x={744} y={G - 266} width={26} height={266} fill="#3a2c1e" />
        <g transform={`rotate(-3 565 ${G - 320})`}>
          <rect x={400} y={G - 392} width={330} height={96} fill="#bcd6ea" stroke={INK} strokeWidth={5} />
          <circle cx={500} cy={G - 344} r={34} fill="none" stroke="#2e5c8a" strokeWidth={5} />
          <path d={`M560,${G - 372} l130,0 M560,${G - 344} l100,0 M560,${G - 316} l120,0`} stroke="#2e5c8a" strokeWidth={5} />
        </g>
        <Spencer f={f} x={300} s={1.8} mood="happy" look={[8, 4]} armR={62} elbowR={-30} />
        <Colleague f={f} x={880} s={1.65} mood="neutral" look={[-6, 3]} armR={40} elbowR={-50} />
      </g>), 1.05),
    // 4 pocket close-up: hand pulls chocolate, drip lands on "meleleh" (~f466, sf 98)
    shot(3, (sf) => (
      <g><Lab f={f} lampX={760} /><Magnetron x={880} s={0.8} f={f} waves={0.7} />
        <Spencer f={f} x={420} s={2.3} mood={sf < 80 ? "neutral" : "surprised"} look={[4, 9]}
          armR={keys(sf, [[0, 24], [55, 58], [110, 84]])} elbowR={keys(sf, [[0, -70], [110, -28]])} armL={-16}
          holdR={<Choc x={30} y={-36} s={1.15} melt={ramp(sf, 45, 115)} />} />
        {/* pocket flap on coat */}
        <path d={`M ${420 - 118},${G - 430} l 92,0 l -8,74 l -76,0 Z`} fill="#e2e2da" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M ${420 - 118},${G - 430} l 92,0 l -4,30 l -84,0 Z`} fill="#c9c9bf" stroke={INK} strokeWidth={5} />
      </g>), 1.08, 450, 950),
    // 5 room not hot: thermometer low, shrug
    shot(4, (sf) => (
      <g><Lab f={f} lampX={400} />
        {/* thermometer */}
        <g transform="translate(800 760)">
          <rect x={-34} y={-300} width={68} height={470} rx={34} fill="#e8e4d4" stroke={INK} strokeWidth={7} />
          <rect x={-13} y={keys(sf, [[0, 60], [50, 96]])} width={26} height={keys(sf, [[0, 110], [50, 74]])} fill="#6aa8c8" />
          <circle cx={0} cy={196} r={52} fill="#6aa8c8" stroke={INK} strokeWidth={7} />
          {[-240, -160, -80, 0, 80].map((dy) => <path key={dy} d={`M34,${dy} l34,0`} stroke={INK} strokeWidth={6} />)}
          <text x={0} y={-350} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={64} fill="#bfe0f2" stroke={INK} strokeWidth={5} paintOrder="stroke">DINGIN</text>
        </g>
        <Spencer f={f} x={400} s={2.0} mood="worried" look={[9, -2]} headTilt={keys(sf, [[0, 0], [30, -8], [60, 0]])}
          armL={keys(sf, [[0, -12], [34, -88], [66, -12]])} armR={keys(sf, [[0, 12], [34, 88], [66, 12]])}
          elbowL={-40} elbowR={-40} />
        <BigText f={sf} popAt={44} x={400} y={360} t="?" size={170} color="#bfe0f2" />
      </g>), 1.06, 500, 980),
    // 6 suspicion: waves travel from magnetron to Spencer
    shot(5, (sf) => (
      <g><Lab f={f} lampX={540} /><Magnetron x={810} s={1.02} f={f} waves={1} />
        {[0, 1, 2, 3].map((i) => { const t = ((sf / 34 + i / 4) % 1); return (
          <path key={i} d={`M ${600 - t * 190},${760 + Math.sin(t * 9) * 26} q -34,44 0,88`} fill="none"
            stroke="#ffd98a" strokeWidth={9} strokeLinecap="round" opacity={(1 - t) * 0.95} />); })}
        <Spencer f={f} x={330} s={1.95} mood="sly" look={[10, 2]} headTilt={6} armR={70} elbowR={-24} armL={-20}
          holdR={<Choc x={24} y={-26} s={0.8} melt={0.9} />} />
        <BigText f={sf} popAt={30} x={330} y={340} t="GELOMBANG?" size={84} />
      </g>), 1.06),
    // 7 corn kernels placed near machine
    shot(6, (sf) => (
      <g><Lab f={f} lampX={460} /><Magnetron x={820} s={0.98} f={f} waves={0.9} />
        {/* tray with kernels */}
        <rect x={430} y={G - 330} width={300} height={26} rx={10} fill="#8a93ad" stroke={INK} strokeWidth={6} />
        <rect x={560} y={G - 304} width={30} height={304} fill="#5d6a82" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} cx={478 + (i % 5) * 52} cy={G - 352 - Math.floor(i / 5) * 34 + Math.sin(f / 5 + i * 2.4) * (sf > 55 ? 5 : 0)}
            rx={19} ry={25} fill="#f2c14e" stroke={INK} strokeWidth={4.5} transform={`rotate(${-18 + i * 9} ${478 + (i % 5) * 52} ${G - 352})`} />))}
        <Spencer f={f} x={300} s={1.85} mood="happy" look={[9, 7]} armR={keys(sf, [[0, 30], [45, 78], [80, 60]])} elbowR={-20} />
      </g>), 1.06),
    // 8 popcorn pops on "meletup" (~sf 22)
    shot(7, (sf) => {
      const popT = ramp(sf, 20, 52);
      return (
      <g><Lab f={f} lampX={460} /><Magnetron x={840} s={0.95} f={f} waves={1} />
        <rect x={400} y={G - 320} width={320} height={26} rx={10} fill="#8a93ad" stroke={INK} strokeWidth={6} />
        <rect x={545} y={G - 294} width={30} height={294} fill="#5d6a82" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = -2.4 + i * 0.42, d = popT * (190 + hsh(i) * 240);
          const x = 560 + Math.cos(a) * d, y = G - 370 + Math.sin(a) * d * 0.85 + popT * popT * 260;
          return popT < 0.08
            ? <ellipse key={i} cx={470 + (i % 5) * 46} cy={G - 344 - Math.floor(i / 5) * 30} rx={18} ry={24} fill="#f2c14e" stroke={INK} strokeWidth={4.5} />
            : <Popcorn key={i} x={x} y={y} s={0.9 + hsh(i * 3) * 0.7} rot={sf * (2 + i) % 360} />;
        })}
        <Spencer f={f} x={280} s={1.9} mood={sf < 20 ? "neutral" : "surprised"} look={[10, -4]}
          armL={sf < 20 ? -12 : -72} armR={sf < 20 ? 14 : 78} elbowL={-26} elbowR={-26} />
        <BigText f={sf} popAt={24} x={560} y={420} t="POP!" size={130} color="#fff6df" />
      </g>); }, 1.07),
    // 9 egg explodes on "meledak" (~sf 70), colleague splattered
    shot(8, (sf) => {
      const boom = ramp(sf, 66, 78);
      const shake = sf >= 66 && sf < 80 ? Math.sin((sf - 66) * 2.6) * 14 * (1 - (sf - 66) / 14) : 0;
      return (
      <g transform={`translate(${shake} 0)`}><Lab f={f} lampX={500} /><Magnetron x={860} s={0.9} f={f} waves={0.8} />
        <rect x={440} y={G - 320} width={280} height={26} rx={10} fill="#8a93ad" stroke={INK} strokeWidth={6} />
        <rect x={565} y={G - 294} width={30} height={294} fill="#5d6a82" stroke={INK} strokeWidth={5} />
        {boom < 0.5
          ? <g><ellipse cx={580} cy={G - 396} rx={52} ry={68} fill="#f6efe0" stroke={INK} strokeWidth={6}
              transform={`rotate(${Math.sin(f / 3) * (sf > 40 ? 7 : 2)} 580 ${G - 396})`} />
              {sf > 40 && <path d={`M540,${G - 430} l26,20 l-18,22 l30,16`} stroke={INK} strokeWidth={5} fill="none" />}</g>
          : <g fill="#f2c14e" stroke={INK} strokeWidth={4}>
              {Array.from({ length: 14 }, (_, i) => { const a = i * 0.85, d = 90 + hsh(i * 7) * 300 * boom; return (
                <circle key={i} cx={580 + Math.cos(a) * d} cy={G - 400 + Math.sin(a) * d * 0.72 + boom * 130} r={11 + hsh(i) * 17} />); })}
              <path d={`M500,${G - 330} q80,-56 160,0 q-80,30 -160,0 Z`} fill="#fff6df" />
              <circle cx={580} cy={G - 352} r={34} />
            </g>}
        <Spencer f={f} x={300} s={1.85} mood={sf < 66 ? "sly" : "surprised"} look={[10, 2]}
          armL={sf < 66 ? -12 : -80} armR={sf < 66 ? 40 : 86} elbowL={-30} elbowR={-30} headTilt={sf < 66 ? 0 : -7} />
        <BigText f={sf} popAt={68} x={580} y={430} t="DUAR!" size={128} color="#ffd98a" />
      </g>); }, 1.07),
    // 10 realization: lightbulb, waves cook a bowl
    shot(9, (sf) => (
      <g><Lab f={f} lampX={540} /><Magnetron x={850} s={0.92} f={f} waves={1} />
        <Spencer f={f} x={340} s={2.0} mood="happy" look={[6, -6]} armR={96} elbowR={-16} armL={-24} />
        {/* lightbulb pops on "sadar" (~sf 24) */}
        {sf > 22 && <g transform={`translate(470 ${G - 920}) scale(${pop(sf, 22, 12)})`}>
          <circle r={86} fill="url(#glow5)" />
          <path d="M-44,30 a52,52 0 1,1 88,0 q-16,26 -14,48 l-60,0 q2,-22 -14,-48 Z" fill="#ffe98a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <rect x={-26} y={80} width={52} height={34} rx={8} fill="#8a93ad" stroke={INK} strokeWidth={6} />
          <path d="M-18,20 q18,-34 36,0" stroke="#c8871e" strokeWidth={7} fill="none" />
          {[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3 + 0.4; return (
            <path key={i} d={`M ${Math.cos(a) * 92},${Math.sin(a) * 92} L ${Math.cos(a) * 124},${Math.sin(a) * 124}`} stroke="#ffd98a" strokeWidth={9} strokeLinecap="round" />); })}
        </g>}
        {/* bowl of food steaming on tray */}
        <rect x={470} y={G - 300} width={260} height={24} rx={10} fill="#8a93ad" stroke={INK} strokeWidth={6} />
        <rect x={585} y={G - 276} width={30} height={276} fill="#5d6a82" stroke={INK} strokeWidth={5} />
        <path d={`M490,${G - 392} q110,86 220,0 l-16,66 q-94,40 -188,0 Z`} fill="#c8402e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <ellipse cx={600} cy={G - 392} rx={110} ry={24} fill="#f2c14e" stroke={INK} strokeWidth={5} />
        <Steam x={600} y={G - 430} f={f} />
      </g>), 1.06),
    // 11 waves trapped in metal box: door closes on "kotak" (~sf 71)
    shot(10, (sf) => {
      const close = ramp(sf, 55, 92);
      return (
      <g><Lab f={f} lampX={540} />
        <MicroBox x={640} w={560} h={760} f={f} open={1 - close} />
        {/* wave arcs bouncing inside, visible through window */}
        <g fill="none" stroke="#ffe98a" strokeWidth={8} strokeLinecap="round" opacity={0.9}>
          {[0, 1, 2].map((i) => { const t = ((sf / 22 + i / 3) % 1); return (
            <path key={i} d={`M ${470 + t * 260},${G - 620} q 30,70 0,140`} opacity={1 - t} />); })}
        </g>
        <Spencer f={f} x={250} s={1.8} mood="happy" look={[10, 0]} armR={keys(sf, [[0, 80], [55, 88], [92, 40]])} elbowR={-12} />
        <BigText f={sf} popAt={66} x={640} y={430} t="DIKURUNG!" size={92} />
      </g>); }, 1.06),
    // 12 first microwave revealed, door glow, ding
    shot(11, (sf) => (
      <g><Lab f={f} lampX={540} />
        <MicroBox x={600} w={600} h={820} f={f} open={ramp(sf, 34, 70) * 0.85} />
        <circle cx={520} cy={G - 470} r={300} fill="url(#glow5)" opacity={0.5 + 0.3 * ramp(sf, 34, 70)} />
        <Spencer f={f} x={215} s={1.7} mood="happy" look={[10, -2]} armL={-78} armR={84} elbowL={-24} elbowR={-24} />
        <Colleague f={f} x={950} s={1.45} mood="surprised" look={[-9, -2]} armL={-60} armR={60} elbowL={-30} elbowR={-30} />
        <BigText f={sf} popAt={52} x={540} y={360} t="MICROWAVE!" size={104} />
      </g>), 1.06),
    // 13 fridge-size + heavy: Spencer strains pushing, fridge beside for scale
    shot(12, (sf) => (
      <g><Lab f={f} lampX={420} />
        {/* fridge */}
        <g transform="translate(880 0)">
          <rect x={-130} y={G - 800} width={260} height={800} rx={22} fill="#b9c8d4" stroke={INK} strokeWidth={8} />
          <path d={`M-130,${G - 540} L130,${G - 540}`} stroke={INK} strokeWidth={6} />
          <rect x={86} y={G - 500} width={18} height={150} rx={9} fill="#7d94a8" stroke={INK} strokeWidth={4} />
          <rect x={86} y={G - 760} width={18} height={110} rx={9} fill="#7d94a8" stroke={INK} strokeWidth={4} />
          <text x={0} y={G - 850} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={58} fill="#bfe0f2" stroke={INK} strokeWidth={5} paintOrder="stroke">KULKAS</text>
        </g>
        <MicroBox x={520} w={470} h={800} f={f} />
        <Spencer f={f} x={keys(sf, [[0, 210], [107, 238]])} s={1.75} mood="worried" look={[9, 4]} headTilt={9}
          armR={88} elbowR={-6} armL={70} elbowL={-14} walk={sf > 14 ? f * 0.16 : undefined} />
        {/* strain marks */}
        <g stroke="#ffd98a" strokeWidth={8} strokeLinecap="round" opacity={0.85}>
          <path d={`M170,${G - 700} l-44,-30 M160,${G - 620} l-52,-6 M176,${G - 540} l-44,26`} />
        </g>
        <BigText f={sf} popAt={40} x={420} y={380} t="BERAT!" size={104} color="#ffb3a0" />
      </g>), 1.05),
    // 14 1947 shop: storefront, microwave on display, customer walks in (rightward)
    shot(13, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#shopDay)" />
        <circle cx={150} cy={240} r={80} fill="#fff3c4" /><circle cx={150} cy={240} r={170} fill="url(#glow5)" />
        <g fill="#ffffff" opacity={0.85}>
          <ellipse cx={720 + Math.sin(f / 60) * 30} cy={220} rx={150} ry={36} /><ellipse cx={820 + Math.sin(f / 60) * 30} cy={196} rx={105} ry={30} />
        </g>
        {/* neighbouring buildings */}
        <rect x={-40} y={560} width={250} height={940} fill="#a89880" stroke={INK} strokeWidth={6} />
        <rect x={880} y={500} width={260} height={1000} fill="#94866e" stroke={INK} strokeWidth={6} />
        {[620, 780, 940].map((y) => <g key={y}><rect x={30} y={y} width={90} height={110} fill="#5d6a82" stroke={INK} strokeWidth={5} />
          <rect x={950} y={y - 40} width={90} height={110} fill="#5d6a82" stroke={INK} strokeWidth={5} /></g>)}
        {/* shop */}
        <rect x={215} y={470} width={650} height={1030} fill="#e8dcc0" stroke={INK} strokeWidth={8} />
        <rect x={215} y={470} width={650} height={120} fill="#2e6e5e" stroke={INK} strokeWidth={7} />
        <text x={540} y={552} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={72} letterSpacing={4} fill="#ffe9b0">TOKO ELEKTRONIK</text>
        {/* awning */}
        <path d="M215,640 L865,640 L905,740 L175,740 Z" fill="#c8402e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${300 + i * 105},640 L ${285 + i * 112},740`} stroke="#a02c1e" strokeWidth={16} />)}
        {/* display window with microwave */}
        <rect x={270} y={790} width={420} height={560} fill="#bfe0f2" stroke={INK} strokeWidth={8} />
        <MicroBox x={480} y={1290} w={330} h={430} f={f} />
        <path d="M300,820 L470,820 L340,1320 L270,1320 Z" fill="#ffffff" opacity={0.28} />
        {/* door */}
        <rect x={725} y={820} width={120} height={530} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <rect x={745} y={850} width={80} height={200} fill="#bfe0f2" stroke={INK} strokeWidth={5} />
        <circle cx={828} cy={1120} r={9} fill="#e8a812" stroke={INK} strokeWidth={4} />
        {/* price tag pops on "dijual" (~sf 97) */}
        {sf > 88 && <g transform={`translate(660 830) rotate(12) scale(${pop(sf, 88, 12)})`}>
          <path d="M-90,-52 L90,-52 L90,52 L-90,52 L-126,0 Z" fill="#ffe98a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <circle cx={-96} cy={0} r={11} fill="#fff" stroke={INK} strokeWidth={4} />
          <text x={8} y={22} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={56} fill="#a02c1e">DIJUAL!</text>
        </g>}
        <rect y={G} width={VW} height={VH - G} fill="#8a7a5e" />
        <rect y={G} width={VW} height={30} fill="#a89880" />
        <BigText f={sf} popAt={14} x={540} y={380} t="1947" size={140} color="#fff6df" />
        <Spencer f={f} x={keys(sf, [[0, 180], [116, 430]])} s={1.55} mood="happy" walk={f * 0.3} look={[7, -2]} />
        <Dust f={f} c="#ffffff" />
      </g>), 1.04),
    // 15 modern kitchen at night, small microwave glowing
    shot(14, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#kitchenNight)" />
        {/* window with moon */}
        <rect x={660} y={210} width={330} height={430} fill="#101a33" stroke="#39445e" strokeWidth={10} />
        <circle cx={880} cy={330} r={52} fill="#eef1f8" /><circle cx={880} cy={330} r={120} fill="url(#glow5)" opacity={0.5} />
        {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={690 + hsh(i) * 270} cy={240 + hsh(i * 3) * 370} r={2.4} fill="#dfe6ff" opacity={0.8} />)}
        <path d="M825,210 L825,640 M660,425 L990,425" stroke="#39445e" strokeWidth={8} />
        {/* cabinets + counter */}
        <rect x={40} y={240} width={520} height={300} rx={14} fill="#2c3a5c" stroke={INK} strokeWidth={7} />
        {[40, 213, 386].map((x) => <g key={x}><rect x={x + 16} y={262} width={142} height={256} rx={10} fill="#35466e" stroke={INK} strokeWidth={5} />
          <circle cx={x + 132} cy={392} r={9} fill="#e8a812" /></g>)}
        <rect x={0} y={G - 380} width={VW} height={44} fill="#6b4a30" stroke={INK} strokeWidth={6} />
        <rect x={0} y={G - 336} width={VW} height={336} fill="#2c3a5c" />
        {[60, 330, 600, 870].map((x) => <rect key={x} x={x} y={G - 300} width={190} height={260} rx={10} fill="#35466e" stroke={INK} strokeWidth={5} />)}
        {/* hanging pendant = motivated light */}
        <polygon points={`330,${470} 60,${G - 360} 600,${G - 360}`} fill="url(#cone5)" />
        <rect x={325} y={0} width={10} height={410} fill="#141a28" />
        <path d="M250,478 L410,478 L362,408 L298,408 Z" fill="#c8871e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={330} cy={486} r={24} fill="#ffe9b0" /><circle cx={330} cy={486} r={105} fill="url(#glow5)" />
        {/* small modern microwave on counter, glowing */}
        <MicroBox x={760} y={G - 380} w={430} h={300} f={f} modern />
        <circle cx={700} cy={G - 540} r={230} fill="url(#glow5)" opacity={0.55} />
        {/* kettle + fruit bowl props */}
        <g transform={`translate(180 ${G - 380})`}>
          <path d="M-58,0 q-14,-110 58,-118 q72,8 58,118 Z" fill="#8a93ad" stroke={INK} strokeWidth={6} />
          <path d="M52,-84 q54,-16 44,34" stroke={INK} strokeWidth={11} fill="none" strokeLinecap="round" />
          <path d="M-40,-112 q40,-34 80,0" stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
        <Figure x={400} y={G} s={1.8} facing={1} coat="#c8402e" coatDark="#96281a" hair="tuft" mood="happy"
          look={[9, -3]} blink={blinkAt(f, 7)} armR={64} elbowR={-34} armL={-16} />
        <rect y={G} width={VW} height={VH - G} fill="#1a2440" />
        <Dust f={f} />
      </g>), 1.05),
    // 16 closing question: callback chocolate on counter, shrug to camera
    shot(15, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#kitchenNight)" />
        <rect x={660} y={210} width={330} height={430} fill="#101a33" stroke="#39445e" strokeWidth={10} />
        <circle cx={880} cy={330} r={52} fill="#eef1f8" /><circle cx={880} cy={330} r={120} fill="url(#glow5)" opacity={0.5} />
        <path d="M825,210 L825,640 M660,425 L990,425" stroke="#39445e" strokeWidth={8} />
        <rect x={40} y={240} width={520} height={300} rx={14} fill="#2c3a5c" stroke={INK} strokeWidth={7} />
        {[40, 213, 386].map((x) => <rect key={x} x={x + 16} y={262} width={142} height={256} rx={10} fill="#35466e" stroke={INK} strokeWidth={5} />)}
        <polygon points={`540,${470} 210,${G - 340} 870,${G - 340}`} fill="url(#cone5)" />
        <rect x={535} y={0} width={10} height={410} fill="#141a28" />
        <path d="M460,478 L620,478 L572,408 L508,408 Z" fill="#c8871e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={540} cy={486} r={24} fill="#ffe9b0" /><circle cx={540} cy={486} r={110} fill="url(#glow5)" />
        <rect x={0} y={G - 380} width={VW} height={44} fill="#6b4a30" stroke={INK} strokeWidth={6} />
        <rect x={0} y={G - 336} width={VW} height={336} fill="#2c3a5c" />
        <MicroBox x={850} y={G - 380} w={360} h={260} f={f} modern />
        {/* callback: chocolate bar on counter */}
        <Choc x={210} y={G - 470} s={0.85} melt={0.35} rot={14} />
        <Figure x={500} y={G} s={2.05} facing={1} coat="#c8402e" coatDark="#96281a" hair="tuft"
          mood={sf < 60 ? "happy" : "sly"} look={[0, -2]} blink={blinkAt(f, 7)} headTilt={keys(sf, [[0, 0], [50, -6], [100, 0]])}
          armL={keys(sf, [[0, -14], [55, -86], [110, -86]])} armR={keys(sf, [[0, 14], [55, 86], [110, 86]])}
          elbowL={-42} elbowR={-42} />
        <rect y={G} width={VW} height={VH - G} fill="#1a2440" />
        <BigText f={sf} popAt={66} x={830} y={820} t="?" size={190} color="#ffd98a" />
        <Dust f={f} />
      </g>), 1.06, 540, 980),
  ];

  return (
    <AbsoluteFill style={{ background: "#222b40" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <rect width={VW} height={VH} fill="url(#vig5)" opacity={0.5} />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} y={1360} />
    </AbsoluteFill>
  );
};
