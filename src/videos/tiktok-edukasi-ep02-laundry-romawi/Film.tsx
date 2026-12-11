import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, VOICE_END } from "./words";

// Ep 2 "Laundry Air Kencing Romawi" — visual only (audio premixed in voice/voice.mp3).
// Line cue frames: 12 136 228 341 421 516 610 697 818 906 995 1135 1256 1389 · voice end 1508
export const FILM_FRAMES = 1574;
const G = 1520;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Bg: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="75%">
        <stop offset="62%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.38" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Particles: React.FC<{ f: number; color?: string; n?: number; rise?: boolean }> = ({ f, color = "#fff3d6", n = 30, rise }) => (
  <g fill={color}>
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.4 + (i % 5) * 0.13), 1180) - 50;
      const y = rise ? 1500 - mod(hsh(i * 7) * 1150 + f * (1.1 + (i % 3) * 0.5), 1180)
        : 240 + mod(hsh(i * 7) * 1150 + Math.sin(f / 38 + i) * 24, 1180);
      return <circle key={i} cx={x} cy={y} r={1.7 + (i % 3)} opacity={0.14 + (i % 4) * 0.07} />;
    })}
  </g>
);
const Cone: React.FC<{ x: number; y: number; w: number; h: number; color?: string; op?: number; tilt?: number }> = ({ x, y, w, h, color = "#ffe9a8", op = 0.16, tilt = 0 }) => (
  <g>
    <polygon points={`${x},${y} ${x - w / 2 + tilt},${y + h} ${x + w / 2 + tilt},${y + h}`} fill={color} opacity={op} />
    <ellipse cx={x + tilt} cy={y + h} rx={w / 2} ry={34} fill={color} opacity={op + 0.1} />
  </g>
);
const Sun: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 70 }) => (
  <g><circle cx={x} cy={y} r={r * 1.9} fill="#ffd94d" opacity={0.18} /><circle cx={x} cy={y} r={r} fill="#ffd94d" stroke={INK} strokeWidth={6} /></g>
);
const BigText: React.FC<{ x: number; y: number; text: string; f: number; at: number; size?: number; color?: string }> =
  ({ x, y, text, f, at, size = 110, color = "#ffffff" }) => {
    const k = pop(f, at, 12); if (k <= 0) return null;
    return <g transform={`translate(${x} ${y}) scale(${k})`}>
      <text textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight={900} fontSize={size} fill={color}
        stroke={INK} strokeWidth={size / 9} paintOrder="stroke" letterSpacing={2}>{text}</text></g>;
  };
const Sparkle: React.FC<{ x: number; y: number; f: number; at: number }> = ({ x, y, f, at }) => {
  const t = mod(f - at, 46) / 46; if (f < at) return null;
  const k = Math.sin(t * Math.PI);
  return <g transform={`translate(${x} ${y}) rotate(${t * 80}) scale(${k})`}>
    <path d="M0,-42 L9,-9 L42,0 L9,9 L0,42 L-9,9 L-42,0 L-9,-9Z" fill="#fffbe6" stroke={INK} strokeWidth={3} /></g>;
};
// Roman: cream tunic + red/purple sash + optional laurel wreath
const Roman: React.FC<{ x: number; y: number; s?: number; f: number; sash?: string; laurel?: boolean; armR?: number; armL?: number; elbowR?: number; elbowL?: number; mood?: any; look?: [number, number]; walk?: number; sweat?: number; holdR?: React.ReactNode }> =
  ({ x, y, s = 0.98, f, sash = "#b03a2e", laurel, armR, armL, elbowR, elbowL, mood = "neutral", look, walk, sweat, holdR }) => (
    <g>
      <Figure x={x} y={y} s={s} coat="#f0e2c4" coatDark="#c9b183" mood={mood} look={look} blink={blinkAt(f, 4)}
        armR={armR} armL={armL} elbowR={elbowR} elbowL={elbowL} walk={walk} sweat={sweat} holdR={holdR} />
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-46,-288 L40,-176 L56,-190 L-30,-300Z" fill={sash} stroke={INK} strokeWidth={4} strokeLinejoin="round" opacity={0.95} />
        {laurel && <g fill="#2e7d4f" stroke={INK} strokeWidth={3.5}>
          {[-52, -34, -14, 8, 30, 50].map((lx, i) => (
            <ellipse key={i} cx={lx} cy={-398 + Math.abs(lx) * 0.32} rx={17} ry={9} transform={`rotate(${lx * 0.7} ${lx} ${-398 + Math.abs(lx) * 0.32})`} />
          ))}
        </g>}
      </g>
    </g>
  );
const Amphora: React.FC<{ x: number; y: number; s?: number; tone?: string; liquid?: boolean }> = ({ x, y, s = 1, tone = "#c96f3b", liquid }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={62} ry={11} fill="#000" opacity={0.2} />
    <path d="M-30,-218 L30,-218 L24,-168 Q78,-128 70,-58 Q62,0 0,0 Q-62,0 -70,-58 Q-78,-128 -24,-168Z" fill={tone} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-30,-200 Q-88,-182 -72,-112 M30,-200 Q88,-182 72,-112" stroke={tone} strokeWidth={17} fill="none" strokeLinecap="round" />
    <path d="M-30,-200 Q-88,-182 -72,-112 M30,-200 Q88,-182 72,-112" stroke={INK} strokeWidth={3.5} fill="none" opacity={0.45} />
    <rect x={-38} y={-232} width={76} height={20} rx={8} fill={mix(tone, "#000000", 0.18)} stroke={INK} strokeWidth={5} />
    {liquid && <ellipse cx={0} cy={-226} rx={30} ry={8} fill="#f2d24b" />}
    <path d="M-58,-96 Q0,-72 58,-96 M-52,-58 Q0,-36 52,-58" stroke="#000" strokeWidth={4} fill="none" opacity={0.28} />
    <path d="M-38,-160 Q-56,-90 -34,-30" stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.35} />
  </g>
);
const Vat: React.FC<{ x: number; y: number; w?: number; front?: boolean; f: number; foam?: number }> = ({ x, y, w = 620, front, f, foam = 1 }) => (
  <g>
    {!front && <g>
      <ellipse cx={x} cy={y} rx={w / 2} ry={62} fill="#8fa3b8" stroke={INK} strokeWidth={6} />
      <ellipse cx={x} cy={y - 4} rx={w / 2 - 34} ry={46} fill="#cfe3ee" />
      <g fill="#ffffff">
        {Array.from({ length: 16 }, (_, i) => {
          const bx = x - w / 2 + 60 + hsh(i * 3) * (w - 120);
          const by = y - 18 + hsh(i * 5) * 34 + Math.sin(f / 7 + i * 2) * 4;
          return <circle key={i} cx={bx} cy={by} r={(7 + (i % 4) * 4) * foam} opacity={0.85} />;
        })}
      </g>
    </g>}
    {front && <g>
      <path d={`M ${x - w / 2},${y} L ${x + w / 2},${y} L ${x + w / 2 - 46},${y + 300} Q ${x},${y + 336} ${x - w / 2 + 46},${y + 300}Z`}
        fill="#a8b6c4" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d={`M ${x - w / 2 + 26},${y + 86} L ${x + w / 2 - 26},${y + 86} M ${x - w / 2 + 40},${y + 188} L ${x + w / 2 - 40},${y + 188}`}
        stroke="#000" strokeWidth={5} opacity={0.25} />
      {[0.25, 0.5, 0.75].map((t) => <path key={t} d={`M ${x - w / 2 + w * t},${y + 8} L ${x - w / 2 + w * t - 12},${y + 296}`} stroke="#000" strokeWidth={4} opacity={0.2} />)}
      <ellipse cx={x} cy={y + 318} rx={w / 2 - 30} ry={20} fill="#000" opacity={0.18} />
    </g>}
  </g>
);
const Cloth: React.FC<{ x: number; y: number; s?: number; tone?: string; stain?: number; f: number }> = ({ x, y, s = 1, tone = "#ffffff", stain = 0, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={`M-120,-150 Q-60,${-172 + Math.sin(f / 9) * 6} 0,-150 Q60,${-172 - Math.sin(f / 9) * 6} 120,-150 L104,120 Q52,${142 + Math.sin(f / 11) * 5} 0,120 Q-52,${142 - Math.sin(f / 11) * 5} -104,120Z`}
      fill={tone} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-120,-108 L120,-108" stroke="#b03a2e" strokeWidth={13} opacity={0.85} />
    <g fill="#8a6a44" opacity={stain}>
      <ellipse cx={-48} cy={-30} rx={42} ry={30} /><ellipse cx={44} cy={34} rx={52} ry={36} /><ellipse cx={-6} cy={78} rx={34} ry={22} />
    </g>
    <path d="M-70,-140 Q-58,0 -66,112 M70,-140 Q58,0 66,112" stroke="#000" strokeWidth={4} fill="none" opacity={0.16} />
  </g>
);
const Stink: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g stroke="#7fae3f" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.85}>
    {[0, 1, 2].map((i) => {
      const t = mod(f + i * 15, 45) / 45, sx = x + (i - 1) * 62;
      return <path key={i} d={`M ${sx},${y - t * 150} q 26,-34 0,-64 q -26,-30 0,-60`} opacity={1 - t} />;
    })}
  </g>
);
const Building: React.FC<{ x: number; w: number; h: number; tone: string }> = ({ x, w, h, tone }) => (
  <g>
    <rect x={x} y={G - h} width={w} height={h} fill={tone} stroke={INK} strokeWidth={5} />
    <polygon points={`${x - 18},${G - h} ${x + w / 2},${G - h - 92} ${x + w + 18},${G - h}`} fill="#a84a32" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    {[0.22, 0.5, 0.78].map((t) => (
      <g key={t}><rect x={x + w * t - 17} y={G - h + 66} width={34} height={h - 66} fill="#f0e2c4" stroke={INK} strokeWidth={4} />
        <rect x={x + w * t - 25} y={G - h + 48} width={50} height={22} fill="#e3d0a4" stroke={INK} strokeWidth={4} /></g>
    ))}
    <rect x={x + w / 2 - 42} y={G - 190} width={84} height={190} fill="#4a3423" stroke={INK} strokeWidth={5} />
  </g>
);
const Street: React.FC<{ f: number; scroll?: number }> = ({ f, scroll = 0 }) => (
  <g>
    <Bg id="street" top="#4aa3e0" mid="#bfe3f2" bot="#f7dc9e" />
    <Sun x={180} y={300} /><Cone x={180} y={345} w={820} h={1120} tilt={260} op={0.1} />
    <g fill="#fff" opacity={0.85}>{[0, 1].map((i) => { const cx = mod(500 + i * 620 - f * 0.5, 1450) - 180; return (
      <g key={i}><ellipse cx={cx} cy={240 + i * 140} rx={125} ry={32} /><ellipse cx={cx + 78} cy={222 + i * 140} rx={84} ry={28} /></g>); })}</g>
    <g transform={`translate(${-mod(scroll * 0.35, 760)} 0)`}>
      {[0, 1, 2].map((u) => <g key={u} transform={`translate(${u * 760} 0)`}>
        <Building x={30} w={330} h={560} tone="#e8cf9e" /><Building x={400} w={300} h={450} tone="#dfc08c" />
      </g>)}
    </g>
    <rect y={G} width={VW} height={VH - G} fill="#c9b183" />
    <g stroke="#a8895a" strokeWidth={6}>
      {[0, 1, 2].map((i) => <path key={i} d={`M0,${G + 86 + i * 104} L1080,${G + 86 + i * 104}`} />)}
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${mod(i * 230 - scroll, 1240) - 80},${G} L ${mod(i * 230 - scroll, 1240) - 140},${VH}`} />)}
    </g>
  </g>
);
const Interior: React.FC<{ f: number; dusk?: boolean }> = ({ f, dusk }) => (
  <g>
    <Bg id={dusk ? "intD" : "int"} top={dusk ? "#4a3428" : "#8a6a4a"} mid={dusk ? "#6e4a30" : "#b08a5e"} bot={dusk ? "#54382a" : "#c9a876"} />
    {/* stone block wall */}
    <g stroke="#000" strokeWidth={4} opacity={0.2}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M0,${300 + i * 190} L1080,${300 + i * 190}`} />)}
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${180 + i * 260},0 L ${180 + i * 260},${G}`} />)}
    </g>
    {/* window = motivated light */}
    <g>
      <rect x={742} y={210} width={252} height={380} rx={18} fill={dusk ? "#ffb35c" : "#cfeaff"} stroke={INK} strokeWidth={8} />
      <path d="M868,210 L868,590 M742,400 L994,400" stroke={INK} strokeWidth={8} />
      {!dusk && <Sun x={868} y={320} r={46} />}
    </g>
    <Cone x={868} y={470} w={780} h={1030} tilt={-300} color={dusk ? "#ffb35c" : "#ffe9a8"} op={0.15} />
    {/* hanging togas on a line */}
    <path d="M40,330 Q330,392 640,336" stroke={INK} strokeWidth={6} fill="none" />
    <Cloth x={190} y={520} s={0.78} f={f} /><Cloth x={470} y={530} s={0.72} f={f + 14} tone="#f6ecd4" />
    <rect y={G} width={VW} height={VH - G} fill={dusk ? "#6e5138" : "#9a7a52"} />
    <g stroke="#000" strokeWidth={5} opacity={0.22}>{[0, 1, 2].map((i) => <path key={i} d={`M0,${G + 92 + i * 108} L1080,${G + 92 + i * 108}`} />)}</g>
  </g>
);
const Torch: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>
    <rect x={x - 11} y={y} width={22} height={190} fill="#5d4030" stroke={INK} strokeWidth={4} />
    <path d={`M ${x},${y - 128 - Math.sin(f / 4) * 12} Q ${x + 44},${y - 52} ${x + 26},${y} Q ${x},${y + 22} ${x - 26},${y} Q ${x - 44},${y - 52} ${x},${y - 128 - Math.sin(f / 4) * 12}Z`}
      fill="#ff8a3c" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d={`M ${x},${y - 78} Q ${x + 24},${y - 34} ${x + 13},${y} Q ${x},${y + 12} ${x - 13},${y} Q ${x - 24},${y - 34} ${x},${y - 78}Z`} fill="#ffd94d" />
    <circle cx={x} cy={y - 40} r={105} fill="#ffb35c" opacity={0.2} />
  </g>
);
const Coin: React.FC<{ x: number; y: number; r?: number; f?: number }> = ({ x, y, r = 42, f = 0 }) => (
  <g transform={`translate(${x} ${y + Math.sin(f / 8) * 5})`}>
    <circle r={r} fill="#f2c14e" stroke={INK} strokeWidth={6} /><circle r={r * 0.72} fill="none" stroke="#b8860b" strokeWidth={5} />
    <text y={r * 0.36} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={r * 1.05} fill="#8a5f00">V</text>
  </g>
);
const Stomper: React.FC<{ f: number; x?: number }> = ({ f, x = 540 }) => {
  const bob = Math.abs(Math.sin(f / 5.2)) * 26;
  return (
    <g>
      <Vat x={x} y={G - 120} w={660} f={f} />
      <Roman x={x} y={G - 118 - bob} s={1.06} f={f} mood="worried" look={[0, 6]} walk={f * 0.6}
        armR={72 + Math.sin(f / 5.2) * 18} armL={-72 - Math.sin(f / 5.2) * 18} sweat={0.75} />
      <Vat x={x} y={G - 120} w={660} f={f} front />
      {/* splashes on the beat */}
      <g fill="#dff2ff">
        {[0, 1, 2, 3].map((i) => { const t = mod(f + i * 8, 33) / 33;
          return <circle key={i} cx={x + (i - 1.5) * 120 + t * (i - 1.5) * 60} cy={G - 150 - Math.sin(t * Math.PI) * 95} r={9 - t * 3} opacity={1 - t} />; })}
      </g>
    </g>
  );
};

const shots: ShotDef[] = [
  // 1 hook: stomping toga in the vat, jars beside, window light
  { from: 0, to: 132, z0: 1, z1: 1.035, fx: 540, fy: 1050, render: (f) => (
    <g><Interior f={f} /><Stomper f={f} x={500} />
      <Amphora x={925} y={G + 130} s={0.92} liquid /><Amphora x={105} y={G + 150} s={0.78} />
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 2 jorok tapi serius: pinching nose at a jar
  { from: 132, to: 224, render: (f) => (
    <g><Interior f={f} />
      <Amphora x={330} y={G + 60} s={1.5} liquid /><Stink x={330} y={G - 300} f={f} />
      <Roman x={720} y={G + 70} s={1.12} f={f} mood="worried" look={[-8, 2]} armR={118} elbowR={-72} armL={-64} sweat={0.6} />
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 3 collecting urine: walking right with jar, street parallax left
  { from: 224, to: 337, render: (f) => (
    <g><Street f={f} scroll={f * 4.4} />
      <Amphora x={mod(1180 - f * 4.4, 1300) - 110} y={G + 40} s={0.85} liquid />
      <Amphora x={mod(760 - f * 4.4, 1300) - 110} y={G + 66} s={0.95} />
      <Roman x={500} y={G + 60} s={1.05} f={f} walk={f * 0.36} mood="neutral" look={[7, 0]} armR={38} elbowR={-58}
        holdR={<g transform="translate(26 6) scale(0.52)"><path d="M-30,-218 L30,-218 L24,-168 Q78,-128 70,-58 Q62,0 0,0 Q-62,0 -70,-58 Q-78,-128 -24,-168Z" fill="#c96f3b" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
          <rect x={-38} y={-232} width={76} height={20} rx={8} fill="#a85a2e" stroke={INK} strokeWidth={8} /></g>} />
      <Particles f={f} /><Vig id="street" /></g>) },
  // 4 urine contains ammonia: jar + molecule pop
  { from: 337, to: 417, render: (f) => (
    <g><Interior f={f} />
      <Amphora x={400} y={G + 90} s={1.85} liquid /><Stink x={400} y={G - 360} f={f} />
      <g transform={`translate(760 760) scale(${pop(f, 16, 12)})`}>
        <circle r={86} fill="#7db8e8" stroke={INK} strokeWidth={7} />
        <text y={30} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={82} fill="#fff" stroke={INK} strokeWidth={7} paintOrder="stroke">N</text>
        {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 - Math.PI / 2 + f / 60;
          const hx = Math.cos(a) * 168, hy = Math.sin(a) * 168;
          return <g key={i}><path d={`M0,0 L${hx},${hy}`} stroke={INK} strokeWidth={10} />
            <circle cx={hx} cy={hy} r={50} fill="#ffffff" stroke={INK} strokeWidth={6} />
            <text x={hx} y={hy + 20} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={56} fill={INK}>H</text></g>; })}
      </g>
      <BigText x={540} y={420} text="AMONIA" f={f} at={20} size={128} color="#bfe6ff" />
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 5 ammonia = strong cleaner: sparkle burst
  { from: 417, to: 512, render: (f) => (
    <g><Interior f={f} />
      <Cloth x={540} y={1010} s={1.5} f={f} />
      <Sparkle x={330} y={800} f={f} at={6} /><Sparkle x={760} y={760} f={f} at={18} />
      <Sparkle x={700} y={1120} f={f} at={30} /><Sparkle x={360} y={1160} f={f} at={42} />
      <Roman x={205} y={G + 80} s={1.0} f={f} mood="happy" look={[8, -4]} armR={96} armL={-30} />
      <Particles f={f} rise color="#ffffff" /><Vig id="int" /></g>) },
  // 6 dissolves fat & stains: stain fades in vat
  { from: 512, to: 606, render: (f, p) => (
    <g><Interior f={f} />
      <Vat x={540} y={G - 60} w={700} f={f} foam={1.3} />
      <Cloth x={540} y={G - 190} s={1.25} f={f} stain={lerp(0.95, 0.05, ramp(p, 0.15, 0.9))} tone={mix("#d8c9a8", "#ffffff", ramp(p, 0.15, 0.9))} />
      <Vat x={540} y={G - 60} w={700} f={f} front />
      <g fill="#ffffff">{[0, 1, 2, 3, 4].map((i) => { const t = mod(f + i * 11, 55) / 55;
        return <circle key={i} cx={360 + i * 90 + Math.sin(f / 8 + i) * 14} cy={G - 190 - t * 260} r={10 + t * 22} opacity={0.5 * (1 - t)} />; })}</g>
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 7 clothes soaked in big vat
  { from: 606, to: 693, render: (f) => (
    <g><Interior f={f} />
      <Vat x={540} y={G - 90} w={760} f={f} foam={1.15} />
      <Cloth x={400} y={G - 215 + Math.sin(f / 10) * 10} s={0.95} f={f} />
      <Cloth x={660} y={G - 200 + Math.cos(f / 10) * 10} s={0.85} f={f + 12} tone="#f6ecd4" />
      <Vat x={540} y={G - 90} w={760} f={f} front />
      <Roman x={140} y={G + 90} s={0.95} f={f} mood="neutral" look={[8, 4]} armR={64} elbowR={-24} />
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 8 stomping like pressing grapes
  { from: 693, to: 814, render: (f) => (
    <g><Interior f={f} /><Stomper f={f} x={430} />
      {/* grape barrel comparison */}
      <g transform="translate(905 0)">
        <path d={`M-105,${G - 60} L105,${G - 60} L88,${G + 190} Q0,${G + 216} -88,${G + 190}Z`} fill="#8a5a34" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M-100,${G + 30} L100,${G + 30} M-94,${G + 120} L94,${G + 120}`} stroke="#5d4030" strokeWidth={13} />
        <g fill="#6e3a8a" stroke={INK} strokeWidth={4}>
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={-70 + (i % 4) * 46} cy={G - 78 - Math.floor(i / 4) * 38 + Math.sin(f / 6 + i) * 4} r={25} />)}
        </g>
        <path d={`M0,${G - 190} q 8,-40 44,-52 q 4,40 -30,58Z`} fill="#2e7d4f" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
  // 9 rinsed clean: pouring water over white toga
  { from: 814, to: 902, render: (f) => (
    <g><Interior f={f} />
      <path d="M120,420 Q540,500 960,420" stroke={INK} strokeWidth={6} fill="none" />
      <Cloth x={540} y={790} s={1.35} f={f} />
      <Sparkle x={350} y={640} f={f} at={8} /><Sparkle x={740} y={700} f={f} at={24} />
      <g transform={`translate(880 560) rotate(${-38 + Math.sin(f / 9) * 5})`}>
        <path d="M-30,-150 L30,-150 L24,-104 Q72,-68 64,-6 Q56,44 0,44 Q-56,44 -64,-6 Q-72,-68 -24,-104Z" fill="#7db8e8" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <rect x={-38} y={-164} width={76} height={20} rx={8} fill="#4a86b8" stroke={INK} strokeWidth={5} />
      </g>
      <path d="M800,520 Q700,640 660,780" stroke="#7dc4f2" strokeWidth={17} fill="none" strokeLinecap="round" opacity={0.85} />
      <g fill="#bfe6ff">{[0, 1, 2, 3].map((i) => { const t = mod(f + i * 9, 36) / 36;
        return <circle key={i} cx={430 + i * 75} cy={1010 + t * 300} r={8} opacity={1 - t} />; })}</g>
      <Roman x={190} y={G + 80} s={1.0} f={f} mood="happy" look={[8, -5]} armR={110} armL={-96} />
      <Particles f={f} rise color="#ffffff" /><Vig id="int" /></g>) },
  // 10 urine = valuable goods: jar among gold coins
  { from: 902, to: 991, render: (f) => (
    <g><Interior f={f} dusk /><Torch x={130} y={880} f={f} /><Cone x={130} y={830} w={640} h={760} tilt={200} color="#ffb35c" op={0.14} />
      <Amphora x={540} y={G + 40} s={1.7} liquid />
      <circle cx={540} cy={G - 300} r={270} fill="#ffd94d" opacity={0.16 + Math.sin(f / 9) * 0.05} />
      <Coin x={250} y={G + 120} r={52} f={f} /><Coin x={830} y={G + 110} r={58} f={f + 16} />
      <Coin x={345} y={G + 200} r={44} f={f + 30} /><Coin x={745} y={G + 205} r={46} f={f + 8} />
      <Sparkle x={400} y={900} f={f} at={10} /><Sparkle x={700} y={840} f={f} at={26} />
      <Particles f={f} rise color="#ffd9a0" /><Vig id="intD" /></g>) },
  // 11 Vespasianus taxes urine trade
  { from: 991, to: 1131, render: (f) => (
    <g><Interior f={f} dusk /><Torch x={945} y={860} f={f} /><Cone x={945} y={810} w={660} h={780} tilt={-220} color="#ffb35c" op={0.14} />
      <Roman x={400} y={G + 70} s={1.18} f={f} sash="#6e2a8a" laurel mood="sly" look={[8, 0]} armR={82} elbowR={-30} armL={-40}
        holdR={<g transform="translate(10 -8)"><circle r={40} fill="#f2c14e" stroke={INK} strokeWidth={6} />
          <text y={15} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={44} fill="#8a5f00">V</text></g>} />
      {/* tax scroll */}
      <g transform={`translate(790 ${G - 330}) rotate(4)`}>
        <rect x={-105} y={-170} width={210} height={340} rx={14} fill="#f6ecd4" stroke={INK} strokeWidth={6} />
        <rect x={-122} y={-192} width={244} height={30} rx={14} fill="#8a5a34" stroke={INK} strokeWidth={5} />
        <rect x={-122} y={162} width={244} height={30} rx={14} fill="#8a5a34" stroke={INK} strokeWidth={5} />
        <text y={-92} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={62} fill="#6e2a8a">PAJAK</text>
        {[0, 1, 2].map((i) => <path key={i} d={`M-72,${-40 + i * 56} L72,${-40 + i * 56}`} stroke="#8a7a5a" strokeWidth={9} strokeLinecap="round" />)}
        <circle cx={0} cy={128} r={30} fill="#b03a2e" stroke={INK} strokeWidth={4} />
      </g>
      <Amphora x={150} y={G + 120} s={0.9} liquid />
      <Particles f={f} rise color="#ffd9a0" /><Vig id="intD" /></g>) },
  // 12 modern cleaner bottle labelled amonia
  { from: 1131, to: 1252, render: (f) => (
    <g>
      <Bg id="kitchen" top="#bfe6f2" mid="#e8f6ee" bot="#f7e8c9" />
      <rect x={90} y={180} width={330} height={330} rx={16} fill="#cfeaff" stroke={INK} strokeWidth={7} />
      <path d="M255,180 L255,510 M90,345 L420,345" stroke={INK} strokeWidth={7} /><Sun x={255} y={300} r={52} />
      <Cone x={255} y={430} w={760} h={1050} tilt={250} op={0.11} />
      <rect x={560} y={250} width={430} height={26} rx={10} fill="#c9a876" stroke={INK} strokeWidth={5} />
      {[620, 760, 895].map((jx, i) => <g key={i}><rect x={jx - 42} y={140} width={84} height={112} rx={14} fill={["#f2a65a", "#7dc48a", "#e88aa0"][i]} stroke={INK} strokeWidth={5} />
        <rect x={jx - 30} y={118} width={60} height={26} rx={8} fill="#8a6a44" stroke={INK} strokeWidth={4} /></g>)}
      <rect y={G} width={VW} height={VH - G} fill="#d9c39a" />
      <rect x={0} y={G - 26} width={VW} height={30} fill="#a8895a" />
      {/* spray bottle */}
      <g transform={`translate(560 ${G})`}>
        <path d="M-105,0 L-92,-330 Q-88,-392 -30,-404 L64,-404 Q112,-392 108,-330 L96,0Z" fill="#3fa7d6" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <rect x={-34} y={-470} width={72} height={72} fill="#2456a6" stroke={INK} strokeWidth={6} />
        <path d="M38,-462 L168,-486 L176,-446 L44,-420Z" fill="#2456a6" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M60,-420 q44,44 30,104 l-40,-6 q10,-52 -18,-84Z" fill="#173a6e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <rect x={-88} y={-318} width={180} height={196} rx={16} fill="#ffffff" stroke={INK} strokeWidth={6} />
        <text y={-232} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={47} fill="#173a6e">AMONIA</text>
        <path d="M-58,-196 L58,-196 M-58,-162 L34,-162" stroke="#9ab8cc" strokeWidth={11} strokeLinecap="round" />
        <circle cx={0} cy={-272} r={17} fill="#7db8e8" stroke={INK} strokeWidth={4} />
      </g>
      <g fill="#bfe6ff">{[0, 1, 2, 3, 4].map((i) => { const t = mod(f + i * 7, 35) / 35;
        return <circle key={i} cx={745 + t * 190} cy={G - 470 + (i - 2) * 26 * t + t * 60} r={6 + t * 13} opacity={0.75 * (1 - t)} />; })}</g>
      <Sparkle x={300} y={1050} f={f} at={14} /><Sparkle x={855} y={1180} f={f} at={34} />
      <Particles f={f} color="#ffffff" /><Vig id="kitchen" /></g>) },
  // 13 factory, not toilet: split contrast
  { from: 1252, to: 1385, render: (f) => (
    <g>
      <Bg id="split2" top="#9fd4ee" mid="#e8f2e2" bot="#f7dc9e" />
      <Sun x={180} y={300} r={60} /><Cone x={180} y={345} w={700} h={1100} tilt={220} op={0.09} />
      {/* factory */}
      <g>
        <rect x={70} y={G - 430} width={400} height={430} fill="#d9e2ea" stroke={INK} strokeWidth={6} />
        <polygon points={`50,${G - 430} 270,${G - 560} 490,${G - 430}`} fill="#8a9ab0" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <rect x={360} y={G - 700} width={76} height={300} fill="#b03a2e" stroke={INK} strokeWidth={6} />
        <g fill="#ffffff">{[0, 1, 2].map((i) => { const t = mod(f + i * 16, 48) / 48;
          return <circle key={i} cx={398 + t * 90} cy={G - 720 - t * 170} r={26 + t * 34} opacity={0.75 * (1 - t)} />; })}</g>
        {[0, 1, 2].map((i) => <rect key={i} x={115 + i * 125} y={G - 360} width={84} height={104} fill="#bfe6ff" stroke={INK} strokeWidth={5} />)}
        <rect x={225} y={G - 190} width={96} height={190} fill="#4a5a6e" stroke={INK} strokeWidth={5} />
        <text x={270} y={G - 468} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={58} fill="#173a6e">PABRIK</text>
      </g>
      {/* crossed jar */}
      <Amphora x={790} y={G + 30} s={1.45} liquid /><Stink x={790} y={G - 330} f={f} />
      <path d={`M 620,${G - 420} L 960,${G - 40} M 960,${G - 420} L 620,${G - 40}`} stroke="#e04a3a" strokeWidth={26} strokeLinecap="round" opacity={0.92} />
      <rect y={G} width={VW} height={VH - G} fill="#c9b183" />
      <Figure x={270} y={G + 90} s={1.02} coat="#2e7d6b" coatDark="#1e5749" mood="happy" look={[0, -3]} blink={blinkAt(f, 6)}
        armR={104} elbowR={-66} armL={-40} />
      <Particles f={f} /><Vig id="split2" /></g>) },
  // 14 closing question in the fullonica
  { from: 1385, to: FILM_FRAMES, z0: 1.02, z1: 1.09, fx: 540, fy: 1000, render: (f) => (
    <g><Interior f={f} />
      <Vat x={790} y={G - 70} w={520} f={f} /><Vat x={790} y={G - 70} w={520} f={f} front />
      <Amphora x={140} y={G + 110} s={1.0} liquid /><Stink x={140} y={G - 140} f={f} />
      <Roman x={430} y={G + 80} s={1.14} f={f} mood="surprised" look={[0, -6]}
        armR={96 + Math.sin(f / 8) * 7} armL={-96 - Math.sin(f / 8) * 7} elbowR={38} elbowL={-38} />
      <BigText x={540} y={470} text="?" f={f} at={16} size={300} color="#ffe9a8" />
      <Particles f={f} rise color="#ffe9c9" /><Vig id="int" /></g>) },
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#8a6a4a" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} hide={f > VOICE_END + 18} />
    </AbsoluteFill>
  );
};
