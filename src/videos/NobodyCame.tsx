// "Tenant: Nobody came." — red-flags, painted: storybook (warm coloured pencil), camera low at door-handle height.
// A basement suite entry on a snowy evening and the landlord's kitchen at supper. The two rooms come from
// tools/art/paint_nobodycame.py; doors, people, phones and props are drawn here and move over them.
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";

const art = (n: string) => staticFile(`art/nobodycame/${n}.jpg`);
const HAND = "Comic Relief, Comic Sans MS, cursive";
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[], e = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const pop = (f: number, at: number, d = 10) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#5a3d2b";
const FEET = 1590;

// spoken clips (frames). Lengths from tools/tts.py: 123 115 114 119 124 66 119 109 103 80 72 117 107 118 119 120 134
const V = [6, 143, 272, 402, 535, 677, 758, 891, 1015, 1144, 1242, 1342, 1475, 1600, 1732, 1866, 2014];
const B = [0, 136, 265, 394, 528, 670, 750, 884, 1008, 1132, 1236, 1332, 1468, 1592, 1724, 1858, 2006];
const TOTAL = 2208;
export const nobodyCameFrames = TOTAL;

// ---------------------------------------------------------------- two-bone arm reach
type P = [number, number];
const reach = (S: P, T: P, l1 = 125, l2 = 120): { e: P; h: P } => {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d = Math.max(40, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5));
  const a = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const e1: P = [S[0] + l1 * Math.cos(a + off), S[1] + l1 * Math.sin(a + off)];
  const e2: P = [S[0] + l1 * Math.cos(a - off), S[1] + l1 * Math.sin(a - off)];
  return { e: e1[1] > e2[1] ? e1 : e2, h: [S[0] + d * Math.cos(a), S[1] + d * Math.sin(a)] };
};

// ---------------------------------------------------------------- a storybook person
type FigProps = {
  x: number; face: 1 | -1; shirt: string; pants: string; hair: string; long?: boolean; skin?: string;
  walk?: number; L?: P | null; R?: P | null; tilt?: number; look?: number; mouth?: "smile" | "flat" | "o" | "grin"; crouch?: number; brow?: number; opacity?: number;
};
const Figure: React.FC<FigProps> = ({ x, face, shirt, pants, hair, long, skin = "#e7b48e", walk, L, R, tilt = 0, look = 0, mouth = "smile", crouch = 0, brow = 0, opacity = 1 }) => {
  const y = FEET;
  const moving = walk !== undefined;
  const w = walk ?? 0;
  const bob = moving ? Math.abs(Math.sin(w)) * -8 : 0;
  const down = crouch * 100;
  const hipY = y - 300 + down + bob;
  const shY = y - 528 + down * 1.05 + bob;
  const leg = (side: number) => {
    const th = moving ? Math.sin(w + (side > 0 ? 0 : Math.PI)) * 0.38 : 0;
    const hip: P = [x + side * 30, hipY];
    const foot: P = [x + side * 40 + Math.sin(th) * 120, y - Math.max(0, Math.sin(w + (side > 0 ? 0 : Math.PI) + 1.2)) * (moving ? 18 : 0)];
    const knee: P = [(hip[0] + foot[0]) / 2 + face * (14 + crouch * 70), (hip[1] + foot[1]) / 2 - crouch * 20];
    return { hip, knee, foot };
  };
  const arm = (side: number, T: P | null | undefined) => {
    const S: P = [x + side * 66, shY + 14];
    if (!T) { const sway = moving ? Math.sin(w + (side > 0 ? Math.PI : 0)) * 26 : 0; return { S, e: [S[0] + side * 14 + sway * 0.4, S[1] + 120] as P, h: [S[0] + side * 20 + sway, S[1] + 232] as P }; }
    const r = reach(S, T); return { S, e: r.e, h: r.h };
  };
  const ls = [leg(-1), leg(1)];
  const as = [arm(-1, L), arm(1, R)];
  const hx = x + face * 5, hy = shY - 92;
  const path = (pts: P[]) => "M" + pts.map((p) => p.join(",")).join(" L");
  const m = mouth === "smile" ? `M${hx - 16 + look * 8},${hy + 30} Q${hx + look * 8},${hy + 44} ${hx + 16 + look * 8},${hy + 30}`
    : mouth === "grin" ? `M${hx - 20 + look * 8},${hy + 28} Q${hx + look * 8},${hy + 50} ${hx + 20 + look * 8},${hy + 28} Z`
      : mouth === "o" ? "" : `M${hx - 13 + look * 8},${hy + 35} L${hx + 13 + look * 8},${hy + 33}`;
  return (
    <g opacity={opacity} filter="url(#pencil)">
      <ellipse cx={x} cy={y + 6} rx={95} ry={15} fill="#3a2414" opacity={0.22} />
      {/* legs */}
      {ls.map((l, i) => <g key={"l" + i}>
        <path d={path([l.hip, l.knee, l.foot])} fill="none" stroke={INK} strokeWidth={54} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path([l.hip, l.knee, l.foot])} fill="none" stroke={pants} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={l.foot[0] + face * 14} cy={l.foot[1] - 6} rx={36} ry={17} fill="#4a3428" stroke={INK} strokeWidth={4} />
      </g>)}
      {/* body */}
      <path d={`M${x - 80},${shY + 10} Q${x - 82},${shY - 14} ${x - 50},${shY - 18} L${x + 50},${shY - 18} Q${x + 82},${shY - 14} ${x + 80},${shY + 10} L${x + 70},${hipY + 26} Q${x},${hipY + 40} ${x - 70},${hipY + 26} Z`}
        fill={shirt} stroke={INK} strokeWidth={5} />
      <path d={`M${x - 80},${shY + 10} Q${x - 82},${shY - 14} ${x - 50},${shY - 18} L${x + 50},${shY - 18} Q${x + 82},${shY - 14} ${x + 80},${shY + 10} L${x + 70},${hipY + 26} Q${x},${hipY + 40} ${x - 70},${hipY + 26} Z`}
        fill="url(#hatch)" />
      <rect x={x - 17} y={shY - 46} width={34} height={34} rx={10} fill={skin} stroke={INK} strokeWidth={4} />
      {/* arms */}
      {as.map((a, i) => <g key={"a" + i}>
        <path d={path([a.S, a.e, a.h])} fill="none" stroke={INK} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path([a.S, a.e, a.h])} fill="none" stroke={shirt} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={a.h[0]} cy={a.h[1]} r={21} fill={skin} stroke={INK} strokeWidth={4} />
      </g>)}
      {/* head */}
      <g transform={`rotate(${tilt} ${hx} ${hy + 50})`}>
        {long ? <path d={`M${hx - 66},${hy - 10} Q${hx - 76},${hy + 90} ${hx - 60},${hy + 120} L${hx + 60},${hy + 120} Q${hx + 76},${hy + 90} ${hx + 66},${hy - 10} Z`} fill={hair} stroke={INK} strokeWidth={4} /> : null}
        <ellipse cx={hx} cy={hy} rx={57} ry={63} fill={skin} stroke={INK} strokeWidth={5} />
        <path d={long ? `M${hx - 62},${hy + 4} Q${hx - 66},${hy - 74} ${hx},${hy - 72} Q${hx + 66},${hy - 74} ${hx + 62},${hy + 4} Q${hx + 30 * face},${hy - 40} ${hx - 40 * face},${hy - 26} Q${hx - 58},${hy - 16} ${hx - 62},${hy + 4} Z`
          : `M${hx - 60},${hy - 4} Q${hx - 62},${hy - 76} ${hx},${hy - 72} Q${hx + 62},${hy - 76} ${hx + 60},${hy - 4} Q${hx + 44},${hy - 44} ${hx + 6},${hy - 42} Q${hx - 40},${hy - 40} ${hx - 60},${hy - 4} Z`}
          fill={hair} stroke={INK} strokeWidth={4} />
        <circle cx={hx - 20 + look * 10} cy={hy + 2} r={6} fill="#2b2430" />
        <circle cx={hx + 20 + look * 10} cy={hy + 2} r={6} fill="#2b2430" />
        <path d={`M${hx - 32 + look * 8},${hy - 16 - brow * 8} L${hx - 10 + look * 8},${hy - 18 - brow * 10}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <path d={`M${hx + 32 + look * 8},${hy - 16 - brow * 8} L${hx + 10 + look * 8},${hy - 18 - brow * 10}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <circle cx={hx - 34} cy={hy + 22} r={10} fill="#e98a7a" opacity={0.5} />
        <circle cx={hx + 34} cy={hy + 22} r={10} fill="#e98a7a" opacity={0.5} />
        {mouth === "o" ? <ellipse cx={hx + look * 8} cy={hy + 34} rx={8} ry={10} fill="#7a3b2e" /> :
          <path d={m} fill={mouth === "grin" ? "#fff" : "none"} stroke="#7a3b2e" strokeWidth={5} strokeLinecap="round" />}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- camera: keys are [frame, centre x, centre y, zoom]
type Key = [number, number, number, number];
const View: React.FC<{ keys: Key[]; bg: "suite" | "kitchen"; shake?: number; children?: React.ReactNode }> = ({ keys, bg, shake = 0, children }) => {
  const f = useCurrentFrame();
  const fr = keys.map((k) => k[0]);
  const at = (i: 1 | 2 | 3) => (keys.length === 1 ? keys[0][i] : ip(f, fr, keys.map((k) => k[i])));
  const s = at(3), hw = 540 / s, hh = 960 / s;
  const x = Math.min(1080 - hw, Math.max(hw, at(1) + Math.sin(f * 2.3) * shake));
  const y = Math.min(1920 - hh, Math.max(hh, at(2) + Math.cos(f * 2.9) * shake));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(540px,960px) scale(${s}) translate(${-x}px,${-y}px)` }}>
        <Img src={art(bg)} style={{ position: "absolute", width: 1080, height: 1920 }} />
        <Svg>{children}</Svg>
      </div>
    </AbsoluteFill>
  );
};

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <defs>
      <filter id="pencil" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={4} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={4} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <pattern id="hatch" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1={0} y1={0} x2={0} y2={10} stroke="#3a2a20" strokeWidth={2} opacity={0.16} />
      </pattern>
      <radialGradient id="amber"><stop offset="0" stopColor="#ffb347" stopOpacity={0.55} /><stop offset="1" stopColor="#ffb347" stopOpacity={0} /></radialGradient>
    </defs>
    {children}
  </svg>
);

/** a filled shape with pencil hatching and an ink edge */
const Shape: React.FC<{ d: string; fill: string; sw?: number }> = ({ d, fill, sw = 5 }) => (
  <><path d={d} fill={fill} stroke={INK} strokeWidth={sw} strokeLinejoin="round" /><path d={d} fill="url(#hatch)" /></>
);
const rr = (x: number, y: number, w: number, h: number, r = 12) =>
  `M${x + r},${y} h${w - 2 * r} q${r},0 ${r},${r} v${h - 2 * r} q0,${r} ${-r},${r} h${-(w - 2 * r)} q${-r},0 ${-r},${-r} v${-(h - 2 * r)} q0,${-r} ${r},${-r} Z`;
const T: React.FC<{ x: number; y: number; s: number; c?: string; a?: "start" | "middle"; children: React.ReactNode }> = ({ x, y, s, c = "#2e2018", a = "middle", children }) => (
  <text x={x} y={y} textAnchor={a} fontFamily={HAND} fontWeight={700} fontSize={s} fill={c}>{children}</text>
);

const Snowfall: React.FC<{ box: [number, number, number, number]; n?: number }> = ({ box: [x0, y0, x1, y1], n = 30 }) => {
  const f = useCurrentFrame();
  return <g>{Array.from({ length: n }).map((_, i) => {
    const h = y1 - y0, yy = y0 + ((f * (1.5 + rnd(i) * 2) + rnd(i + 4) * h) % h);
    const xx = Math.min(x1 - 5, Math.max(x0 + 5, x0 + rnd(i + 9) * (x1 - x0) + Math.sin(f / 16 + i) * 10));
    return <circle key={i} cx={xx} cy={yy} r={3 + rnd(i + 2) * 4} fill="#fff" opacity={0.9} />;
  })}</g>;
};

// ---------------------------------------------------------------- objects
/** wall clock at real hours and minutes; ring = which number glows */
const Clock: React.FC<{ x: number; y: number; r: number; h: number; m: number; ring?: number; ringOp?: number; numbers?: boolean }> = ({ x, y, r, h, m, ring, ringOp = 0, numbers = true }) => {
  const pt = (deg: number, len: number): [number, number] => [x + Math.sin((deg * Math.PI) / 180) * len, y - Math.cos((deg * Math.PI) / 180) * len];
  const ha = (h + m / 60) * 30, ma = m * 6;
  return (
    <g filter="url(#pencil)">
      <circle cx={x} cy={y} r={r} fill="#fbf4e4" stroke="#7a4a2a" strokeWidth={r * 0.14} />
      {numbers ? [12, 3, 6, 9].map((n) => { const p = pt(n * 30, r * 0.68); return <T key={n} x={p[0]} y={p[1] + r * 0.09} s={r * 0.27}>{n}</T>; }) : null}
      {ring ? <circle cx={pt(ring * 30, r * 0.68)[0]} cy={pt(ring * 30, r * 0.68)[1]} r={r * 0.24} fill="none" stroke="#ea6b14" strokeWidth={r * 0.1} opacity={ringOp} /> : null}
      <path d={`M${x},${y} L${pt(ha, r * 0.45).join(",")}`} stroke={INK} strokeWidth={r * 0.11} strokeLinecap="round" />
      <path d={`M${x},${y} L${pt(ma, r * 0.74).join(",")}`} stroke={INK} strokeWidth={r * 0.07} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r * 0.09} fill="#ea6b14" />
    </g>
  );
};

const Deadbolt: React.FC<{ x: number; y: number; turn?: number; s?: number }> = ({ x, y, turn = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={38} fill="#d9ae4c" stroke={INK} strokeWidth={5} />
    <circle r={38} fill="url(#hatch)" />
    <g transform={`rotate(${turn})`}><rect x={-9} y={-28} width={18} height={56} rx={9} fill="#f4d77e" stroke={INK} strokeWidth={4} /></g>
  </g>
);

/** the suite door. open 0..1: swings on its left hinge, leaving the night showing on the right */
const SuiteDoor: React.FC<{ open: number; turn?: number }> = ({ open, turn = 0 }) => {
  const k = 1 - open * 0.8;
  return (
    <g filter="url(#pencil)">
      {open > 0.01 ? <Snowfall box={[90 + 410 * k, 525, 498, 1435]} n={Math.round(60 * open)} /> : null}
      <g transform={`translate(90 0) scale(${k} 1) translate(-90 0)`}>
        <Shape d="M90,520 L500,520 L500,1440 L90,1440 Z" fill="#8a5a3c" />
        {[[130, 575, 330, 280], [130, 1095, 330, 290]].map(([x, y, w, h], i) => <path key={i} d={rr(x, y, w, h, 8)} fill="#9c6a47" stroke={INK} strokeWidth={5} />)}
        <Deadbolt x={440} y={915} turn={turn} />
        <circle cx={440} cy={1030} r={30} fill="#d9ae4c" stroke={INK} strokeWidth={5} />
      </g>
      {open > 0.01 ? <path d={`M${90 + 410 * k},522 L500,522 L500,1438 L${90 + 410 * k},1438`} fill="#bcd8ff" opacity={0.22} /> : null}
    </g>
  );
};

const Bench: React.FC<{ x: number }> = ({ x }) => (
  <g filter="url(#pencil)">
    {[x + 24, x + 276].map((lx) => <rect key={lx} x={lx - 14} y={1390} width={28} height={190} fill="#6a432a" stroke={INK} strokeWidth={4} />)}
    <Shape d={rr(x - 10, 1356, 320, 50, 14)} fill="#a8714a" />
  </g>
);

const Bag: React.FC = () => (
  <g filter="url(#pencil)">
    <ellipse cx={965} cy={1612} rx={110} ry={16} fill="#2a1a10" opacity={0.25} />
    <path d="M905,1500 Q935,1440 975,1500" fill="none" stroke="#2f4a63" strokeWidth={16} />
    <Shape d={rr(880, 1490, 130, 118, 30)} fill="#3f6386" />
    <path d="M990,1560 q16,-28 34,0" fill="none" stroke={INK} strokeWidth={8} />
    <Shape d={rr(962, 1556, 94, 60, 12)} fill="#c9ccd1" sw={4} />
    <path d="M962,1578 h94" stroke={INK} strokeWidth={4} />
    {[790, 842].map((x) => <path key={x} d={`M${x},1520 h34 l3,60 l30,6 q8,22 -6,28 h-62 Z`} fill="#4a3022" stroke={INK} strokeWidth={4} />)}
  </g>
);

const Phone: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode }> = ({ x, y, w, h, children }) => (
  <g>
    <path d={rr(x - 18, y - 18, w + 36, h + 36, 56)} fill="#2b2430" stroke={INK} strokeWidth={6} />
    <path d={rr(x, y, w, h, 40)} fill="#fbf6ea" />
    <rect x={x + w / 2 - 60} y={y + 14} width={120} height={20} rx={10} fill="#2b2430" />
    {children}
  </g>
);

/** a text bubble; mine = right side, orange */
const Bubble: React.FC<{ x: number; y: number; w: number; lines: string[]; mine?: boolean; at?: number; s?: number }> = ({ x, y, w, lines, mine, at = -99, s = 50 }) => {
  const f = useCurrentFrame();
  const k = pop(f, at);
  if (f < at) return null;
  const h = lines.length * s * 1.15 + 44;
  const cx = mine ? x + w : x;
  return (
    <g transform={`translate(${cx} ${y + h}) scale(${k}) translate(${-cx} ${-(y + h)})`}>
      <path d={rr(x, y, w, h, 34)} fill={mine ? "#f6a35c" : "#e3dccb"} stroke={INK} strokeWidth={5} />
      <path d={mine ? `M${x + w - 40},${y + h - 2} l34,30 l-6,-44 Z` : `M${x + 40},${y + h - 2} l-34,30 l6,-44 Z`} fill={mine ? "#f6a35c" : "#e3dccb"} />
      {lines.map((l, i) => <T key={i} x={x + w / 2} y={y + 24 + s * 0.88 + i * s * 1.15} s={s}>{l}</T>)}
    </g>
  );
};

/** a hand and sleeve coming up from below the frame, holding what sits at (x,y) */
const Arm: React.FC<{ x: number; y: number; from?: [number, number]; shirt?: string }> = ({ x, y, from = [1150, 2050], shirt = "#4f6e4a" }) => (
  <g>
    <path d={`M${from[0]},${from[1]} Q${(from[0] + x) / 2 + 60},${(from[1] + y) / 2 + 40} ${x},${y}`} fill="none" stroke={INK} strokeWidth={168} strokeLinecap="round" />
    <path d={`M${from[0]},${from[1]} Q${(from[0] + x) / 2 + 60},${(from[1] + y) / 2 + 40} ${x},${y}`} fill="none" stroke={shirt} strokeWidth={156} strokeLinecap="round" />
    <ellipse cx={x} cy={y} rx={80} ry={72} fill="#e7b48e" stroke={INK} strokeWidth={6} />
  </g>
);
const Thumb: React.FC<{ x: number; y: number; a?: number }> = ({ x, y, a = -55 }) => (
  <g transform={`rotate(${a} ${x} ${y})`}><rect x={x - 26} y={y - 130} width={52} height={140} rx={26} fill="#e7b48e" stroke={INK} strokeWidth={5} /></g>
);

const CameraIcon: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-40,-52 h80 l14,22 h-108 Z" fill="#c9ccd1" stroke={INK} strokeWidth={6} />
    <path d={rr(-80, -32, 160, 104, 18)} fill="#c9ccd1" stroke={INK} strokeWidth={6} />
    <circle cy={20} r={36} fill="#3f6386" stroke={INK} strokeWidth={6} />
  </g>
);
const PriceTag: React.FC<{ x: number; y: number; s?: number; q?: boolean }> = ({ x, y, s = 1, q }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-110,0 L-50,-70 L110,-70 L110,70 L-50,70 Z" fill="#f2d58a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-110,0 L-50,-70 L110,-70 L110,70 L-50,70 Z" fill="url(#hatch)" />
    <circle cx={-58} r={13} fill="#fbf6ea" stroke={INK} strokeWidth={5} />
    {q ? <T x={35} y={30} s={90} c="#a5481c">?</T> : null}
  </g>
);
const Q: React.FC<{ x: number; y: number; at: number; s?: number }> = ({ x, y, at, s = 150 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  return <g transform={`translate(${x} ${y}) rotate(${Math.sin(f / 7) * 8}) scale(${pop(f, at, 8)})`}><text textAnchor="middle" fontFamily={HAND} fontWeight={700} fontSize={s} fill="#ea6b14" stroke="#3a2414" strokeWidth={6} paintOrder="stroke">?</text></g>;
};

// ---------------------------------------------------------------- people
const TEN = { shirt: "#7a4f8a", pants: "#3f4f72", hair: "#2e1f1a", long: true, skin: "#c98f66" };
const LL = { shirt: "#4f6e4a", pants: "#4a4038", hair: "#6a4a30" };
const PAL = { shirt: "#c4623f", pants: "#33465e", hair: "#1f1a18" };

/** the light of the suite: blue night, amber lamp */
const SuiteLight: React.FC = () => (
  <g style={{ mixBlendMode: "multiply" }}><rect width={1080} height={1920} fill="#a9a2c4" opacity={0.42} /></g>
);
const LampGlow: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 900, y = 970, r = 420 }) => <circle cx={x} cy={y} r={r} fill="url(#amber)" style={{ mixBlendMode: "screen" }} />;

// ================================================================ shots
// 0-136 hook: she jiggles the deadbolt, it won't turn; the phone buzzes on the bench; ten to seven
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const jig = Math.sin(f * 1.1) * (f % 30 < 20 ? 1 : 0.15);
  const buzz = f > 24 && f % 36 < 14 ? Math.sin(f * 2.6) * 7 : 0;
  return (
    <View bg="suite" keys={[[0, 440, 1000, 1.75], [40, 470, 1010, 1.62], [84, 600, 1070, 1.22], [136, 610, 1070, 1.27]]}>
      <SuiteLight /><LampGlow />
      <SuiteDoor open={0} turn={jig * 22} />
      <Clock x={572} y={650} r={58} h={6} m={50} />
      <Bench x={720} />
      <Figure x={625} face={-1} {...TEN} L={[462 + jig * 5, 922 + 40]} mouth="flat" look={-0.9} brow={1} />
      <path d="M440,915" />
      <g transform={`translate(440 915) rotate(${jig * 22})`}><rect x={-12} y={-34} width={24} height={68} rx={12} fill="#f4d77e" stroke={INK} strokeWidth={4} /></g>
      <circle cx={462 + jig * 5} cy={940 + jig * 8} r={24} fill="#c98f66" stroke={INK} strokeWidth={4} />
      {f % 30 < 20 ? <path d="M385,860 l-34,-22 M380,915 l-42,0 M385,972 l-34,22" stroke="#ffe2a8" strokeWidth={9} strokeLinecap="round" /> : null}
      <g transform={`translate(${buzz} 0)`} filter="url(#pencil)"><path d={rr(780, 1318, 92, 44, 10)} fill="#2b2430" stroke={INK} strokeWidth={4} /><rect x={790} y={1325} width={72} height={28} rx={6} fill="#bfe4ff" /></g>
      {f > 24 && f % 36 < 14 ? <path d="M762,1316 q-18,22 0,46 M890,1316 q18,22 0,46" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" /> : null}
      <Bubble x={490} y={1180} w={360} lines={["Nobody came."]} at={30} s={50} />
      <Bag />
    </View>
  );
};

// 136-265: the door drifts open an inch; bag and lunch tin wait; nine glows
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const open = ip(f, [4, 50], [0, 0.22]);
  return (
    <View bg="suite" keys={[[0, 400, 1010, 1.4], [44, 440, 1020, 1.45], [74, 900, 1500, 3], [90, 905, 1500, 3.05], [112, 572, 720, 2.2], [129, 572, 710, 2.45]]}>
      <SuiteLight /><LampGlow />
      <SuiteDoor open={open} />
      <path d={`M${500 - 410 * 0.8 * open},1440 L500,1440 L${620},1700 L${380},1700 Z`} fill="#cfe4ff" opacity={open * 1.5} />
      <Clock x={572} y={650} r={58} h={6} m={ip(f, [90, 129], [50, 52])} ring={9} ringOp={f > 96 ? 0.65 + 0.35 * Math.sin(f / 3) : 0} />
      <Bench x={720} />
      <Figure x={705} face={-1} {...TEN} mouth="o" look={-0.9} brow={1} R={f > 40 ? [760, 940] : null} />
      <Bag />
    </View>
  );
};

// kitchen furniture
const Table: React.FC<{ steam?: boolean }> = ({ steam = true }) => {
  const f = useCurrentFrame();
  return (
    <g filter="url(#pencil)">
      <ellipse cx={420} cy={1665} rx={380} ry={30} fill="#3a2414" opacity={0.2} />
      {[130, 690].map((x) => <rect key={x} x={x - 22} y={1350} width={44} height={310} fill="#7a4a2c" stroke={INK} strokeWidth={5} />)}
      <Shape d={rr(70, 1308, 690, 62, 18)} fill="#b87a4c" />
      <ellipse cx={380} cy={1308} rx={120} ry={30} fill="#f4efe6" stroke={INK} strokeWidth={5} />
      <ellipse cx={350} cy={1298} rx={48} ry={20} fill="#d9a441" stroke={INK} strokeWidth={3} />
      <ellipse cx={420} cy={1302} rx={40} ry={17} fill="#4f8a4a" stroke={INK} strokeWidth={3} />
      <path d="M540,1306 h24 M552,1270 v36" stroke="#c9ccd1" strokeWidth={9} />
      <path d={rr(610, 1226, 66, 86, 12)} fill="#cfe4ff" stroke={INK} strokeWidth={4} opacity={0.85} />
      {steam ? [0, 1, 2].map((i) => { const t = ((f + i * 14) % 42) / 42; return <path key={i} d={`M${340 + i * 40},${1270 - t * 80} q12,-16 0,-32 q-12,-16 0,-32`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.8 * Math.sin(t * Math.PI)} />; }) : null}
    </g>
  );
};
const KitchenLight: React.FC = () => <><circle cx={570} cy={720} r={620} fill="url(#amber)" style={{ mixBlendMode: "screen" }} opacity={0.6} /></>;
const KDoor: React.FC<{ open: number }> = ({ open }) => (
  <g filter="url(#pencil)">
    {open > 0.02 ? <Snowfall box={[1040 - 250 * open, 525, 1036, 1435]} n={40} /> : null}
    <g transform={`translate(790 0) scale(${1 - open * 0.82} 1) translate(-790 0)`}>
      <Shape d="M790,520 L1040,520 L1040,1440 L790,1440 Z" fill="#a8603e" />
      <path d={rr(820, 570, 190, 250, 8)} fill="#bb714b" stroke={INK} strokeWidth={5} />
      <circle cx={1000} cy={1010} r={20} fill="#d9ae4c" stroke={INK} strokeWidth={4} />
    </g>
  </g>
);
const Boot: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d={`M${x},${y} h54 l4,86 l46,8 q12,30 -8,40 h-96 Z`} fill="#6a432a" stroke={INK} strokeWidth={5} filter="url(#pencil)" />
);

const Chair: React.FC<{ x: number }> = ({ x }) => (
  <g filter="url(#pencil)">
    <Shape d={rr(x - 125, 1120, 250, 330, 26)} fill="#8a5a3c" />
    <path d={rr(x - 80, 1170, 160, 190, 16)} fill="#a8714a" stroke={INK} strokeWidth={4} />
    {[x - 105, x + 85].map((lx) => <rect key={lx} x={lx} y={1440} width={22} height={170} fill="#6a432a" stroke={INK} strokeWidth={4} />)}
  </g>
);

// 265-394: across town the landlord stops mid-supper, picks up the phone and scrolls up
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const up = ip(f, [20, 42], [0, 1]);
  const flick = f > 52 ? ((f - 52) % 24) / 24 : 0;
  const hx = 430, hy = ip(up, [0, 1], [1290, 1120]);
  return (
    <View bg="kitchen" keys={[[0, 520, 1060, 1.12], [44, 470, 1080, 1.3], [129, 440, 1060, 1.7]]}>
      <KitchenLight />
      <KDoor open={0} />
      <Boot x={850} y={1420} /><Boot x={940} y={1440} />
      <Chair x={360} />
      <Figure x={360} face={1} {...LL} crouch={0.6} R={[hx, hy]} L={up > 0.8 ? [370, 1180 - flick * 40] : [220, 1300]} mouth={f > 40 ? "o" : "flat"} brow={f > 40 ? 1 : 0} look={0.5} tilt={up * 7} />
      <g filter="url(#pencil)" transform={`rotate(-8 ${hx} ${hy - 40})`}>
        <path d={rr(hx - 44, hy - 104, 88, 150, 14)} fill="#2b2430" stroke={INK} strokeWidth={4} />
        <rect x={hx - 36} y={hy - 94} width={72} height={128} rx={8} fill="#fbf6ea" />
        {[0, 1, 2, 3].map((i) => { const yy = hy - 86 + (((i * 34 + (f > 52 ? (f - 52) * 3 : 0)) % 128)); return <rect key={i} x={i % 2 ? hx - 6 : hx - 30} y={yy} width={36} height={16} rx={7} fill={i % 2 ? "#f6a35c" : "#d9d1bf"} />; })}
      </g>
      {up > 0.5 ? <circle cx={hx} cy={hy - 40} r={150} fill="#cfe4ff" opacity={0.16} /> : null}
      <Table steam />
    </View>
  );
};

/** close shot of the phone in the landlord's hand over a dimmed, slowly pushing kitchen */
const PhoneShot: React.FC<{ children: React.ReactNode; behind?: React.ReactNode; over?: React.ReactNode; from?: number; to?: number; x?: number; len: number }> = ({ children, behind, over, from = 1.0, to = 1.08, x = 0, len }) => {
  const f = useCurrentFrame();
  const s = ip(f, [0, len], [from, to]);
  const bob = Math.sin(f / 14) * 7;
  return (
    <AbsoluteFill>
      <View bg="kitchen" keys={[[0, 450, 1100, 1.2], [len, 540, 1060, 1.35]]}><Table /></View>
      <AbsoluteFill style={{ background: "rgba(22,18,40,0.34)", backdropFilter: "blur(5px)" }} />
      <Svg>
        <g transform={`translate(540 1180) scale(${s}) translate(-540 -1180)`}>
          {behind}
          <g transform={`translate(${x} ${bob})`}>
            <Arm x={850} y={1750} />
            <g filter="url(#pencil)"><Phone x={220} y={640} w={640} h={1100}>{children}</Phone></g>
            <Thumb x={860} y={1700} />
            {[0, 1, 2].map((i) => <rect key={i} x={190} y={1380 + i * 92} width={74} height={70} rx={34} fill="#e7b48e" stroke={INK} strokeWidth={5} />)}
          </g>
          {over}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// 394-528: "what time?" ... "sometime today", a clock whose hands never stop
const S4: React.FC = () => {
  const f = useCurrentFrame();
  const lift = ip(f, [70, 92], [0, 1], Easing.out(Easing.back(1.4)));
  return (
    <PhoneShot len={134} behind={<g opacity={ip(f, [40, 56], [0, 1])}><Clock x={540} y={920} r={500} h={f / 5} m={f * 23} numbers={false} /></g>}>
      <g opacity={ip(f, [40, 60], [1, 0.9])}><path d={rr(220, 640, 640, 1100, 40)} fill="#fbf6ea" /></g>
      <T x={540} y={750} s={42} c="#8a7a66">earlier today</T>
      <Bubble x={430} y={800} w={390} lines={["What time?"]} mine at={-2} s={56} />
      <g transform={`translate(0 ${-lift * 50}) translate(520 1150) scale(${1 + lift * 0.14}) translate(-520 -1150)`}>
        <Bubble x={250} y={1040} w={540} lines={["Sometime", "today."]} at={66} s={96} />
      </g>
    </PhoneShot>
  );
};

// 528-670: she waits by the door in her coat; the window goes from morning gold to evening blue
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const day = ip(f, [8, 118], [1, 0], Easing.linear);
  const noon = Math.sin(day * Math.PI);
  const tap = Math.max(0, Math.sin(f / 5)) * 12;
  return (
    <View bg="suite" keys={[[0, 640, 960, 1.25], [60, 680, 1000, 1.35], [142, 640, 1110, 1.55]]}>
      <g opacity={0.9}><rect x={642} y={522} width={366} height={256} fill="#ffc45e" opacity={day * 0.75} /><rect x={642} y={522} width={366} height={256} fill="#f08a5a" opacity={noon * 0.35} /></g>
      <SuiteLight />
      <rect width={1080} height={1920} fill="#ffd27a" opacity={day * 0.2} style={{ mixBlendMode: "screen" }} />
      <g opacity={1 - day}><LampGlow /></g>
      <path d={`M642,780 L1008,780 L${1000 - day * 500},1700 L${560 - day * 500},1700 Z`} fill="#ffd98a" opacity={day * 0.22} />
      <SuiteDoor open={0} />
      <Clock x={572} y={650} r={58} h={9 + (1 - day) * 9.8} m={f * 17} />
      <Bench x={600} />
      <Figure x={750} face={-1} {...TEN} shirt="#2f5f7a" crouch={0.9} L={[690, 1330]} R={[800, 1330 - tap]} mouth="flat" look={-0.7} tilt={ip(f, [70, 95], [0, -9])} />
      <path d={rr(620, 1346, 280, 26, 10)} fill="#a8714a" stroke={INK} strokeWidth={4} />
      <Bag />
    </View>
  );
};

// 670-750 rehook: the thumb flicks further up the thread
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const scroll = ip(f, [4, 62], [0, 2300], Easing.inOut(Easing.quad));
  return (
    <PhoneShot len={80} from={1.12} to={1.0}>
      <clipPath id="scr"><path d={rr(220, 690, 640, 1050, 40)} /></clipPath>
      <g clipPath="url(#scr)">
        {Array.from({ length: 18 }).map((_, i) => {
          const y = 1500 - i * 180 + scroll, mine = i % 3 === 0, w = 260 + rnd(i) * 220;
          return <g key={i}><path d={rr(mine ? 830 - w : 250, y, w, 130, 34)} fill={mine ? "#f6a35c" : "#e3dccb"} stroke={INK} strokeWidth={5} />
            {[0, 1].map((k) => <rect key={k} x={(mine ? 830 - w : 250) + 30} y={y + 38 + k * 38} width={(w - 60) * (k ? 0.6 : 1)} height={16} rx={8} fill="#7a6a58" opacity={0.55} />)}</g>;
        })}
      </g>
      <Thumb x={800} y={1500 - (f % 20) * 24} a={-30} />
    </PhoneShot>
  );
};

// the drawn photo of the deadbolt
const Photo: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} filter="url(#pencil)">
    <path d={rr(-170, -190, 340, 400, 16)} fill="#fffaf0" stroke={INK} strokeWidth={6} />
    <rect x={-145} y={-165} width={290} height={300} fill="#8a5a3c" stroke={INK} strokeWidth={4} />
    <rect x={-145} y={-165} width={290} height={300} fill="url(#hatch)" />
    <Deadbolt x={0} y={-15} s={2.1} turn={24} />
  </g>
);
const Part: React.FC<{ k: number }> = ({ k }) => (
  k === 0 ? <g><rect x={-14} y={-70} width={28} height={110} rx={10} fill="#c9ccd1" stroke={INK} strokeWidth={5} /><path d="M-14,-50 q-60,-6 -56,40" fill="none" stroke={INK} strokeWidth={30} /><path d="M-14,-50 q-60,-6 -56,40" fill="none" stroke="#c9ccd1" strokeWidth={20} /><circle cy={-86} r={22} fill="#c0463a" stroke={INK} strokeWidth={5} /></g>
    : k === 1 ? <g>{[-52, 8].map((x) => <path key={x} d={rr(x, -70, 48, 120, 8)} fill="#d9ae4c" stroke={INK} strokeWidth={5} />)}<rect x={-8} y={-80} width={16} height={140} rx={8} fill="#c9ccd1" stroke={INK} strokeWidth={4} />{[-40, 0, 24].map((y) => <g key={y}><circle cx={-28} cy={y} r={7} fill={INK} /><circle cx={32} cy={y} r={7} fill={INK} /></g>)}</g>
      : <g><path d="M-60,-40 h70 q30,0 30,30 v70" fill="none" stroke={INK} strokeWidth={50} /><path d="M-60,-40 h70 q30,0 30,30 v70" fill="none" stroke="#8fb3c9" strokeWidth={38} /></g>
);

// 750-884: no questions, no photo: the photo hovers unsent, the toolbox holds the wrong parts
const S7: React.FC = () => {
  const f = useCurrentFrame();
  const hover = Math.sin(f / 12) * 16;
  return (
    <View bg="kitchen" keys={[[0, 450, 1080, 1.45], [70, 440, 1100, 1.55], [134, 470, 1160, 1.75]]}>
      <KitchenLight />
      <KDoor open={0} />
      <Table steam={false} />
      <g filter="url(#pencil)">
        <path d={rr(100, 1268, 210, 46, 10)} fill="#2b2430" stroke={INK} strokeWidth={4} /><rect x={116} y={1275} width={178} height={30} rx={6} fill="#bfe4ff" />
      </g>
      <g>
        <path d={`M205,1262 L${200},1100 M205,1262 L${390},1100`} stroke="#cfe4ff" strokeWidth={6} strokeDasharray="14 18" />
        <Photo x={290} y={920 + hover} s={0.82} r={-5} />
        <path d={rr(125, 722 + hover, 330, 340, 24)} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="26 20" strokeDashoffset={-f} />
        <g transform={`translate(290 ${1114 + hover}) scale(${pop(f, 20)})`}><path d={rr(-130, -34, 260, 68, 30)} fill="#2b2430" stroke="#fff" strokeWidth={4} /><T x={0} y={14} s={40} c="#fff">not sent</T></g>
      </g>
      {[0, 1, 2].map((i) => { const at = 52 + i * 16; if (f < at) return null; const k = ip(f, [at, at + 12], [0, 1], Easing.out(Easing.back(1.6))); return <g key={i} transform={`translate(${470 + i * 105} ${1170 - k * 20 - i % 2 * 55}) scale(${k}) rotate(${(i - 1) * 14})`} filter="url(#pencil)"><Part k={i} /></g>; })}
      <g filter="url(#pencil)">
        <path d="M450,1150 q100,-90 200,0" fill="none" stroke={INK} strokeWidth={16} opacity={f < 50 ? 1 : 0} />
        <Shape d={rr(400, 1196, 330, 112, 14)} fill="#c0463a" />
        <path d="M400,1228 h330" stroke={INK} strokeWidth={5} />
      </g>
      <Q x={650} y={940} at={96} />
    </View>
  );
};

// three different locks
const Lock: React.FC<{ k: number }> = ({ k }) => (
  k === 0 ? <g><path d="M-80,-40 v-70 a80,80 0 0 1 160,0 v70" fill="none" stroke={INK} strokeWidth={52} /><path d="M-80,-40 v-70 a80,80 0 0 1 160,0 v70" fill="none" stroke="#c9ccd1" strokeWidth={38} /><path d={rr(-130, -60, 260, 210, 34)} fill="#d9ae4c" stroke={INK} strokeWidth={8} /><circle cy={30} r={26} fill={INK} /><rect x={-11} y={34} width={22} height={60} fill={INK} /></g>
    : k === 1 ? <g><Deadbolt x={0} y={0} s={4} /><rect x={140} y={-34} width={90} height={68} rx={8} fill="#c9ccd1" stroke={INK} strokeWidth={7} /></g>
      : <g><circle r={140} fill="#c9ccd1" stroke={INK} strokeWidth={8} /><circle r={88} fill="#e2e4e8" stroke={INK} strokeWidth={7} /><rect x={-12} y={-46} width={24} height={92} rx={8} fill={INK} /><rect x={120} y={-44} width={130} height={88} rx={30} fill="#c9ccd1" stroke={INK} strokeWidth={8} /></g>
);
// 884-1008: does he know what to bring? a hand holds up three different locks
const S8: React.FC = () => {
  const f = useCurrentFrame();
  const k = f < 42 ? 0 : f < 82 ? 1 : 2;
  const at = [0, 42, 82][k];
  const inn = ip(f, [at, at + 12], [0, 1], Easing.out(Easing.back(1.3)));
  return (
    <AbsoluteFill>
      <View bg="kitchen" keys={[[0, 450, 1060, 1.2], [124, 560, 1060, 1.35]]}><Table steam={false} /></View>
      <AbsoluteFill style={{ background: "rgba(22,18,40,0.3)", backdropFilter: "blur(5px)" }} />
      <Svg>
        <g transform={`translate(${(1 - inn) * (k ? 700 : 0)} ${Math.sin(f / 9) * 9})`}>
          <Arm x={560} y={1360} />
          <g transform={`translate(540 1130) rotate(${(k - 1) * 7}) scale(1.35)`} filter="url(#pencil)"><Lock k={k} /></g>
          <Thumb x={520} y={1400} a={-20} />
        </g>
        <Q x={850} y={860} at={at + 12} s={230} />
        <ellipse cx={540} cy={1130} rx={380} ry={380} fill="url(#amber)" style={{ mixBlendMode: "screen" }} />
      </Svg>
    </AbsoluteFill>
  );
};

// 1008-1132: the price, "when I get there"; the tag is blank on both sides
const S9: React.FC = () => {
  const f = useCurrentFrame();
  const flip = ip(f, [78, 102], [0, 1]);
  const sx = Math.abs(Math.cos(flip * Math.PI)) || 0.02;
  return (
    <PhoneShot len={124} over={
      <g transform={`translate(560 1420) rotate(${Math.sin(f / 11) * 5}) scale(${pop(f, 44) * 1.9 * sx} ${pop(f, 44) * 1.9})`}>
        <path d="M-100,0 q-60,-90 -10,-150" fill="none" stroke="#fff" strokeWidth={4} />
        <PriceTag x={0} y={0} />
        {flip > 0.5 ? <path d="M-30,-20 h110 M-30,25 h80" stroke="#c9a85c" strokeWidth={5} strokeDasharray="6 12" /> : null}
      </g>}>
      <Bubble x={420} y={730} w={400} lines={["The price?"]} mine at={-6} s={56} />
      <Bubble x={250} y={900} w={520} lines={["We'll sort that out", "when I get there."]} at={30} s={50} />
    </PhoneShot>
  );
};

// 1132-1236 rehook: headlights sweep the window well and ceiling; she jumps up
const Beams: React.FC<{ k: number }> = ({ k }) => (
  <g style={{ mixBlendMode: "screen" }}>
    <rect x={642} y={522} width={366} height={256} fill="#fff3c4" opacity={Math.max(0, 1 - Math.abs(k - 0.35) * 2.4)} />
    {[0, 170].map((o) => <path key={o} d={`M825,650 L${1250 - k * 1900 - o},-60 L${1520 - k * 1900 - o},-60 Z`} fill="#fff0b0" opacity={0.75 * Math.sin(Math.min(1, k) * Math.PI)} />)}
  </g>
);
const S10: React.FC = () => {
  const f = useCurrentFrame();
  const k = ip(f, [8, 62], [0, 1], Easing.linear);
  const up = ip(f, [40, 54], [0, 1], Easing.out(Easing.back(2)));
  return (
    <View bg="suite" keys={[[0, 720, 850, 1.45], [40, 680, 860, 1.3], [64, 640, 1040, 1.2], [104, 640, 1070, 1.28]]}>
      <SuiteLight />
      <rect width={1080} height={1920} fill="#14122e" opacity={0.28} />
      <LampGlow r={300} />
      <SuiteDoor open={0} />
      <Clock x={572} y={650} r={58} h={6} m={56} />
      <Beams k={k} />
      <Bench x={600} />
      <Figure x={750} face={-1} {...TEN} shirt="#2f5f7a" crouch={0.9 * (1 - up)} L={up > 0.5 ? [640, 1000] : [690, 1330]} R={up > 0.5 ? [880, 1000] : [800, 1330]} mouth={f > 26 ? "o" : "flat"} look={f > 26 ? 0.8 : -0.6} brow={f > 26 ? 1 : 0} />
      <Bag />
    </View>
  );
};

// boots walking past, seen in the window well
const PassingBoots: React.FC = () => {
  const f = useCurrentFrame();
  const x = ip(f, [0, 50], [1030, 560], Easing.linear);
  return (
    <>
      <clipPath id="well"><rect x={645} y={525} width={360} height={252} /></clipPath>
      <g clipPath="url(#well)">
        {[0, 1].map((i) => { const step = Math.max(0, Math.sin(f / 4 + i * Math.PI)) * 36; const bx = x + i * 110; return <g key={i}>
          <rect x={bx + 6} y={500} width={46} height={170 - step} fill="#33465e" stroke={INK} strokeWidth={4} />
          <path d={`M${bx},${660 - step} h58 v46 l34,8 q8,24 -10,28 h-82 Z`} transform={`translate(${0} 0)`} fill="#2a1d16" stroke={INK} strokeWidth={4} />
        </g>; })}
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + 60 + i * 38} cy={742 - Math.abs(Math.sin(f / 3 + i)) * 26} r={8} fill="#fff" />)}
      </g>
    </>
  );
};

// 1236-1332: he made it? she reaches for the door smiling; across town the landlord's shoulders drop
const S11: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 60) return (
    <View bg="suite" keys={[[0, 760, 780, 1.7], [24, 740, 800, 1.65], [52, 520, 1020, 1.45]]}>
      <SuiteLight /><LampGlow />
      <SuiteDoor open={0} />
      <PassingBoots />
      <Figure x={ip(f, [14, 44], [780, 620])} face={-1} {...TEN} shirt="#2f5f7a" walk={f < 44 ? f / 3 : undefined} L={f > 36 ? [470, 1035] : null} mouth="grin" look={-0.8} />
      <Bag />
    </View>
  );
  const drop = ip(f, [64, 86], [0, 1]);
  return (
    <View bg="kitchen" keys={[[60, 380, 1060, 1.8], [96, 390, 1080, 1.95]]}>
      <KitchenLight />
      <Chair x={360} />
      <Figure x={360} face={1} {...LL} crouch={0.55 + drop * 0.2} mouth="smile" look={0.3} tilt={drop * 8} />
      {drop > 0.4 ? <g opacity={ip(f, [74, 94], [1, 0])}><circle cx={470 + (f - 74) * 4} cy={900} r={20 + (f - 74)} fill="#fff" stroke={INK} strokeWidth={2} /></g> : null}
      <Table />
    </View>
  );
};

// 1332-1468 the head fake: the door swings wide on her coworker pointing at a wristwatch
const S12: React.FC = () => {
  const f = useCurrentFrame();
  const open = ip(f, [2, 16], [0, 1], Easing.out(Easing.back(1.2)));
  const tapW = Math.abs(Math.sin(f / 5)) * 18;
  const flash = ip(f, [4, 10, 30], [0, 0.8, 0]);
  return (
    <View bg="suite" shake={f < 24 ? 14 * (1 - f / 24) : 0} keys={[[0, 450, 1030, 1.7], [18, 430, 1000, 1.25], [46, 300, 950, 1.5], [70, 330, 970, 1.5], [92, 540, 1040, 1.18], [114, 470, 950, 2.0], [136, 455, 930, 2.4]]}>
      <SuiteLight />
      <rect x={90} y={520} width={410} height={920} fill="#1a2250" opacity={0.25} />
      {/* her ride: a little car at the top of the stairwell, lights on */}
      <g filter="url(#pencil)" transform="translate(0 130)">
        <path d="M135,640 q30,-76 105,-74 q80,0 105,74 l30,10 v76 h-270 v-76 Z" fill="#c0463a" stroke={INK} strokeWidth={5} />
        <path d="M170,636 q20,-48 70,-48 q55,0 74,48 Z" fill="#bfe4ff" stroke={INK} strokeWidth={4} />
        {[145, 335].map((x) => <circle key={x} cx={x} cy={685} r={20} fill="#fff6c8" stroke={INK} strokeWidth={4} />)}
        {[145, 335].map((x) => <circle key={x} cx={x} cy={685} r={70} fill="#fff0b0" opacity={0.4} />)}
      </g>
      <Snowfall box={[95, 525, 495, 1435]} n={55} />
      <Figure x={240} face={1} {...PAL} L={[270, 1130]} R={[300 + tapW * 0.3, 1115 + tapW]} mouth="o" look={0.8} brow={1} />
      <g filter="url(#pencil)"><circle cx={276} cy={1128} r={27} fill="#f2c14e" stroke={INK} strokeWidth={5} /><path d="M276,1128 v-16 M276,1128 h11" stroke={INK} strokeWidth={4} /></g>
      {f > 20 ? <path d="M228,1090 l-24,-22 M276,1076 v-34 M322,1090 l24,-22" stroke="#ffd36a" strokeWidth={9} strokeLinecap="round" opacity={0.6 + 0.4 * Math.sin(f / 3)} /> : null}
      {/* the door itself, swung in against the hinge side */}
      <g filter="url(#pencil)" transform={`translate(${ip(open, [0, 1], [90, 428], Easing.linear)} 0)`}>
        <Shape d={`M0,520 L${ip(open, [0, 1], [410, 80], Easing.linear)},${ip(open, [0, 1], [520, 500], Easing.linear)} L${ip(open, [0, 1], [410, 80], Easing.linear)},${ip(open, [0, 1], [1440, 1470], Easing.linear)} L0,1440 Z`} fill="#8a5a3c" />
        <Deadbolt x={ip(open, [0, 1], [350, 42], Easing.linear)} y={915} turn={28} />
      </g>
      <LampGlow />
      <Figure x={ip(f, [0, 18], [620, 720])} face={-1} {...TEN} shirt="#2f5f7a" mouth="o" brow={1} look={f > 92 ? -0.4 : -1} R={f > 40 ? [800, 1040] : null} tilt={f > 92 ? -8 : 0} />
      <Bag />
      <rect width={1080} height={1920} fill="#dcecff" opacity={flash} />
    </View>
  );
};

// 1468-1592: supper left on the table, boots on, keys grabbed, out into the snow
const S13: React.FC = () => {
  const f = useCurrentFrame();
  const x = ip(f, [4, 34], [360, 700]);
  const bend = ip(f, [34, 46, 72, 82], [0, 1, 1, 0]);
  const go = ip(f, [100, 124], [0, 1]);
  const keys = f > 80;
  return (
    <View bg="kitchen" keys={[[0, 440, 1100, 1.4], [40, 700, 1200, 1.55], [80, 720, 1180, 1.55], [100, 640, 1040, 1.2], [124, 700, 1030, 1.25]]}>
      <KitchenLight />
      <KDoor open={ip(f, [84, 98], [0, 1])} />
      <g transform="translate(-190 0)"><Table /></g>
      <Figure x={x + go * 190} face={1} {...LL} walk={(f > 4 && f < 34) || go > 0 ? f / 2.6 : undefined} crouch={bend * 0.95} L={bend > 0.3 ? [x - 10, 1500] : null} R={bend > 0.3 ? [x + 90, 1500 - Math.abs(Math.sin(f / 4)) * 40] : keys ? [x + go * 190 + 130, 1050] : null} mouth="flat" brow={1} look={0.9} />
      {f < 52 ? <><Boot x={650} y={1470} /><Boot x={745} y={1485} /></> : null}
      {f >= 52 ? [x - 50 + go * 190, x + 34 + go * 190].map((bx, i) => <Boot key={i} x={bx} y={FEET - 128 - (go > 0 ? Math.max(0, Math.sin(f / 2.6 + i * Math.PI)) * 16 : 0)} />) : null}
      {keys ? <g transform={`translate(${x + go * 190 + 138} 1068) rotate(${Math.sin(f / 3) * 18})`} filter="url(#pencil)"><circle r={20} fill="none" stroke="#f2c14e" strokeWidth={9} />{[-14, 6].map((dx) => <path key={dx} d={`M${dx},16 l${dx * 0.4},56 l14,0 m-12,-18 l12,0`} stroke="#e9e2d0" strokeWidth={10} fill="none" />)}</g> : null}
    </View>
  );
};

/** looking down at the supper table for the summary beats: wood, plate, mug, keys, pencil, lamp light */
const Desk: React.FC<{ len: number; children: React.ReactNode }> = ({ len, children }) => {
  const f = useCurrentFrame();
  const s = ip(f, [0, len], [1, 1.07], Easing.linear);
  return (
    <AbsoluteFill>
      <Svg>
        <g transform={`translate(540 1100) scale(${s}) translate(-540 -1100)`}>
          <rect x={-80} y={-80} width={1240} height={2080} fill="#a5693f" />
          {Array.from({ length: 11 }).map((_, i) => <g key={i} filter="url(#pencil)">
            <path d={`M-80,${i * 190 + 20} H1160`} stroke="#6a3f24" strokeWidth={7} />
            {[0, 1, 2].map((k) => <path key={k} d={`M${rnd(i * 3 + k) * 700 - 40},${i * 190 + 60 + k * 44} q130,${rnd(i + k) * 26 - 13} ${260 + rnd(k + i * 7) * 220},0`} fill="none" stroke="#c4875a" strokeWidth={6} strokeLinecap="round" />)}
          </g>)}
          <rect x={-80} y={-80} width={1240} height={2080} fill="url(#hatch)" />
          <circle cx={540} cy={950} r={900} fill="url(#amber)" style={{ mixBlendMode: "screen" }} />
          <g filter="url(#pencil)">
            <circle cx={70} cy={1740} r={230} fill="#f4efe6" stroke={INK} strokeWidth={7} /><circle cx={70} cy={1740} r={155} fill="none" stroke="#c9b99a" strokeWidth={7} />
            <ellipse cx={110} cy={1700} rx={80} ry={52} fill="#d9a441" stroke={INK} strokeWidth={4} />
            <circle cx={960} cy={1740} r={118} fill="#f4efe6" stroke={INK} strokeWidth={7} /><circle cx={960} cy={1740} r={84} fill="#5b3420" stroke={INK} strokeWidth={5} />
            <path d="M862,1690 q-80,10 -48,86 q16,34 60,20" fill="none" stroke="#f4efe6" strokeWidth={30} />
            <g transform="rotate(-24 480 1790)"><rect x={330} y={1770} width={320} height={40} fill="#f2c14e" stroke={INK} strokeWidth={5} /><path d="M650,1770 l66,20 l-66,20 Z" fill="#e7b48e" stroke={INK} strokeWidth={5} /></g>
            <circle cx={1010} cy={560} r={46} fill="none" stroke="#f2c14e" strokeWidth={18} /><path d="M980,600 l-50,110 l28,12 m-14,-38 l26,10" fill="none" stroke="#e9e2d0" strokeWidth={22} />
          </g>
          {children}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// 1592-1724: the three messages line up, each circled in orange pencil
const S14: React.FC = () => {
  const f = useCurrentFrame();
  const cards = [["“Sometime today.”"], ["No questions.", "No photo."], ["“When I get there.”"]];
  return (
    <Desk len={132}>
      {cards.map((c, i) => {
        const y = 640 + i * 320, at = -10 + i * 5, circ = 44 + i * 24;
        const p = ip(f, [circ, circ + 20], [0, 1]);
        return (
          <g key={i} transform={`translate(${(1 - pop(f, at, 14)) * (i % 2 ? 900 : -900)} 0)`}>
            <g filter="url(#pencil)"><Shape d={rr(110, y, 860, 250, 40)} fill={i === 1 ? "#fbf6ea" : "#ece4d0"} sw={6} /></g>
            {c.map((l, k) => <T key={k} x={540} y={y + (c.length === 1 ? 152 : 112 + k * 84)} s={68}>{l}</T>)}
            <ellipse cx={540} cy={y + 126} rx={462} ry={146} fill="none" stroke="#ea6b14" strokeWidth={15} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} transform={`rotate(-2 540 ${y + 126})`} filter="url(#pencil)" opacity={p > 0 ? 1 : 0} />
          </g>
        );
      })}
    </Desk>
  );
};

// 1724-1858: mark a time window on the clock, then the photo goes and a reply comes back
const S15: React.FC = () => {
  const f = useCurrentFrame();
  const p = ip(f, [14, 42], [0, 1]);
  const send = ip(f, [74, 92], [0, 1], Easing.in(Easing.back(1.4)));
  const arc = (a0: number, a1: number, r: number) => {
    const pt = (a: number) => `${540 + Math.sin(a) * r},${900 - Math.cos(a) * r}`;
    return `M540,900 L${pt(a0)} A${r},${r} 0 0 1 ${pt(a1)} Z`;
  };
  const a0 = (4 / 12) * Math.PI * 2, a1 = a0 + (2 / 12) * Math.PI * 2 * Math.max(0.02, p);
  const tip = [540 + Math.sin(a1) * 250, 900 - Math.cos(a1) * 250];
  return (
    <Desk len={134}>
      <g transform={`translate(0 ${-ip(f, [56, 74], [0, 70])})`}>
        <Clock x={540} y={900} r={300} h={12} m={0} />
        <path d={arc(a0, a1, 282)} fill="#ea6b14" opacity={0.55} filter="url(#pencil)" />
        <circle cx={540} cy={900} r={22} fill="#ea6b14" stroke={INK} strokeWidth={5} />
        {p > 0 && p < 1 ? <><Arm x={tip[0] + 90} y={tip[1] + 130} /><path d={`M${tip[0]},${tip[1]} L${tip[0] + 100},${tip[1] + 130}`} stroke="#ea6b14" strokeWidth={30} strokeLinecap="round" /></> : null}
      </g>
      {f > 54 ? <Photo x={ip(f, [54, 68], [-250, 330], Easing.out(Easing.cubic)) + send * 900} y={1450 - send * 700} s={0.95} r={-6 + send * 30} /> : null}
      {send > 0 && send < 1 ? [0, 1, 2].map((i) => <path key={i} d={`M${330 + send * 900 - 220 - i * 40},${1390 - send * 700 + i * 60} l-130,90`} stroke="#fff" strokeWidth={10} strokeLinecap="round" />) : null}
      <Bubble x={250} y={1340} w={440} lines={["\u2022 \u2022 \u2022"]} at={96} s={80} />
    </Desk>
  );
};

// 1858-2006: a price in writing lands; a running-late text pops up
const S16: React.FC = () => {
  const f = useCurrentFrame();
  const land = ip(f, [-8, 10], [0, 1], Easing.in(Easing.quad));
  return (
    <Desk len={148}>
      <g transform={`translate(510 ${ip(land, [0, 1], [-200, 960], Easing.linear)}) rotate(${(1 - land) * -18 - 3})`} filter="url(#pencil)">
        <Shape d={rr(-330, -300, 660, 600, 22)} fill="#fffaf0" sw={7} />
        <T x={0} y={-180} s={120}>PRICE</T>
        {[-90, 0, 90].map((y, i) => <path key={y} d={`M-260,${y} h${520 - i * 90}`} stroke="#7a6a58" strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ip(f, [26 + i * 12, 40 + i * 12], [0, 1])} />)}
        <path d="M-250,205 q40,-70 70,-10 q30,55 70,-20 q30,-40 60,10 q40,20 110,-20" fill="none" stroke="#2f4a63" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ip(f, [64, 84], [0, 1])} />
      </g>
      {f >= 78 ? (
        <g transform={`translate(0 ${Math.sin(f / 8) * 8})`}>
          <Bubble x={190} y={1380} w={640} lines={["Running late."]} at={80} s={72} />
          <g transform={`scale(1)`}><g transform={`translate(850 1360) scale(${pop(f, 88)})`}><Clock x={0} y={0} r={86} h={7} m={f * 8} numbers={false} /></g></g>
        </g>
      ) : null}
    </Desk>
  );
};

// 2006-end: the suite door at night behind the question
const S17: React.FC = () => (
  <View bg="suite" keys={[[0, 520, 1000, 1.1], [200, 500, 1000, 1.3]]}>
    <SuiteLight /><rect width={1080} height={1920} fill="#14122e" opacity={0.2} /><LampGlow />
    <SuiteDoor open={0.08} />
    <Clock x={572} y={650} r={58} h={7} m={0} />
    <Snowfall box={[645, 525, 1005, 775]} />
    <Bench x={720} />
    <Bag />
  </View>
);

const Icons: React.FC = () => {
  const f = useCurrentFrame();
  // each icon bounces as the voice names it
  const hit = (at: number) => 1 + 0.28 * Math.sin(Math.min(1, Math.max(0, (f - at) / 16)) * Math.PI);
  return (
    <Svg>
      {[0, 1, 2].map((i) => {
        const x = 230 + i * 310, k = pop(f, B[16] + 18 + i * 6) * hit([2073, 2095, 2120][i]);
        return (
          <g key={i} transform={`translate(${x} ${1510 + Math.sin(f / 9 + i * 2) * 10}) scale(${k})`}>
            <circle r={128} fill="#fbf4e4" stroke="#ea6b14" strokeWidth={12} />
            {i === 0 ? <Clock x={0} y={0} r={82} h={7} m={0} numbers={false} /> : i === 1 ? <CameraIcon x={0} y={-6} s={1.05} /> : <PriceTag x={0} y={0} s={0.9} />}
          </g>
        );
      })}
    </Svg>
  );
};

// ================================================================ the video
const SHOTS = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17];
const CAPS = ['Tenant: "Nobody came."', "Door won't lock. Shift at nine.", "Could you have seen it?", 'Flag 1: "Sometime today."', "That's not a time.",
  "It gets worse.", "Flag 2: no questions, no photo", "Does he know the job?", 'Flag 3: price "when I get there"', "Wait. Headlights.", "He made it?",
  "Nope. Her ride to work.", "Guess who's driving over.", "The signs were in the texts"];

export const NobodyCame: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#2a2438" }}>
      {SHOTS.map((S, i) => <Sequence key={i} from={B[i]} durationInFrames={(B[i + 1] ?? TOTAL) - B[i]}><S /></Sequence>)}
      {/* a soft shade behind the captions so they read on the pale walls */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(15,21,36,0.72) 0%, rgba(15,21,36,0.5) 26%, rgba(15,21,36,0) 37%)" }} />
      {CAPS.map((c, i) => <Caption key={i} text={c} from={i ? B[i] + 3 : -14} to={B[i + 1] - 1} size={c.length > 26 ? 92 : 108} />)}
      <Caption text="Get a time window. Send photos." from={B[14] + 3} to={B[15] - 1} size={92} />
      <Caption text="Price in writing. Late? Text." from={B[15] + 3} to={B[16] - 1} size={96} />
      <CommentCard from={B[16]} question="No time, questions, or price?" prompt="Which one burned you?" />
      {frame >= B[16] ? <Icons /> : null}
      {V.map((v, i) => <VoiceClip key={i} name="nobodycame" n={i + 1} at={v} />)}
      {/* sound (tools/sfx/nobodycame.py): winter room tone under everything, then six moments */}
      {[0, 300, 600, 900, 1200, 1500, 1800, 2100].map((s) => <Sequence key={"r" + s} from={s} layout="none"><Audio src={staticFile("sfx/nobodycame/room.wav")} volume={0.16} /></Sequence>)}
      <Sfx name="nobodycame/rattle" at={0} volume={0.4} />
      <Sfx name="nobodycame/buzz" at={B[0] + 28} volume={0.35} />
      <Sfx name="nobodycame/flick" at={B[5] + 4} volume={0.4} />
      <Sfx name="nobodycame/car" at={B[9] + 2} volume={0.45} />
      <Sfx name="nobodycame/door" at={B[11] + 2} volume={0.9} />
      <Sfx name="nobodycame/keys" at={B[12] + 82} volume={0.4} />
      <Sfx name="nobodycame/paper" at={B[15] + 18} volume={0.4} />
      <Progress />
    </AbsoluteFill>
  );
};
