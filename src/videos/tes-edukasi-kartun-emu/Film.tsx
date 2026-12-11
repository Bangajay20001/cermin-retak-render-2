import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Emu, Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Tes edukasi kartun ricksclips: "Australia Pernah Berperang Melawan Burung Emu" (1932).
// Visual saja (audio premix voice/voice.mp3 di-mux farm). Kamera DIAM per shot,
// benda dunia (matahari, pohon, pagar, rumah) ter-anchor, kaki napak, dunia luas berlapis.
export const FILM_FRAMES = 2646;
const G = 1470; // garis tanah
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------- latar ladang gandum Australia Barat ----------
const Sky: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.34" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
// satu cahaya bermotif: matahari ter-anchor + kerucut + kolam cahaya (diam, tidak ikut karakter)
const Sun: React.FC<{ x?: number; y?: number; warm?: boolean }> = ({ x = 880, y = 250, warm }) => (
  <g>
    <polygon points={`${x},${y} ${x - 560},${G} ${x + 240},${G}`} fill="#ffe9a8" opacity={0.13} />
    <ellipse cx={x - 160} cy={G} rx={400} ry={42} fill="#ffe9a8" opacity={0.2} />
    <circle cx={x} cy={y} r={150} fill="#ffd94d" opacity={0.2} />
    <circle cx={x} cy={y} r={92} fill={warm ? "#ffb84d" : "#ffd94d"} stroke={INK} strokeWidth={7} />
    <circle cx={x - 28} cy={y - 30} r={18} fill="#fff3b0" opacity={0.85} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number; tone?: string }> = ({ x, y, s = 1, tone = "#ffffff" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone} opacity={0.92}>
    <ellipse cx={0} cy={0} rx={120} ry={44} /><ellipse cx={-78} cy={14} rx={80} ry={34} /><ellipse cx={82} cy={14} rx={86} ry={36} />
  </g>
);
const Hills: React.FC<{ tone?: string; tone2?: string }> = ({ tone = "#c98d4e", tone2 = "#a8743a" }) => (
  <g>
    <path d={`M0,${G - 430} Q 260,${G - 620} 560,${G - 470} Q 840,${G - 620} 1080,${G - 500} L1080,${G} L0,${G} Z`} fill={tone} opacity={0.75} />
    <path d={`M0,${G - 300} Q 320,${G - 460} 640,${G - 330} Q 900,${G - 440} 1080,${G - 350} L1080,${G} L0,${G} Z`} fill={tone2} opacity={0.8} />
  </g>
);
// pohon gum ter-anchor di koordinat dunia
const GumTree: React.FC<{ x: number; y?: number; s?: number; f: number }> = ({ x, y = G, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 Q -14,-240 6,-430" stroke="#e8e0d0" strokeWidth={44} fill="none" strokeLinecap="round" />
    <path d="M0,0 Q -14,-240 6,-430" stroke={INK} strokeWidth={5} fill="none" opacity={0.35} />
    <path d="M2,-330 Q -110,-420 -180,-410 M4,-390 Q 110,-470 185,-440" stroke="#e8e0d0" strokeWidth={26} fill="none" strokeLinecap="round" />
    <g fill="#5d7d3c">
      {[-185, -90, 10, 110, 190].map((cx, i) => (
        <ellipse key={i} cx={cx + Math.sin(f / 30 + i * 2) * 5} cy={-455 - (i % 2) * 42} rx={105} ry={58} opacity={0.92} />
      ))}
    </g>
    <g fill="#6f9448">
      {[-140, -30, 80, 165].map((cx, i) => (
        <ellipse key={i} cx={cx + Math.sin(f / 26 + i) * 5} cy={-490 - (i % 2) * 30} rx={76} ry={42} opacity={0.9} />
      ))}
    </g>
  </g>
);
// pagar ter-anchor (diam); broken = satu tiang miring + kawat putus
const Fence: React.FC<{ y?: number; broken?: boolean; long?: boolean }> = ({ y = G - 60, broken, long }) => (
  <g strokeLinecap="round">
    {[70, 300, 530, 760, 990].map((x, i) => (
      <g key={x} transform={broken && i === 2 ? `rotate(24 ${x} ${y})` : undefined}>
        <rect x={x - 13} y={y - 190} width={26} height={200} rx={6} fill="#7a5a38" stroke={INK} strokeWidth={5} />
      </g>
    ))}
    <path d={`M40,${y - 160} L1040,${y - 160}`} stroke="#4a4a52" strokeWidth={6} strokeDasharray={broken ? "430 130 480" : undefined} fill="none" />
    <path d={`M40,${y - 92} L1040,${y - 92}`} stroke="#4a4a52" strokeWidth={6} strokeDasharray={broken ? "430 130 480" : undefined} fill="none" />
    {long && <path d={`M40,${y - 226} L1040,${y - 226}`} stroke="#4a4a52" strokeWidth={6} fill="none" />}
  </g>
);
// gandum: baris berlapis, bergoyang angin (atmosfer bergerak), tidak mengikuti karakter
const Wheat: React.FC<{ f: number; flat?: boolean; front?: boolean }> = ({ f, flat, front }) => {
  const rows = front ? [{ y: G + 190, h: 200, n: 24, tone: "#d9a83e" }] : [
    { y: G - 130, h: 150, n: 34, tone: "#c9973a" },
    { y: G - 40, h: 200, n: 30, tone: "#d9a83e" },
    { y: G + 70, h: 260, n: 26, tone: "#e8bc4e" },
  ];
  return (
    <g strokeLinecap="round">
      {rows.map((row, ri) => (
        <g key={ri}>
          {Array.from({ length: row.n }, (_, i) => {
            const x = (i / (row.n - 1)) * 1160 - 40 + (hsh(i * 7 + ri * 31) - 0.5) * 30;
            const sway = Math.sin(f / 20 + i * 0.9 + ri * 2) * 13;
            const h = row.h * (0.82 + hsh(i * 3 + ri) * 0.36);
            const lean = flat ? 62 + hsh(i) * 40 : sway;
            const tx = x + lean, ty = row.y - (flat ? h * 0.34 : h);
            return (
              <g key={i}>
                <path d={`M ${x},${row.y} Q ${x + lean * 0.4},${row.y - h * 0.55} ${tx},${ty}`} stroke={row.tone} strokeWidth={front ? 10 : 8} fill="none" />
                <ellipse cx={tx} cy={ty - 16} rx={13} ry={30} fill={mix(row.tone, "#ffffff", 0.18)} transform={`rotate(${flat ? 58 : sway * 1.4} ${tx} ${ty - 16})`} />
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
};
const Ground: React.FC<{ tone?: string }> = ({ tone = "#b97f3e" }) => (
  <g>
    <rect x={0} y={G - 140} width={VW} height={VH - G + 140} fill={tone} />
    <path d={`M0,${G - 140} L1080,${G - 140} L1080,${G - 60} Q 540,${G - 120} 0,${G - 60} Z`} fill={mix(tone, "#ffffff", 0.14)} />
    {Array.from({ length: 40 }, (_, i) => (
      <ellipse key={i} cx={hsh(i * 13) * 1080} cy={G + hsh(i * 7) * 300} rx={16 + hsh(i) * 30} ry={6} fill="#000" opacity={0.1} />
    ))}
  </g>
);
const Dust: React.FC<{ f: number; n?: number }> = ({ f, n = 26 }) => (
  <g fill="#ffe9c4">
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.7 + (i % 4) * 0.22), 1180) - 50;
      const y = 300 + mod(hsh(i * 7) * 1150 + Math.sin(f / 34 + i) * 26, 1180);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.16 + (i % 4) * 0.07} />;
    })}
  </g>
);
const Field: React.FC<{ f: number; id: string; sunset?: boolean; flat?: boolean; fence?: boolean; brokenFence?: boolean; longFence?: boolean; house?: boolean }> =
  ({ f, id, sunset, flat, fence = true, brokenFence, longFence, house }) => (
    <g>
      <Sky id={id} top={sunset ? "#3a4a7d" : "#3f8fd2"} mid={sunset ? "#e87a4d" : "#8fd0f2"} bot={sunset ? "#ffd98a" : "#eaf6ff"} />
      <Sun warm={sunset} x={sunset ? 840 : 880} y={sunset ? 520 : 250} />
      <Cloud x={230} y={240} s={0.9} tone={sunset ? "#ffd9c4" : "#ffffff"} />
      <Cloud x={620} y={150} s={0.62} tone={sunset ? "#ffc4a8" : "#ffffff"} />
      <Hills tone={sunset ? "#9d5f3a" : "#c98d4e"} tone2={sunset ? "#7d4a30" : "#a8743a"} />
      <GumTree x={96} f={f} s={0.92} />
      <GumTree x={1010} f={f} s={0.72} />
      {house && (
        <g transform={`translate(742 ${G - 130})`}>
          <rect x={-150} y={-190} width={300} height={190} fill="#f2e2c4" stroke={INK} strokeWidth={7} />
          <polygon points="-180,-190 0,-300 180,-190" fill="#a84a38" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <rect x={-36} y={-120} width={72} height={120} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
          <rect x={-126} y={-150} width={58} height={58} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
          <rect x={70} y={-150} width={58} height={58} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
        </g>
      )}
      <Ground tone={sunset ? "#9d6633" : "#b97f3e"} />
      {fence && <Fence broken={brokenFence} long={longFence} />}
      <Wheat f={f} flat={flat} />
    </g>
  );
// senapan Lewis di tripod (prop statis ter-anchor, tentara di belakangnya)
const LewisGun: React.FC<{ x: number; y: number; s?: number; flash?: number; jam?: boolean }> = ({ x, y, s = 1, flash = 0, jam }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g stroke={INK} strokeWidth={13} strokeLinecap="round">
      <path d="M0,-120 L-86,0 M0,-120 L78,0 M0,-120 L4,0" fill="none" />
    </g>
    <rect x={-128} y={-176} width={270} height={52} rx={20} fill="#3c4048" stroke="#fff" strokeWidth={14} />
    <rect x={-128} y={-176} width={270} height={52} rx={20} fill="#3c4048" stroke={INK} strokeWidth={7} />
    <rect x={128} y={-162} width={96} height={24} rx={10} fill="#2c2f36" stroke={INK} strokeWidth={6} />
    <circle cx={-8} cy={-196} r={52} fill="#565c66" stroke="#fff" strokeWidth={12} />
    <circle cx={-8} cy={-196} r={52} fill="#565c66" stroke={INK} strokeWidth={7} />
    <circle cx={-8} cy={-196} r={16} fill="#2c2f36" />
    <path d="M-128,-150 q -56,6 -62,44 l 44,10 q 8,-30 34,-38 Z" fill="#6e4a2c" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    {flash > 0 && (
      <g transform={`translate(252 -150) scale(${flash})`} fill="#ffd94d" stroke="#e87a2d" strokeWidth={6} strokeLinejoin="round">
        <polygon points="0,0 96,-34 62,0 104,26 40,18 58,58 12,22 -16,44 -8,8 -52,18 -22,-8 -48,-34 -6,-20" />
      </g>
    )}
    {jam && (
      <g stroke="#ffd94d" strokeWidth={9} strokeLinecap="round">
        <path d="M-70,-270 l-34,-44 M0,-286 l0,-58 M70,-270 l34,-44" />
      </g>
    )}
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number }> = ({ x, y, text, sub, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-14} y={60} width={28} height={190} fill="#7a5a38" stroke={INK} strokeWidth={6} />
    <rect x={-270} y={-96} width={540} height={sub ? 172 : 128} rx={22} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
    <rect x={-270} y={-96} width={540} height={sub ? 172 : 128} rx={22} fill="#f7ead0" stroke={INK} strokeWidth={8} />
    <text x={0} y={sub ? -18 : 22} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={72} fill="#3a2a18">{text}</text>
    {sub && <text x={0} y={48} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={48} fill="#8a5a28">{sub}</text>}
  </g>
);
const Truck: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={10} rx={330} ry={26} fill="#000" opacity={0.22} />
    <rect x={-330} y={-300} width={380} height={210} rx={18} fill="#7a6a3f" stroke="#fff" strokeWidth={18} />
    <rect x={-330} y={-300} width={380} height={210} rx={18} fill="#7a6a3f" stroke={INK} strokeWidth={8} />
    <path d="M50,-300 L190,-300 Q 300,-290 330,-180 L338,-90 L50,-90 Z" fill="#8a7a48" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
    <path d="M50,-300 L190,-300 Q 300,-290 330,-180 L338,-90 L50,-90 Z" fill="#8a7a48" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M84,-272 L176,-272 Q 256,-264 282,-196 L84,-196 Z" fill="#bfe6f7" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <g stroke="#5b4c2a" strokeWidth={10}><path d="M-300,-240 L30,-240 M-300,-176 L30,-176" /></g>
    {[-210, 210].map((wx) => (
      <g key={wx} transform={`translate(${wx} -62)`}>
        <circle r={66} fill="#26262e" stroke="#fff" strokeWidth={14} />
        <circle r={66} fill="#26262e" stroke={INK} strokeWidth={7} />
        <g transform={`rotate(${(f * 14) % 360})`} stroke="#c9c9d4" strokeWidth={11} strokeLinecap="round">
          <path d="M-44,0 L44,0 M0,-44 L0,44 M-31,-31 L31,31 M31,-31 L-31,31" />
        </g>
        <circle r={18} fill="#8a8a96" stroke={INK} strokeWidth={6} />
      </g>
    ))}
  </g>
);

const SOLDIER = { shirt: "#8a7a48", pants: "#6e5f38", hat: "slouch" as const };
const FARMER = { shirt: "#4d7fa8", pants: "#5b4a6e", hat: "straw" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});

const shots: ShotDef[] = [
  // 1 hook: emu gede smug vs tentara kecil determined
  shot(0, (f) => (
    <g>
      <Field f={f} id="s1" />
      <Human x={268} y={G + 40} s={0.78} {...SOLDIER} mood="determined" blink={blinkAt(f, 1)} look={[8, 0]} armR={62} elbowR={-38} armL={-30} />
      <LewisGun x={430} y={G + 46} s={0.92} />
      <Emu x={760} y={G + 66} s={1.06} facing={-1} mood="smug" blink={blinkAt(f, 5)} look={[-6, 2]} headBob={f} />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s1" />
    </g>
  )),
  // 2 kawanan emu menyerbu ladang + papan Campion 1932
  shot(1, (f) => (
    <g>
      <Field f={f} id="s2" house />
      <Sign x={290} y={G - 430} text="CAMPION" sub="1932" s={0.82} />
      {[0, 1, 2, 3].map((i) => {
        const x = mod(f * (7.5 + i * 1.1) + i * 330, 1500) - 260;
        return <Emu key={i} x={x} y={G + 30 + (i % 2) * 66} s={0.62 + (i % 2) * 0.14} run={f / 3.4 + i * 2.1} mood="happy" blink={blinkAt(f, i * 3)} tone={i % 2 ? "#7d5f40" : "#8a6a4a"} />;
      })}
      <Dust f={f} n={36} /><Wheat f={f} front /><Vig id="s2" />
    </g>
  )),
  // 3 emu cari air/makanan, injak tanaman
  shot(2, (f) => (
    <g>
      <Field f={f} id="s3" />
      <ellipse cx={820} cy={G + 96} rx={250} ry={52} fill="#5db8e8" stroke={INK} strokeWidth={7} />
      <ellipse cx={760} cy={G + 84} rx={110} ry={20} fill="#bfe6f7" opacity={0.8} />
      <Emu x={430 + Math.sin(f / 26) * 26} y={G + 60} s={0.98} mood="happy" blink={blinkAt(f, 2)} look={[8, 8]} headBob={f} />
      <Emu x={860} y={G + 6} s={0.66} facing={-1} mood="neutral" blink={blinkAt(f, 7)} look={[-4, 10]} headBob={f + 40} tone="#7d5f40" />
      <Dust f={f} /><Wheat f={f} front flat /><Vig id="s3" />
    </g>
  )),
  // 4 petani bekas tentara
  shot(3, (f) => (
    <g>
      <Field f={f} id="s4" house />
      <Human x={470} y={G + 56} s={1.02} {...FARMER} mood="worried" blink={blinkAt(f, 3)} look={[10, 2]} armR={96} elbowR={-70} sweat={0.9} />
      <Emu x={880} y={G + 20} s={0.6} facing={-1} mood="smug" blink={blinkAt(f, 9)} headBob={f} tone="#7d5f40" />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s4" />
    </g>
  )),
  // 5 ladang diinjak, pagar rusak
  shot(4, (f) => (
    <g>
      <Field f={f} id="s5" brokenFence flat />
      <Human x={330} y={G + 56} s={0.94} {...FARMER} mood="sad" blink={blinkAt(f, 4)} look={[6, 10]} armL={-38} armR={38} elbowL={-6} elbowR={-6} />
      {[0, 1].map((i) => {
        const x = mod(f * 8.5 + i * 620, 1500) - 260;
        return <Emu key={i} x={x} y={G + 96 - i * 44} s={0.72 - i * 0.12} run={f / 3.2 + i * 2.6} mood="happy" blink={blinkAt(f, i)} />;
      })}
      <Dust f={f} n={34} /><Wheat f={f} front flat /><Vig id="s5" />
    </g>
  )),
  // 6 minta senapan mesin, pemerintah setuju
  shot(5, (f) => (
    <g>
      <Field f={f} id="s6" house />
      <Human x={360} y={G + 56} s={0.96} {...FARMER} mood="determined" blink={blinkAt(f, 6)} look={[10, -4]} armR={138} elbowR={-14} armL={-24} />
      <Human x={740} y={G + 56} s={0.96} {...SOLDIER} mood="happy" blink={blinkAt(f, 8)} look={[-10, 0]} armR={118} elbowR={-96} moustache />
      <g transform={`translate(560 ${G - 760}) scale(${pop(f, 26)})`}>
        <circle r={64} fill="#7dd87d" stroke="#fff" strokeWidth={14} />
        <circle r={64} fill="#7dd87d" stroke={INK} strokeWidth={7} />
        <path d="M-34,2 L-8,30 L40,-30" stroke="#fff" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Dust f={f} /><Wheat f={f} front /><Vig id="s6" />
    </g>
  )),
  // 7 Meredith + dua senapan Lewis + 10.000 peluru
  shot(6, (f) => (
    <g>
      <Field f={f} id="s7" />
      <Human x={330} y={G + 56} s={1.0} {...SOLDIER} mood="determined" blink={blinkAt(f, 11)} look={[10, 0]} armR={54} elbowR={-52} moustache />
      <LewisGun x={600} y={G + 62} s={1.05} />
      <LewisGun x={880} y={G + 30} s={0.8} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${150 + i * 8} ${G + 96 - i * 64})`}>
          <rect x={-96} y={-58} width={192} height={62} rx={10} fill="#6e5a38" stroke="#fff" strokeWidth={12} />
          <rect x={-96} y={-58} width={192} height={62} rx={10} fill="#6e5a38" stroke={INK} strokeWidth={6} />
          <path d="M-96,-28 L96,-28" stroke="#4a3a22" strokeWidth={8} />
        </g>
      ))}
      <g transform={`translate(720 ${G - 720}) scale(${pop(f, 34)})`}>
        <rect x={-290} y={-74} width={580} height={148} rx={26} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
        <rect x={-290} y={-74} width={580} height={148} rx={26} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={74} fill="#3a2a18">10.000 peluru</text>
      </g>
      <Dust f={f} /><Wheat f={f} front /><Vig id="s7" />
    </g>
  )),
  // 8 emu bukan target diam (close-up)
  shot(7, (f) => (
    <g>
      <Field f={f} id="s8" />
      <Emu x={520 + Math.sin(f / 15) * 40} y={G + 90} s={1.28} mood="smug" blink={blinkAt(f, 13)} look={[10, 0]} headBob={f * 1.6} />
      <Human x={130} y={G + 30} s={0.62} {...SOLDIER} mood="surprised" blink={blinkAt(f, 14)} look={[10, -6]} sweat={0.85} />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s8" />
    </g>
  )),
  // 9 berpencar + lari kencang
  shot(8, (f) => (
    <g>
      <Field f={f} id="s9" />
      <Human x={210} y={G + 50} s={0.82} {...SOLDIER} mood="determined" blink={blinkAt(f, 15)} look={[10, 0]} armR={58} elbowR={-46} moustache />
      <LewisGun x={390} y={G + 56} s={0.95} flash={f % 16 < 5 ? 1 : 0} />
      {[0, 1, 2, 3, 4].map((i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const x = dir > 0 ? mod(f * (9 + i) + i * 280, 1560) - 300 : 1380 - mod(f * (8 + i) + i * 340, 1560);
        return <Emu key={i} x={x} y={G + 16 + (i % 3) * 52} s={0.56 + (i % 3) * 0.12} facing={dir as 1 | -1} run={f / 3 + i * 1.9} mood="surprised" blink={blinkAt(f, i * 2)} tone={i % 2 ? "#7d5f40" : "#8a6a4a"} />;
      })}
      <Dust f={f} n={40} /><Wheat f={f} front /><Vig id="s9" />
    </g>
  )),
  // 10 jebakan bendungan, senapan macet (impact shake kecil di reveal macet)
  shot(9, (f) => {
    const shake = f > 74 && f < 82 ? Math.sin(f * 2.4) * 7 : 0;
    return (
      <g transform={`translate(${shake} 0)`}>
        <Field f={f} id="s10" fence={false} />
        <ellipse cx={700} cy={G + 110} rx={420} ry={78} fill="#5db8e8" stroke={INK} strokeWidth={8} />
        <ellipse cx={580} cy={G + 92} rx={180} ry={28} fill="#bfe6f7" opacity={0.85} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Emu key={i} x={470 + (i % 3) * 230 + Math.sin(f / 12 + i) * 12} y={G - 6 + Math.floor(i / 3) * 92} s={0.52 + (i % 2) * 0.1}
            facing={i % 2 ? -1 : 1} mood={f > 74 ? "surprised" : "happy"} blink={blinkAt(f, i * 4)} headBob={f + i * 30} tone={i % 2 ? "#7d5f40" : "#8a6a4a"} />
        ))}
        <Human x={196} y={G + 66} s={0.88} {...SOLDIER} mood={f > 74 ? "surprised" : "determined"} blink={blinkAt(f, 17)} look={[10, 0]} armR={58} elbowR={-46} moustache sweat={f > 74 ? 0.95 : 0} />
        <LewisGun x={392} y={G + 72} s={0.98} flash={f > 58 && f <= 74 && f % 14 < 5 ? 1 : 0} jam={f > 74} />
        <Dust f={f} /><Wheat f={f} front /><Vig id="s10" />
      </g>
    );
  }),
  // 11 senapan di truk, emu lebih lincah
  shot(10, (f) => {
    const truckX = lerp(-260, 430, eio(ramp(f, 0, 150)));
    const emuX = mod(f * 11 + 500, 1620) - 300;
    return (
      <g>
        <Field f={f} id="s11" />
        <Truck x={truckX} y={G + 96} f={f} />
        <Human x={truckX - 190} y={G - 196} s={0.62} {...SOLDIER} mood="worried" blink={blinkAt(f, 19)} look={[10, 4]} armR={66} elbowR={-40} moustache sweat={0.8} />
        <LewisGun x={truckX - 30} y={G - 190} s={0.78} flash={f % 18 < 4 ? 0.9 : 0} />
        <Emu x={emuX} y={G + 120} s={0.86} run={f / 2.9} mood="smug" blink={blinkAt(f, 21)} />
        <Dust f={f} n={38} /><Wheat f={f} front /><Vig id="s11" />
      </g>
    );
  }),
  // 12 operasi dihentikan, dicoba lagi, tetap mengecewakan
  shot(11, (f) => (
    <g>
      <Field f={f} id="s12" sunset />
      <Human x={380} y={G + 60} s={0.98} {...SOLDIER} mood="sad" blink={blinkAt(f, 23)} look={[4, 12]} armL={-34} armR={34} elbowL={-8} elbowR={-8} moustache />
      <LewisGun x={640} y={G + 66} s={0.92} />
      <Emu x={900} y={G + 30} s={0.66} facing={-1} mood="happy" blink={blinkAt(f, 25)} headBob={f} tone="#7d5f40" />
      <g transform={`translate(540 ${G - 820}) scale(${pop(f, 60)})`}>
        <circle r={58} fill="#e84d4d" stroke="#fff" strokeWidth={14} />
        <circle r={58} fill="#e84d4d" stroke={INK} strokeWidth={7} />
        <path d="M-30,-30 L30,30 M30,-30 L-30,30" stroke="#fff" strokeWidth={22} strokeLinecap="round" />
      </g>
      <Dust f={f} /><Wheat f={f} front /><Vig id="s12" />
    </g>
  )),
  // 13 catatan 986, angka diperdebatkan
  shot(12, (f) => (
    <g>
      <Field f={f} id="s13" />
      <g transform={`translate(540 ${G - 780}) scale(${pop(f, 16)})`}>
        <rect x={-300} y={-110} width={600} height={220} rx={30} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
        <rect x={-300} y={-110} width={600} height={220} rx={30} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        <text x={-30} y={48} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={138} fill="#3a2a18">986</text>
        <text x={218} y={40} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={110} fill="#e87a2d">?</text>
      </g>
      <Human x={320} y={G + 60} s={0.94} {...SOLDIER} mood="worried" blink={blinkAt(f, 27)} look={[0, -10]} armL={-118} elbowL={-40} armR={118} elbowR={-40} moustache />
      <Emu x={790} y={G + 66} s={0.92} facing={-1} mood="neutral" blink={blinkAt(f, 29)} look={[-8, -6]} headBob={f} />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s13" />
    </g>
  )),
  // 14 kebal seperti tank
  shot(13, (f) => (
    <g>
      <Field f={f} id="s14" />
      <Emu x={600} y={G + 80} s={1.18} mood="determined" blink={blinkAt(f, 31)} look={[-10, 0]} headBob={f} />
      <g opacity={0.9}>
        <path d={`M 300,${G - 560} Q 600,${G - 820} 900,${G - 560} L 900,${G - 120} Q 600,${G - 30} 300,${G - 120} Z`}
          fill="#8fd0ff" opacity={0.22} stroke="#bfe6f7" strokeWidth={10} strokeLinejoin="round" />
      </g>
      <Human x={196} y={G + 56} s={0.86} {...SOLDIER} mood="surprised" blink={blinkAt(f, 33)} look={[10, -6]} armR={58} elbowR={-46} moustache sweat={0.9} />
      <LewisGun x={372} y={G + 62} s={0.9} flash={f % 20 < 4 ? 0.9 : 0} />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s14" />
    </g>
  )),
  // 15 tentara ditarik mundur, perang dinyatakan gagal (senja)
  shot(14, (f) => {
    const walkX = lerp(560, 240, eio(ramp(f, 0, 140)));
    return (
      <g>
        <Field f={f} id="s15" sunset />
        <Human x={walkX} y={G + 64} s={0.92} facing={-1} {...SOLDIER} mood="sad" blink={blinkAt(f, 35)} look={[-6, 10]} walk={f / 4.4} moustache />
        <Human x={walkX + 190} y={G + 40} s={0.8} facing={-1} {...SOLDIER} mood="sad" blink={blinkAt(f, 37)} look={[-6, 10]} walk={f / 4.4 + 2} />
        {[0, 1, 2].map((i) => (
          <Emu key={i} x={800 + i * 120} y={G + 44 - i * 30} s={0.72 - i * 0.1} facing={-1} mood="happy" blink={blinkAt(f, i * 6)} headBob={f + i * 36} tone={i % 2 ? "#7d5f40" : "#8a6a4a"} />
        ))}
        <Dust f={f} /><Wheat f={f} front /><Vig id="s15" />
      </g>
    );
  }),
  // 16 pagar penghalau panjang
  shot(15, (f) => (
    <g>
      <Field f={f} id="s16" longFence house />
      <Human x={330} y={G + 64} s={0.94} {...FARMER} mood="happy" blink={blinkAt(f, 39)} look={[10, 0]} armR={104} elbowR={-24} />
      <Emu x={830} y={G - 96} s={0.78} facing={-1} mood="worried" blink={blinkAt(f, 41)} look={[-6, 6]} headBob={f} />
      <Emu x={1010} y={G - 130} s={0.58} facing={-1} mood="neutral" blink={blinkAt(f, 43)} headBob={f + 50} tone="#7d5f40" />
      <Dust f={f} /><Wheat f={f} front /><Vig id="s16" />
    </g>
  )),
  // 17 penutup: emu close-up + pertanyaan
  shot(16, (f) => (
    <g>
      <Field f={f} id="s17" sunset />
      <Emu x={470} y={G + 96} s={1.22} mood="happy" blink={blinkAt(f, 45)} look={[8, 0]} headBob={f} />
      <Human x={920} y={G + 60} s={0.8} facing={-1} {...FARMER} mood="happy" blink={blinkAt(f, 47)} look={[-10, 0]} armL={-120} elbowL={-30} />
      <g transform={`translate(880 ${G - 860}) scale(${pop(f, 30)})`}>
        <circle r={66} fill="#ffd94d" stroke="#fff" strokeWidth={14} />
        <circle r={66} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={92} fill="#3a2a18">?</text>
      </g>
      <Dust f={f} /><Wheat f={f} front /><Vig id="s17" />
    </g>
  )),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#8fd0f2" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
