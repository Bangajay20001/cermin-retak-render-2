import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, keys, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS } from "./words";

// Ep8 "Universitas Lebih Tua dari Kekaisaran" — Oxford 1096 vs Aztek 1428.
// Shot = 1 baris narasi. Line starts: 12 127 282 373 487 622 789 907 1056 1174 1305 1445 1552 1676
export const FILM_FRAMES = 1833;
const G = 1500;
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Dust: React.FC<{ f: number; c?: string }> = ({ f, c = "#ffe9c4" }) => (
  <g fill={c}>{Array.from({ length: 28 }, (_, i) => (
    <circle key={i} cx={mod(i * 173 + f * (0.3 + (i % 5) * 0.1), 1140) - 30}
      cy={280 + mod(i * 211 + Math.sin(f / 40 + i) * 24, 1100)} r={1.6 + (i % 3)} opacity={0.1 + (i % 4) * 0.05} />
  ))}</g>
);
const Cone: React.FC<{ x: number; y: number; gx: number; w?: number }> = ({ x, y, gx, w = 380 }) => (
  <g>
    <polygon points={`${x},${y} ${gx - w},${G + 30} ${gx + w},${G + 30}`} fill="url(#cone8)" />
    <ellipse cx={gx} cy={G + 30} rx={w} ry={52} fill="url(#pool8)" />
    <circle cx={x} cy={y} r={92} fill="url(#glow8)" />
  </g>
);
const BigText: React.FC<{ x: number; y: number; t: number; size?: number; c?: string; children: string }> =
  ({ x, y, t, size = 120, c = "#fff7e0", children }) => {
    if (t <= 0) return null;
    const k = pop(Math.round(t * 30), 0, 9);
    return <g transform={`translate(${x} ${y}) scale(${Math.max(0.01, k)})`}>
      <text textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size} letterSpacing={3}
        fill={c} stroke={INK} strokeWidth={size / 9} paintOrder="stroke" strokeLinejoin="round">{children}</text></g>;
  };
const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig8" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.85" />
    </radialGradient>
    <linearGradient id="dawn8" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3a4a73" /><stop offset="48%" stopColor="#8d94b4" /><stop offset="82%" stopColor="#eec493" /><stop offset="100%" stopColor="#f6d8a4" />
    </linearGradient>
    <linearGradient id="noon8" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f8fc9" /><stop offset="55%" stopColor="#9ecbe8" /><stop offset="100%" stopColor="#e9e2c4" />
    </linearGradient>
    <linearGradient id="dusk8" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#33355e" /><stop offset="50%" stopColor="#9a5a5e" /><stop offset="85%" stopColor="#e88a4a" /><stop offset="100%" stopColor="#f2b26a" />
    </linearGradient>
    <linearGradient id="dry8" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5ea3d6" /><stop offset="55%" stopColor="#c9dfc9" /><stop offset="100%" stopColor="#eed9a8" />
    </linearGradient>
    <linearGradient id="cone8" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.3" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool8" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.3" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow8" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.55" /><stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
    </radialGradient>
  </defs></svg>
);
const Sun: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 60, c = "#ffdf8a" }) => (
  <g><circle cx={x} cy={y} r={r * 2.4} fill="url(#glow8)" /><circle cx={x} cy={y} r={r} fill={c} stroke={INK} strokeWidth={5} /></g>
);
const Ground: React.FC<{ c?: string; scroll?: number }> = ({ c = "#7d8a5e", scroll = 0 }) => (
  <g>
    <rect y={G} width={VW} height={VH - G} fill={c} />
    <rect y={G} width={VW} height={24} fill="#000" opacity={0.15} />
    {Array.from({ length: 14 }, (_, i) => {
      const x = mod(i * 97 - scroll, 1180) - 50;
      return <path key={i} d={`M${x},${G + 96 + (i % 4) * 62} q10,-24 4,-42 M${x + 16},${G + 98 + (i % 4) * 62} q-6,-20 6,-36`} stroke="#4c5a34" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.75} />;
    })}
    {Array.from({ length: 7 }, (_, i) => <ellipse key={`r${i}`} cx={mod(i * 173 - scroll * 1.1, 1180) - 50} cy={G + 150 + (i % 3) * 88} rx={32} ry={11} fill="#000" opacity={0.13} />)}
  </g>
);
// Oxford spire tower, origin at base center
const Tower: React.FC<{ x: number; y?: number; s?: number; tone?: string }> = ({ x, y = G, s = 1, tone = "#c9b18c" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-95} y={-560} width={190} height={560} fill={tone} stroke={INK} strokeWidth={7} />
    <path d="M-95,-420 L95,-420 M-95,-260 L95,-260" stroke="#000" strokeWidth={4} opacity={0.18} />
    <path d="M-118,-560 L0,-830 L118,-560 Z" fill="#4a5568" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M0,-830 L0,-892" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    <circle cx={0} cy={-900} r={13} fill="#f2c94c" stroke={INK} strokeWidth={4} />
    {/* clock */}
    <circle cx={0} cy={-478} r={52} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
    <path d="M0,-478 L0,-514 M0,-478 L30,-462" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    {/* arched windows, some lit */}
    {[[-52, -360, 1], [52, -360, 0], [-52, -196, 0], [52, -196, 1], [0, -110, 1]].map(([wx, wy, lit], i) => (
      <path key={i} d={`M${wx - 24},${wy + 44} L${wx - 24},${wy - 22} Q${wx},${wy - 52} ${wx + 24},${wy - 22} L${wx + 24},${wy + 44} Z`}
        fill={lit ? "#ffca7a" : "#3a4356"} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    ))}
    <path d="M-34,0 L-34,-78 Q0,-116 34,-78 L34,0 Z" fill="#4a3826" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
  </g>
);
const College: React.FC<{ x: number; w?: number; h?: number; tone?: string }> = ({ x, w = 430, h = 380, tone = "#bfa87e" }) => (
  <g transform={`translate(${x} ${G})`}>
    <rect x={-w / 2} y={-h} width={w} height={h} fill={tone} stroke={INK} strokeWidth={6} />
    <path d={`M${-w / 2 - 26},${-h} L0,${-h - 130} L${w / 2 + 26},${-h} Z`} fill="#5d4a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    {Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => (
      <path key={`${i}-${j}`} d={`M${-w / 2 + 44 + i * (w - 88) / 3 - 21},${-h + 116 + j * 104} l0,-62 q21,-30 42,0 l0,62 Z`}
        fill={(i + j) % 3 === 0 ? "#ffca7a" : "#3a4356"} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    )))}
  </g>
);
// student: robe + mortarboard (or medieval hood)
const Student: React.FC<{ x: number; y?: number; s?: number; mood?: any; walk?: number; facing?: 1 | -1;
  coat?: string; cap?: boolean; armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number]; seed?: number; book?: boolean }> =
  ({ x, y = G, s = 1.35, mood = "happy", walk, facing = 1, coat = "#2e3a5c", cap = true, armL, armR, elbowL, elbowR, look = [0, 0], seed = 1, book }) => (
    <g>
      <Figure x={x} y={y} s={s} facing={facing} coat={coat} hair="tuft" mood={mood} look={look}
        blink={blinkAt(0, seed)} walk={walk} armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR}
        holdR={book ? <g transform="rotate(-12)"><rect x={-8} y={-58} width={66} height={84} rx={7} fill="#a8322e" stroke={INK} strokeWidth={5} />
          <rect x={2} y={-48} width={46} height={64} fill="#f4ecd8" /><path d="M10,-30 l30,0 M10,-12 l30,0 M10,6 l22,0" stroke="#9a927c" strokeWidth={5} strokeLinecap="round" /></g> : undefined} />
      {cap && <g transform={`translate(${x} ${y - 408 * s}) scale(${s})`}>
        <path d="M-72,0 L0,-26 L72,0 L0,26 Z" fill="#1d2436" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-34,8 Q0,26 34,8 L34,30 Q0,46 -34,30 Z" fill="#1d2436" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M72,0 q6,44 -4,74" stroke="#f2c94c" strokeWidth={7} fill="none" strokeLinecap="round" />
        <circle cx={68} cy={80} r={9} fill="#f2c94c" stroke={INK} strokeWidth={3} />
      </g>}
    </g>
  );
// Mexica figure: teal tunic, feather headdress
const Mexica: React.FC<{ x: number; y?: number; s?: number; mood?: any; walk?: number; facing?: 1 | -1;
  armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number]; seed?: number; bundle?: boolean }> =
  ({ x, y = G, s = 1.35, mood = "neutral", walk, facing = 1, armL, armR, elbowL, elbowR, look = [0, 0], seed = 2, bundle }) => (
    <g>
      {bundle && <g transform={`translate(${x - 74 * s * facing} ${y - 356 * s}) scale(${s})`}>
        <path d="M-52,60 Q-66,-40 0,-66 Q66,-40 52,60 Q0,84 -52,60 Z" fill="#a97c50" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M-52,6 Q0,28 52,6 M-44,-34 Q0,-14 44,-34" stroke="#6e4a2f" strokeWidth={6} fill="none" />
      </g>}
      <Figure x={x} y={y} s={s} facing={facing} coat="#1e7d74" coatDark="#14554f" hair="none" mood={mood} look={look}
        blink={blinkAt(0, seed)} walk={walk} armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR} />
      {/* feather headdress */}
      <g transform={`translate(${x} ${y - 392 * s}) scale(${s * facing} ${s})`}>
        {[-52, -26, 0, 26, 52].map((a, i) => (
          <path key={a} transform={`rotate(${a})`} d="M0,6 Q-13,-64 0,-118 Q13,-64 0,6 Z"
            fill={["#2e9e6e", "#3ab8a0", "#f2c94c", "#3ab8a0", "#2e9e6e"][i]} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        ))}
        <path d="M-58,14 Q0,-16 58,14 L52,36 Q0,12 -52,36 Z" fill="#c8402e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={0} cy={14} r={11} fill="#f2c94c" stroke={INK} strokeWidth={4} />
      </g>
    </g>
  );
// stepped pyramid temple, origin base center
const Pyramid: React.FC<{ x: number; y?: number; s?: number; tone?: string; smoke?: number }> =
  ({ x, y = G, s = 1, tone = "#cbb490", smoke = 0 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-330 + i * 62} y={-92 * (i + 1)} width={660 - i * 124} height={92} fill={i % 2 ? "#bfa87e" : tone} stroke={INK} strokeWidth={6} />
      ))}
      <path d="M-58,0 L-34,-368 L34,-368 L58,0 Z" fill="#a8906a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-50 + i * 3},${-52 * (i + 1)} L${50 - i * 3},${-52 * (i + 1)}`} stroke={INK} strokeWidth={4} opacity={0.5} />)}
      <rect x={-92} y={-478} width={184} height={112} fill="#d8c4a0" stroke={INK} strokeWidth={6} />
      <path d="M-108,-478 L0,-548 L108,-478 Z" fill="#8a4a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-26} y={-448} width={52} height={82} fill="#3a2e26" stroke={INK} strokeWidth={4} />
      {smoke > 0 && <g opacity={smoke}>
        {[0, 1, 2].map((i) => <path key={i} d={`M${-160 + i * 150},-420 q30,-130 -6,-240`} stroke="#6e625e" strokeWidth={36 - i * 7} fill="none" strokeLinecap="round" opacity={0.55} />)}
      </g>}
    </g>
  );
const Flag: React.FC<{ x: number; y?: number; s?: number; c: string; f: number }> = ({ x, y = G, s = 1, c, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 L0,-430" stroke="#5d4526" strokeWidth={14} strokeLinecap="round" />
    <path d={`M0,-430 q70,${-18 + Math.sin(f / 9 + x) * 10} 140,0 q-70,${26 + Math.cos(f / 11 + x) * 8} -140,34 Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <circle cx={52} cy={-408} r={17} fill="#f4ecd8" stroke={INK} strokeWidth={4} />
  </g>
);
const Tree: React.FC<{ x: number; s?: number; c?: string }> = ({ x, s = 1, c = "#3e6e3e" }) => (
  <g transform={`translate(${x} ${G}) scale(${s})`}>
    <path d="M-13,0 L-7,-170 L7,-170 L13,0 Z" fill="#5d4526" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <circle cx={0} cy={-248} r={92} fill={c} stroke={INK} strokeWidth={5} />
    <circle cx={-72} cy={-196} r={58} fill={c} stroke={INK} strokeWidth={5} />
    <circle cx={72} cy={-196} r={58} fill={c} stroke={INK} strokeWidth={5} />
  </g>
);

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10), fadeOut = 1 - ramp(f, FILM_FRAMES - 18, FILM_FRAMES - 2);
  const B = [0, 123, 278, 369, 483, 618, 785, 903, 1052, 1170, 1301, 1441, 1548, 1672, FILM_FRAMES];
  const shots: ShotDef[] = [
    // 1 hook: Oxford tower dawn, students walk right, 1096 in sky
    { from: B[0], to: B[1], z0: 1, z1: 1.05, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn8)" />
        <Sun x={880} y={470} r={54} c="#ffb070" />
        <College x={170} w={380} h={330} /><Tower x={640} s={1.12} />
        <Tree x={985} s={0.95} /><Ground c="#6d7d54" scroll={sf * 2.2} /><Cone x={880} y={470} gx={600} w={430} />
        <Student x={keys(sf, [[0, 210], [123, 420]])} s={1.42} walk={f * 0.34} book look={[6, -2]} />
        <Student x={keys(sf, [[0, 60], [123, 250]])} s={1.3} coat="#5c2e4e" walk={f * 0.34 + 2} seed={4} />
        <BigText x={400} y={320} t={sf / 30 - 0.7} size={138}>1096</BigText>
        <Dust f={f} /></g>) },
    // 2 teaching recorded 1096: teacher with scroll before college
    { from: B[1], to: B[2], z0: 1.02, z1: 1.09, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn8)" />
        <Sun x={160} y={420} r={52} c="#ffb070" />
        <Tower x={880} s={0.95} /><College x={330} w={520} h={420} />
        <Ground c="#6d7d54" /><Cone x={160} y={420} gx={460} w={420} />
        <Student x={430} s={1.6} cap={false} coat="#4a3826" armR={74} elbowR={-34} armL={-58} elbowL={30} mood="happy" />
        {/* open scroll */}
        <g transform={`translate(610 1052) rotate(-4) scale(${Math.max(0.01, pop(sf, 30, 10))})`}>
          <rect x={-150} y={-96} width={300} height={192} rx={14} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
          <ellipse cx={-150} cy={0} rx={20} ry={96} fill="#e2d4b4" stroke={INK} strokeWidth={5} />
          <ellipse cx={150} cy={0} rx={20} ry={96} fill="#e2d4b4" stroke={INK} strokeWidth={5} />
          {[0, 1, 2].map((i) => <path key={i} d={`M-104,${-48 + i * 44} l208,0`} stroke="#9a927c" strokeWidth={9} strokeLinecap="round" />)}
          <text y={78} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={54} fill={INK}>1096</text>
        </g>
        <Student x={210} s={1.25} seed={6} look={[8, -2]} />
        <Dust f={f} /></g>) },
    // 3 no founding date: blank plaque + flipping calendar
    { from: B[2], to: B[3], z0: 1.04, z1: 1.11, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#noon8)" />
        <Sun x={890} y={380} /><Tower x={230} s={1.0} /><College x={800} w={420} h={360} />
        <Ground c="#7d8a5e" /><Cone x={890} y={380} gx={560} w={420} />
        {/* blank stone plaque */}
        <g transform="translate(560 1080)">
          <rect x={-190} y={-150} width={380} height={300} rx={18} fill="#d8cbb2" stroke={INK} strokeWidth={7} />
          <rect x={-158} y={-118} width={316} height={236} rx={12} fill="none" stroke="#a8906a" strokeWidth={6} />
          <text y={44} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={150} fill="#a8906a">?</text>
        </g>
        <Student x={250} s={1.45} mood="surprised" armR={66} elbowR={-60} look={[9, 2]} />
        <Student x={880} s={1.35} coat="#5c2e4e" seed={5} mood="worried" look={[-8, 2]} />
        <Dust f={f} /></g>) },
    // 4 medieval class grows: candle interior, teacher + students, tower rising behind window
    { from: B[3], to: B[4], z0: 1.02, z1: 1.09, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="#3a3049" />
        <rect x={90} y={300} width={900} height={1200} fill="#574a63" stroke={INK} strokeWidth={8} />
        {/* arched window with tower growing */}
        <g>
          <path d="M660,1080 L660,560 Q800,420 940,560 L940,1080 Z" fill="url(#dawn8)" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <g transform={`translate(800 1080) scale(${0.42 + ramp(sf, 10, 100) * 0.3})`}><Tower x={0} y={0} s={1} /></g>
          <path d="M800,486 L800,1080 M660,800 L940,800" stroke={INK} strokeWidth={6} />
        </g>
        <rect y={G} width={VW} height={VH - G} fill="#4a3a2e" />
        <path d={`M0,${G + 90} L1080,${G + 90} M0,${G + 210} L1080,${G + 210}`} stroke="#382a20" strokeWidth={7} />
        {/* candle light */}
        <g transform="translate(180 1180)">
          <rect x={-16} y={-90} width={32} height={120} fill="#f4ecd8" stroke={INK} strokeWidth={4} />
          <path d={`M0,-96 q${Math.sin(sf / 6) * 8},-44 0,-78 q30,36 14,64 q-6,14 -14,14 q-8,0 -14,-14 q-16,-28 14,-64`} fill="#ff9a3c" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <ellipse cx={0} cy={-126} rx={10} ry={22} fill="#ffdf8a" />
        </g>
        <Cone x={180} y={1040} gx={470} w={430} />
        <Student x={420} s={1.55} cap={false} coat="#4a3826" armR={80} elbowR={-28} mood="happy" book />
        <Student x={700} y={G + 60} s={1.15} seed={7} look={[-8, -4]} />
        <Student x={900} y={G + 60} s={1.15} coat="#5c2e4e" seed={9} look={[-8, -4]} />
        <Dust f={f} /></g>) },
    // 5 Mexica migrating across dry plain (motion QC), ocean behind
    { from: B[4], to: B[5], z0: 1, z1: 1.05, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dry8)" />
        <Sun x={540} y={360} r={70} />
        <rect y={900} width={VW} height={210} fill="#3e7ca8" />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${mod(i * 149 - sf * 2.4, 1200) - 60},${950 + (i % 4) * 42} q36,-14 72,0`} stroke="#bfe0f2" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.7} />)}
        <path d={`M-40,${G} L240,1080 L520,${G} L820,1120 L1120,${G} Z`} fill="#c9a86a" />
        <Ground c="#c2a05e" scroll={sf * 4.4} /><Cone x={540} y={360} gx={540} w={470} />
        {/* cacti parallax */}
        {[-1, 0, 1].map((u) => { const x = u * 720 + 620 - mod(sf * 3.2, 720); return (
          <g key={u} transform={`translate(${x} ${G})`} stroke="#2e7d4e" strokeWidth={30} strokeLinecap="round" fill="none">
            <path d="M0,0 L0,-190 M0,-120 q-56,0 -56,-62 M0,-88 q56,0 56,-56" /></g>); })}
        <Mexica x={keys(sf, [[0, 330], [135, 520]])} s={1.5} walk={f * 0.34} bundle mood="neutral" look={[7, 0]} />
        <Mexica x={keys(sf, [[0, 110], [135, 290]])} s={1.34} walk={f * 0.34 + 2.4} bundle seed={6} />
        <Mexica x={keys(sf, [[0, 560], [135, 740]])} s={1.28} walk={f * 0.34 + 4.2} seed={8} mood="happy" />
        <Dust f={f} c="#f2dfae" /></g>) },
    // 6 Tenochtitlan founded 1325: lake island pyramid rising, canoes
    { from: B[5], to: B[6], z0: 1, z1: 1.06, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk8)" />
        <Sun x={180} y={520} r={58} c="#ff9a52" />
        <path d={`M-40,1180 L260,940 L540,1180 L840,980 L1120,1180 L1120,${G} L-40,${G} Z`} fill="#5e5248" />
        <rect y={1240} width={VW} height={680} fill="#2e5a74" />
        {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${mod(i * 131 + sf * 1.6, 1200) - 60},${1300 + (i % 6) * 96} q38,-14 76,0`} stroke="#8fc4de" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.6} />)}
        <ellipse cx={540} cy={1260} rx={470} ry={64} fill="#7d8a54" stroke={INK} strokeWidth={5} />
        <g transform={`translate(540 ${1266 - ramp(sf, 8, 90) * 10}) scale(${0.82 + ramp(sf, 8, 90) * 0.14})`}>
          <Pyramid x={0} y={0} s={1} /></g>
        {/* canoes */}
        {[190, 880].map((cx, i) => (
          <g key={cx} transform={`translate(${cx + Math.sin(sf / 24 + i * 3) * 18} ${1420 + i * 130})`}>
            <path d="M-110,0 Q0,44 110,0 L84,-26 L-84,-26 Z" fill="#6e4a2f" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <circle cx={0} cy={-64} r={27} fill="#fbfbf8" stroke={INK} strokeWidth={5} />
            <path d="M-24,-84 Q0,-104 24,-84 L20,-66 Q0,-80 -20,-66 Z" fill="#c8402e" stroke={INK} strokeWidth={4} />
          </g>))}
        <Cone x={180} y={520} gx={540} w={460} />
        <BigText x={640} y={330} t={sf / 30 - 2.2} size={128}>1325</BigText>
        <Dust f={f} /></g>) },
    // 7 two centuries later: timeline gap
    { from: B[6], to: B[7], z0: 1.02, z1: 1.08, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn8)" />
        <Sun x={540} y={380} r={58} c="#ffb070" />
        <Tower x={220} s={0.78} /><g transform="translate(860 1500) scale(0.62)"><Pyramid x={0} y={0} s={1} /></g>
        <Ground c="#7d7a58" /><Cone x={540} y={380} gx={540} w={470} />
        {/* timeline bar */}
        <g>
          <rect x={110} y={1076} width={860} height={30} rx={15} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
          <rect x={110} y={1076} width={860 * ramp(sf, 16, 96)} height={30} rx={15} fill="#f2c94c" />
          <circle cx={150} cy={1091} r={34} fill="#2e3a5c" stroke={INK} strokeWidth={6} />
          <circle cx={930} cy={1091} r={34} fill="#1e7d74" stroke={INK} strokeWidth={6} />
          <text x={150} y={1186} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={58} fill="#fff7e0" stroke={INK} strokeWidth={7} paintOrder="stroke">1096</text>
          <text x={930} y={1186} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={58} fill="#fff7e0" stroke={INK} strokeWidth={7} paintOrder="stroke">1325</text>
        </g>
        <BigText x={540} y={700} t={sf / 30 - 1.2} size={104}>2 ABAD LEBIH</BigText>
        <Student x={400} s={1.3} book />
        <Mexica x={690} s={1.3} seed={4} mood="happy" />
        <Dust f={f} /></g>) },
    // 8 Aztec empire formed 1428
    { from: B[7], to: B[8], z0: 1, z1: 1.06, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk8)" />
        <Sun x={880} y={500} r={60} c="#ff9a52" />
        <path d={`M-40,${G} L280,1020 L560,${G} L860,1060 L1120,${G} Z`} fill="#6e5248" />
        <Ground c="#8a6a4a" /><Cone x={880} y={500} gx={540} w={460} />
        <g transform="translate(540 1500) scale(1.02)"><Pyramid x={0} y={0} s={1} /></g>
        <Flag x={150} s={1.05} c="#1e7d74" f={f} /><Flag x={800} s={1.05} c="#c8402e" f={f} />
        <Mexica x={300} s={1.36} mood="happy" armR={104} elbowR={-20} />
        <Mexica x={790} s={1.36} seed={7} mood="happy" armL={-104} elbowL={20} />
        <BigText x={540} y={330} t={sf / 30 - 2.4} size={130}>1428</BigText>
        <Dust f={f} /></g>) },
    // 9 three cities alliance: three flags converge
    { from: B[8], to: B[9], z0: 1.02, z1: 1.09, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dry8)" />
        <Sun x={540} y={360} r={64} />
        <path d={`M-40,${G} L300,1060 L600,${G} L900,1100 L1120,${G} Z`} fill="#b08a5e" />
        <Ground c="#a8905a" /><Cone x={540} y={360} gx={540} w={470} />
        <g transform="translate(180 1500) scale(0.52)"><Pyramid x={0} y={0} s={1} /></g>
        <g transform="translate(540 1500) scale(0.66)"><Pyramid x={0} y={0} s={1} /></g>
        <g transform="translate(900 1500) scale(0.52)"><Pyramid x={0} y={0} s={1} /></g>
        <Flag x={keys(sf, [[0, 120], [70, 330]])} s={0.95} c="#1e7d74" f={f} />
        <Flag x={540} s={1.1} c="#f2c94c" f={f} />
        <Flag x={keys(sf, [[0, 820], [70, 640]])} s={0.95} c="#c8402e" f={f} />
        <Mexica x={380} s={1.4} mood="happy" armR={88} elbowR={-14} />
        <Mexica x={700} s={1.4} seed={5} mood="happy" facing={-1} armR={88} elbowR={-14} />
        <Dust f={f} c="#f2dfae" /></g>) },
    // 10 Oxford already teaching 332 years: counter + split
    { from: B[9], to: B[10], z0: 1.03, z1: 1.1, fx: 540, fy: 990, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn8)" />
        <rect x={540} width={540} height={VH} fill="url(#dusk8)" opacity={0.92} />
        <Sun x={180} y={430} r={52} c="#ffb070" /><Sun x={900} y={430} r={52} c="#ff9a52" />
        <Tower x={270} s={0.92} />
        <g transform="translate(810 1500) scale(0.72)"><Pyramid x={0} y={0} s={1} /></g>
        <Ground c="#6d6a4e" /><Cone x={180} y={430} gx={300} w={340} />
        <path d="M540,240 L540,1500" stroke="#f4ecd8" strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" />
        <Student x={300} s={1.42} book mood="happy" />
        <Mexica x={800} s={1.34} seed={3} mood="surprised" look={[-8, -4]} />
        <BigText x={540} y={640} t={sf / 30 - 1.0} size={170} c="#ffdf8a">332</BigText>
        <BigText x={540} y={790} t={sf / 30 - 1.5} size={76}>TAHUN LEBIH DULU</BigText>
        <Dust f={f} /></g>) },
    // 11 Tenochtitlan falls 1521: smoke, Spanish banner
    { from: B[10], to: B[11], z0: 1, z1: 1.06, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk8)" />
        <Sun x={170} y={560} r={54} c="#e86a3a" />
        <rect y={1260} width={VW} height={660} fill="#2e4a5e" />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${mod(i * 149 + sf * 1.4, 1200) - 60},${1330 + (i % 5) * 104} q38,-14 76,0`} stroke="#7fa8c0" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.55} />)}
        <ellipse cx={470} cy={1276} rx={440} ry={58} fill="#6d7050" stroke={INK} strokeWidth={5} />
        <g transform="translate(470 1282) scale(0.94)"><Pyramid x={0} y={0} s={1} smoke={ramp(sf, 20, 80)} /></g>
        {/* Spanish ship + banner */}
        <g transform={`translate(${keys(sf, [[0, 980], [110, 880]])} 1440)`}>
          <path d="M-130,60 Q0,110 130,60 L96,-10 L-96,-10 Z" fill="#4a3826" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M0,-10 L0,-300" stroke="#382a20" strokeWidth={12} strokeLinecap="round" />
          <path d={`M0,-300 q64,${-14 + Math.sin(f / 9) * 8} 128,0 q-64,22 -128,28 Z`} fill="#f4f1e6" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M40,-292 l0,20 M30,-282 l20,0" stroke="#c8402e" strokeWidth={8} strokeLinecap="round" />
          <path d="M6,-240 q74,10 96,84 q-52,16 -96,-6 Z" fill="#e8e2d2" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        </g>
        <Cone x={170} y={560} gx={470} w={440} />
        <BigText x={470} y={330} t={sf / 30 - 2.6} size={126}>1521</BigText>
        <Dust f={f} c="#d8b8a0" /></g>) },
    // 12 Oxford today: modern students, bikes, noon
    { from: B[11], to: B[12], z0: 1, z1: 1.06, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#noon8)" />
        <Sun x={170} y={360} />
        <College x={240} w={440} h={400} /><Tower x={820} s={1.05} />
        <Tree x={560} s={0.9} /><Ground c="#7d9a5e" scroll={sf * 2} /><Cone x={170} y={360} gx={500} w={440} />
        <Student x={keys(sf, [[0, 260], [107, 470]])} s={1.44} coat="#c85a2e" cap={false} walk={f * 0.34} book mood="happy" />
        <Student x={keys(sf, [[0, 620], [107, 800]])} s={1.36} coat="#2e7d9e" cap={false} walk={f * 0.34 + 2} seed={6} mood="happy" />
        {/* bicycle */}
        <g transform={`translate(${keys(sf, [[0, 120], [107, 330]])} ${G + 128})`} stroke={INK} fill="none">
          <circle cx={-72} cy={0} r={46} strokeWidth={8} /><circle cx={78} cy={0} r={46} strokeWidth={8} />
          <path d="M-72,0 L-8,-74 L78,0 L6,0 L-8,-74 M6,0 L22,-88 M-24,-84 L8,-84 M22,-88 q26,-8 34,10" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <Dust f={f} /></g>) },
    // 13 timelines side by side slide together
    { from: B[12], to: B[13], z0: 1.02, z1: 1.08, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn8)" />
        <Sun x={540} y={370} r={60} c="#ffb070" />
        <Tower x={keys(sf, [[0, 150], [70, 300]])} s={0.8} />
        <g transform={`translate(${keys(sf, [[0, 930], [70, 780]])} 1500) scale(0.68)`}><Pyramid x={0} y={0} s={1} /></g>
        <Ground c="#6d6a4e" /><Cone x={540} y={370} gx={540} w={470} />
        {/* two timeline rails */}
        {[880, 1010].map((ry, ri) => (
          <g key={ry}>
            <rect x={100} y={ry} width={880} height={26} rx={13} fill="#f4ecd8" stroke={INK} strokeWidth={5} />
            <rect x={100} y={ry} width={880 * ramp(sf, 12 + ri * 14, 92 + ri * 14)} height={26} rx={13} fill={ri ? "#1e7d74" : "#f2c94c"} />
          </g>
        ))}
        <text x={150} y={852} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={54} fill="#fff7e0" stroke={INK} strokeWidth={7} paintOrder="stroke">OXFORD 1096</text>
        <text x={930} y={982} textAnchor="end" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={54} fill="#fff7e0" stroke={INK} strokeWidth={7} paintOrder="stroke">AZTEK 1428</text>
        <Student x={420} s={1.36} book mood="surprised" look={[8, -4]} />
        <Mexica x={680} s={1.36} seed={4} mood="surprised" look={[-8, -4]} />
        <Dust f={f} /></g>) },
    // 14 closing question
    { from: B[13], to: B[14], z0: 1.02, z1: 1.1, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk8)" />
        <Sun x={540} y={880} r={88} c="#ff8a4a" />
        <Tower x={170} s={0.82} />
        <g transform="translate(900 1500) scale(0.66)"><Pyramid x={0} y={0} s={1} /></g>
        <Ground c="#5e563e" /><Cone x={540} y={880} gx={540} w={500} />
        <Student x={400} s={1.5} book mood="happy" armR={sf > 34 ? 112 : 60} elbowR={-24} />
        <Mexica x={700} s={1.46} seed={5} mood="happy" facing={-1} armR={sf > 34 ? 112 : 60} elbowR={-24} />
        <BigText x={540} y={480} t={sf / 30 - 0.4} size={200} c="#ffdf8a">?</BigText>
        <Dust f={f} /></g>) },
  ];
  return (
    <AbsoluteFill style={{ background: "#3a4a73" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <rect width={VW} height={VH} fill="url(#vig8)" opacity={0.5} />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} y={1360} />
    </AbsoluteFill>
  );
};
