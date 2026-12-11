// Burned-in caption layer over the picture (added after the bridge short: posted to Shorts, TikTok and Reels, often watched
// muted). Bold rounded white type (Arial Rounded Bold) with the cast's plum ink as a thick outline, 1-3 words at a time, the word being
// spoken in warm yellow, a small pop-in on every new chunk. Sits at ~64 % of the frame height: clear of the platform
// buttons on the right and the caption / username overlay at the bottom. Sized at 1080x1920 and scaled with the frame.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS } from "./captionData";

const INK = "#241726", ACTIVE = "#ffe330";
const FONT = "BeerFloodCaption";
const BOX_W = 940; // caption box width at 1080x1920 (px)
/** a solid plum outline r px thick, drawn as a ring of 32 hard text shadows (the headless Chrome ignores
 *  -webkit-text-stroke + paint-order on HTML text) */
const ring = (r: number) => Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  return `${(Math.cos(a) * r).toFixed(2)}px ${(Math.sin(a) * r).toFixed(2)}px 0 ${INK}`;
}).join(", ");

const useFont = () => {
  const [handle] = useState(() => delayRender("caption font"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const ff = new FontFace(FONT, `url(${staticFile("captions/caption.ttf")})`);
    // NOTE: continueRender is NOT called here. setReady triggers a re-render first,
    // and only the effect below (which runs after that re-render commits) releases
    // the render — otherwise Remotion could capture the frame before React flushed
    // the re-render, and the fit measurement (below) would still be the fallback
    // font's (fit=1, chunk overflowing — caught in F5 still f700).
    ff.load().then((f) => { document.fonts.add(f); setReady(true); }).catch(() => setReady(true));
  }, [handle]);
  useEffect(() => { if (ready) continueRender(handle); }, [ready, handle]);
  return ready;
};

export const Captions: React.FC = () => {
  const fontReady = useFont();
  const f = useCurrentFrame();
  const { height } = useVideoConfig();
  const k = height / 1920;
  const c = CAPTIONS.find((x) => f >= x.a && f < x.b);
  // FIT (Ep 21 fix — chunk "Ia menatap lurus" terpotong di tepi frame, f700):
  // BeerFloodCaption is WIDE — a 16-char chunk renders ~1090 px, wider than the
  // 940 px box, and the centred line overflows both edges (words unreadable).
  // v1 measured the width with canvas at runtime, but the still renders came out
  // byte-identical (fit stayed 1) — the measurement is unreliable in headless
  // Chrome here, so v2 uses a DETERMINISTIC heuristic calibrated on the observed
  // renders. v2 budgeted 70 px/char — still cut by ~10 px (observed worst case
  // ~76 px/char), so v3 budgets 80 px/char. Long chunks shrink up to ~30%
  // (still large and readable); short chunks are untouched.
  // (Hook before the early return.)
  const fit = useMemo(() => {
    if (!c) return 1;
    const text = c.w.map(([w]) => w).join(" ");
    const w = text.length * 80 + c.w.length * 20;
    return Math.min(1, BOX_W / w);
  }, [c]);
  if (!c) return null;
  const age = f - c.a, pop = age < 3 ? [0.86, 0.95, 1.02][age] : 1;
  const active = c.w.reduce((acc, [, s], i) => (f >= s ? i : acc), 0);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 1180 * k, width: BOX_W * k, textAlign: "center", transform: `scale(${pop})`, transformOrigin: "50% 50%",
        fontFamily: `${FONT}, "Arial Rounded MT Bold", sans-serif`, fontSize: 100 * k * fit, lineHeight: 1.08, letterSpacing: 0.5 * k * fit,
        filter: `drop-shadow(0 ${7 * k * fit}px ${2 * k * fit}px rgba(36,23,38,0.55))` }}>
        {c.w.map(([w], i) => (
          <span key={i} style={{ color: i === active ? ACTIVE : "#ffffff", textShadow: ring(11 * k * fit), margin: `0 ${10 * k * fit}px`, display: "inline-block" }}>{w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
