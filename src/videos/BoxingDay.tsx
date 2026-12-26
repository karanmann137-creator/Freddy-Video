// "Boxing Day, no hot water." (V-2026-12-26-c1) — red-flags, painted: storybook (warm coloured pencil).
// One townhouse kitchen, cold blue-grey then warm (tools/art/paint_boxingday.py); the landlord's table, the bathroom, the
// hallway and the plumber's truck cab are drawn here. Pro look: ProCaption, ProCard, SitePhone over a blurred Backdrop.
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VoiceClip, clamp } from "../kit";
import { Backdrop, ProCaption, ProCard, ProProgress, SitePhone } from "../pro";

const art = (n: string) => staticFile(`art/boxingday/${n}.jpg`);
const HAND = "Comic Relief, Comic Sans MS, cursive";
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[], e = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const pop = (f: number, at: number, d = 10) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#5a3d2b";
const FEET = 1590;

// spoken clips (frames). Lengths from tools/tts.py: 92 111 145 188 140 110 125 198 137 124 97 144 66
const V = [4, 111, 237, 397, 600, 755, 880, 1020, 1233, 1385, 1524, 1636, 1810];
const JINGLE = 1896;
const TOTAL = 2006;
export const boxingDayFrames = TOTAL;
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
const View: React.FC<{ keys: Key[]; bg: string; fade?: number; shake?: number; children?: React.ReactNode }> = ({ keys, bg, shake = 0, fade, children }) => {
  const f = useCurrentFrame();
  const fr = keys.map((k) => k[0]);
  const at = (i: 1 | 2 | 3) => (keys.length === 1 ? keys[0][i] : ip(f, fr, keys.map((k) => k[i])));
  const s = at(3), hw = 540 / s, hh = 960 / s;
  const x = Math.min(1080 - hw, Math.max(hw, at(1) + Math.sin(f * 2.3) * shake));
  const y = Math.min(1920 - hh, Math.max(hh, at(2) + Math.cos(f * 2.9) * shake));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(540px,960px) scale(${s}) translate(${-x}px,${-y}px)` }}>
        {bg !== "none" ? <Img src={art(bg)} style={{ position: "absolute", width: 1080, height: 1920 }} /> : null}
        {fade !== undefined ? <Img src={art("kitchen-warm")} style={{ position: "absolute", width: 1080, height: 1920, opacity: fade }} /> : null}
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
const Cell: React.FC<{ x: number; y: number; lit?: boolean }> = ({ x, y, lit = true }) => (
  <g transform={`translate(${x} ${y})`} filter="url(#pencil)"><path d={rr(-32, -54, 64, 108, 12)} fill="#2b2430" stroke={INK} strokeWidth={4} /><rect x={-24} y={-44} width={48} height={86} rx={6} fill={lit ? "#bfe4ff" : "#555"} /></g>
);
const Hand: React.FC<{ x: number; y: number; skin?: string }> = ({ x, y, skin = "#e7b48e" }) => <circle cx={x} cy={y} r={23} fill={skin} stroke={INK} strokeWidth={4} />;


const LL = { shirt: "#2f7474", pants: "#4a4038", hair: "#8a4526", long: true, hood: true };
const LAND = { shirt: "#7a4a6b", pants: "#3b3b4a", hair: "#b5afa5" };
const GUY = { shirt: "#39486b", pants: "#5a5348", hair: "#3a271c", cap: "#b0502f", beard: true, skin: "#d9a178" };
const STEEL = "#c9d2d8";
const TX = 380;      // the tenant stands here in every room
const LX = 330;      // the landlord sits here

const Steam: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const f = useCurrentFrame();
  return <g>{[0, 1, 2, 3, 4, 5].map((i) => { const k = ((f * 1.4 + i * 22) % 130) / 130; return <ellipse key={i} cx={x + Math.sin(f / 9 + i * 2) * 22 + (i - 2.5) * 8} cy={y - k * 190} rx={26 + k * 30} ry={20 + k * 22} fill="#fff" opacity={0.7 * (1 - k)} />; })}</g>;
};
const Stream: React.FC<{ x: number; y0: number; y1: number }> = ({ x, y0, y1 }) => {
  const f = useCurrentFrame();
  return <g>{[-6, 0, 6].map((d) => <line key={d} x1={x + d} y1={y0} x2={x + d} y2={y1} stroke="#bfe6ff" strokeWidth={6} strokeDasharray="20 12" strokeDashoffset={-f * 16 - d * 3} strokeLinecap="round" />)}</g>;
};

const Kitchen: React.FC<{ warm?: boolean; flow?: boolean }> = ({ warm, flow }) => (
  <g filter="url(#pencil)">
    {!warm ? <Snowfall box={[352, 522, 648, 898]} n={26} /> : null}
    <g transform="rotate(-4 170 750)"><rect x={100} y={690} width={140} height={120} fill="#ffe97a" stroke={INK} strokeWidth={4} /><T x={170} y={745} s={32}>Family</T><T x={170} y={788} s={32}>5 pm</T></g>
    <path d={rr(700, 928, 190, 62, 18)} fill="#6c7077" stroke={INK} strokeWidth={5} /><ellipse cx={795} cy={940} rx={78} ry={11} fill="#3d4046" />
    <path d={rr(450, 990, 230, 40, 10)} fill={STEEL} stroke={INK} strokeWidth={5} />
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={610} cy={986 - i * 9} rx={52} ry={11} fill="#f3eee2" stroke={INK} strokeWidth={3} />)}
    <path d="M560,990 L560,900 Q560,868 520,870 L520,902" fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" />
    <path d="M560,990 L560,900 Q560,868 520,870 L520,902" fill="none" stroke={STEEL} strokeWidth={18} strokeLinecap="round" />
    {flow ? <Stream x={520} y0={910} y1={992} /> : null}
  </g>
);

const Bath: React.FC<{ steam?: boolean }> = ({ steam }) => (
  <g filter="url(#pencil)">
    <rect x={0} y={90} width={1080} height={1310} fill="#cfe3e0" />
    {Array.from({ length: 13 }).map((_, i) => <line key={"h" + i} x1={0} x2={1080} y1={90 + i * 110} y2={90 + i * 110} stroke="#9bbdb8" strokeWidth={3} />)}
    {Array.from({ length: 10 }).map((_, i) => <line key={"v" + i} y1={90} y2={1400} x1={i * 120} x2={i * 120} stroke="#9bbdb8" strokeWidth={3} />)}
    <path d={rr(470, 540, 320, 360, 20)} fill="#e8f2f4" stroke={INK} strokeWidth={7} />
    <line x1={110} x2={330} y1={800} y2={800} stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <path d="M130,806 L310,806 L316,1000 L124,1000 Z" fill="#e9d6c2" stroke={INK} strokeWidth={5} />
    <rect x={640} y={1130} width={90} height={270} fill="#f1f1ec" stroke={INK} strokeWidth={5} />
    <path d={rr(540, 1050, 300, 90, 40)} fill="#f4f4ee" stroke={INK} strokeWidth={6} />
    <path d="M690,1050 L690,985 Q690,960 650,962 L650,992" fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" />
    <path d="M690,1050 L690,985 Q690,960 650,962 L650,992" fill="none" stroke={STEEL} strokeWidth={18} strokeLinecap="round" />
    {steam ? <><Stream x={650} y0={1000} y1={1060} /><Steam x={650} y={1040} /></> : null}
  </g>
);

const Street: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <g filter="url(#pencil)">
      <rect width={1080} height={1920} fill="#d3dbe7" /><rect y={1260} width={1080} height={660} fill="#f1f4f8" />
      <rect x={0} y={300} width={1080} height={960} fill="#b9876a" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} x2={1080} y1={330 + i * 80} y2={330 + i * 80} stroke="#8e6049" strokeWidth={3} />)}
      <path d={rr(90, 620, 420, 560, 8)} fill="#dfeaf0" stroke={INK} strokeWidth={9} />
      <path d={rr(600, 560, 380, 700, 8)} fill="#e6eef2" stroke={INK} strokeWidth={9} />
      <circle cx={660} cy={940} r={16} fill="#d9ae4c" stroke={INK} strokeWidth={4} />
      <g transform={`rotate(${Math.sin(f / 12) * 4} 790 800)`}>
        <line x1={790} y1={730} x2={790} y2={800} stroke={INK} strokeWidth={4} />
        <path d={rr(690, 800, 200, 110, 10)} fill="#c0463a" stroke={INK} strokeWidth={5} /><T x={790} y={873} s={50} c="#fff">CLOSED</T>
      </g>
      <ellipse cx={200} cy={1330} rx={380} ry={70} fill="#ffffff" stroke="#c4cddb" strokeWidth={4} /><ellipse cx={900} cy={1360} rx={340} ry={60} fill="#ffffff" stroke="#c4cddb" strokeWidth={4} />
      <path d="M0,1560 Q540,1500 1080,1580" fill="none" stroke="#c4cddb" strokeWidth={6} /><path d="M0,1700 Q540,1650 1080,1730" fill="none" stroke="#c4cddb" strokeWidth={6} />
      <rect x={60} y={1500} width={90} height={380} fill="#3a3f4a" stroke={INK} strokeWidth={5} /><ellipse cx={105} cy={1490} rx={70} ry={34} fill="#ffffff" stroke="#c4cddb" strokeWidth={4} />
      <ellipse cx={560} cy={1810} rx={34} ry={14} fill="#c4cddb" /><ellipse cx={640} cy={1760} rx={34} ry={14} fill="#c4cddb" /><ellipse cx={560} cy={1700} rx={30} ry={12} fill="#c4cddb" />
      <Snowfall box={[0, 0, 1080, 1500]} n={46} />
    </g>
  );
};

const Cab: React.FC<{ bubble: string[]; at: number }> = ({ bubble, at }) => (
  <g>
    <rect width={1080} height={1920} fill="#3d4a54" />
    <g filter="url(#pencil)">
      <path d={rr(780, 500, 300, 420, 14)} fill="#cfd8e6" stroke={INK} strokeWidth={8} /><Snowfall box={[780, 500, 1075, 915]} n={18} />
      <path d={rr(60, 500, 420, 400, 14)} fill="#aab6bf" stroke={INK} strokeWidth={8} />
      <path d={rr(110, 560, 190, 300, 8)} fill="#c79a63" stroke={INK} strokeWidth={6} />
      <line x1={110} x2={300} y1={640} y2={640} stroke="#8e6a3a" strokeWidth={10} /><line x1={110} x2={300} y1={780} y2={780} stroke="#8e6a3a" strokeWidth={10} />
      <rect x={128} y={668} width={154} height={84} fill="#fbf6ea" stroke={INK} strokeWidth={3} /><T x={205} y={702} s={25}>WATER</T><T x={205} y={736} s={25}>HEATER</T>
      <rect x={560} y={1160} width={330} height={400} rx={30} fill="#6b3f2b" stroke={INK} strokeWidth={6} />
      <path d="M0,1500 L1080,1440 L1080,1920 L0,1920 Z" fill="#2a323a" stroke={INK} strokeWidth={6} />
      <ellipse cx={1010} cy={1370} rx={44} ry={110} fill="none" stroke="#161a1f" strokeWidth={22} />
    </g>
    <g transform="translate(0 60)"><Figure x={760} face={1} {...GUY} sit mouth="o" tilt={-3} R={[780, 1085]} noR={false} /></g>
    <Bubble x={190} y={790} w={700} lines={bubble} mine at={at} s={40} />
  </g>
);

const Pad: React.FC<{ big?: boolean; cross?: number; line2?: string; circle?: number }> = ({ big, cross = 0, line2, circle = 0 }) => (
  <g transform="rotate(-2 640 1320)" filter="url(#pencil)">
    <path d={rr(470, big ? 1236 : 1262, 360, big ? 150 : 110, 6)} fill="#fff7d6" stroke={INK} strokeWidth={4} />
    <T x={500} y={big ? 1286 : 1312} s={38} a="start">heater?</T>
    {cross > 0 ? <line x1={492} y1={big ? 1274 : 1300} x2={492 + 170 * cross} y2={big ? 1274 : 1300} stroke="#c0463a" strokeWidth={7} strokeLinecap="round" /> : null}
    {!big ? <T x={500} y={1360} s={38} a="start">price?</T> : null}
    {big && line2 ? <T x={500} y={1346} s={29} a="start">{line2}</T> : null}
    {big && circle > 0 ? <path d="M488,1318 Q650,1300 812,1318 Q830,1352 800,1372 Q650,1386 500,1372 Q474,1346 488,1318" fill="none" stroke="#ea6b14" strokeWidth={6} strokeDasharray="1000" strokeDashoffset={1000 * (1 - circle)} /> : null}
  </g>
);

const TableTop: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <g filter="url(#pencil)">
    <rect x={40} y={1252} width={1000} height={136} fill="#c28a56" stroke={INK} strokeWidth={5} /><rect x={40} y={1252} width={1000} height={136} fill="url(#hatch)" />
    <rect x={40} y={1388} width={1000} height={36} fill="#8a5a32" stroke={INK} strokeWidth={5} />
    <rect x={90} y={1424} width={40} height={180} fill="#6f4627" stroke={INK} strokeWidth={4} /><rect x={950} y={1424} width={40} height={180} fill="#6f4627" stroke={INK} strokeWidth={4} />
    <g transform="translate(920 1300)"><path d={rr(-38, -62, 76, 74, 10)} fill="#f3eee2" stroke={INK} strokeWidth={5} /><path d="M38,-44 q34,8 0,36" fill="none" stroke={INK} strokeWidth={6} /><ellipse cx={0} cy={-58} rx={30} ry={7} fill="#5a3a22" /></g>
    {children}
  </g>
);

/** the landlord at her kitchen table, five moments */
const Land: React.FC = () => {
  const f = useCurrentFrame();
  const R = (a: number, b: number) => [a, b] as [number, number];
  let keys: Key[] = [[f, 520, 1100, 1.1]];
  let fig: React.ReactNode, pad = <Pad />, extra: React.ReactNode = null, cell: React.ReactNode = null;
  const base = { x: LX, face: 1 as 1, ...LAND, sit: true };
  if (f < 397) {
    keys = [[237, 520, 1100, 1.05], [397, 480, 1090, 1.25]];
    fig = <Figure {...base} R={R(LX + 120, 1200)} look={0.6} mouth="flat" brow={0.5} />;
    cell = <Cell x={LX + 122} y={1170} />;
    extra = <Bubble x={430} y={860} w={420} lines={["No hot water."]} at={246} s={52} />;
  } else if (f < 455) {
    keys = [[397, 440, 1100, 1.3], [455, 420, 1085, 1.5]];
    fig = <Figure {...base} R={R(LX + 64, 1082)} mouth="flat" brow={0.6} tilt={-4} />;
    cell = <Cell x={LX + 70} y={1060} />;
  } else if (f < 755) {
    keys = [[672, 560, 1150, 1.2], [755, 590, 1190, 1.45]];
    fig = <Figure {...base} R={R(LX + 120, 1200)} look={0.6} mouth="flat" brow={ip(f, [672, 700], [0, 1.2])} tilt={-5} />;
    cell = <Cell x={LX + 122} y={1170} />;
  } else if (f < 1385) {
    const t = f - 1233;
    keys = [[1233, 560, 1120, 1.15], [1385, 540, 1110, 1.25]];
    const writing = t >= 24 && t < 52;
    const hx = 520 + ip(t, [28, 50], [0, 120]);
    const rh = t < 20 ? R(LX + 64, 1082) : t < 24 ? R(ip(t, [20, 24], [LX + 64, hx]), ip(t, [20, 24], [1082, 1296])) : writing ? R(hx, 1296)
      : t < 62 ? R(ip(t, [52, 62], [hx, LX + 120]), ip(t, [52, 62], [1296, 1195])) : t < 124 ? R(LX + 120, 1195)
        : t < 136 ? R(ip(t, [124, 136], [LX + 120, 780]), ip(t, [124, 136], [1195, 1290])) : t < 146 ? R(ip(t, [136, 146], [780, LX + 14]), ip(t, [136, 146], [1290, 1005]))
          : R(LX + 14 + Math.sin(t) * 12, 1005 + Math.cos(t * 0.8) * 6);
    fig = <Figure {...base} R={rh} look={0.5} mouth="flat" brow={1} tilt={t > 140 ? 6 : 0} />;
    pad = <Pad cross={ip(t, [28, 50], [0, 1])} />;
    if (writing) extra = <path d={`M${rh[0]},${rh[1]} l34,-70`} stroke="#2b2430" strokeWidth={9} strokeLinecap="round" />;
    if (t >= 62 && t < 124) cell = <Cell x={LX + 122} y={1168} />;
    if (t >= 136 && t < 146) cell = <Cell x={780} y={1282} lit={false} />;
    if (t >= 146) cell = <Cell x={800} y={1282} lit={false} />;
    const vmShow = (t >= 62 && t < 124);
    if (vmShow) {
      const vm = (t >= 77 && t < 100) || t >= 115;
      extra = (
        <g>
          <path d={`M${LX + 130},1130 L690,1030`} stroke={INK} strokeWidth={4} strokeDasharray="10 10" />
          <Phone x={680} y={780} w={250} h={330}>
            <rect x={694} y={810} width={222} height={290} rx={22} fill="#1a2236" />
            <T x={805} y={950} s={vm ? 44 : 38} c={vm ? "#ffb347" : "#fff"}>{vm ? "Voicemail" : "Calling…"}</T>
          </Phone>
        </g>
      );
    }
  } else if (f < 1415) {
    keys = [[1385, 540, 1120, 1.1], [1415, 480, 1130, 1.3]];
    fig = <Figure {...base} R={R(LX + 120, 1200)} look={0.6} mouth="smile" />;
    cell = <Cell x={LX + 122} y={1170} />;
  } else {
    const t = f - 1626;
    keys = [[1626, 520, 1130, 1.15], [1700, 520, 1180, 1.35], [1810, 540, 1200, 1.45]];
    fig = <Figure {...base} R={t < 40 ? R(LX + 120, 1200) : R(ip(t, [40, 56], [LX + 120, 560]), ip(t, [40, 56], [1200, 1300]) )} look={0.5} mouth="smile" />;
    pad = <Pad big cross={1} line2={"check 2nd tap first".slice(0, Math.max(0, Math.floor((t - 50) * 0.45)))} circle={ip(t, [112, 138], [0, 1])} />;
    if (t < 40) cell = <><circle cx={LX + 122} cy={1170} r={130} fill="#9fd8ff" opacity={0.28} /><Cell x={LX + 122} y={1170} /></>;
    else extra = <path d={`M${ip(t, [50, 110], [560, 700])},1300 l34,-70`} stroke="#2b2430" strokeWidth={9} strokeLinecap="round" />;
  }
  return (
    <View bg="room" keys={keys}>
      {fig}{cell}
      <TableTop />{pad}{extra}
    </View>
  );
};

const Tenant: React.FC<{ R?: [number, number] | null; L?: [number, number] | null } & Partial<{ mouth: "smile" | "flat" | "o" | "grin"; brow: number; tilt: number; look: number }>> = ({ R, L, ...o }) =>
  <Figure x={TX} face={1} {...LL} R={R ?? null} L={L ?? null} {...o} />;

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const rh: [number, number] = [ip(f, [0, 36, 50], [527, 527, 468]), ip(f, [0, 36, 50], [978, 978, 1125])];
  return (
    <View bg="kitchen-cold" keys={[[0, 540, 1010, 1.0], [111, 500, 1020, 1.12]]}>
      <Kitchen flow={f < 60} />
      <Tenant R={rh} mouth="flat" brow={f > 38 ? 1 : 0} look={f > 46 ? 0.6 : 0.8} />
      {f >= 52 ? <Cell x={470} y={1108} /> : null}
      <Bubble x={470} y={690} w={480} lines={["No hot water."]} at={58} s={54} />
    </View>
  );
};

const Step: React.FC = () => (
  <View bg="kitchen-cold" keys={[[111, 430, 1030, 1.4], [174, 480, 1030, 1.5]]}>
    <Kitchen flow={false} />
    <Tenant mouth="flat" brow={1} look={-0.6} tilt={-3} />
  </View>
);

const StreetShot: React.FC = () => (
  <View bg="none" keys={[[174, 540, 960, 1.0], [237, 520, 930, 1.14]]}><Street /></View>
);

const CabShot: React.FC<{ from: number; to: number; lines: string[] }> = ({ from, to, lines }) => (
  <View bg="none" keys={[[from, 600, 1020, 1.05], [to, 700, 1010, 1.2]]}><Cab bubble={lines} at={from + 12} /></View>
);

const BathShot: React.FC<{ from: number; to: number; hand?: boolean; bubble?: boolean }> = ({ from, to, hand, bubble }) => {
  const f = useCurrentFrame();
  const t = f - from;
  const under = hand || t < 30;
  const rh: [number, number] = under ? [660, 1030] : [ip(t, [30, 44], [660, 470]), ip(t, [30, 44], [1030, 1125])];
  return (
    <View bg="room" keys={[[from, 520, 1040, 1.1], [to, 560, 1040, 1.3]]}>
      <Bath steam />
      <Tenant R={rh} mouth="smile" look={0.8} />
      {!under ? <Cell x={470} y={1108} /> : null}
      {bubble ? <Bubble x={380} y={620} w={680} lines={["Bathroom tap's hot."]} at={from + 40} s={44} /> : null}
    </View>
  );
};

const KitchenShot: React.FC<{ from: number; to: number; shrug?: boolean; warm?: number }> = ({ from, to, shrug, warm }) => {
  const f = useCurrentFrame();
  const t = f - from;
  const sh = shrug && t > 40;
  const rh: [number, number] = sh ? [468, 1125] : [527, 980];
  return (
    <View bg="kitchen-cold" fade={warm} keys={[[from, 470, 1040, 1.2], [to, 500, 1030, 1.32]]}>
      <Kitchen flow warm={warm !== undefined && warm > 0.5} />
      <Tenant R={rh} mouth={sh ? "flat" : warm !== undefined ? "smile" : "flat"} brow={sh ? 0.5 : 0.8} tilt={sh ? 6 : 0} look={0.8} />
      {sh ? <Cell x={470} y={1108} /> : null}
    </View>
  );
};

const HallShot: React.FC = () => (
  <View bg="room" keys={[[1150, 540, 1000, 1.45], [1233, 540, 960, 1.0]]}>
    <g filter="url(#pencil)">
      <path d={rr(300, 520, 480, 880, 8)} fill="#e6dccb" stroke={INK} strokeWidth={9} />
      <path d={rr(350, 580, 160, 300, 6)} fill="none" stroke="#a89880" strokeWidth={6} /><path d={rr(570, 580, 160, 300, 6)} fill="none" stroke="#a89880" strokeWidth={6} />
      <path d={rr(350, 930, 160, 380, 6)} fill="none" stroke="#a89880" strokeWidth={6} /><path d={rr(570, 930, 160, 380, 6)} fill="none" stroke="#a89880" strokeWidth={6} />
      <circle cx={730} cy={980} r={26} fill="#d9ae4c" stroke={INK} strokeWidth={5} />
      <rect x={0} y={1360} width={1080} height={40} fill="#f4efe4" stroke={INK} strokeWidth={4} />
    </g>
  </View>
);

const Final: React.FC = () => (
  <View bg="kitchen-warm" keys={[[1786, 470, 1000, 1.12], [TOTAL, 520, 990, 1.3]]}>
    <Kitchen flow warm />
  </View>
);

const Fade: React.FC<{ from: number; len?: number; children: React.ReactNode }> = ({ from, len = 7, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: ip(f, [from, from + len], [0, 1], Easing.linear) }}>{children}</AbsoluteFill>;
};

export const BoxingDay: React.FC = () => {
  const f = useCurrentFrame();
  const shot = f < 111 ? <Hook /> : f < 174 ? <Step /> : f < 237 ? <StreetShot /> : f < 397 ? <Land /> : f < 455 ? <Land />
    : f < 600 ? <CabShot from={455} to={600} lines={["Sounds like your water heater.", "I'll bring a new one."]} />
    : f < 672 ? <CabShot from={600} to={672} lines={["Depends.", "I'll see when I'm there."]} />
    : f < 755 ? <Land />
    : f < 880 ? <BathShot from={755} to={880} bubble />
    : f < 935 ? <BathShot from={880} to={935} hand />
    : f < 1020 ? <KitchenShot from={935} to={1020} shrug />
    : f < 1085 ? <BathShot from={1020} to={1085} hand />
    : f < 1150 ? <KitchenShot from={1085} to={1150} />
    : f < 1233 ? <HallShot />
    : f < 1415 ? <Land />
    : f < 1500 ? <Land />
    : f < 1536 ? <KitchenShot from={1500} to={1536} warm={ip(f, [1506, 1530], [0, 1], Easing.linear)} />
    : f < 1626 ? <Land />
    : f < 1786 ? <Land />
    : <Final />;
  return (
    <AbsoluteFill style={{ background: "#2a1f2e" }}>
      {shot}
      {f >= 1415 && f < 1510 ? <Fade from={1415}><Backdrop src="art/boxingday/room.jpg" /><Sequence from={1415}><SitePhone src="site/boxingday/type.mp4" startFrom={18} zoom={1.5} focus={[0.5, 0.42]} zoomFrom={4} zoomTo={30} tilt={-6} y={240} /></Sequence></Fade> : null}
      {f >= 1536 && f < 1626 ? <Fade from={1536}><Backdrop src="art/boxingday/room.jpg" /><Sequence from={1536}><SitePhone src="site/boxingday/est.mp4" sample y={170} tilt={-6} /></Sequence></Fade> : null}
      <ProCaption text={'Tenant: "No hot water." It\'s *Boxing Day.*'} from={-14} to={111} size={80} />
      <ProCaption text="Family at five. *Everything's closed.*" from={111} to={237} />
      <ProCaption text="Whole unit, or one tap? *Who to call?*" from={237} to={397} />
      <ProCaption text={'Plumber: "Sounds like your *water heater.*"'} from={397} to={600} size={78} />
      <ProCaption text="No questions. *No price* till he's there." from={600} to={755} />
      <ProCaption text={'Tenant: "Bathroom tap\'s hot."'} from={755} to={880} />
      <ProCaption text="Bathroom hot. Kitchen cold. *Heater's fine.*" from={880} to={1020} size={80} />
      <ProCaption text="All hot taps cold? *Licensed pro only.*" from={1020} to={1233} />
      <ProCaption text="No thanks. Two more voicemails." from={1233} to={1385} />
      <ProCaption text="Describe it once. *Estimates come to you.*" from={1385} to={1524} size={82} />
      <ProCaption text="Tap job. *Price first.* You choose." from={1524} to={1636} />
      <ProCaption text="Check a second tap. No questions? *A guess.*" from={1636} to={1810} size={76} />
      <ProCard from={1796} question="Worst holiday breakdown you've had?" prompt="Tell us in the comments" />
      <ProProgress />

      {V.map((at, i) => <VoiceClip key={i} name="boxingday" n={i + 1} at={at} />)}
      <Sfx name="boxingday/room" at={0} volume={0.12} />
      <Sfx name="boxingday/water" at={2} volume={0.2} />
      <Sfx name="boxingday/msg" at={60} volume={0.4} />
      <Sfx name="boxingday/msg" at={246} volume={0.35} />
      <Sfx name="boxingday/thump" at={455} volume={0.5} />
      <Sfx name="boxingday/msg" at={795} volume={0.4} />
      <Sfx name="boxingday/water" at={936} volume={0.18} />
      <Sfx name="boxingday/scribble" at={1262} volume={0.35} />
      <Sfx name="boxingday/voicemail" at={1310} volume={0.35} />
      <Sfx name="boxingday/voicemail" at={1348} volume={0.35} />
      <Sfx name="boxingday/estimates" at={1540} volume={0.4} />
      <Sfx name="boxingday/scribble" at={1740} volume={0.35} />
      <Sfx name="boxingday/water" at={1800} volume={0.12} />
      <Sfx name="jingle/warm-woman" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
