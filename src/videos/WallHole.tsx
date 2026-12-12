// "Move-in Saturday. Her arm's in the wall." (V-2026-12-12-c1) — comparison, painted: storybook (warm coloured pencil).
// One rental front hallway, bright Wednesday morning to lamp-lit Thursday evening (tools/art/paint_wallhole.py);
// the door leaf, hole, calendar, clock, people and phones are drawn here.
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";

const art = (n: string) => staticFile(`art/wallhole/${n}.jpg`);
const HAND = "Comic Relief, Comic Sans MS, cursive";
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[], e = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const pop = (f: number, at: number, d = 10) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#5a3d2b";
const FEET = 1590;

// spoken clips (frames). Lengths from tools/tts.py: 128 98 79 89 119 95 92 103 126 149 102
const V = [4, 147, 260, 354, 458, 594, 712, 820, 940, 1080, 1258];
const JINGLE = 1370;
const TOTAL = 1482;
export const wallHoleFrames = TOTAL;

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
  walk?: number; L?: P | null; R?: P | null; tilt?: number; look?: number; mouth?: "smile" | "flat" | "o" | "grin"; crouch?: number; brow?: number; opacity?: number; hood?: boolean; cap?: string; beard?: boolean; noR?: boolean; sit?: boolean;
};
const Figure: React.FC<FigProps> = ({ x, face, shirt, pants, hair, long, skin = "#e7b48e", walk, L, R, tilt = 0, look = 0, mouth = "smile", crouch = 0, brow = 0, opacity = 1, hood, cap, beard, noR, sit }) => {
  const y = FEET;
  const moving = walk !== undefined;
  const w = walk ?? 0;
  const bob = moving ? Math.abs(Math.sin(w)) * -8 : 0;
  const down = crouch * 100;
  const hipY = y - 300 + down + bob + (sit ? 80 : 0);
  const shY = y - 528 + down * 1.05 + bob + (sit ? 80 : 0);
  const leg = (side: number) => {
    const th = moving ? Math.sin(w + (side > 0 ? 0 : Math.PI)) * 0.38 : 0;
    const hip: P = [x + side * 30, hipY];
    const foot: P = [x + side * 40 + Math.sin(th) * 120, y - Math.max(0, Math.sin(w + (side > 0 ? 0 : Math.PI) + 1.2)) * (moving ? 18 : 0)];
    const knee: P = sit ? [x + face * 120 + side * 36, hipY + 8] : [(hip[0] + foot[0]) / 2 + face * (14 + crouch * 70), (hip[1] + foot[1]) / 2 - crouch * 20];
    if (sit) foot[0] = knee[0] + face * 6;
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
      {as.map((a, i) => noR && i === 1 ? null : <g key={"a" + i}>
        <path d={path([a.S, a.e, a.h])} fill="none" stroke={INK} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path([a.S, a.e, a.h])} fill="none" stroke={shirt} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={a.h[0]} cy={a.h[1]} r={21} fill={skin} stroke={INK} strokeWidth={4} />
      </g>)}
      {hood ? <ellipse cx={x} cy={shY - 18} rx={86} ry={34} fill="#e8dcc6" stroke={INK} strokeWidth={5} strokeDasharray="14 6" /> : null}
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
        {beard ? <path d={`M${hx - 46},${hy + 18} Q${hx - 40},${hy + 74} ${hx},${hy + 72} Q${hx + 40},${hy + 74} ${hx + 46},${hy + 18} Q${hx},${hy + 40} ${hx - 46},${hy + 18} Z`} fill={hair} stroke={INK} strokeWidth={4} /> : null}
        {cap ? <path d={`M${hx - 62},${hy - 26} Q${hx - 56},${hy - 92} ${hx},${hy - 90} Q${hx + 56},${hy - 92} ${hx + 62},${hy - 26} L${hx + face * 100},${hy - 22} L${hx - 62},${hy - 22} Z`} fill={cap} stroke={INK} strokeWidth={5} /> : null}
        {mouth === "o" ? <ellipse cx={hx + look * 8} cy={hy + 34} rx={8} ry={10} fill="#7a3b2e" /> :
          <path d={m} fill={mouth === "grin" ? "#fff" : "none"} stroke="#7a3b2e" strokeWidth={5} strokeLinecap="round" />}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- camera: keys are [frame, centre x, centre y, zoom]
type Key = [number, number, number, number];
const View: React.FC<{ keys: Key[]; bg: "day" | "eve"; fade?: number; shake?: number; children?: React.ReactNode }> = ({ keys, bg, shake = 0, fade, children }) => {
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
        {fade !== undefined ? <Img src={art("eve")} style={{ position: "absolute", width: 1080, height: 1920, opacity: fade }} /> : null}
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

// ---------------------------------------------------------------- objects
/** front door leaf hinged on its left; open 0..1 shows the painted snow behind it */
const FrontDoor: React.FC<{ open: number }> = ({ open }) => {
  const k = 1 - open * 0.86;
  return (
    <g filter="url(#pencil)">
      {open > 0.02 ? <Snowfall box={[60 + 360 * k, 625, 418, 1435]} n={Math.round(46 * open)} /> : null}
      <g transform={`translate(60 0) scale(${k} 1) translate(-60 0)`}>
        <Shape d="M60,620 L420,620 L420,1440 L60,1440 Z" fill="#35607a" />
        {[[95, 665, 290, 290], [95, 1010, 290, 370]].map(([x, y, w, h], i) => <path key={i} d={rr(x, y, w, h, 10)} fill="#427089" stroke={INK} strokeWidth={5} />)}
        <circle cx={378} cy={1070} r={24} fill="#d9ae4c" stroke={INK} strokeWidth={5} />
        <Deadbolt x={376} y={990} s={0.6} />
      </g>
    </g>
  );
};

/** ragged drywall hole */
const HX = 690, HY = 1092;
const HOLE = "M598,1040 L632,1012 L652,1024 L694,996 L722,1018 L766,1008 L770,1050 L800,1078 L776,1110 L792,1152 L748,1160 L734,1196 L690,1174 L650,1192 L634,1154 L594,1148 L612,1108 L586,1076 Z";
const Hole: React.FC = () => (
  <g filter="url(#pencil)">
    <path d={HOLE} fill="#3b2a20" stroke="#fdf8ee" strokeWidth={16} strokeLinejoin="round" />
    <path d={HOLE} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <rect x={728} y={1022} width={26} height={140} fill="#8a6440" stroke={INK} strokeWidth={3} />
    <path d="M600,1150 l-34,40 l10,24 M792,1152 l38,30 M694,996 l-6,-40 l14,-26" fill="none" stroke={INK} strokeWidth={4} />
  </g>
);
const Rubble: React.FC = () => (
  <g filter="url(#pencil)">
    {Array.from({ length: 14 }).map((_, i) => {
      const x = 620 + rnd(i) * 170, y = 1446 + rnd(i + 20) * 40, s = 10 + rnd(i + 40) * 22;
      return <path key={i} d={`M${x},${y} l${s},${-s * 0.6} l${s * 0.6},${s * 0.8} l${-s},${s * 0.3} Z`} fill="#f4eee0" stroke={INK} strokeWidth={3} />;
    })}
  </g>
);

/** wall calendar: this week, Saturday circled "MOVE-IN", today marked */
const DAYS = ["WED", "THU", "FRI", "SAT", "SUN", "MON"];
const Calendar: React.FC<{ today: number; monday?: number }> = ({ today, monday = 0 }) => (
  <g filter="url(#pencil)">
    <path d={rr(800, 640, 250, 340, 14)} fill="#fbf4e4" stroke={INK} strokeWidth={6} />
    <path d={rr(800, 640, 250, 64, 14)} fill="#c4623f" stroke={INK} strokeWidth={5} />
    <T x={925} y={686} s={40} c="#fff">THIS WEEK</T>
    <circle cx={925} cy={632} r={9} fill={INK} />
    {DAYS.map((d, i) => {
      const x = 862 + (i % 2) * 124, y = 760 + Math.floor(i / 2) * 82;
      return (
        <g key={d}>
          {i === today ? <rect x={x - 52} y={y - 40} width={104} height={54} rx={12} fill="#9fd0e8" stroke={INK} strokeWidth={3} /> : null}
          <T x={x} y={y} s={40}>{d}</T>
          {i === 3 ? <><ellipse cx={x} cy={y - 14} rx={60} ry={38} fill="none" stroke="#ea6b14" strokeWidth={9} /><T x={x} y={y + 46} s={28} c="#b4520e">MOVE-IN</T></> : null}
          {i === 5 && monday > 0 ? <ellipse cx={x} cy={y - 14} rx={60} ry={38} fill="none" stroke="#b0302a" strokeWidth={9} opacity={monday} /> : null}
        </g>
      );
    })}
  </g>
);

const Pail: React.FC<{ x: number; y?: number }> = ({ x, y = 1590 }) => (
  <g filter="url(#pencil)">
    <ellipse cx={x} cy={y} rx={92} ry={16} fill="#3a2414" opacity={0.25} />
    <Shape d={`M${x - 62},${y - 165} L${x + 62},${y - 165} L${x + 78},${y - 6} L${x - 78},${y - 6} Z`} fill="#dfe3e6" />
    <ellipse cx={x} cy={y - 165} rx={64} ry={14} fill="#c3c9ce" stroke={INK} strokeWidth={4} />
    <rect x={x - 70} y={y - 110} width={140} height={46} fill="#3f6386" stroke={INK} strokeWidth={3} />
    <T x={x} y={y - 76} s={32} c="#fff">PAINT</T>
  </g>
);

/** yellow tape measure: case at (x,y), blade running len px to the right */
const Tape: React.FC<{ x: number; y: number; len: number }> = ({ x, y, len }) => (
  <g filter="url(#pencil)">
    <rect x={x} y={y - 13} width={len} height={26} fill="#f6d14a" stroke={INK} strokeWidth={4} />
    {Array.from({ length: Math.floor(len / 18) }).map((_, i) => <path key={i} d={`M${x + 12 + i * 18},${y - 11} v${i % 4 === 0 ? 18 : 9}`} stroke={INK} strokeWidth={3} />)}
    <rect x={x + len - 6} y={y - 18} width={12} height={36} fill="#9aa1a8" stroke={INK} strokeWidth={3} />
    <path d={rr(x - 56, y - 36, 68, 72, 20)} fill="#f0b323" stroke={INK} strokeWidth={5} />
    <circle cx={x - 22} cy={y} r={14} fill="#4a3428" />
  </g>
);

const Cell: React.FC<{ x: number; y: number; lit?: boolean }> = ({ x, y, lit = true }) => (
  <g transform={`translate(${x} ${y})`} filter="url(#pencil)"><path d={rr(-32, -54, 64, 108, 12)} fill="#2b2430" stroke={INK} strokeWidth={4} /><rect x={-24} y={-44} width={48} height={86} rx={6} fill={lit ? "#bfe4ff" : "#555"} /></g>
);
const Hand: React.FC<{ x: number; y: number; skin?: string }> = ({ x, y, skin = "#e7b48e" }) => <circle cx={x} cy={y} r={23} fill={skin} stroke={INK} strokeWidth={4} />;

// ---------------------------------------------------------------- people
const LL = { shirt: "#2f7474", pants: "#4a4038", hair: "#8a4526", long: true, hood: true };
const GUY = { shirt: "#39486b", pants: "#5a5348", hair: "#3a271c", cap: "#b0502f", beard: true, skin: "#d9a178" };
const SKIN = "#e7b48e";
const Evening: React.FC<{ o?: number }> = ({ o = 0.22 }) => <g style={{ mixBlendMode: "multiply" }}><rect width={1080} height={1920} fill="#b9a2b8" opacity={o} /></g>;

/** the hallway, everything that is always there */
const Hall: React.FC<{ today: number; door?: number; h: number; m: number; monday?: number }> = ({ today, door = 0, h, m, monday }) => (
  <>
    <FrontDoor open={door} />
    <Clock x={925} y={575} r={52} h={h} m={m} />
    <Calendar today={today} monday={monday} />
    <Hole />
    <Rubble />
  </>
);

// ================================================================ shots
const S2 = 140, S3 = 255, S4 = 350, S5 = 452, S6 = 590, S7 = 706, S8 = 816, S9 = 936, S10 = 1076, END = 1252;

// hook: wide hallway, her arm in the wall to the elbow, move-in Saturday on the calendar
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const wig = Math.sin(f * 0.42) * 16;
  const hx = 706 + wig, hy = 1098 + Math.cos(f * 0.42) * 10;
  return (
    <View bg="day" keys={[[0, 640, 1060, 1.3], [58, 640, 1060, 1.36], [86, 560, 1000, 1.03], [112, 690, 970, 1.38], [S2, 700, 960, 1.45]]}>
      <Hall today={0} h={9} m={10} />
      <Figure x={490} face={1} {...LL} mouth="o" brow={1} look={1} tilt={6 + wig * 0.2} noR L={[465, 1215]} />
      <path d={`M556,1076 Q604,1140 ${hx},${hy}`} fill="none" stroke={INK} strokeWidth={50} strokeLinecap="round" />
      <path d={`M556,1076 Q604,1140 ${hx},${hy}`} fill="none" stroke={LL.shirt} strokeWidth={41} strokeLinecap="round" />
      <ellipse cx={hx + 8} cy={hy} rx={42} ry={50} fill="#3b2a20" />
      <path d={`M${hx - 30},${hy - 46} L${hx - 40},${hy - 8} L${hx - 22},${hy + 14} L${hx - 36},${hy + 46}`} fill="none" stroke="#fdf8ee" strokeWidth={12} />
      {Array.from({ length: 16 }).map((_, i) => { const t = (f * (0.9 + rnd(i) * 0.6) + i * 11) % 44; return <rect key={i} x={620 + rnd(i + 3) * 130} y={1170 + t * t * 0.15} width={8 + rnd(i) * 10} height={8 + rnd(i + 5) * 8} fill="#f4eee0" stroke={INK} strokeWidth={2} opacity={f < 100 ? 1 : 0.3} />; })}
    </View>
  );
};

// super hook: she opens the front door and looks in from the step; the hole faces her
const Step: React.FC = () => {
  const f = useCurrentFrame();
  const open = ip(f, [S2, S2 + 26], [0.15, 1]);
  return (
    <View bg="day" keys={[[S2, 330, 1050, 1.6], [S2 + 40, 480, 1060, 1.18], [S2 + 62, 480, 1060, 1.2], [S3, 520, 1080, 1.34]]}>
      <Hall today={0} door={open} h={8} m={55} />
      <Figure x={ip(f, [S2 + 20, S2 + 55], [215, 280])} face={1} {...LL} mouth="o" look={1} brow={1} walk={f > S2 + 20 && f < S2 + 55 ? f * 0.3 : undefined} />
    </View>
  );
};

// open loop: phone out beside the hole, looking for someone to call
const Search: React.FC = () => {
  const f = useCurrentFrame();
  const up = ip(f, [S3, S3 + 18], [0, 1]);
  const T2 = S3 + 44;
  const p: [number, number] = [530 - up * 4, 1290 - up * 170];
  return f < T2 ? (
    <View bg="day" keys={[[S3, 610, 1060, 1.45], [T2, 600, 1040, 1.75]]}>
      <Hall today={0} h={9} m={20} />
      <Figure x={460} face={1} {...LL} mouth="flat" look={0.6} tilt={up * 8} R={p} />
      <Cell x={p[0]} y={p[1] - 20} /><Hand x={p[0]} y={p[1] + 16} />
    </View>
  ) : (
    <View bg="day" keys={[[T2, 540, 960, 1.0], [S4, 540, 990, 1.1]]}>
      <rect width={1080} height={1920} fill="#2b2430" opacity={0.35} />
      <Phone x={180} y={520} w={720} h={1180}>
        <path d={rr(215, 590, 650, 100, 50)} fill="#fff" stroke={INK} strokeWidth={5} />
        <circle cx={275} cy={638} r={20} fill="none" stroke={INK} strokeWidth={7} /><path d="M290,653 l18,18" stroke={INK} strokeWidth={7} />
        <T x={325} y={658} s={52} a="start">{"drywall repair".slice(0, Math.floor((f - T2) * 0.9))}</T>
        {[0, 1, 2].map((i) => {
          const y = 740 + i * 270 - ip(f, [T2 + 14, T2 + 30], [0, 40]);
          const tapped = i === 0 && f > S4 - 16;
          return f > T2 + 8 + i * 6 ? (
            <g key={i}>
              <path d={rr(215, y, 650, 240, 28)} fill={tapped ? "#ffd9b0" : "#f1e8d4"} stroke={INK} strokeWidth={5} />
              <circle cx={305} cy={y + 85} r={52} fill={["#c4623f", "#3f6386", "#7a8a4a"][i]} stroke={INK} strokeWidth={4} />
              <rect x={385} y={y + 45} width={300} height={30} rx={15} fill="#8a7a66" /><rect x={385} y={y + 100} width={220} height={24} rx={12} fill="#c2b59c" />
              <path d={rr(385, y + 150, 260, 66, 33)} fill="#3f8a5a" /><T x={515} y={y + 196} s={40} c="#fff">Message</T>
            </g>
          ) : null;
        })}
      </Phone>
      {f > S4 - 16 ? <circle cx={515} cy={890} r={20 + (f - S4 + 16) * 5} fill="none" stroke="#ea6b14" strokeWidth={10} opacity={0.8} /> : null}
    </View>
  );
};

// body 1: his text on her phone, and him typing it in his parked truck
const Truck: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <g filter="url(#pencil)">
      <clipPath id="inset"><path d={rr(90, 1215, 900, 600, 46)} /></clipPath>
      <g clipPath="url(#inset)">
        <rect x={90} y={1215} width={900} height={600} fill="#bcd0ea" />
        <rect x={90} y={1650} width={900} height={170} fill="#f4f1ea" />
        <Snowfall box={[90, 1215, 990, 1800]} n={50} />
        <Shape d="M150,1700 L150,1520 Q160,1480 230,1475 L300,1300 Q320,1270 370,1270 L720,1270 Q770,1275 780,1320 L800,1700 Z" fill="#b0502f" />
        <path d="M345,1315 L720,1315 L728,1500 L268,1500 Z" fill="#dfeefa" stroke={INK} strokeWidth={6} />
        <Shape d="M800,1490 L960,1500 L960,1700 L800,1700 Z" fill="#8f3f27" />
        <ellipse cx={560} cy={1420} rx={62} ry={68} fill="#d9a178" stroke={INK} strokeWidth={5} />
        <path d="M505,1430 Q515,1505 560,1503 Q608,1505 616,1430 Q560,1465 505,1430 Z" fill="#3a271c" />
        <path d="M496,1394 Q500,1334 560,1336 Q620,1334 624,1394 L495,1398 Z" fill="#39486b" stroke={INK} strokeWidth={5} />
        <circle cx={540} cy={1422} r={6} fill="#2b2430" /><circle cx={576} cy={1422} r={6} fill="#2b2430" />
        <Shape d="M490,1500 Q560,1475 640,1500 L660,1560 L470,1560 Z" fill="#39486b" />
        <Cell x={440 + Math.sin(f * 1.5) * 3} y={1468} /><Hand x={430} y={1512} skin="#d9a178" /><Hand x={466 + Math.sin(f * 1.8) * 5} y={1500} skin="#d9a178" />
        {[320, 640].map((x) => <g key={x}><circle cx={x} cy={1700} r={78} fill="#2b2430" stroke={INK} strokeWidth={6} /><circle cx={x} cy={1700} r={30} fill="#c9ccd1" /></g>)}
      </g>
      <path d={rr(90, 1215, 900, 600, 46)} fill="none" stroke="#fdf8ee" strokeWidth={16} />
      <path d={rr(90, 1215, 900, 600, 46)} fill="none" stroke={INK} strokeWidth={5} />
      <path d={rr(690, 1235, 280, 80, 40)} fill="#fbf4e4" stroke={INK} strokeWidth={4} /><T x={830} y={1290} s={46}>HIS TRUCK</T>
    </g>
  );
};
const HisText: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <View bg="day" keys={[[S4, 540, 960, 1.0], [S5, 540, 975, 1.04]]}>
      <rect width={1080} height={1920} fill="#2b2430" opacity={0.35} />
      <Phone x={100} y={440} w={880} h={710}>
        <T x={540} y={540} s={48}>Drywall guy</T>
        <path d="M130,570 h820" stroke={INK} strokeWidth={3} opacity={0.4} />
        <Bubble x={340} y={610} w={590} lines={["Hole in my hallway", "wall. What's the price?"]} mine at={S4 + 2} s={48} />
        {f < S4 + 26 ? <g>{[0, 1, 2].map((i) => <circle key={i} cx={190 + i * 44} cy={880 - Math.max(0, Math.sin(f / 4 - i)) * 14} r={15} fill="#8a7a66" />)}</g> : null}
        <Bubble x={160} y={850} w={620} lines={["Gotta see it first."]} at={S4 + 26} s={68} />
      </Phone>
      <Truck />
    </View>
  );
};

// body 1b: Thursday, waiting on the pail while the afternoon goes dark
const Wait: React.FC = () => {
  const f = useCurrentFrame();
  const dark = ip(f, [S5 + 30, S6 - 10], [0, 1]);
  const mins = ip(f, [S5, S6], [12 * 60 + 30, 17 * 60], Easing.linear);
  const tap = Math.abs(Math.sin(f / 5)) * 10;
  return (
    <View bg="day" fade={dark} keys={[[S5, 640, 1080, 1.22], [S5 + 45, 600, 1090, 1.3], [S5 + 46, 830, 720, 2.1], [S5 + 74, 830, 720, 2.2], [S5 + 75, 560, 1060, 1.12], [S6, 540, 1040, 1.02]]}>
      <Evening o={dark * 0.2} />
      <Hall today={1} h={Math.floor(mins / 60)} m={mins % 60} />
      <Pail x={440} />
      <Figure x={440} face={1} {...LL} sit mouth="flat" look={dark > 0.6 ? -1 : 0.4} tilt={ip(f, [S5 + 80, S6], [4, 14])} R={[560, 1270 - tap]} L={[505, 1280]} />
      <Cell x={560} y={1240 - tap} lit={f % 50 < 20} />
    </View>
  );
};

// rehook: 5:10, the door opens, she thinks she's sorted
const Arrive: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S6;
  const open = ip(t, [20, 38], [0, 1]);
  const gx = ip(t, [28, 66], [180, 330]);
  const up = ip(t, [30, 44], [0, 1]);
  return (
    <View bg="eve" keys={[[S6, 925, 575, 3.4], [S6 + 19, 925, 575, 3.7], [S6 + 20, 360, 1040, 1.45], [S6 + 50, 540, 1060, 1.1], [S7, 540, 1060, 1.14]]}>
      <Hall today={1} door={open} h={5} m={10} />
      {t > 24 ? <g opacity={ip(t, [24, 32], [0, 1])}>
        <Figure x={gx} face={1} {...GUY} walk={t < 66 ? f * 0.3 : undefined} R={[gx + 130, 1210]} look={1} />
        <Tape x={gx + 180} y={1208} len={30} />
      </g> : null}
      {up < 0.5 ? <><Pail x={640} /><Figure x={640} face={-1} {...LL} sit mouth="o" look={-1} /></> : (
        <><Pail x={790} />
          <Figure x={620} face={-1} {...LL} mouth="grin" look={-1} L={[455, 915 + Math.sin(f / 3) * 14]} R={[785, 915 - Math.sin(f / 3) * 14]} /></>
      )}
      <Evening />
    </View>
  );
};

// body 2 (head fake): one look, a tap, and the price at her door
const Price: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S7;
  const shown = t >= 40;
  if (t >= 40 && t < 68) return (
    <View bg="eve" shake={t < 48 ? 9 : 0} keys={[[S7 + 40, 540, 960, 1.0], [S7 + 68, 540, 990, 1.12]]}>
      <rect width={1080} height={1920} fill="#1d1624" opacity={0.45} />
      <Phone x={170} y={480} w={740} h={1000}>
        <T x={540} y={640} s={60}>HIS QUOTE</T>
        <path d="M230,690 h620" stroke={INK} strokeWidth={4} opacity={0.5} />
        <rect x={280} y={760} width={520} height={34} rx={17} fill="#c2b59c" /><rect x={340} y={830} width={400} height={34} rx={17} fill="#c2b59c" />
        <g transform={`translate(540 1100) scale(${pop(f, S7 + 42, 7)})`}><T x={0} y={60} s={230} c="#b0302a">$$$$</T></g>
        <T x={540} y={1330} s={54}>to fix this hole</T>
      </Phone>
      <path d="M1100,1750 Q960,1500 900,1330" fill="none" stroke={INK} strokeWidth={130} strokeLinecap="round" />
      <path d="M1100,1750 Q960,1500 900,1330" fill="none" stroke={GUY.shirt} strokeWidth={118} strokeLinecap="round" />
      <circle cx={900} cy={1310} r={66} fill={GUY.skin} stroke={INK} strokeWidth={6} />
    </View>
  );
  return (
    <View bg="eve" keys={t >= 68 ? [[S7 + 68, 640, 930, 2.3], [S8, 640, 940, 2.55]] : [[S7, 520, 1060, 1.3], [S7 + 39, 520, 1040, 1.4]]}>
      <Hall today={1} h={5} m={12} />
      <Figure x={400} face={1} {...GUY} look={1} mouth="flat" R={t < 24 ? [530, 1170] : [545, 1100]} />
      {t < 24 ? <Tape x={570} y={1170} len={ip(t, [4, 20], [20, 190])} /> : <><Cell x={545} y={1085} /><Hand x={545} y={1125} skin={GUY.skin} /></>}
      <Figure x={660} face={-1} {...LL} mouth={shown ? "o" : "grin"} brow={shown ? 1.8 : 0.2} look={-1} />
      <Evening />
    </View>
  );
};

// body 2b: Monday. She looks at the calendar, the door shuts behind him
const Monday: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S8;
  if (t >= 46 && t < 82) return (
    <View bg="eve" keys={[[S8 + 46, 880, 830, 2.4], [S8 + 82, 885, 850, 2.6]]}>
      <Hall today={1} h={5} m={15} monday={ip(t, [52, 62], [0, 1])} />
      <path d="M720,1300 Q800,1050 830,960" fill="none" stroke={INK} strokeWidth={46} strokeLinecap="round" />
      <path d="M720,1300 Q800,1050 830,960" fill="none" stroke={LL.shirt} strokeWidth={38} strokeLinecap="round" />
      <Hand x={ip(t, [46, 70], [838, 868])} y={ip(t, [46, 70], [920, 962])} />
      <Evening />
    </View>
  );
  const gone = t >= 82;
  const shut = ip(t, [100, 108], [1, 0], Easing.in(Easing.cubic));
  return (
    <View bg="eve" shake={t >= 108 && t < 114 ? 8 : 0} keys={gone ? [[S8 + 82, 470, 1050, 1.2], [S9, 500, 1050, 1.28]] : [[S8, 520, 1040, 1.28], [S8 + 46, 520, 1040, 1.36]]}>
      <Hall today={1} door={gone ? shut : 0} h={5} m={15} />
      {gone ? (t < 100 ? <Figure x={ip(t, [82, 100], [330, 130])} face={-1} {...GUY} walk={f * 0.35} opacity={ip(t, [92, 100], [1, 0])} /> : null)
        : <Figure x={350} face={1} {...GUY} mouth="flat" look={1} brow={0.6} L={[235, 1020 + ip(t, [20, 30], [60, 0])]} R={[500, 1030 + ip(t, [20, 30], [60, 0])]} tilt={ip(t, [20, 30], [0, 9])} />}
      <Figure x={650} face={-1} {...LL} mouth="flat" brow={1.4} look={gone ? -1 : -0.8} tilt={gone ? -8 : 0} />
      {!gone ? <Bubble x={300} y={620} w={530} lines={["Earliest I can", "do is Monday."]} at={S8 + 4} s={58} /> : null}
      <Evening />
    </View>
  );
};

/** the real site's header and "Describe your problem" box, cropped from a screenshot, with the job typed into it */
const Crop: React.FC<{ x: number; y: number; w: number; sx: number; sy: number; sw: number; sh: number }> = ({ x, y, w, sx, sy, sw, sh }) => (
  <svg x={x} y={y} width={w} height={(w * sh) / sw} viewBox={`${sx} ${sy} ${sw} ${sh}`}>
    <image href={staticFile("site/wallhole/home.png")} width={1080} height={2337} />
  </svg>
);
const Photo: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={rr(0, 0, 300, 210, 18)} fill="#e9d9b4" stroke="#fff" strokeWidth={12} />
    <g transform="translate(150 105) scale(.72) translate(-692 -1096)"><Hole /></g>
    <rect x={20} y={142} width={260} height={24} fill="#f6d14a" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${30 + i * 18},144 v${i % 4 ? 8 : 16}`} stroke={INK} strokeWidth={3} />)}
  </g>
);
const Estimate: React.FC<{ y: number; i: number; at: number; picked?: boolean }> = ({ y, i, at, picked }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  return (
    <g transform={`translate(${(1 - pop(f, at, 14)) * 500} 0)`}>
      <path d={rr(215, y, 650, 150, 26)} fill={picked ? "#ffd9b0" : "#fbf4e4"} stroke={picked ? "#ea6b14" : INK} strokeWidth={picked ? 10 : 5} />
      <circle cx={290} cy={y + 75} r={42} fill={["#c4623f", "#3f6386", "#7a8a4a"][i]} stroke={INK} strokeWidth={4} />
      <T x={355} y={y + 62} s={44} a="start">Local pro's estimate</T>
      <T x={355} y={y + 120} s={42} a="start" c="#2f6b45">Price:</T>
      <rect x={480} y={y + 90} width={130 + i * 20} height={30} rx={15} fill="#2f6b45" opacity={0.75} />
      {picked ? <><circle cx={815} cy={y + 75} r={32} fill="#ea6b14" /><path d={`M798,${y + 75} l12,13 l22,-26`} fill="none" stroke="#fff" strokeWidth={9} /></> : null}
    </g>
  );
};

// solution: tape across the hole, snap, describe it once, estimates with prices
const Solve: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S9;
  if (t < 46) return (
    <View bg="day" keys={[[S9, 620, 1060, 1.35], [S9 + 46, 660, 1085, 1.9]]}>
      <Hall today={1} h={5} m={20} />
      <Figure x={460} face={1} {...LL} mouth="smile" look={1} R={[545, 1085]} L={[470, 1180]} />
      <Tape x={580} y={1085} len={ip(t, [2, 22], [20, 250])} />
      <Hand x={548} y={1090} />
      {t > 24 ? <><Cell x={ip(t, [24, 34], [470, 540])} y={ip(t, [24, 34], [1220, 1150])} /><Hand x={ip(t, [24, 34], [470, 536])} y={ip(t, [24, 34], [1260, 1194])} /></> : null}
      {t >= 38 ? <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={ip(t, [38, 46], [0.95, 0])} /> : null}
    </View>
  );
  const typed = "Hole in my rental hallway wall.";
  const n = Math.max(0, Math.floor((t - 56) * 1.3));
  const cards = S9 + 96;
  return (
    <View bg="day" keys={[[S9 + 46, 540, 960, 1.0], [S10, 540, 985, 1.06]]}>
      <rect width={1080} height={1920} fill="#2b2430" opacity={0.35} />
      <Phone x={180} y={460} w={720} h={1300}>
        <rect x={200} y={510} width={680} height={1220} rx={30} fill="#1a2236" />
        <Crop x={215} y={525} w={650} sx={0} sy={0} sw={560} sh={200} />
        {f < cards ? (
          <>
            <Crop x={210} y={790} w={660} sx={55} sy={1310} sw={970} sh={440} />
            <rect x={236} y={872} width={608} height={198} rx={22} fill="#252e45" />
            <T x={265} y={955} s={39} c="#fff" a="start">{typed.slice(0, Math.min(n, 17))}</T>
            <T x={265} y={1015} s={39} c="#fff" a="start">{typed.slice(17, n)}</T>
            {t > 50 ? <g transform={`translate(390 1220) scale(${pop(f, S9 + 50)})`}><Photo x={0} y={0} /></g> : null}
          </>
        ) : (
          <>
            <Photo x={390} y={720} />
            {[0, 1, 2].map((i) => <Estimate key={i} i={i} y={970 + i * 175} at={cards + i * 9} />)}
          </>
        )}
      </Phone>
      <path d="M1130,1960 Q980,1780 905,1560" fill="none" stroke={INK} strokeWidth={146} strokeLinecap="round" />
      <path d="M1130,1960 Q980,1780 905,1560" fill="none" stroke={LL.shirt} strokeWidth={134} strokeLinecap="round" />
      <ellipse cx={905} cy={1545} rx={62} ry={78} fill={SKIN} stroke={INK} strokeWidth={6} />
    </View>
  );
};

// payoff: reads the estimates beside the hole, taps one
const Pick: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S10;
  if (t < 66) return (
    <View bg="day" keys={[[S10, 540, 1040, 1.02], [S10 + 66, 600, 1070, 1.32]]}>
      <Hall today={1} h={5} m={25} />
      <Figure x={460} face={1} {...LL} mouth="smile" look={0.8} tilt={6} R={[540, 1130]} L={[505, 1160]} />
      <Cell x={542} y={1112} /><Hand x={540} y={1154} />
    </View>
  );
  const picked = t > 120;
  const ty = ip(t, [100, 120], [1700, 1230]);
  return (
    <View bg="day" keys={[[S10 + 66, 540, 960, 1.0], [END, 540, 985, 1.07]]}>
      <rect width={1080} height={1920} fill="#2b2430" opacity={0.35} />
      <Phone x={180} y={460} w={720} h={1300}>
        <rect x={200} y={510} width={680} height={1220} rx={30} fill="#1a2236" />
        <Crop x={215} y={525} w={650} sx={0} sy={0} sw={560} sh={200} />
        <Photo x={315} y={765} s={1.5} />
        {[0, 1, 2].map((i) => <Estimate key={i} i={i} y={1150 + i * 175} at={S10 + 66 + i * 4} picked={picked && i === 0} />)}
      </Phone>
      <g transform={`translate(0 ${ty - 1230 + (t > 118 && t < 126 ? 16 : 0)})`}>
        <path d="M1150,1800 Q960,1520 800,1300" fill="none" stroke={INK} strokeWidth={66} strokeLinecap="round" />
        <path d="M1150,1800 Q960,1520 800,1300" fill="none" stroke={SKIN} strokeWidth={56} strokeLinecap="round" />
      </g>
    </View>
  );
};

// the hallway with the empty pail beside the hole, under the question card
const Last: React.FC = () => (
  <View bg="day" keys={[[END, 640, 1180, 1.25], [TOTAL, 620, 1150, 1.45]]}>
    <Hall today={1} h={5} m={30} />
    <Pail x={520} />
  </View>
);

export const WallHole: React.FC = () => {
  const f = useCurrentFrame();
  const shot = f < S2 ? <Hook /> : f < S3 ? <Step /> : f < S4 ? <Search /> : f < S5 ? <HisText /> : f < S6 ? <Wait /> : f < S7 ? <Arrive />
    : f < S8 ? <Price /> : f < S9 ? <Monday /> : f < S10 ? <Solve /> : f < END ? <Pick /> : <Last />;
  return (
    <AbsoluteFill style={{ background: "#2a1f2e" }}>
      {shot}
      {/* a soft shade behind the captions so they read on the pale wall */}
      {f < END + 26 ? <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,14,26,.72) 0%, rgba(20,14,26,.55) 22%, rgba(20,14,26,0) 30%)" }} /> : null}
      <Caption text="Move-in Saturday. Her arm's in the wall." from={-14} to={S2} size={92} />
      <Caption text="It's Wednesday. First thing they'll see." from={S2} to={S3} size={92} />
      <Caption text="Who's fixing it? What'll it cost?" from={S3} to={S4} size={96} />
      <Caption text={'"Gotta see it first."'} from={S4} to={S5} size={104} />
      <Caption text="Thursday. Waiting in the empty unit." from={S5} to={S6} size={92} />
      <Caption text="5:10. He actually shows up!" from={S6} to={S7} size={100} />
      <Caption text="She hears the price at the door." from={S7} to={S8} size={96} />
      <Caption text={'"Earliest I can do is Monday."'} from={S8} to={S9} size={92} />
      <Caption text="One description. Prices before she picks." from={S9} to={S10} size={76} />
      <Caption text="Photo first. Price before the visit." from={S10} to={END} size={94} />
      <CommentCard from={END + 26} question="How many afternoons have you lost?" prompt="Tell us below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="wallhole" n={i + 1} at={at} />)}
      <Sfx name="wallhole/room" at={0} volume={0.12} />
      <Sfx name="wallhole/crumble" at={0} volume={0.4} />
      <Sfx name="wallhole/buzz" at={S4 + 24} volume={0.3} />
      <Sfx name="wallhole/door" at={S6 + 18} volume={0.45} />
      <Sfx name="wallhole/price" at={S7 + 40} volume={0.55} />
      <Sfx name="wallhole/shut" at={S8 + 106} volume={0.45} />
      <Sfx name="wallhole/shutter" at={S9 + 38} volume={0.45} />
      <Sfx name="jingle/warm-woman" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
