// "That's not a side table." — entertainment, painted: storybook (warm coloured pencil).
// One Calgary front hallway, July sun to December snow. The two pictures come from tools/art/paint_sidetable.py;
// the box, the people and everything that lands on the box are drawn here and move over them.
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";

const art = (n: string) => staticFile(`art/sidetable/${n}.jpg`);
const HAND = "Comic Relief, Comic Sans MS, cursive";
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[], e = ease) => interpolate(f, a, b, { ...clamp, easing: e });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#5a3d2b";

// spoken clips (frames). Lengths from tools/tts.py: 160 44 126 109 129 137 122 87 159 117
const V = [8, 186, 250, 394, 522, 670, 826, 968, 1088, 1280];
const B = { hook: 0, rew: 180, jul: 244, lean: 390, aug: 518, oct: 666, dec: 822, hon: 964, rev: 1082, end: 1272, total: 1445 };
export const sideTableFrames = B.total;

const FLOOR_Y = 1420;              // where the box stands
const FEET = 1560;                 // where the people stand (a step nearer the camera)
const BOX_W = 380, BOX_H = 330;
const WIN = [720, 330, 1030, 760];

// ---------------------------------------------------------------- camera
type Key = [number, number, number, number];
const KEYS: Key[] = [
  [0, 600, 1150, 1.3], [100, 620, 1170, 1.42], [120, 660, 1230, 1.58], [165, 640, 1200, 1.55], [186, 600, 1150, 1.3], [236, 540, 990, 1.04],
  [252, 330, 1150, 1.25], [372, 640, 1150, 1.25], [392, 640, 1150, 1.3], [500, 660, 1120, 1.42], [518, 620, 1070, 1.45], [560, 600, 1060, 1.55], [665, 600, 1050, 1.62],
  [666, 450, 1210, 1.15], [720, 450, 1210, 1.15], [800, 560, 1120, 1.35], [822, 620, 1130, 1.3], [963, 620, 1130, 1.4],
  [964, 560, 1130, 1.32], [1080, 560, 1110, 1.16], [1100, 570, 1110, 1.16], [1140, 660, 1250, 1.68], [1185, 660, 1250, 1.72], [1228, 560, 1120, 1.2], [1445, 560, 1110, 1.18],
];
// the camera never shows past the painting's edges
const keep = (v: { x: number; y: number; s: number }) => {
  const hw = 540 / v.s, hh = 960 / v.s;
  return { s: v.s, x: Math.min(1080 - hw, Math.max(hw, v.x)), y: Math.min(1920 - hh, Math.max(hh, v.y)) };
};
const cam = (f: number) => keep(camRaw(f));
const camRaw = (f: number) => {
  if (f <= KEYS[0][0]) return { x: KEYS[0][1], y: KEYS[0][2], s: KEYS[0][3] };
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (f >= a[0] && f <= b[0]) { const e = ease((f - a[0]) / (b[0] - a[0])); return { x: a[1] + (b[1] - a[1]) * e, y: a[2] + (b[2] - a[2]) * e, s: a[3] + (b[3] - a[3]) * e }; }
  }
  const k = KEYS[KEYS.length - 1]; return { x: k[1], y: k[2], s: k[3] };
};

// ---------------------------------------------------------------- the box and where it is
const boxState = (f: number) => {
  // rewind: slides back to the doorway; July: dragged in from the door; then it leans against the wall for good
  let x = 600, rot = 2.5;
  if (f >= 206 && f < B.jul) { x = ip(f, [206, 238], [600, 235]); rot = ip(f, [206, 238], [2.5, -8]); }
  else if (f >= B.jul && f < B.lean) { x = ip(f, [262, 372], [235, 600], Easing.inOut(Easing.sin)); rot = -8 + Math.sin(f / 5) * 1.5 * (f > 262 && f < 372 ? 1 : 0); }
  if (f >= 372 && f < 420) rot = ip(f, [372, 396], [-8, 2.5], Easing.out(Easing.back(2)));
  return { x, rot, top: FLOOR_Y - BOX_H };
};

// cloth: 0 = folded away, 1 = on the box; slip and lift raise its right-hand corner
const clothState = (f: number) => {
  let on = 0, slip = 0, lift = 0, hold = 0;
  if (f < B.rew + 10) on = 1;
  else if (f < 212) on = ip(f, [190, 210], [1, 0]);
  if (f >= 850 && f < B.hon) on = ip(f, [886, 904], [0, 1], Easing.out(Easing.quad));
  if (f >= 850 && f < 904) hold = 1;
  if (f >= B.hon) on = 1;
  if (f < B.rew) slip = ip(f, [112, 126], [0, 1], Easing.out(Easing.back(1.6)));
  if (f >= B.rev) lift = ip(f, [1112, 1142], [0, 1]);
  return { on, slip, lift, hold };
};

// what sits on the box: [land frame, gone frame]
const ITEMS = { letters: 562, keys: 598, sunscreen: 632, mitt1: 730, mitt2: 738, toque: 766, scraper: 792 };
const PLANT = 928;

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
// hand position helper, same maths as the figure uses, so things held stay in the hand
const handAt = (x: number, side: number, T: P, crouch = 0): P => reach([x + side * 66, FEET - 528 + crouch * 105 + 14], T).h;

// ---------------------------------------------------------------- things
const Mug: React.FC<{ x: number; y: number; steam?: boolean }> = ({ x, y, steam = true }) => {
  const f = useCurrentFrame();
  return (
    <g>
      {steam ? [0, 1, 2].map((i) => {
        const t = ((f + i * 14) % 42) / 42;
        return <path key={i} d={`M${x - 14 + i * 14},${y - 52 - t * 70} q10,-14 0,-28 q-10,-14 0,-28`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.75 * Math.sin(t * Math.PI)} />;
      }) : null}
      <path d={`M${x + 26},${y - 40} q26,4 22,22 q-4,16 -24,12`} fill="none" stroke={INK} strokeWidth={9} />
      <path d={`M${x + 26},${y - 40} q26,4 22,22 q-4,16 -24,12`} fill="none" stroke="#f4efe6" strokeWidth={5} />
      <rect x={x - 30} y={y - 56} width={58} height={58} rx={10} fill="#f4efe6" stroke={INK} strokeWidth={4} />
      <rect x={x - 30} y={y - 44} width={58} height={12} fill="#2f7f86" opacity={0.8} />
    </g>
  );
};
const Plant: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * Math.PI * 2; return <ellipse key={"g" + i} cx={x + Math.cos(a) * 46} cy={y - 96 + Math.sin(a) * 28} rx={30} ry={13} transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * 46} ${y - 96 + Math.sin(a) * 28})`} fill="#4f8a4a" stroke={INK} strokeWidth={3} />; })}
    {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + 0.4; return <ellipse key={"r" + i} cx={x + Math.cos(a) * 34} cy={y - 108 + Math.sin(a) * 22} rx={30} ry={13} transform={`rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * 34} ${y - 108 + Math.sin(a) * 22})`} fill="#c8342e" stroke={INK} strokeWidth={3} />; })}
    <circle cx={x} cy={y - 108} r={9} fill="#f2c14e" stroke={INK} strokeWidth={3} />
    <path d={`M${x - 40},${y - 64} L${x + 40},${y - 64} L${x + 30},${y} L${x - 30},${y} Z`} fill="#c4623f" stroke={INK} strokeWidth={4} />
    <rect x={x - 46} y={y - 72} width={92} height={14} rx={4} fill="#d9774f" stroke={INK} strokeWidth={4} />
  </g>
);

const Drop: React.FC<{ at: number; children: React.ReactNode; hide?: boolean }> = ({ at, children, hide }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at - 8 || hide) return null;
  const fall = interpolate(f, [at - 8, at], [-260, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const sq = f >= at ? 1 - 0.18 * Math.sin(Math.min(1, (f - at) / 8) * Math.PI) * spring({ frame: f - at, fps, config: { damping: 8 } }) : 1;
  return <g transform={`translate(0 ${fall}) scale(1 ${sq})`}>{children}</g>;
};

// everything on the box, in the box's own coordinates (0,0 = bottom centre; top surface at y = -BOX_H - 12)
const BoxAndThings: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = boxState(f);
  const c = clothState(f);
  const T = -BOX_H - 12;
  const rewOut = (start: number) => (f >= B.rew && f < B.jul ? interpolate(f, [start, start + 10], [1, 0], clamp) : 1);
  const clutter = f >= ITEMS.letters - 10 && f < 904;
  const presentDec = f < B.rew + 20 || f >= PLANT;
  // cloth outline: top drape, then the hem from right to left
  const hemPts: P[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, xx = 212 - u * 424;
    const wave = Math.sin(u * 9 + f / 10) * (6 + 40 * (1 - c.on) * c.hold);
    const right = Math.max(0, Math.min(1, (xx + 100) / 150));
    const raise = c.slip * 95 * Math.pow(Math.max(0, (xx - 120) / 92), 1.5) + c.lift * 318 * Math.pow(right, 0.7);
    hemPts.push([xx + (c.lift * 30 * right), -22 + wave - raise]);
  }
  const clothD = `M-214,${T - 16} Q0,${T - 30} 214,${T - 16} L${hemPts[0][0]},${hemPts[0][1]} ` + hemPts.slice(1).map((p) => `L${p[0]},${p[1]}`).join(" ") + " Z";
  const clothY = -(1 - c.on) * 230;
  const clothSy = 0.55 + 0.45 * c.on;
  const showCloth = c.on > 0.01 || c.hold;
  return (
    <g transform={`translate(${b.x} ${FLOOR_Y}) rotate(${b.rot})`}>
      {/* cardboard */}
      <g filter="url(#pencil)">
        <ellipse cx={0} cy={2} rx={205} ry={14} fill="#00000030" />
        <path d={`M-190,${-BOX_H} L190,${-BOX_H} L172,${-BOX_H - 24} L-172,${-BOX_H - 24} Z`} fill="#dcb47c" stroke={INK} strokeWidth={5} />
        <rect x={-190} y={-BOX_H} width={380} height={BOX_H} fill="#c99d62" stroke={INK} strokeWidth={5} />
        <rect x={-190} y={-BOX_H} width={380} height={BOX_H} fill="url(#hatch)" />
        <rect x={-22} y={-BOX_H} width={44} height={90} fill="#e6c48f" stroke="#a77b45" strokeWidth={3} />
        {/* printed: a line drawing of a dresser, and two up arrows in the bottom right corner */}
        <g stroke="#3a2a20" strokeWidth={5} fill="none" opacity={0.85}>
          <rect x={30} y={-282} width={120} height={110} rx={4} />
          {[0, 1, 2].map((i) => <g key={i}><line x1={30} y1={-282 + 36 * (i + 1)} x2={150} y2={-282 + 36 * (i + 1)} /><line x1={80} y1={-264 + 36 * i} x2={100} y2={-264 + 36 * i} /></g>)}
          <line x1={40} y1={-172} x2={40} y2={-158} /><line x1={140} y1={-172} x2={140} y2={-158} />
          {[118, 152].map((ax) => <g key={ax}><line x1={ax} y1={-40} x2={ax} y2={-104} /><path d={`M${ax - 13},${-88} L${ax},${-106} L${ax + 13},${-88}`} /></g>)}
          <rect x={102} y={-118} width={66} height={92} />
        </g>
        <rect x={-160} y={-120} width={110} height={56} fill="#f0e6d2" stroke="#a77b45" strokeWidth={3} />
        {[0, 1, 2].map((i) => <line key={i} x1={-150} y1={-106 + i * 14} x2={-70 - i * 12} y2={-106 + i * 14} stroke="#8a7f6c" strokeWidth={4} />)}
      </g>

      {/* August and October: the pile */}
      {clutter ? (
        <g filter="url(#pencil)" opacity={rewOut(184)}>
          <Drop at={ITEMS.letters}>
            {[[-120, 0, -8, "#f6f1e4"], [-112, -10, 6, "#e8eef6"], [-128, -18, -3, "#f3e3c6"]].map(([x0, dy, r, col], i) => (
              <g key={i} transform={`rotate(${r} ${x0} ${T})`}><rect x={(x0 as number) - 58} y={T - 52 + (dy as number)} width={116} height={52} rx={3} fill={col as string} stroke={INK} strokeWidth={3} />
                <path d={`M${(x0 as number) - 58},${T - 52 + (dy as number)} L${x0},${T - 26 + (dy as number)} L${(x0 as number) + 58},${T - 52 + (dy as number)}`} fill="none" stroke={INK} strokeWidth={2.5} /></g>))}
          </Drop>
          <Drop at={ITEMS.keys}>
            <circle cx={-10} cy={T - 18} r={17} fill="none" stroke="#9aa3b5" strokeWidth={6} />
            <path d={`M2,${T - 12} l40,10 l0,-8 l8,0 l0,8 l6,0`} fill="none" stroke="#c9a227" strokeWidth={7} strokeLinecap="round" />
            <path d={`M-22,${T - 8} l-34,14`} stroke="#9aa3b5" strokeWidth={8} strokeLinecap="round" />
          </Drop>
          <Drop at={ITEMS.sunscreen}>
            <rect x={92} y={T - 112} width={44} height={110} rx={14} fill="#f0a12f" stroke={INK} strokeWidth={4} />
            <rect x={100} y={T - 130} width={28} height={22} rx={5} fill="#ffffff" stroke={INK} strokeWidth={4} />
            <circle cx={114} cy={T - 64} r={13} fill="#ffe08a" />
          </Drop>
          <Drop at={ITEMS.mitt1}>
            <path d={`M-140,${T - 30} q-6,-60 34,-62 q16,-30 34,-4 q8,30 -6,64 Z`} fill="#3f78c9" stroke={INK} strokeWidth={4} transform={`rotate(-14 -110 ${T - 40})`} />
          </Drop>
          <Drop at={ITEMS.mitt2}>
            <path d={`M-60,${T - 36} q-6,-60 34,-62 q16,-30 34,-4 q8,30 -6,64 Z`} fill="#356bb4" stroke={INK} strokeWidth={4} transform={`rotate(10 -30 ${T - 46})`} />
          </Drop>
          <Drop at={ITEMS.toque}>
            <path d={`M30,${T - 12} q2,-78 54,-80 q52,2 54,80 Z`} fill="#c8342e" stroke={INK} strokeWidth={4} />
            {[0, 1].map((i) => <path key={i} d={`M${34 + i * 6},${T - 34 - i * 24} q50,-${10 - i * 4} ${100 - i * 12},0`} fill="none" stroke="#f4efe6" strokeWidth={8} />)}
            <circle cx={84} cy={T - 96} r={18} fill="#f4efe6" stroke={INK} strokeWidth={4} />
          </Drop>
          <Drop at={ITEMS.scraper}>
            <g transform={`rotate(-12 -40 ${T - 40})`}>
              <rect x={-150} y={T - 54} width={150} height={26} rx={12} fill="#2f8fd1" stroke={INK} strokeWidth={4} />
              <path d={`M0,${T - 66} L44,${T - 74} L44,${T - 8} L0,${T - 16} Z`} fill="#cfe9f5" stroke={INK} strokeWidth={4} />
            </g>
          </Drop>
          {/* melt water off the mitts */}
          {f > 745 && f < 822 ? [0, 1].map((i) => { const t = ((f + i * 17) % 34) / 34; return <ellipse key={i} cx={-120 + i * 90} cy={T + 6 + t * 70} rx={5} ry={8} fill="#7ec1ea" opacity={1 - t} />; }) : null}
        </g>
      ) : null}

      {/* the cloth */}
      {showCloth ? (
        <g transform={`translate(0 ${clothY}) translate(0 ${T}) scale(1 ${clothSy}) translate(0 ${-T})`} opacity={c.hold ? 1 : Math.min(1, c.on * 3)} filter="url(#pencil)">
          <path d={clothD} fill="#b8322f" stroke={INK} strokeWidth={5} />
          <path d={clothD} fill="url(#hatchLight)" />
          {[-130, -30, 80].map((fx, i) => <path key={i} d={`M${fx},${T - 10} q${8 + i * 3},${(hemPts[0][1] - T) * 0.5} ${-4},${Math.min(hemPts[Math.round((212 - fx) / 424 * 12)][1], -40) - T}`} fill="none" stroke="#8e2422" strokeWidth={5} opacity={0.8} />)}
          <path d={`M-200,${T - 20} Q0,${T - 30} 200,${T - 20}`} fill="none" stroke="#e86a5e" strokeWidth={4} opacity={0.6} />
        </g>
      ) : null}

      {/* December: the plant on the cloth */}
      {presentDec ? <g filter="url(#pencil)" opacity={rewOut(180)} transform={f >= B.rew ? `translate(0 ${-interpolate(f, [180, 196], [0, 160], clamp)})` : undefined}><Plant x={-70} y={T - 10} /></g> : null}
      {/* the mug she set down (hook) */}
      {f >= 24 && f < B.rew + 16 ? <g filter="url(#pencil)" opacity={rewOut(182)} transform={f >= B.rew ? `translate(0 ${-interpolate(f, [180, 196], [0, 120], clamp)})` : undefined}><Mug x={120} y={T - 10} /></g> : null}
      {/* the cloth corner caught on the lift: a little "spring" bounce once it is up */}
      {f >= 1142 && f < 1160 ? <circle cx={208} cy={-322} r={4 * spring({ frame: f - 1142, fps })} fill="none" /> : null}
    </g>
  );
};

// ---------------------------------------------------------------- the room's moving parts
const Calendar: React.FC = () => {
  const f = useCurrentFrame();
  const months: [number, string][] = [[0, "DEC"], [200, "NOV"], [207, "OCT"], [214, "AUG"], [221, "JUL"], [524, "AUG"], [672, "OCT"], [828, "DEC"]];
  let cur = months[0];
  for (const m of months) if (f >= m[0]) cur = m;
  const flip = interpolate(f - cur[0], [0, 4, 8], [0, 1, 0], clamp);
  return (
    <g filter="url(#pencil)">
      <rect x={402} y={690} width={108} height={140} rx={4} fill="#fbf6ea" stroke={INK} strokeWidth={4} />
      <rect x={402} y={690} width={108} height={30} fill="#c8342e" stroke={INK} strokeWidth={4} />
      <circle cx={428} cy={690} r={6} fill="#555" /><circle cx={484} cy={690} r={6} fill="#555" />
      <g transform={`translate(456 724) scale(1 ${cur[0] === 0 ? 1 : 1 - flip}) translate(-456 -724)`}>
        <text x={456} y={760} textAnchor="middle" fontFamily={HAND} fontWeight={700} fontSize={34} fill="#3b3a44">{cur[1]}</text>
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={414 + (i % 4) * 22} y={772 + Math.floor(i / 4) * 16} width={14} height={9} fill="#cfc6b4" />)}
      </g>
    </g>
  );
};

const Door: React.FC = () => {
  const f = useCurrentFrame();
  const o = f >= B.rew && f < B.lean ? interpolate(f, [222, 240, 374, 392], [0, 1, 1, 0], { ...clamp, easing: ease }) : 0;
  const wreath = f < B.rew + 20 || f >= 830;
  const wo = f < B.rew + 20 ? interpolate(f, [B.rew, B.rew + 16], [1, 0], clamp) : interpolate(f, [830, 846], [0, 1], clamp);
  const sx = 1 - 0.82 * o;
  return (
    <g filter="url(#pencil)">
      <g transform={`translate(60 0) scale(${sx} 1) translate(-60 0)`}>
        <rect x={60} y={430} width={300} height={970} fill={o > 0.05 ? "#7a3324" : "#8c3b2a"} stroke={INK} strokeWidth={5} />
        <rect x={60} y={430} width={300} height={970} fill="url(#hatch)" />
        <rect x={100} y={480} width={220} height={380} rx={6} fill="none" stroke="#5e2a1d" strokeWidth={5} />
        <rect x={100} y={920} width={220} height={420} rx={6} fill="none" stroke="#5e2a1d" strokeWidth={5} />
        <circle cx={326} cy={900} r={14} fill="#d8b45a" stroke={INK} strokeWidth={4} />
        {wreath ? <g opacity={wo}>
          <circle cx={210} cy={640} r={74} fill="none" stroke="#3d7a45" strokeWidth={34} />
          {Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={210 + Math.cos(i * 0.63) * 74} cy={640 + Math.sin(i * 0.63) * 74} r={8} fill="#c8342e" />)}
          <path d="M190,560 l20,14 l20,-14 l-6,30 l-14,-8 l-14,8 Z" fill="#c8342e" stroke={INK} strokeWidth={3} />
        </g> : null}
      </g>
    </g>
  );
};

const Lights: React.FC<{ op: number }> = ({ op }) => {
  const f = useCurrentFrame();
  if (op <= 0) return null;
  const cols = ["#e8533f", "#f2c14e", "#4fa3d1", "#6fbf73"];
  const n = 15;
  const y = (x: number) => 86 + 70 * (1 - Math.pow((x - 540) / 540, 2));
  return (
    <g opacity={op}>
      <path d={Array.from({ length: 55 }).map((_, i) => `${i ? "L" : "M"}${i * 20},${y(i * 20)}`).join(" ")} fill="none" stroke="#3a3328" strokeWidth={4} />
      {Array.from({ length: n }).map((_, i) => {
        const x = 30 + i * 73, tw = 0.55 + 0.45 * Math.sin(f / 7 + i * 1.7);
        return <g key={i}><circle cx={x} cy={y(x) + 18} r={34} fill={cols[i % 4]} opacity={0.22 * tw} /><ellipse cx={x} cy={y(x) + 16} rx={9} ry={14} fill={cols[i % 4]} stroke={INK} strokeWidth={2} /></g>;
      })}
    </g>
  );
};

const Snow: React.FC<{ op: number }> = ({ op }) => {
  const f = useCurrentFrame();
  if (op <= 0) return null;
  const [x0, y0, x1, y1] = WIN;
  return (
    <g opacity={op} clipPath="url(#winClip)">
      {Array.from({ length: 46 }).map((_, i) => {
        const sp = 1.6 + rnd(i) * 1.8, h = y1 - y0;
        const yy = y0 + ((f * sp + rnd(i + 4) * h) % h);
        const xx = x0 + rnd(i + 9) * (x1 - x0) + Math.sin(f / 18 + i) * 10;
        return <circle key={i} cx={xx} cy={yy} r={3 + rnd(i + 2) * 4} fill="#fff" opacity={0.9} />;
      })}
    </g>
  );
};

const Boots: React.FC<{ op: number; drip: boolean }> = ({ op, drip }) => {
  const f = useCurrentFrame();
  if (op <= 0) return null;
  return (
    <g opacity={op} filter="url(#pencil)">
      {[120, 222].map((x, i) => <g key={i}>
        <path d={`M${x},${1400} L${x + 46},${1400} L${x + 50},${1478} L${x + 92},${1484} Q${x + 98},${1508} ${x + 84},${1512} L${x - 4},${1512} Z`} fill="#5b3f2e" stroke={INK} strokeWidth={4} />
        <path d={`M${x - 4},${1404} q25,-14 54,0`} fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" />
        <path d={`M${x + 52},${1486} q20,-8 38,2`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" />
      </g>)}
      {drip ? [0, 1, 2].map((i) => { const t = ((f + i * 11) % 30) / 30; return <ellipse key={i} cx={150 + i * 70} cy={1514 + t * 24} rx={4} ry={6} fill="#7ec1ea" opacity={1 - t} />; }) : null}
      {drip ? <ellipse cx={210} cy={1540} rx={interpolate(f, [690, 820], [30, 110], clamp)} ry={12} fill="#7ec1ea" opacity={0.45} /> : null}
    </g>
  );
};

const Puffs: React.FC<{ x: number }> = ({ x }) => {
  const f = useCurrentFrame();
  return <g>{[300, 334, 366].map((s) => { const t = (f - s) / 26; if (t < 0 || t > 1) return null; return <g key={s} opacity={1 - t}>
    <circle cx={x - 70 - t * 50} cy={FEET - 640 - t * 50} r={16 + t * 14} fill="#fff" stroke={INK} strokeWidth={2} />
    <circle cx={x - 96 - t * 60} cy={FEET - 660 - t * 46} r={11 + t * 9} fill="#fff" stroke={INK} strokeWidth={2} /></g>; })}
    {f > 282 && f < 380 ? <path d={`M${x + 52},${FEET - 650 + ((f - 282) % 30) * 1.4} q8,12 0,18 q-8,-6 0,-18`} fill="#8fd0f2" stroke={INK} strokeWidth={2} /> : null}
  </g>;
};

// ---------------------------------------------------------------- the people, frame by frame
const YOU = { shirt: "#2f7f86", pants: "#3f5f8a", hair: "#3c2a24" };
const FRIEND = { shirt: "#d9a441", pants: "#6a4a6e", hair: "#9a4a26", long: true };

const People: React.FC = () => {
  const f = useCurrentFrame();
  const b = boxState(f);
  const c = clothState(f);
  const top = b.top;
  const out: React.ReactNode[] = [];
  const held: React.ReactNode[] = [];

  // --- you
  if (f < B.rew + 16) {
    const op = interpolate(f, [B.rew, B.rew + 14], [1, 0], clamp);
    const scratch = ip(f, [128, 140, 166, 178], [0, 1, 1, 0]);
    const R: P | null = scratch > 0 ? [300 + 40 + (1 - scratch) * 30 + Math.sin(f / 2) * 6 * scratch, FEET - 668 + (1 - scratch) * 260] : null;
    out.push(<Figure key="you" x={300} face={1} {...YOU} R={R} look={f > 120 ? 0.6 : 0.8} mouth={f > 112 ? "grin" : "smile"} tilt={f > 120 ? -5 : 0} opacity={op} />);
  } else if (f >= B.jul && f < B.lean + 130) {
    let x: number, face: 1 | -1 = -1, walk: number | undefined, L: P | null = null, R: P | null = null, mouth: FigProps["mouth"] = "o";
    if (f < B.lean) {
      x = b.x + 250;
      walk = f > 262 && f < 372 ? f / 3.2 : undefined;
      L = [b.x + 186, top + 26]; R = [b.x + 176, top + 70];
    } else {
      x = ip(f, [B.lean, 420], [b.x + 250, 820]);
      mouth = "smile";
      const pat = f >= 432 && f < 470 ? Math.abs(Math.sin(((f - 432) / 19) * Math.PI)) : 0;
      L = f < 470 ? [b.x + 150, top - 4 - pat * 40] : null;
      if (f >= 470) { face = 1; walk = f / 3.2; x = ip(f, [470, 518], [820, 1300], Easing.in(Easing.quad)); }
    }
    out.push(<Figure key="you" x={x} face={face} {...YOU} walk={walk} L={L} R={R} mouth={mouth} look={face * 0.8} />);
    if (f < B.lean) held.push(<Puffs key="p" x={x} />);
  } else if (f >= B.dec && f < B.hon) {
    let x = ip(f, [B.dec + 2, 858], [1300, 880]);
    let walk: number | undefined = f < 858 ? f / 3.2 : undefined;
    let L: P | null = null, R: P | null = null, tilt = 0;
    if (f >= 850 && f < 904) {
      const ripple = Math.sin(f / 2.4) * 22 * (f < 886 ? 1 : 0);
      const lower = ip(f, [884, 900], [0, 1]);
      L = [b.x + 60, top - 150 + ripple + lower * 130]; R = [b.x + 190, top - 140 - ripple + lower * 130];
    }
    if (f >= 904 && f < 940) {
      L = [ip(f, [904, 926], [x - 120, b.x + 140]), ip(f, [904, 926], [top + 120, top - 30])];
      if (f < PLANT) held.push(<g key="pot" filter="url(#pencil)"><Plant x={handAt(x, -1, L)[0] - 10} y={handAt(x, -1, L)[1] + 30} /></g>);
    }
    if (f >= 936) { x = ip(f, [936, 952], [880, 930]); walk = f < 952 ? f / 3.2 : undefined; }
    if (f >= 950) tilt = Math.sin(((f - 950) / 12) * Math.PI) * 9;
    out.push(<Figure key="you" x={x} face={-1} {...YOU} walk={walk} L={L} R={R} tilt={tilt} mouth="smile" look={-0.8} />);
  } else if (f >= B.hon) {
    const lookFriend = f > 1186;
    const shrug = ip(f, [1200, 1214, 1240, 1254], [0, 1, 1, 0]);
    const L: P | null = shrug > 0 ? [300 - 130, FEET - 560 - shrug * 70] : null;
    const R: P | null = shrug > 0 ? [300 + 130, FEET - 560 - shrug * 70] : null;
    out.push(<Figure key="you" x={300} face={1} {...YOU} L={L} R={R} look={lookFriend ? 1 : 0.7} mouth={f > 1150 ? (lookFriend ? "grin" : "flat") : "smile"} tilt={lookFriend ? 6 : 0} />);
  }

  // --- the friend
  if (f < B.rew + 16) {
    const op = interpolate(f, [B.rew, B.rew + 14], [1, 0], clamp);
    const set = ip(f, [0, 22], [0.15, 1], Easing.out(Easing.quad));
    const back = ip(f, [30, 48], [0, 1]);
    const gest = ip(f, [64, 78, 100, 112], [0, 1, 1, 0]);
    const mugX = b.x + 120, mugY = top - 22;
    const L: P | null = back < 1 ? [mugX + 10 + (1 - set) * 40 + back * 120, mugY - 30 - (1 - set) * 22 + back * 200] : null;
    const R: P | null = gest > 0 ? [870 + 120, FEET - 520 - gest * 60] : null;
    if (f < 24) held.push(<g key="mug" filter="url(#pencil)"><Mug x={handAt(870, -1, L!)[0] - 4} y={handAt(870, -1, L!)[1] + 28} /></g>);
    out.push(<Figure key="fr" x={870} face={-1} {...FRIEND} L={L} R={R} mouth={f > 112 ? "o" : "grin"} look={-0.7} brow={f > 112 ? 1 : 0} opacity={op} />);
  } else if (f >= B.hon) {
    const sip = ip(f, [988, 1004, 1018, 1034], [0, 1, 1, 0]);
    const FX = 930;
    const Rt: P = [FX + 72 - sip * 60, FEET - 300 - sip * 330];
    const crouch = ip(f, [1092, 1112, 1140, 1160], [0, 1, 1, 0.2]);
    const grab = f >= 1090;
    const L: P | null = grab ? [b.x + 196 + c.lift * 30, FLOOR_Y - 26 - c.lift * 300] : null;
    const look = f > 1186 ? -1 : -0.6;
    const nod = f > 1036 && f < 1070 ? Math.sin(((f - 1036) / 17) * Math.PI) * 7 : 0;
    out.push(<Figure key="fr" x={FX} face={-1} {...FRIEND} L={L} R={Rt} crouch={crouch} mouth={f > 1150 ? "o" : "smile"} brow={f > 1150 ? 1 : 0} look={look} tilt={nod} />);
    const h = handAt(FX, 1, Rt, crouch);
    held.push(<g key="mug2" filter="url(#pencil)"><Mug x={h[0] + 6} y={h[1] + 30} steam={sip < 0.5} /></g>);
  }
  return <>{out}{held}</>;
};

// ---------------------------------------------------------------- the video
export const SideTable: React.FC = () => {
  const frame = useCurrentFrame();
  const c = cam(frame);
  const world = `translate(540px,960px) scale(${c.s}) translate(${-c.x}px,${-c.y}px)`;
  // winter (hook) -> summer (rewind .. August) -> winter (October on)
  const winter = frame < B.oct ? interpolate(frame, [196, 236], [1, 0], clamp) : interpolate(frame, [B.oct, 700], [0, 1], clamp);
  const lights = frame < B.oct ? interpolate(frame, [186, 206], [1, 0], clamp) : interpolate(frame, [832, 862], [0, 1], clamp);
  const snow = winter;
  const boots = frame < B.oct ? interpolate(frame, [184, 200], [1, 0], clamp) : interpolate(frame, [688, 700], [0, 1], clamp);
  const rewinding = frame >= B.rew + 4 && frame < B.jul;
  return (
    <AbsoluteFill style={{ background: "#2a2622" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: world }}>
          <Img src={art("hall_summer")} style={{ position: "absolute", width: 1080, height: 1920 }} />
          <Img src={art("hall_winter")} style={{ position: "absolute", width: 1080, height: 1920, opacity: winter }} />
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <defs>
              <filter id="pencil" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={4} result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale={4} xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <pattern id="hatch" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <line x1={0} y1={0} x2={0} y2={10} stroke="#3a2a20" strokeWidth={2} opacity={0.13} />
              </pattern>
              <pattern id="hatchLight" width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
                <line x1={0} y1={0} x2={0} y2={12} stroke="#ffffff" strokeWidth={2} opacity={0.14} />
              </pattern>
              <clipPath id="winClip"><rect x={WIN[0]} y={WIN[1]} width={WIN[2] - WIN[0]} height={WIN[3] - WIN[1]} /></clipPath>
            </defs>
            <Snow op={snow} />
            <Lights op={lights} />
            <Calendar />
            <Door />
            {/* hallway runner, so the floor in front of the box is furnished */}
            <g filter="url(#pencil)">
              <path d="M420,1470 L1080,1470 L1080,1640 L360,1640 Z" fill="#5f7fa6" stroke={INK} strokeWidth={4} />
              <path d="M408,1492 L1080,1492 M372,1618 L1080,1618" stroke="#efe3c8" strokeWidth={8} fill="none" />
              <path d="M420,1470 L1080,1470 L1080,1640 L360,1640 Z" fill="url(#hatch)" />
            </g>
            <Boots op={boots} drip={frame >= 690 && frame < B.dec} />
            <BoxAndThings />
            <People />
          </svg>
        </div>
      </AbsoluteFill>
      {/* rewind: streaks across the frame while the months run backwards */}
      {rewinding ? (
        <AbsoluteFill style={{ opacity: interpolate(frame, [B.rew + 4, B.rew + 14, 226, B.jul], [0, 0.5, 0.5, 0], clamp) }}>
          {Array.from({ length: 14 }).map((_, i) => <div key={i} style={{ position: "absolute", top: 500 + rnd(i) * 1300, left: ((-frame * 90 + rnd(i + 3) * 2000) % 1600) + 1080 - 1600 + 520, width: 260 + rnd(i + 7) * 300, height: 6, borderRadius: 3, background: "#fffaf0" }} />)}
        </AbsoluteFill>
      ) : null}
      {/* a warm wash once the lights are up */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,190,110,0.12), rgba(40,20,10,0.18))", opacity: Math.max(lights, 0.4), pointerEvents: "none" }} />

      {/* captions: the kit as drawn, top third, nine words at most */}
      <Caption text={"That's not a side table."} from={0} to={B.rew - 2} size={112} />
      <Caption text="Back to July" from={B.rew + 4} to={B.jul - 2} size={120} />
      <Caption text="July: one dresser, flat-packed" from={B.jul + 4} to={B.lean - 4} size={96} />
      <Caption text="Just for tonight." from={B.lean + 4} to={B.aug - 4} size={116} />
      <Caption text="August: the mail shelf" from={B.aug + 4} to={B.oct - 4} size={104} />
      <Caption text="October: the mitt shelf" from={B.oct + 4} to={B.dec - 4} size={104} />
      <Caption text="December: it got a tablecloth" from={B.dec + 4} to={B.hon - 4} size={96} />
      <Caption text="Honestly? It works." from={B.hon + 4} to={B.rev - 4} size={112} />
      <Caption text="Still a dresser. Still in the box." from={B.rev + 4} to={B.end - 2} size={96} />
      <CommentCard from={B.end} question="Still in a box at mine: ___" prompt="Finish the sentence" />

      {/* voice */}
      {V.map((v, i) => <VoiceClip key={i} name="sidetable" n={i + 1} at={v} />)}

      {/* sound (tools/sfx/sidetable.py): a quiet room tone under everything, then six moments */}
      {[0, 300, 600, 900, 1200].map((s) => <Sequence key={"r" + s} from={s} layout="none"><Audio src={staticFile("sfx/sidetable/room.wav")} volume={0.16} /></Sequence>)}
      <Sfx name="sidetable/mug" at={22} volume={0.45} />
      <Sfx name="sidetable/rewind" at={B.rew + 6} volume={0.35} />
      <Sfx name="sidetable/drag" at={266} volume={0.32} />
      <Sfx name="sidetable/keys" at={ITEMS.keys} volume={0.4} />
      <Sfx name="sidetable/cloth" at={868} volume={0.4} />
      <Sfx name="sidetable/lift" at={1110} volume={0.45} />
      <Progress />
    </AbsoluteFill>
  );
};
