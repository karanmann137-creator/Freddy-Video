// "Maybe Thursday" (V-2026-12-19-c1) — entertainment, painted: storybook (warm coloured pencil).
// A tenant's rental kitchen in grey midweek light and the landlord's lamp-lit kitchen (tools/art/paint_cupboard.py);
// the cupboard door, people, table, phones and stove are drawn here.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";

const art = (n: string) => staticFile(`art/cupboard/${n}.jpg`);
const HAND = "Comic Relief, Comic Sans MS, cursive";
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[], e = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const pop = (f: number, at: number, d = 10) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#5a3d2b";
const FEET = 1590;

// ---- two-bone arm reach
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

const Cell: React.FC<{ x: number; y: number; lit?: boolean }> = ({ x, y, lit = true }) => (
  <g transform={`translate(${x} ${y})`} filter="url(#pencil)"><path d={rr(-32, -54, 64, 108, 12)} fill="#2b2430" stroke={INK} strokeWidth={4} /><rect x={-24} y={-44} width={48} height={86} rx={6} fill={lit ? "#bfe4ff" : "#555"} /></g>
);
const Hand: React.FC<{ x: number; y: number; skin?: string }> = ({ x, y, skin = "#e7b48e" }) => <circle cx={x} cy={y} r={23} fill={skin} stroke={INK} strokeWidth={4} />;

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
      <path d={rr(690, 1235, 280, 80, 40)} fill="#fbf4e4" stroke={INK} strokeWidth={4} /><T x={830} y={1290} s={46}>HANDYMAN</T>
    </g>
  );
};

/** the real site's header and "Describe your problem" box, cropped from a screenshot, with the job typed into it */
const Crop: React.FC<{ x: number; y: number; w: number; sx: number; sy: number; sw: number; sh: number }> = ({ x, y, w, sx, sy, sw, sh }) => (
  <svg x={x} y={y} width={w} height={(w * sh) / sw} viewBox={`${sx} ${sy} ${sw} ${sh}`}>
    <image href={staticFile("site/cupboard/home.png")} width={1080} height={2337} />
  </svg>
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
// ---------------------------------------------------------------- timing (frames). Voice clip lengths: 95 97 69 121 53 98 121 110 105 91
const V = [4, 118, 234, 324, 466, 540, 665, 808, 938, 1083];
const S2 = 112, S3 = 230, S4 = 322, S4b = 410, S5 = 462, S5b = 502, S6 = 540, S6b = 592, S7 = 662, S7b = 730, S8 = 806, S8b = 852, S9 = 938, S9b = 1002, S9c = 1024, END = 1078;
const JINGLE = 1184;
const TOTAL = 1304;
export const cupboardFrames = TOTAL;

// ---------------------------------------------------------------- camera: keys are [frame, centre x, centre y, zoom]
type Key = [number, number, number, number];
const View: React.FC<{ keys: Key[]; bg: "tenant" | "landlord"; shake?: number; children?: React.ReactNode }> = ({ keys, bg, shake = 0, children }) => {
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

const TEN = { shirt: "#c4623f", pants: "#3f4a6b", hair: "#2e2018", long: true };
const LL = { shirt: "#2f7474", pants: "#4a4038", hair: "#8a4526", long: true };
const GUY = { shirt: "#39486b", pants: "#5a5348", hair: "#3a271c", cap: "#b0502f", beard: true, skin: "#d9a178" };
const SKIN = "#e7b48e";
const rot = (a: number, dx: number, dy: number): P => { const r = (a * Math.PI) / 180; return [630 + dx * Math.cos(r) - dy * Math.sin(r), 940 + dx * Math.sin(r) + dy * Math.cos(r)]; };

// ---------------------------------------------------------------- the tenant's kitchen
/** the upper cupboard door over the sink: hinged at its bottom right, dangling when a < 0; taped = blue X and a sticky note */
const Door: React.FC<{ a: number; taped?: boolean }> = ({ a, taped }) => (
  <g filter="url(#pencil)" transform={`rotate(${a} 630 940)`}>
    <Shape d="M330,570 L630,570 L630,940 L330,940 Z" fill="#b9763f" />
    <path d={rr(356, 596, 248, 318, 10)} fill="none" stroke={INK} strokeWidth={4} opacity={0.6} />
    <circle cx={362} cy={886} r={15} fill="#e0c25a" stroke={INK} strokeWidth={4} />
    <rect x={606} y={900} width={30} height={46} rx={6} fill="#9aa1a8" stroke={INK} strokeWidth={4} />
    {taped ? (
      <>
        <path d="M330,570 L630,940 M630,570 L330,940" stroke="#2f6fb8" strokeWidth={40} opacity={0.92} />
        <path d="M330,570 L630,940 M630,570 L330,940" stroke="#6aa3e0" strokeWidth={10} opacity={0.6} />
        <g transform="rotate(-7 480 800)">
          <rect x={395} y={730} width={170} height={150} fill="#f6df5a" stroke={INK} strokeWidth={4} />
          <T x={480} y={796} s={40}>DON'T</T><T x={480} y={846} s={40}>SLAM</T>
        </g>
      </>
    ) : null}
  </g>
);
const Plates: React.FC = () => (
  <g filter="url(#pencil)">
    {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><ellipse cx={826} cy={1118 - i * 15} rx={92} ry={17} fill="#f4efe4" stroke={INK} strokeWidth={4} /><ellipse cx={826} cy={1116 - i * 15} rx={58} ry={9} fill="#e3dccb" /></g>)}
    <g><path d={rr(930, 1060, 64, 70, 12)} fill="#c4623f" stroke={INK} strokeWidth={4} /><path d="M994,1078 q30,6 0,34" fill="none" stroke={INK} strokeWidth={6} /></g>
  </g>
);
const Tenant: React.FC<{ a: number; taped?: boolean; children?: React.ReactNode }> = ({ a, taped, children }) => (
  <>
    <Door a={a} taped={taped} />
    <Plates />
    {children}
  </>
);

// ---------------------------------------------------------------- the landlord's kitchen
const Stove: React.FC<{ time: string }> = ({ time }) => (
  <g filter="url(#pencil)">
    <Shape d={rr(690, 1020, 270, 290, 14)} fill="#d6d2c9" />
    <rect x={718} y={1034} width={214} height={64} rx={8} fill="#1d2b22" stroke={INK} strokeWidth={4} />
    <text x={825} y={1086} textAnchor="middle" fontFamily="Courier New, monospace" fontWeight={700} fontSize={56} fill="#7dff9a">{time}</text>
    <path d={rr(722, 1130, 206, 140, 12)} fill="#3b3a3a" stroke={INK} strokeWidth={5} />
    <path d="M740,1148 L910,1148" stroke="#fff" strokeWidth={8} opacity={0.35} strokeLinecap="round" />
  </g>
);
const Window: React.FC = () => (
  <g>
    <rect x={64} y={544} width={272} height={352} fill="#c6cfdb" opacity={0.78} />
    <path d="M64,544 H336 V896 H64 Z M200,544 V896" fill="none" stroke="#5a3d2b" strokeWidth={8} />
  </g>
);
const Table: React.FC = () => (
  <g filter="url(#pencil)">
    <Shape d="M60,1330 L1020,1330 L1070,1440 L10,1440 Z" fill="#b9833f" />
    <Shape d="M10,1440 L1070,1440 L1070,1488 L10,1488 Z" fill="#8f5f2a" />
    <rect x={80} y={1488} width={44} height={330} fill="#8f5f2a" stroke={INK} strokeWidth={5} />
    <rect x={956} y={1488} width={44} height={330} fill="#8f5f2a" stroke={INK} strokeWidth={5} />
  </g>
);
const Laptop: React.FC<{ full?: boolean }> = ({ full }) => (
  <g filter="url(#pencil)">
    <path d={rr(110, 1150, 330, 190, 12)} fill="#2b2430" stroke={INK} strokeWidth={5} />
    <rect x={126} y={1166} width={298} height={158} fill="#f6f1e4" />
    {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <rect key={r + "" + c} x={134 + c * 98} y={1174 + r * 38} width={90} height={30} rx={5}
      fill={["#c4623f", "#3f6386", "#7a8a4a", "#d9ae4c"][(r + c * 2) % 4]} opacity={0.85} />))}
    <path d="M90,1340 H460 L480,1366 H70 Z" fill="#9aa1a8" stroke={INK} strokeWidth={5} />
  </g>
);
const Mug: React.FC = () => (
  <g filter="url(#pencil)">
    <path d={rr(800, 1262, 74, 80, 14)} fill="#f4efe4" stroke={INK} strokeWidth={5} />
    <path d="M874,1282 q36,6 0,40" fill="none" stroke={INK} strokeWidth={7} />
    <ellipse cx={837} cy={1266} rx={32} ry={8} fill="#6b4226" />
  </g>
);
const DeskCal: React.FC = () => (
  <g filter="url(#pencil)" transform="rotate(-4 920 1300)">
    <path d={rr(830, 1190, 190, 170, 10)} fill="#fbf4e4" stroke={INK} strokeWidth={5} />
    <path d={rr(830, 1190, 190, 48, 10)} fill="#c4623f" stroke={INK} strokeWidth={5} />
    <T x={925} y={1226} s={34} c="#fff">THU</T>
    <rect x={850} y={1254} width={150} height={90} rx={8} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
  </g>
);
const Lamp: React.FC<{ warm: number }> = ({ warm }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={0.35 + warm * 0.55}>
    <circle cx={540} cy={430} r={760} fill="url(#amber)" />
  </g>
);
const Warm: React.FC<{ o: number }> = ({ o }) => <rect width={1080} height={1920} fill="#ffcf8a" opacity={o} style={{ mixBlendMode: "multiply" }} />;
const Dim: React.FC<{ o?: number }> = ({ o = 0.4 }) => <rect width={1080} height={1920} fill="#2b2430" opacity={o} />;

/** the landlord seated behind the table, with the room around her; children draw on the table top */
const LandlordRoom: React.FC<{ time: string; warm?: number; fig?: Partial<FigProps>; phoneOnTable?: React.ReactNode; cal?: boolean; children?: React.ReactNode }> = ({ time, warm = 0, fig, phoneOnTable, cal, children }) => (
  <>
    <Window />
    <Stove time={time} />
    <Figure x={540} face={-1} {...LL} sit look={0.3} mouth="flat" {...fig} />
    <Table />
    <Laptop /><Mug />
    {cal ? <DeskCal /> : null}
    {phoneOnTable}
    {children}
    <Lamp warm={warm} />
    <Warm o={warm * 0.22} />
  </>
);

// ---------------------------------------------------------------- phone screens. Phone x=180 y=460 w=720 h=1300 -> inner 200..880 x 480..1740
const PhoneBox: React.FC<{ children: React.ReactNode; tilt?: number }> = ({ children, tilt = 0 }) => (
  <g transform={`translate(0 70) rotate(${tilt} 540 1110)`}><Phone x={180} y={460} w={720} h={1300}>{children}</Phone></g>
);
const Head: React.FC<{ name: string; col: string }> = ({ name, col }) => (
  <>
    <circle cx={290} cy={590} r={44} fill={col} stroke={INK} strokeWidth={4} />
    <T x={360} y={606} s={52} a="start">{name}</T>
    <path d="M215,660 h650" stroke={INK} strokeWidth={3} opacity={0.4} />
  </>
);
const ARM = (d: string, col: string, w: number) => (
  <><path d={d} fill="none" stroke={INK} strokeWidth={w + 12} strokeLinecap="round" /><path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" /></>
);
const FingerFrom: React.FC<{ x: number; y: number; col?: string }> = ({ x, y, col = LL.shirt }) => (
  <g transform="translate(0 70)">
    {ARM(`M${x + 230},1960 Q${x + 120},${y + 300} ${x + 12},${y + 70}`, col, 92)}
    <ellipse cx={x} cy={y} rx={42} ry={60} transform={`rotate(-18 ${x} ${y})`} fill={SKIN} stroke={INK} strokeWidth={6} />
  </g>
);

const CalScreen: React.FC<{ typed?: string; ring?: number }> = ({ typed, ring = 0 }) => {
  const rows = [["TUE", ["#c4623f", "#3f6386", "#7a8a4a"]], ["WED", ["#d9ae4c", "#3f6386"]], ["THU", []], ["FRI", ["#7a8a4a"]]] as [string, string[]][];
  return (
    <>
      <T x={540} y={600} s={56}>THIS WEEK</T>
      <path d="M215,640 h650" stroke={INK} strokeWidth={3} opacity={0.4} />
      {rows.map(([d, bl], i) => {
        const y = 700 + i * 220;
        return (
          <g key={d}>
            <path d={rr(215, y, 650, 190, 22)} fill={d === "THU" ? "#ffe9c9" : "#f1e8d4"} stroke={d === "THU" ? "#ea6b14" : INK} strokeWidth={d === "THU" ? 9 : 4} />
            <T x={290} y={y + 108} s={46}>{d}</T>
            {bl.map((c, k) => <rect key={k} x={380 + k * 150} y={y + 40} width={130} height={110} rx={14} fill={c} opacity={0.88} stroke={INK} strokeWidth={3} />)}
            {d === "THU" && typed ? <T x={380} y={y + 112} s={44} a="start">{typed}</T> : null}
            {d === "THU" && ring > 0 ? <circle cx={700} cy={y + 95} r={20 + ring * 70} fill="none" stroke="#ea6b14" strokeWidth={9} opacity={1 - ring * 0.8} /> : null}
          </g>
        );
      })}
    </>
  );
};

// ================================================================ shots
// hook: wide tenant kitchen, the door has just let go and dangles, she holds it up and types
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const sag = ip(f, [0, 16, 26], [-9, -34, -30], Easing.out(Easing.back(2)));
  const a = sag + Math.sin(f * 0.4) * (f < 70 ? 2.2 : 0.8);
  const h = rot(a, -300, -185);
  const tap = Math.abs(Math.sin(f / 4)) * 8;
  return (
    <View bg="tenant" keys={[[0, 540, 1000, 1.0], [60, 520, 1010, 1.1], [S2, 420, 940, 1.25]]}>
      <Tenant a={a}>
        <Figure x={118} face={1} {...TEN} mouth="o" brow={1.2} look={1} tilt={4} R={[h[0] - 8, h[1] + 6]} L={[160, 1132 - tap]} />
        <Cell x={176} y={1100 - tap} />
        {f < 80 ? Array.from({ length: 5 }).map((_, i) => { const t = (f * (0.8 + rnd(i) * 0.6) + i * 9) % 40; return <rect key={i} x={360 + rnd(i + 2) * 240} y={940 + t * t * 0.28} width={7} height={7} fill="#f4eee0" stroke={INK} strokeWidth={1.5} opacity={0.8} />; }) : null}
      </Tenant>
    </View>
  );
};

// super hook: the landlord's kitchen, her phone buzzes, the tenant's message
const Msg: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S2;
  const buzz = t > 8 && t < 32 ? Math.sin(t * 2.6) * 5 : 0;
  if (t < 38) {
    const up = ip(t, [18, 36], [0, 1]);
    return (
      <View bg="landlord" keys={[[S2, 540, 1000, 1.0], [S2 + 38, 540, 1030, 1.12]]}>
        <LandlordRoom time="8:15" fig={{ R: [ip(t, [10, 32], [700, 640]), ip(t, [10, 32], [1340, 1210])], L: [420, 1300], mouth: "flat", look: -0.5 }}
          phoneOnTable={t < 34 ? <g transform={`translate(${buzz} 0)`}><Cell x={760} y={1330} lit /></g> : null}>
          {t >= 34 ? <><Cell x={640} y={1210 - up * 30} /><Hand x={640} y={1260} /></> : null}
        </LandlordRoom>
      </View>
    );
  }
  return (
    <View bg="landlord" keys={[[S2 + 38, 540, 960, 1.0], [S3, 540, 985, 1.05]]}>
      <Dim />
      <PhoneBox>
        <Head name="Tenant" col={TEN.shirt} />
        <Bubble x={225} y={730} w={600} lines={["Can someone come", "Thursday? I'm home."]} at={S2 + 46} s={44} />
      </PhoneBox>
    </View>
  );
};

// open loop: her phone calendar, Thursday highlighted and empty, thumb hovering
const Week: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S3;
  const hov = Math.sin(t / 6) * 10;
  return (
    <View bg="landlord" keys={[[S3, 540, 985, 1.04], [S4, 540, 1010, 1.12]]}>
      <Dim />
      <PhoneBox><CalScreen ring={t > 30 ? ((t - 30) % 30) / 30 : 0} /></PhoneBox>
      <FingerFrom x={742 + hov} y={1020 + hov} />
    </View>
  );
};

// body 1: she calls, two ring out, the third picks up; cut to him in his van
const Calls: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S4;
  const row = (i: number, y: number, state: "wait" | "none" | "ok", name: string) => (
    <g key={i}>
      <path d={rr(215, y, 650, 190, 26)} fill="#f1e8d4" stroke={INK} strokeWidth={4} />
      <circle cx={295} cy={y + 95} r={48} fill={["#c4623f", "#7a8a4a", "#39486b"][i]} stroke={INK} strokeWidth={4} />
      <T x={365} y={y + 82} s={44} a="start">{name}</T>
      <T x={365} y={y + 140} s={40} a="start" c={state === "ok" ? "#2f6b45" : state === "none" ? "#b0302a" : "#6b5a46"}>{state === "ok" ? "Connected" : state === "none" ? "No answer" : "Calling..."}</T>
      {state === "none" ? <g><circle cx={795} cy={y + 95} r={34} fill="#b0302a" /><path d={`M780,${y + 80} l30,30 M810,${y + 80} l-30,30`} stroke="#fff" strokeWidth={9} /></g> : null}
      {state === "ok" ? <g><circle cx={795} cy={y + 95} r={34} fill="#2f6b45" /><path d={`M776,${y + 95} l13,14 l24,-28`} fill="none" stroke="#fff" strokeWidth={9} /></g> : null}
    </g>
  );
  if (f < S4b) {
    const st = (i: number): "wait" | "none" | "ok" => (i === 2 ? (t > 80 ? "ok" : "wait") : t > [26, 62][i] ? "none" : "wait");
    return (
      <View bg="landlord" keys={[[S4, 540, 985, 1.04], [S4b, 540, 1000, 1.1]]}>
        <Dim />
        <PhoneBox>
          <T x={540} y={600} s={54}>Calls</T>
          {row(0, 680, st(0), "Handyman")}
          {t > 32 ? row(1, 900, st(1), "Handyman") : null}
          {t > 66 ? row(2, 1120, st(2), "Handyman") : null}
        </PhoneBox>
        <FingerFrom x={780} y={1180} />
      </View>
    );
  }
  const tt = f - S4b;
  return (
    <View bg="landlord" keys={[[S4b, 540, 1000, 1.0], [S5, 560, 960, 1.1]]}>
      <Van />
      <g transform="translate(-13 -497) scale(1.15)"><Truck /></g>
      {tt > 10 ? <Bubble x={150} y={560} w={560} lines={["Maybe Thursday.", "I'll text you."]} mine at={S4b + 12} s={58} /> : null}
    </View>
  );
};
/** a street in grey light behind the van window */
const Van: React.FC = () => (
  <g filter="url(#pencil)">
    <rect width={1080} height={1920} fill="#b8c4d4" />
    <rect y={1200} width={1080} height={720} fill="#e4e9ee" /><rect y={1500} width={1080} height={420} fill="#cfd5dc" /><path d="M0,1560 H1080" stroke="#fff" strokeWidth={10} strokeDasharray="60 50" />
    {[0, 1, 2].map((i) => <g key={i}><Shape d={`M${40 + i * 360},1200 L${40 + i * 360},1000 L${180 + i * 360},900 L${320 + i * 360},1000 L${320 + i * 360},1200 Z`} fill={["#c4a98a", "#9fb0c4", "#c9b8a0"][i]} /><rect x={110 + i * 360} y={1070} width={80} height={90} fill="#f6df9a" stroke={INK} strokeWidth={4} /></g>)}
  </g>
);

// rehook: she types it into the calendar, then glances at the silent phone
const TypeIt: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S5;
  if (f < S5b) {
    const n = Math.floor(ip(t, [10, 36], [0, 12], Easing.linear));
    return (
      <View bg="landlord" keys={[[S5, 540, 990, 1.06], [S5b, 540, 1040, 1.2]]}>
        <Dim />
        <PhoneBox><CalScreen typed={"Thurs: door?".slice(0, n)} /></PhoneBox>
        <FingerFrom x={ip(t, [0, 12], [900, 780])} y={ip(t, [0, 12], [1200, 1030])} />
      </View>
    );
  }
  const tt = f - S5b;
  return (
    <View bg="landlord" keys={[[S5b, 640, 1250, 1.5], [S6, 560, 1150, 1.15]]}>
      <LandlordRoom time="8:20" fig={{ mouth: "flat", look: ip(tt, [8, 20], [0.3, 1]) }}
        phoneOnTable={<Cell x={760} y={1340} lit={false} />}>
        <path d="M740,1286 L800,1386" stroke="#fff" strokeWidth={0} />
      </LandlordRoom>
    </View>
  );
};

// body 2: Wednesday turns into Thursday, nothing new from him, the stove clock says 9:00
const Thursday: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S6;
  if (f < S6b) {
    const flip = ip(t, [14, 22], [0, 1]);
    const day = flip < 0.5 ? "WED" : "THU";
    return (
      <View bg="landlord" keys={[[S6, 540, 985, 1.04], [S6b, 540, 1000, 1.1]]}>
        <Dim />
        <PhoneBox>
          <g transform={`translate(540 800) scale(1 ${Math.abs(Math.cos(flip * Math.PI)) * 0.98 + 0.02}) translate(-540 -800)`}>
            <path d={rr(235, 700, 610, 190, 26)} fill="#c4623f" stroke={INK} strokeWidth={5} />
            <T x={540} y={822} s={110} c="#fff">{day}</T>
          </g>
          <Head name="Handyman" col={GUY.shirt} />
          <g transform="translate(0 300)"><Bubble x={230} y={700} w={560} lines={["Maybe Thursday.", "I'll text you."]} at={-99} s={52} /></g>
          <T x={540} y={1500} s={44} c="#8a7a66">No new messages</T>
        </PhoneBox>
      </View>
    );
  }
  return (
    <View bg="landlord" keys={[[S6b, 640, 1150, 1.35], [S6b + 34, 640, 1150, 1.35], [S7, 560, 1080, 1.05]]}>
      <LandlordRoom time="9:00" fig={{ mouth: "flat", look: 1, tilt: 6 }}
        phoneOnTable={<g><Cell x={760} y={1340} lit /></g>} />
    </View>
  );
};

// body 2b: the tenant's photo, then the tenant herself, typing
const Photo: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S7;
  if (f < S7b) return (
    <View bg="tenant" keys={[[S7, 540, 960, 1.0], [S7b, 540, 985, 1.06]]}>
      <Dim />
      <PhoneBox>
        <Head name="Tenant" col={TEN.shirt} />
        <g transform={`translate(0 ${(1 - pop(f, S7 + 6, 12)) * 300})`} opacity={pop(f, S7 + 6, 12)}>
          <path d={rr(224, 690, 632, 760, 26)} fill="#fbf4e4" stroke={INK} strokeWidth={5} />
          <svg x={240} y={706} width={600} height={728} viewBox="250 520 460 558">
            <image href={art("tenant")} width={1080} height={1920} />
            <Door a={0} taped />
          </svg>
        </g>
      </PhoneBox>
    </View>
  );
  const tt = f - S7b;
  const tap = Math.abs(Math.sin(f / 4)) * 8;
  return (
    <View bg="tenant" keys={[[S7b, 400, 1000, 1.2], [S8, 380, 980, 1.3]]}>
      <Tenant a={0} taped>
        <Figure x={190} face={1} {...TEN} mouth="flat" brow={0.8} look={0.6} tilt={5} R={[250, 1128 - tap]} L={[220, 1150]} />
        <Cell x={256} y={1100 - tap} />
        <Bubble x={290} y={960} w={540} lines={["Taped it.", "Still coming?"]} at={S7b + 26} s={56} />
      </Tenant>
    </View>
  );
};

// solution: she opens Freddy Fix It, describes the job once; the light turns warm
const Describe: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S8;
  const warm = ip(f, [S8 + 14, S8 + 46], [0, 1]);
  if (f < S8b) return (
    <View bg="landlord" keys={[[S8, 560, 1100, 1.05], [S8b, 600, 1180, 1.3]]}>
      <LandlordRoom time="9:02" warm={warm} fig={{ mouth: "smile", look: -0.6, R: [ip(t, [0, 24], [700, 640]), ip(t, [0, 24], [1330, 1200])], L: [430, 1300] }}
        phoneOnTable={t < 24 ? <Cell x={760} y={1340} lit /> : null}>
        {t >= 24 ? <><Cell x={640} y={1170} /><Hand x={640} y={1220} /></> : null}
      </LandlordRoom>
    </View>
  );
  const tt = f - S8b;
  const typed = "Kitchen cupboard door fell off.";
  const n = Math.max(0, Math.floor((tt - 8) * 0.8));
  const next = tt > 70;
  return (
    <View bg="landlord" keys={[[S8b, 540, 960, 1.0], [S9, 540, 985, 1.06]]}>
      <Dim o={0.3} /><Warm o={0.2} />
      <PhoneBox tilt={-2}>
        <rect x={200} y={480} width={680} height={1240} rx={30} fill="#1a2236" />
        <Crop x={215} y={500} w={650} sx={0} sy={0} sw={560} sh={200} />
        <Crop x={210} y={770} w={660} sx={55} sy={1310} sw={970} sh={440} />
        <rect x={236} y={852} width={608} height={198} rx={22} fill="#252e45" />
        <T x={265} y={935} s={39} c="#fff" a="start">{typed.slice(0, Math.min(n, 16))}</T>
        <T x={265} y={995} s={39} c="#fff" a="start">{typed.slice(17, n)}</T>
        {next ? <circle cx={760} cy={1190} r={20 + ((tt - 70) % 24) * 3} fill="none" stroke="#ea6b14" strokeWidth={9} opacity={0.85} /> : null}
      </PhoneBox>
      <FingerFrom x={next ? 770 : 930} y={next ? 1200 : 1420} />
    </View>
  );
};

// payoff: the estimates, she picks one, sits back; Thursday's square is still empty behind her phone
const Pick: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - S9;
  if (f < S9c) {
    const picked = f > S9b + 6;
    const slide = ip(t, [0, 26], [0, 1]);
    return (
      <View bg="landlord" keys={[[S9, 540, 960, 1.0], [S9c, 540, 985, 1.06]]}>
        <Dim o={0.3} /><Warm o={0.2} />
        <PhoneBox>
          <rect x={200} y={480} width={680} height={1240} rx={30} fill="#1a2236" />
          <Crop x={215} y={500} w={650} sx={0} sy={0} sw={560} sh={200} />
          <path d={rr(236, 760, 608, 100, 22)} fill="#252e45" />
          <T x={265} y={826} s={38} c="#fff" a="start">Kitchen cupboard door fell off.</T>
          {[0, 1, 2].map((i) => <Estimate key={i} i={i} y={920 + i * 175} at={S9 + 4 + i * 6} picked={picked && i === 0} />)}
        </PhoneBox>
        <FingerFrom x={f < S9b ? 770 : 760} y={f < S9b ? ip(t, [30, 64], [1480, 1040]) + 0 : 1000 + (f > S9b + 4 && f < S9b + 12 ? 14 : 0)} />
        {slide < 0 ? null : null}
      </View>
    );
  }
  const tt = f - S9c;
  return (
    <View bg="landlord" keys={[[S9c, 700, 1230, 1.35], [END, 640, 1160, 1.2]]}>
      <LandlordRoom time="9:06" warm={1} cal fig={{ mouth: "smile", look: 0.5, tilt: ip(tt, [0, 20], [6, -4]) }}
        phoneOnTable={<Cell x={640} y={1360} lit />} />
    </View>
  );
};

// the taped door in the tenant's kitchen, under the question card
const Last: React.FC = () => (
  <View bg="tenant" keys={[[END, 520, 960, 1.15], [TOTAL, 470, 900, 1.4]]}>
    <Tenant a={0} taped />
  </View>
);

export const Cupboard: React.FC = () => {
  const f = useCurrentFrame();
  const shot = f < S2 ? <Hook /> : f < S3 ? <Msg /> : f < S4 ? <Week /> : f < S5 ? <Calls /> : f < S6 ? <TypeIt /> : f < S7 ? <Thursday />
    : f < S8 ? <Photo /> : f < S9 ? <Describe /> : f < END ? <Pick /> : <Last />;
  return (
    <AbsoluteFill style={{ background: "#2a1f2e" }}>
      {shot}
      {/* a soft shade behind the captions so they read on the pale wall */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,14,26,.72) 0%, rgba(20,14,26,.55) 22%, rgba(20,14,26,0) 30%)" }} />
      <Caption text="Her cupboard door just fell off." from={-26} to={S2} size={96} />
      <Caption text={'Tenant: "Can someone come Thursday?"'} from={S2} to={S3} size={78} />
      <Caption text="Fixed by Thursday?" from={S3} to={S4} size={110} />
      <Caption text={'Handyman: "Maybe Thursday. I\'ll text you."'} from={S4b} to={S5} size={74} />
      <Caption text="Will he even text?" from={S5} to={S6} size={108} />
      <Caption text="Thursday morning. Still nothing." from={S6} to={S7} size={92} />
      <Caption text={'Tenant: "Taped it. Still coming?"'} from={S7b - 6} to={S8} size={80} />
      <Caption text="Describe it once. See the price." from={S8} to={S9} size={86} />
      <Caption text="A maybe isn't a booking." from={S9} to={END} size={100} />
      <CommentCard from={END + 2} question="My longest maybe: ___ days" prompt="Tell us below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="cupboard" n={i + 1} at={at} />)}
      <Sfx name="cupboard/room" at={0} volume={0.12} />
      <Sfx name="cupboard/clatter" at={0} volume={0.32} />
      <Sfx name="cupboard/buzz" at={S2 + 8} volume={0.3} />
      <Sfx name="cupboard/ring" at={S4 + 4} volume={0.28} />
      <Sfx name="cupboard/flip" at={S6 + 14} volume={0.35} />
      <Sfx name="cupboard/buzz" at={S7 + 4} volume={0.3} />
      <Sfx name="cupboard/ding" at={S9b + 6} volume={0.4} />
      <Sfx name="jingle/warm-man" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
