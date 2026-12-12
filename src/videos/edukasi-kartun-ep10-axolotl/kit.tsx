import React from "react";

// Kit kartun ricksclips flat 2D untuk tes edukasi Emu War.
// Ciri: mata besar ekspresif, outline stiker putih, palet jenuh, subtitle bold
// kuning-putih, kamera DIAM per shot. Benda dunia ter-anchor (tidak ikut karakter).

export const VW = 1080;
export const VH = 1920;
export const INK = "#1d1626";
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eout = (t: number) => 1 - Math.pow(1 - t, 3);
export const eback = (t: number) => { const c1 = 1.7, c3 = c1 + 1; return t >= 1 ? 1 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const pop = (f: number, at: number, dur = 10) => eback(ramp(f, at, at + dur));
export const blinkAt = (f: number, seed = 0) => { const q = (f + seed * 41) % 104; return q < 4 ? Math.abs(Math.cos((q / 4) * Math.PI)) * 0.9 + 0.1 : 1; };
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b), k = clamp01(t);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join("");
};

export type ShotDef = { from: number; to: number; render: (f: number, p: number) => React.ReactNode };
// Kamera DIAM per shot (lock ricksclips): tanpa zoom/orbit/drift di dalam shot.
export const Shots: React.FC<{ f: number; shots: ShotDef[] }> = ({ f, shots }) => {
  const s = shots.find((x) => f >= x.from && f < x.to) ?? shots[shots.length - 1];
  const p = ramp(f, s.from, s.to);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      {s.render(f - s.from, p)}
    </svg>
  );
};

// ---------- mata besar ekspresif ----------
export type Mood = "neutral" | "worried" | "happy" | "surprised" | "sad" | "determined" | "smug";
export const BigEyes: React.FC<{ x: number; y: number; gap?: number; r?: number; look?: [number, number]; blink?: number; mood?: Mood }> =
  ({ x, y, gap = 34, r = 30, look = [0, 0], blink = 1, mood = "neutral" }) => {
    const [lx, ly] = look;
    const browY = y - r - 16;
    const inner = { neutral: 0, worried: -12, happy: -4, surprised: -14, sad: -10, determined: 12, smug: 4 }[mood];
    const outer = { neutral: 0, worried: 6, happy: -4, surprised: -14, sad: 8, determined: -6, smug: -8 }[mood];
    return (
      <g>
        {[-1, 1].map((side) => (
          <g key={side}>
            <ellipse cx={x + side * gap} cy={y} rx={r * 0.82} ry={r * blink} fill="#fff" stroke={INK} strokeWidth={6} />
            {blink > 0.25 && <g>
              <circle cx={x + side * gap + lx} cy={y + ly} r={r * 0.42} fill={INK} />
              <circle cx={x + side * gap + lx + r * 0.16} cy={y + ly - r * 0.18} r={r * 0.14} fill="#fff" />
            </g>}
            <path d={`M ${x + side * gap - side * r * 0.7},${browY + inner} L ${x + side * gap + side * r * 0.7},${browY + outer}`}
              stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
          </g>
        ))}
      </g>
    );
  };
export const Mouth: React.FC<{ x: number; y: number; mood: Mood; w?: number }> = ({ x, y, mood, w = 34 }) => {
  if (mood === "surprised") return <ellipse cx={x} cy={y + 6} rx={15} ry={20} fill="#5b2333" stroke={INK} strokeWidth={6} />;
  const d = {
    neutral: `M ${x - w / 2},${y} L ${x + w / 2},${y}`,
    worried: `M ${x - w / 2},${y + 6} q ${w / 4},-10 ${w / 2},0 q ${w / 4},10 ${w / 2},0`,
    happy: `M ${x - w / 2},${y - 4} Q ${x},${y + w * 0.75} ${x + w / 2},${y - 4}`,
    sad: `M ${x - w / 2},${y + 12} Q ${x},${y - w * 0.4} ${x + w / 2},${y + 12}`,
    determined: `M ${x - w / 2},${y + 4} L ${x + w / 2},${y - 2}`,
    smug: `M ${x - w / 2},${y + 2} Q ${x + w * 0.2},${y + 14} ${x + w / 2},${y - 8}`,
    surprised: "",
  }[mood];
  return <path d={d} stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
};

// ---------- EMU kartun ----------
// Origin = tanah di antara kaki. Badan oval besar, leher panjang, kepala kecil mata besar.
// run = fase lari radian (0 = diam). Kaki terangkat hanya saat mengayun ke depan.
export const Emu: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; run?: number; mood?: Mood;
  blink?: number; look?: [number, number]; tone?: string; headBob?: number;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, w = p.run ?? 0;
  const running = p.run !== undefined && p.run !== 0;
  const bob = running ? Math.abs(Math.sin(w)) * -14 : Math.sin((p.headBob ?? 0) / 18) * 3;
  const bodyY = -330 + bob;
  const step = running ? Math.sin(w) * 78 : 0;
  const lift = (ph: number) => (running ? Math.max(0, Math.cos(ph)) * 52 : 0);
  const legs: [number, number, number][] = [
    [-30 - step, -lift(w + Math.PI), lift(w + Math.PI)],
    [30 + step, -lift(w), lift(w)],
  ];
  const tone = p.tone ?? "#8a6a4a";
  const dark = mix(tone, "#000000", 0.3), light = mix(tone, "#ffffff", 0.22);
  const neckSway = running ? Math.sin(w) * 10 : Math.sin((p.headBob ?? 0) / 24) * 6;
  const headX = 215 + neckSway, headY = bodyY - 300 + bob * 0.6;
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s * fc} ${s})`}>
      <ellipse cx={0} cy={6} rx={190} ry={22} fill="#000" opacity={0.22} />
      {/* kaki: dua, napak tanah saat stance */}
      {legs.map(([fx, fy, lf], k) => {
        const hx = k ? 42 : -42, hy = bodyY + 105;
        const kx = (hx + fx) / 2 + 26 + lf * 0.5, ky = (hy + fy) / 2 + 10;
        const d = `M ${hx},${hy} L ${kx},${ky} L ${fx},${fy - 8}`;
        return (
          <g key={k} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} stroke="#fff" strokeWidth={30} />
            <path d={d} stroke="#6e5a44" strokeWidth={17} />
            <path d={`M ${fx - 6},${fy - 4} l 52,2 M ${fx - 2},${fy - 4} l 34,-14`} stroke="#fff" strokeWidth={24} />
            <path d={`M ${fx - 6},${fy - 4} l 52,2 M ${fx - 2},${fy - 4} l 34,-14`} stroke="#54432f" strokeWidth={12} />
          </g>
        );
      })}
      {/* ekor bulu */}
      <path d={`M -215,${bodyY - 40} q -90,-30 -120,40 q 60,10 70,44 q 30,-50 80,-30 Z`} fill={dark} stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
      <path d={`M -215,${bodyY - 40} q -90,-30 -120,40 q 60,10 70,44 q 30,-50 80,-30 Z`} fill={dark} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      {/* leher panjang */}
      <path d={`M 150,${bodyY - 60} Q 235,${bodyY - 190} ${headX - 18},${headY + 52}`} stroke="#fff" strokeWidth={76} fill="none" strokeLinecap="round" />
      <path d={`M 150,${bodyY - 60} Q 235,${bodyY - 190} ${headX - 18},${headY + 52}`} stroke={tone} strokeWidth={52} fill="none" strokeLinecap="round" />
      <path d={`M 168,${bodyY - 84} Q 240,${bodyY - 196} ${headX - 6},${headY + 46}`} stroke={dark} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.55} />
      {/* badan oval besar */}
      <ellipse cx={0} cy={bodyY} rx={238} ry={168} fill={tone} stroke="#fff" strokeWidth={26} />
      <ellipse cx={0} cy={bodyY} rx={238} ry={168} fill={tone} stroke={INK} strokeWidth={8} />
      {/* tekstur bulu: sisik lengkung */}
      <g fill="none" stroke={dark} strokeWidth={7} opacity={0.5} strokeLinecap="round">
        {[-150, -70, 10, 90].map((fx) => (
          <path key={fx} d={`M ${fx},${bodyY - 92} q 42,34 84,0 M ${fx - 18},${bodyY - 18} q 42,34 84,0 M ${fx},${bodyY + 58} q 42,34 84,0`} />
        ))}
      </g>
      <ellipse cx={-60} cy={bodyY - 92} rx={120} ry={52} fill={light} opacity={0.5} />
      {/* sayap kecil */}
      <path d={`M -30,${bodyY - 52} q 118,6 128,86 q -84,44 -168,6 q 4,-70 40,-92 Z`} fill={dark} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d={`M 6,${bodyY - 18} q 62,8 78,44 M -12,${bodyY + 22} q 58,10 84,34`} stroke={mix(dark, "#000000", 0.35)} strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* kepala kecil, mata BESAR */}
      <g>
        <ellipse cx={headX} cy={headY} rx={86} ry={72} fill={mix(tone, "#ffffff", 0.12)} stroke="#fff" strokeWidth={24} />
        <ellipse cx={headX} cy={headY} rx={86} ry={72} fill={mix(tone, "#ffffff", 0.12)} stroke={INK} strokeWidth={8} />
        <path d={`M ${headX - 52},${headY - 62} q 10,-40 44,-44 M ${headX - 14},${headY - 70} q 16,-34 44,-32`} stroke={dark} strokeWidth={11} fill="none" strokeLinecap="round" />
        <BigEyes x={headX - 6} y={headY - 12} gap={33} r={30} look={p.look ?? [6, 0]} blink={p.blink ?? 1} mood={p.mood ?? "neutral"} />
        {/* paruh */}
        <path d={`M ${headX + 62},${headY + 8} L ${headX + 142},${headY + 30} L ${headX + 58},${headY + 44} Z`} fill="#e8a33d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d={`M ${headX + 66},${headY + 27} L ${headX + 128},${headY + 30}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <circle cx={headX + 84} cy={headY + 18} r={5} fill={INK} />
        <ellipse cx={headX - 56} cy={headY + 34} rx={17} ry={10} fill="#f2a0a0" opacity={0.55} />
      </g>
    </g>
  );
};

// ---------- MANUSIA kartun (tentara / petani) ----------
// Origin = tanah. Kepala besar, mata besar, tepat DUA lengan tebal, kaki napak.
export const Human: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; mood?: Mood; blink?: number;
  look?: [number, number]; shirt: string; pants: string; hat: "slouch" | "straw" | "none";
  armL?: number; armR?: number; elbowL?: number; elbowR?: number; walk?: number;
  skin?: string; moustache?: boolean; sweat?: number; bob?: number;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, w = p.walk ?? 0;
  const walking = p.walk !== undefined && p.walk !== 0;
  const bob = (p.bob ?? 0) + (walking ? 3 + Math.cos(2 * w) * 4 : 0);
  const hipY = -300 - bob, shY = -540 - bob, headY = -672 - bob;
  const step = walking ? Math.sin(w) * 58 : 0;
  const lift = (ph: number) => (walking ? Math.max(0, Math.cos(ph)) * 30 : 0);
  const feet: [number, number, number][] = [
    [-52 - step, -lift(w + Math.PI), lift(w + Math.PI)],
    [52 + step, -lift(w), lift(w)],
  ];
  const limb = (sx: number, sy: number, a: number, len: number, bend = 0) => {
    const r1 = (a * Math.PI) / 180, r2 = ((a + bend) * Math.PI) / 180;
    const ex = sx + Math.sin(r1) * len * 0.52, ey = sy + Math.cos(r1) * len * 0.52;
    const hx = ex + Math.sin(r2) * len * 0.48, hy = ey + Math.cos(r2) * len * 0.48;
    return { d: `M ${sx},${sy} L ${ex},${ey} L ${hx},${hy}`, hx, hy };
  };
  const swing = walking ? Math.sin(w) * 20 : 0;
  const aL = limb(-92, shY + 26, (p.armL ?? -14) + swing, 238, p.elbowL ?? -12);
  const aR = limb(92, shY + 26, (p.armR ?? 14) - swing, 238, p.elbowR ?? -12);
  const skin = p.skin ?? "#f2c49b";
  const arm = (a: { d: string; hx: number; hy: number }) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={a.d} stroke="#fff" strokeWidth={64} />
      <path d={a.d} stroke={p.shirt} strokeWidth={44} />
      <circle cx={a.hx} cy={a.hy} r={27} fill={skin} stroke="#fff" strokeWidth={14} />
      <circle cx={a.hx} cy={a.hy} r={27} fill={skin} stroke={INK} strokeWidth={6} />
    </g>
  );
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s * fc} ${s})`}>
      <ellipse cx={0} cy={8} rx={150} ry={20} fill="#000" opacity={0.22} />
      {feet.map(([fx, fy, lf], k) => {
        const hx = k ? 46 : -46;
        const kx = (hx + fx) / 2 + 14 + lf * 0.4, ky = (hipY + fy) / 2;
        const d = `M ${hx},${hipY} L ${kx},${ky} L ${fx},${fy - 16}`;
        return (
          <g key={k}>
            <path d={d} stroke="#fff" strokeWidth={76} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} stroke={p.pants} strokeWidth={56} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${fx - 34},${fy + 2} q -4,-30 26,-32 l 34,0 q 34,2 36,32 z`} fill="#4a3421" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
            <path d={`M ${fx - 34},${fy + 2} q -4,-30 26,-32 l 34,0 q 34,2 36,32 z`} fill="#4a3421" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        );
      })}
      {arm(aL)}
      {/* torso */}
      <path d={`M -104,${shY} Q 0,${shY - 34} 104,${shY} L 118,${hipY + 16} Q 0,${hipY + 44} -118,${hipY + 16} Z`}
        fill={p.shirt} stroke="#fff" strokeWidth={26} strokeLinejoin="round" />
      <path d={`M -104,${shY} Q 0,${shY - 34} 104,${shY} L 118,${hipY + 16} Q 0,${hipY + 44} -118,${hipY + 16} Z`}
        fill={p.shirt} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M 34,${shY - 12} Q 104,${shY} 104,${shY} L 118,${hipY + 16} Q 70,${hipY + 30} 34,${hipY + 22} Z`} fill="#000" opacity={0.14} />
      <path d={`M -52,${shY - 14} L 0,${shY + 52} L 52,${shY - 14} L 34,${shY - 28} L 0,${shY + 16} L -34,${shY - 28} Z`}
        fill={mix(p.shirt, "#000000", 0.3)} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M 0,${shY + 52} L 0,${hipY + 18}`} stroke={INK} strokeWidth={6} strokeDasharray="9 7" />
      <g fill={mix(p.shirt, "#000000", 0.22)} stroke={INK} strokeWidth={6}>
        <path d={`M -92,${hipY - 92} l 54,0 l -6,36 l -42,0 Z`} /><path d={`M 38,${hipY - 92} l 54,0 l -6,36 l -42,0 Z`} />
      </g>
      <rect x={-118} y={hipY - 6} width={236} height={30} rx={8} fill="#5b4028" stroke={INK} strokeWidth={6} />
      <rect x={-22} y={hipY - 2} width={44} height={22} rx={5} fill="#e8c33d" stroke={INK} strokeWidth={5} />
      {/* kepala besar */}
      <circle cx={0} cy={headY} r={118} fill={skin} stroke="#fff" strokeWidth={26} />
      <circle cx={0} cy={headY} r={118} fill={skin} stroke={INK} strokeWidth={8} />
      <circle cx={-112} cy={headY + 8} r={22} fill={skin} stroke={INK} strokeWidth={6} />
      <circle cx={112} cy={headY + 8} r={22} fill={skin} stroke={INK} strokeWidth={6} />
      <BigEyes x={0} y={headY - 18} gap={44} r={40} look={p.look ?? [0, 0]} blink={p.blink ?? 1} mood={p.mood ?? "neutral"} />
      <path d={`M 4,${headY + 22} q 12,16 -2,28`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7} />
      {p.moustache
        ? <path d={`M -52,${headY + 58} Q 0,${headY + 34} 52,${headY + 58} Q 26,${headY + 84} 0,${headY + 72} Q -26,${headY + 84} -52,${headY + 58} Z`} fill="#4a3421" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        : <Mouth x={0} y={headY + 62} mood={p.mood ?? "neutral"} w={56} />}
      <ellipse cx={-78} cy={headY + 44} rx={22} ry={13} fill="#f2a0a0" opacity={0.5} />
      <ellipse cx={78} cy={headY + 44} rx={22} ry={13} fill="#f2a0a0" opacity={0.5} />
      {p.hat === "slouch" && (
        <g>
          <path d={`M -108,${headY - 74} Q -96,${headY - 168} 0,${headY - 172} Q 96,${headY - 168} 108,${headY - 74} Q 0,${headY - 104} -108,${headY - 74} Z`}
            fill="#7a6a3f" stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
          <path d={`M -108,${headY - 74} Q -96,${headY - 168} 0,${headY - 172} Q 96,${headY - 168} 108,${headY - 74} Q 0,${headY - 104} -108,${headY - 74} Z`}
            fill="#7a6a3f" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={headY - 72} rx={168} ry={34} fill="#8a7a48" stroke="#fff" strokeWidth={18} />
          <ellipse cx={0} cy={headY - 72} rx={168} ry={34} fill="#8a7a48" stroke={INK} strokeWidth={7} />
          <path d={`M -104,${headY - 92} Q 0,${headY - 118} 104,${headY - 92} L 104,${headY - 72} Q 0,${headY - 98} -104,${headY - 72} Z`} fill="#5b4c2a" />
        </g>
      )}
      {p.hat === "straw" && (
        <g>
          <path d={`M -96,${headY - 70} Q -80,${headY - 150} 0,${headY - 152} Q 80,${headY - 150} 96,${headY - 70} Q 0,${headY - 96} -96,${headY - 70} Z`}
            fill="#e3c26a" stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
          <path d={`M -96,${headY - 70} Q -80,${headY - 150} 0,${headY - 152} Q 80,${headY - 150} 96,${headY - 70} Q 0,${headY - 96} -96,${headY - 70} Z`}
            fill="#e3c26a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={headY - 68} rx={182} ry={36} fill="#edcf7d" stroke="#fff" strokeWidth={18} />
          <ellipse cx={0} cy={headY - 68} rx={182} ry={36} fill="#edcf7d" stroke={INK} strokeWidth={7} />
          <path d={`M -150,${headY - 78} Q 0,${headY - 52} 150,${headY - 78}`} stroke="#c9a44a" strokeWidth={6} fill="none" />
        </g>
      )}
      {(p.sweat ?? 0) > 0.01 && (
        <path d={`M 128,${headY - 70} q -18,28 0,38 q 18,-10 0,-38 z`} fill="#8fd0ff" stroke={INK} strokeWidth={5} opacity={p.sweat} />
      )}
      {arm(aR)}
    </g>
  );
};

// ---------- subtitle bold kuning-putih (lock A6) ----------
export const Captions: React.FC<{ f: number; words: [number, number, string][]; chunks: [number, number][]; y?: number }> =
  ({ f, words, chunks, y = 1250 }) => {
    const ci = chunks.findIndex(([a, b], k) => f >= words[a][0] - 2 && f < (chunks[k + 1] ? Math.min(words[chunks[k + 1][0]][0] - 2, words[b][1] + 24) : words[b][1] + 24));
    if (ci < 0) return null;
    const [a, b] = chunks[ci];
    const ring = Array.from({ length: 16 }, (_, i) => {
      const ang = (i / 16) * Math.PI * 2;
      return `${Math.cos(ang) * 5}px ${Math.sin(ang) * 5}px 0 #241726`;
    }).join(", ");
    return (
      <div style={{
        position: "absolute", left: 60, right: 60, top: y, textAlign: "center",
        fontFamily: "Arial Rounded MT Bold, Arial, Helvetica, sans-serif", fontWeight: 900,
        fontSize: 84, lineHeight: 1.12, letterSpacing: 0.5,
      }}>
        {words.slice(a, b + 1).map(([s, e, t], k) => (
          <span key={k} style={{ color: f >= s && f < e ? "#ffe330" : "#ffffff", textShadow: ring }}>{t}{k < b - a ? " " : ""}</span>
        ))}
      </div>
    );
  };
