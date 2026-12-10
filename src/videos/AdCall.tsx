// "Quick. Sound busy." — trade-life, toon-3d. A handyman in a parked work van on a chinook afternoon; the
// ad finally rings. One place: the cab (with the hardware store lot through the window), plus the same
// van seen from the lot for the reveal. Everything is built in code.
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

// voice clip lengths (frames): 76 119 103 102 90 102 76 93 103 116 84 110 93 67 108
const V = [4, 94, 227, 344, 462, 567, 684, 775, 884, 1002, 1150, 1254, 1380, 1490, 1590];
const CARD = 1664;
const JINGLE = 1708;
const TOTAL = 1826;
export const adCallFrames = TOTAL;

type P3 = [number, number, number];
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const sp = (f: number, at: number, d = 11) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const lerp3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** piecewise path through [frame, point] keys */
const path = (f: number, keys: [number, P3][]): P3 => {
  const fr = keys.map((k) => k[0]);
  return [0, 1, 2].map((i) => ip(f, fr, keys.map((k) => k[1][i]))) as P3;
};

// ------------------------------------------------------------------ basic shapes
const Mat: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number; o?: number }> = ({ c, r = 0.65, m = 0, e, ei = 1, o }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000000"} emissiveIntensity={e ? ei : 0}
    transparent={o !== undefined} opacity={o ?? 1} />
);
const Box: React.FC<{ p?: P3; s: P3; c: string; rad?: number; rot?: P3; r?: number; m?: number; e?: string; ei?: number }> =
  ({ p = [0, 0, 0], s, c, rad = 0.05, rot, ...m }) => (
    <RoundedBox args={s} radius={Math.min(rad, Math.min(...s) / 2.1)} smoothness={3} position={p} rotation={rot}><Mat c={c} {...m} /></RoundedBox>
  );
const Ball: React.FC<{ p?: P3; r: number; c: string; s?: P3; rough?: number; e?: string; o?: number }> = ({ p = [0, 0, 0], r, c, s, rough = 0.6, e, o }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 28, 22]} /><Mat c={c} r={rough} e={e} o={o} /></mesh>
);
const Cyl: React.FC<{ p?: P3; r: number; r2?: number; h: number; c: string; rot?: P3; m?: number; rough?: number }> = ({ p = [0, 0, 0], r, r2, h, c, rot, m = 0, rough = 0.55 }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r, r2 ?? r, h, 24]} /><Mat c={c} m={m} r={rough} /></mesh>
);
const Torus: React.FC<{ p?: P3; r: number; t: number; c: string; rot?: P3; arc?: number; s?: P3; o?: number; e?: string }> = ({ p = [0, 0, 0], r, t, c, rot, arc, s, o, e }) => (
  <mesh position={p} rotation={rot} scale={s}><torusGeometry args={[r, t, 14, 48, arc ?? Math.PI * 2]} /><Mat c={c} o={o} e={e} /></mesh>
);
/** a capsule from a to b */
const Limb: React.FC<{ a: P3; b: P3; r: number; c: string }> = ({ a, b, r, c }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return <mesh position={mid} quaternion={q}><capsuleGeometry args={[r, Math.max(0.01, d.length()), 8, 18]} /><Mat c={c} r={0.8} /></mesh>;
};

// ------------------------------------------------------------------ canvas textures (signs, screens, paper)
const useTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) =>
  useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [key]);
const Pic: React.FC<{ tex: THREE.Texture; w: number; h: number; p?: P3; rot?: P3; o?: number; fog?: boolean; dim?: string }> =
  ({ tex, w, h, p = [0, 0, 0], rot, o, fog = true, dim = "#ffffff" }) => (
    <mesh position={p} rotation={rot}><planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} color={dim} toneMapped={false} transparent={o !== undefined} opacity={o ?? 1} fog={fog} depthWrite={o === undefined} />
    </mesh>
  );
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, c: string) => {
  g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
};
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, c: string, font = "Arial Black, Arial") => {
  g.fillStyle = c; g.font = `900 ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y);
};

// ------------------------------------------------------------------ props
const PhoneScreen: React.FC<{ lit: boolean }> = ({ lit }) => {
  const tex = useTex(340, 660, (g) => {
    g.fillStyle = lit ? "#17305c" : "#0b0f1a"; g.fillRect(0, 0, 340, 660);
    if (!lit) return;
    g.fillStyle = "#cfd9f2"; g.beginPath(); g.arc(170, 150, 74, 0, 7); g.fill();
    txt(g, "?", 170, 156, 100, "#17305c");
    txt(g, "UNKNOWN", 170, 285, 50, "#ffffff"); txt(g, "NUMBER", 170, 345, 50, "#ffffff");
    g.fillStyle = "#e5484d"; g.beginPath(); g.arc(88, 540, 58, 0, 7); g.fill();
    g.fillStyle = "#2fc45a"; g.beginPath(); g.arc(252, 540, 58, 0, 7); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 18; g.lineCap = "round";
    for (const [x, a] of [[88, 2.35], [252, 0.8]]) { g.beginPath(); g.arc(x, 540, 28, a, a + 1.7); g.stroke(); }
  }, "phone" + lit);
  return <Pic tex={tex} w={0.32} h={0.62} p={[0, 0, 0.032]} />;
};
const Phone: React.FC<{ p: P3; rot?: P3; lit?: boolean; screen?: boolean; s?: number }> = ({ p, rot, lit = true, screen = true, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box s={[0.36, 0.68, 0.06]} c="#141821" rad={0.03} r={0.35} />
    {screen ? <PhoneScreen lit={lit} /> : <><Box p={[-0.08, 0.22, 0.04]} s={[0.12, 0.14, 0.03]} c="#2b3142" /><Ball p={[-0.08, 0.25, 0.06]} r={0.028} c="#5b6a8c" /></>}
  </group>
);

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
/** next week's calendar. `n` = how many letters of the Monday booking are written */
const Calendar: React.FC<{ p: P3; rot?: P3; s?: number; n?: number }> = ({ p, rot, s = 1, n = 0 }) => {
  const tex = useTex(900, 640, (g) => {
    rrect(g, 0, 0, 900, 640, 30, "#fbf5e6");
    g.fillStyle = "#c8491f"; g.fillRect(0, 0, 900, 120); txt(g, "NEXT WEEK", 450, 64, 66, "#fff");
    const box = (i: number, x: number, y: number) => {
      g.strokeStyle = "#39415a"; g.lineWidth = i === 0 ? 10 : 5; g.strokeRect(x, y, 205, 230);
      txt(g, DAYS[i], x + 102, y + 34, 40, i === 0 ? "#c8491f" : "#39415a");
    };
    for (let i = 0; i < 4; i++) box(i, 18 + i * 217, 140);
    for (let i = 4; i < 7; i++) box(i, 126 + (i - 4) * 217, 390);
    const w = "AD GUY, 9 AM".slice(0, n);
    const hand = "Comic Relief, Comic Sans MS, cursive";
    txt(g, w.slice(0, 7), 120, 255, 46, "#2c3550", hand);
    txt(g, w.slice(8), 120, 320, 52, "#2c3550", hand);
  }, "cal" + n);
  return (
    <group position={p} rotation={rot} scale={s}>
      <Box p={[0, 0, -0.04]} s={[1.62, 1.18, 0.05]} c="#8a5a32" rad={0.02} />
      <Pic tex={tex} w={1.5} h={1.067} />
      <Cyl p={[0, 0.6, 0]} r={0.05} h={0.34} c="#b8c0d2" rot={[0, 0, Math.PI / 2]} m={0.6} />
    </group>
  );
};
const Bill: React.FC<{ p: P3; buzz?: number; s?: number }> = ({ p, buzz = 0, s = 1 }) => {
  const tex = useTex(560, 400, (g) => {
    rrect(g, 0, 0, 560, 400, 34, "#fff7e8"); g.fillStyle = "#d63a2f"; g.fillRect(0, 0, 560, 104);
    txt(g, "AD BILL", 280, 56, 66, "#fff"); txt(g, "DUE", 280, 172, 62, "#39415a"); txt(g, "MIDNIGHT", 280, 288, 88, "#d63a2f");
  }, "bill");
  return (
    <group position={[p[0] + Math.sin(buzz * 3.1) * 0.025 * Math.min(1, buzz), p[1], p[2]]} rotation={[-0.2, 0, Math.sin(buzz * 2.3) * 0.07 * Math.min(1, buzz)]} scale={s}>
      <Box p={[0, 0, -0.025]} s={[0.6, 0.44, 0.04]} c="#c9bfa8" rad={0.015} />
      <Pic tex={tex} w={0.56} h={0.4} />
    </group>
  );
};
const Clock: React.FC<{ p: P3; time: string }> = ({ p, time }) => {
  const tex = useTex(300, 120, (g) => { rrect(g, 0, 0, 300, 120, 20, "#07101c"); txt(g, time, 150, 64, 84, "#5ff0d0", "Arial"); }, "clk" + time);
  return <group position={p} rotation={[-0.2, 0, 0]}><Box p={[0, 0, -0.03]} s={[0.5, 0.23, 0.05]} c="#1a1f2c" /><Pic tex={tex} w={0.44} h={0.176} /></group>;
};
const Drill: React.FC<{ p: P3; rot?: P3; spin?: number }> = ({ p, rot, spin = 0 }) => (
  <group position={p} rotation={rot}>
    <Box s={[0.5, 0.24, 0.24]} c="#f2a516" rad={0.1} r={0.45} />
    <Box p={[0.12, -0.23, 0]} s={[0.15, 0.34, 0.15]} c="#232733" rot={[0, 0, 0.18]} rad={0.06} />
    <Box p={[0.16, -0.43, 0]} s={[0.26, 0.14, 0.2]} c="#232733" />
    {/* empty chuck: no bit */}
    <group position={[-0.33, 0, 0]} rotation={[spin, 0, 0]}>
      <Cyl r={0.075} r2={0.1} h={0.18} c="#aab2c2" rot={[0, 0, -Math.PI / 2]} m={0.8} rough={0.3} />
      {[0, 1, 2].map((i) => <Box key={i} p={[0, Math.cos(i * 2.1) * 0.09, Math.sin(i * 2.1) * 0.09]} s={[0.16, 0.03, 0.03]} c="#3b4254" />)}
    </group>
  </group>
);
const Coffee: React.FC<{ p: P3 }> = ({ p }) => (
  <group position={p}>
    <Cyl r={0.14} r2={0.11} h={0.36} c="#f3ead9" />
    <Cyl p={[0, -0.01, 0]} r={0.134} r2={0.124} h={0.15} c="#a5703f" />
    <Cyl p={[0, 0.2, 0]} r={0.15} h={0.05} c="#2c3040" />
  </group>
);
const Pencil: React.FC<{ p: P3; rot?: P3; broken?: boolean }> = ({ p, rot, broken }) => (
  <group position={p} rotation={rot}>
    <Cyl r={0.032} h={0.56} c="#f6c21c" />
    <Cyl p={[0, 0.3, 0]} r={0.034} h={0.05} c="#b9c0cc" m={0.7} />
    <Cyl p={[0, 0.35, 0]} r={0.033} h={0.06} c="#e8758a" />
    <Cyl p={[0, -0.32, 0]} r={0.032} r2={0.012} h={0.09} c="#dcb083" />
    {broken ? null : <Cyl p={[0, -0.38, 0]} r={0.012} r2={0.002} h={0.04} c="#333844" />}
  </group>
);
const Sandwich: React.FC<{ p: P3; fold: number }> = ({ p, fold }) => (
  <group position={p} rotation={[0.2, 0.3, 0]}>
    <Box p={[0, -0.11, 0]} s={[0.55, 0.03, 0.4]} c="#cfd6e2" r={0.25} m={0.85} />
    {[["#e3b36d", -0.05], ["#6cab45", 0.01], ["#d8533f", 0.05], ["#e3b36d", 0.11]].map(([c, y], i) => (
      <mesh key={i} position={[0, y as number, 0]} rotation={[0, 0.5, 0]}><cylinderGeometry args={[0.24, 0.24, 0.06, 3]} /><Mat c={c as string} /></mesh>
    ))}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.27, -0.1, 0]} rotation={[0, 0, s * (0.15 + (1 - fold) * 0.1 + fold * 2.4)]}>
        <Box p={[s * 0.1, 0, 0]} s={[0.22, 0.025, 0.38]} c="#dde3ec" r={0.25} m={0.85} />
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ the handyman
type Face = { eyes?: number; mouth?: "grin" | "flat" | "o" | "talk" | "frown"; brow?: number; look?: number; lids?: number };
const SKIN = "#e9ad84";
const SHIRT = "#b8452f";
const Head: React.FC<Face & { t: number }> = ({ eyes = 1, mouth = "grin", brow = 0, look = 0, lids = 0, t }) => {
  const blink = t % 97 < 4 && eyes < 1.2 ? 0.15 : 1;
  return (
    <group>
      <Ball r={0.45} c={SKIN} s={[1, 1.06, 0.95]} />
      {/* ears, hair, cap */}
      {[-1, 1].map((s) => <Ball key={s} p={[s * 0.45, -0.02, 0]} r={0.1} c={SKIN} s={[0.6, 1, 0.8]} />)}
      <Ball p={[0, 0.08, -0.08]} r={0.45} c="#5a3a26" s={[1.04, 1, 0.95]} />
      <mesh position={[0, 0.2, 0.01]}><sphereGeometry args={[0.47, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c="#26406b" r={0.85} /></mesh>
      <Box p={[0, 0.23, 0.41]} s={[0.55, 0.07, 0.32]} c="#ea6b14" rot={[0.12, 0, 0]} rad={0.03} />
      <Ball p={[0, 0.66, 0]} r={0.055} c="#ea6b14" />
      {/* stubble jaw */}
      <Ball p={[0, -0.2, 0.1]} r={0.36} c="#b98a6e" s={[1.02, 0.8, 0.93]} />
      {/* eyes */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.16, 0.05, 0.4]}>
          <Ball r={0.093 * eyes} c="#ffffff" s={[1, blink, 0.6]} rough={0.3} />
          <Ball p={[look * 0.035, 0, 0.056 * eyes]} r={eyes > 1.25 ? 0.036 : 0.045} c="#1c1a24" s={[1, blink, 0.6]} />
          {lids > 0 ? <Box p={[0, 0.095 - lids * 0.075, 0.07]} s={[0.22, 0.09, 0.07]} c={SKIN} rad={0.035} /> : null}
          <Box p={[0, 0.14 * Math.max(1, eyes * 0.95) + brow * 0.06, 0.04]} s={[0.17, 0.04, 0.05]} c="#4a2e1d" rot={[0, 0, -s * brow * 0.28]} rad={0.018} />
        </group>
      ))}
      <Ball p={[0, -0.08, 0.45]} r={0.085} c="#e19a74" s={[1, 0.9, 1]} />
      {/* mouth */}
      <group position={[0, -0.23, 0.452]}>
        {mouth === "grin" ? <Torus r={0.11} t={0.025} c="#6d2f28" arc={Math.PI} rot={[0.2, 0, Math.PI]} p={[0, 0.04, 0]} /> : null}
        {mouth === "frown" ? <Torus r={0.1} t={0.025} c="#6d2f28" arc={Math.PI} p={[0, -0.07, 0]} /> : null}
        {mouth === "flat" ? <Box p={[0, -0.01, 0.01]} s={[0.2, 0.035, 0.04]} c="#6d2f28" rad={0.015} /> : null}
        {mouth === "o" ? <Ball r={0.075} c="#4c1d1a" s={[0.9, 1.15, 0.4]} p={[0, -0.01, 0.01]} /> : null}
        {mouth === "talk" ? <Ball r={0.09} c="#4c1d1a" s={[1.15, 0.25 + Math.abs(Math.sin(t * 0.55) * Math.sin(t * 0.21)) * 0.75, 0.4]} p={[0, -0.01, 0.01]} /> : null}
      </group>
    </group>
  );
};

const Arm: React.FC<{ side: 1 | -1; hand: P3 }> = ({ side, hand }) => {
  const S: P3 = [side * 0.5, -0.2, -0.02];
  const mid = lerp3(S, hand, 0.5);
  const dist = new THREE.Vector3(...hand).distanceTo(new THREE.Vector3(...S));
  const bend = Math.max(0.08, (1.5 - dist) * 0.5);
  const E: P3 = [mid[0] + side * bend * 0.7, mid[1] - bend, mid[2] - 0.05];
  return (
    <>
      <Ball p={S} r={0.2} c={SHIRT} rough={0.85} />
      <Limb a={S} b={E} r={0.16} c={SHIRT} />
      <Limb a={E} b={lerp3(E, hand, 0.86)} r={0.125} c={SHIRT} />
      <Ball p={hand} r={0.13} c={SKIN} s={[1, 0.92, 0.85]} />
      <Limb a={[hand[0] - side * 0.05, hand[1] + 0.05, hand[2] + 0.07]} b={[hand[0] - side * 0.09, hand[1] + 0.14, hand[2] + 0.07]} r={0.042} c={SKIN} />
    </>
  );
};
const Body: React.FC<{ head: P3; tilt?: P3; face: Face; L: P3; R: P3; t: number; lean?: number }> = ({ head, tilt = [0, 0, 0], face, L, R, t, lean = 0 }) => (
  <group>
    <group position={[0, -0.72 - lean * 0.25, -0.12 + lean * 0.25]} rotation={[lean * 0.6, 0, 0]}>
      <mesh scale={[1.18, 1, 0.78]}><capsuleGeometry args={[0.44, 0.5, 10, 24]} /><Mat c={SHIRT} r={0.9} /></mesh>
      {/* work vest and collar */}
      {[-1, 1].map((s) => <Box key={s} p={[s * 0.27, 0.02, 0.3]} s={[0.24, 0.9, 0.16]} c="#4a5368" rad={0.08} />)}
      {[-1, 1].map((s) => <Box key={s} p={[s * 0.12, 0.55, 0.25]} s={[0.24, 0.1, 0.16]} c="#8f3122" rot={[0, 0, s * 0.55]} rad={0.04} />)}
      <Box p={[0.28, 0.15, 0.4]} s={[0.16, 0.17, 0.05]} c="#3a4254" />
    </group>
    <Cyl p={[0, 0.02 - lean * 0.45, head[2] * 0.5]} r={0.16} h={0.3} c={SKIN} />
    <group position={head} rotation={tilt}><Head {...face} t={t} /></group>
    <Arm side={-1} hand={L} />
    <Arm side={1} hand={R} />
  </group>
);

// ------------------------------------------------------------------ the world outside
const Sky: React.FC<{ dusk: number; p: P3; w: number; h: number }> = ({ dusk, p, w, h }) => {
  const paint = (top: string, mid: string, low: string, cloud: string) => (g: CanvasRenderingContext2D) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(0.68, low); gr.addColorStop(1, low);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
    // chinook arch: a long flat band of cloud bowed over the horizon
    g.filter = "blur(7px)";
    for (let i = 0; i < 150; i++) {
      const x = rnd(i) * 1124 - 50, arch = 330 + Math.pow((x - 512) / 512, 2) * 150;
      g.fillStyle = cloud; g.beginPath();
      g.ellipse(x, arch + (rnd(i + 7) - 0.5) * 60, 50 + rnd(i + 3) * 90, 12 + rnd(i + 5) * 22, 0, 0, 7); g.fill();
    }
  };
  const warm = useTex(1024, 1024, paint("#4b86c9", "#8fb8d8", "#ffc57a", "rgba(70,86,128,.55)"), "skyW");
  const cold = useTex(1024, 1024, paint("#121c44", "#2c4580", "#6f7fb8", "rgba(14,20,48,.6)"), "skyC");
  return (
    <group position={p}>
      <Pic tex={warm} w={w} h={h} fog={false} />
      <Pic tex={cold} w={w} h={h} p={[0, 0, 0.01]} o={dusk} fog={false} />
    </group>
  );
};
const Store: React.FC<{ p: P3; dusk: number; s?: number }> = ({ p, dusk, s = 1 }) => {
  const sign = useTex(1000, 200, (g) => { rrect(g, 0, 0, 1000, 200, 24, "#2f6b4f"); txt(g, "HARDWARE", 500, 108, 130, "#fff4dc"); }, "sign");
  const wall = mixC("#c98f62", "#4a4668", dusk);
  return (
    <group position={p} scale={s}>
      <Box s={[7, 1.9, 0.6]} c={wall} rad={0.03} />
      <Box p={[0, 1.04, 0.05]} s={[7.2, 0.2, 0.7]} c={mixC("#7c4a38", "#2a2844", dusk)} />
      <Pic tex={sign} w={2.6} h={0.52} p={[0, 0.55, 0.32]} dim={mixC("#ffffff", "#d8d8ee", dusk)} />
      {[-2.5, -1.45, 1.45, 2.5].map((x) => (
        <Box key={x} p={[x, -0.3, 0.3]} s={[0.8, 0.9, 0.05]} c="#26334f" e="#ffd27a" ei={dusk * 1.1} />
      ))}
      <Box p={[0, -0.4, 0.31]} s={[1.0, 1.1, 0.05]} c="#1d2a44" e="#ffdf9a" ei={0.15 + dusk * 0.8} />
      <Box p={[0, 0.17, 0.5]} s={[1.5, 0.12, 0.5]} c="#2f6b4f" />
    </group>
  );
};
const Lamp: React.FC<{ p: P3; dusk: number }> = ({ p, dusk }) => (
  <group position={p}>
    <Cyl p={[0, 1.1, 0]} r={0.05} h={2.6} c="#2e3448" />
    <Box p={[0.12, 2.42, 0]} s={[0.4, 0.14, 0.24]} c="#2e3448" />
    <Ball p={[0.18, 2.33, 0]} r={0.09} c="#fff0c0" e="#ffd980" />
    <mesh position={[0.18, 2.33, 0]}><sphereGeometry args={[0.35, 20, 16]} /><meshBasicMaterial color="#ffd980" transparent opacity={0.22 * dusk} depthWrite={false} /></mesh>
  </group>
);
const ParkedCar: React.FC<{ p: P3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <Box s={[1.4, 0.4, 0.6]} c={c} rad={0.16} />
    <Box p={[-0.05, 0.34, 0]} s={[0.8, 0.36, 0.56]} c={c} rad={0.16} />
    <Box p={[-0.05, 0.36, 0.27]} s={[0.66, 0.23, 0.06]} c="#26334f" />
    {[-0.45, 0.45].map((x) => <Cyl key={x} p={[x, -0.2, 0.26]} r={0.18} h={0.14} c="#171a24" rot={[Math.PI / 2, 0, 0]} />)}
  </group>
);

// ------------------------------------------------------------------ the cab
const Cab: React.FC<{ dusk: number; fogged: number }> = ({ dusk, fogged }) => {
  const trim = mixC("#59606f", "#343c58", dusk);
  const dash = mixC("#4a4f5e", "#2b3148", dusk);
  return (
    <group>
      {/* outside */}
      <Sky dusk={dusk} p={[-1.2, 1.2, -10]} w={17} h={13} />
      <mesh position={[1.0, 2.1 - ip(dusk, [0, 0.35, 0.8], [0, 0.4, 2.6]), -8]}><circleGeometry args={[0.45, 40]} /><meshBasicMaterial color="#ffe6a0" fog={false} /></mesh>
      <Store p={[0.2, -0.05, -6]} dusk={dusk} />
      <Box p={[0, -1.5, -4]} s={[16, 0.1, 5]} c={mixC("#8d8890", "#3a3d5c", dusk)} />
      <ParkedCar p={[-2.2, -0.55, -4.5]} c="#4f7fa8" />
      <ParkedCar p={[2.5, -0.55, -4.2]} c="#a8505a" />
      <Lamp p={[-1.25, -1.2, -4.2]} dusk={dusk} />
      {/* rear wall of the cab with the big window */}
      <Box p={[0, 2.55, -1.25]} s={[12, 1.7, 0.2]} c={trim} />
      <Box p={[0, 1.68, -1.14]} s={[12, 0.1, 0.1]} c="#222737" />
      <Box p={[0, -1.35, -1.25]} s={[12, 2.0, 0.2]} c={trim} />
      <Box p={[0, -0.34, -1.12]} s={[12, 0.1, 0.12]} c="#222737" />
      <Box p={[-1.6, 0.68, -1.25]} s={[0.42, 2.2, 0.2]} c={trim} rad={0.08} />
      <Box p={[1.6, 0.68, -1.25]} s={[0.42, 2.2, 0.2]} c={trim} rad={0.08} />
      <Box p={[-4.2, 0.68, -1.25]} s={[3.2, 2.2, 0.2]} c={trim} />
      <Box p={[4.2, 0.68, -1.25]} s={[3.2, 2.2, 0.2]} c={trim} />
      {fogged > 0 ? <mesh position={[0, 0.66, -1.17]}><planeGeometry args={[2.8, 2.0]} /><meshBasicMaterial color="#dfe6f5" transparent opacity={fogged * 0.55} depthWrite={false} /></mesh> : null}
      {/* shelves of clutter, both sides */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.55, 0, -0.95]}>
          <Box p={[0, -0.1, 0]} s={[0.75, 0.06, 0.4]} c="#7d5a38" />
          <Box p={[0, 0.65, 0]} s={[0.75, 0.06, 0.4]} c="#7d5a38" />
          <Cyl p={[-s * 0.17, 0.07, 0]} r={0.13} h={0.28} c="#d7dce6" m={0.5} />
          <Cyl p={[-s * 0.17, 0.07, 0]} r={0.134} h={0.12} c={s < 0 ? "#ea6b14" : "#3f8f8a"} />
          <Box p={[s * 0.17, 0.04, 0]} s={[0.26, 0.22, 0.26]} c={s < 0 ? "#3f6fb0" : "#c9a13a"} />
          <Torus p={[-s * 0.08, 0.92, 0]} r={0.18} t={0.045} c="#ea6b14" />
          <Torus p={[-s * 0.08, 0.92, 0.07]} r={0.14} t={0.04} c="#d95f10" />
          <Box p={[s * 0.22, 0.8, 0]} s={[0.2, 0.24, 0.2]} c="#8a8f9c" />
        </group>
      ))}
      {/* pegboard far left, behind the calendar */}
      <Box p={[-2.8, 0.45, -1.1]} s={[1.9, 2.1, 0.08]} c="#a87c52" />
      {[[-3.4, 1.15], [-2.9, 1.25], [-2.35, 1.1]].map(([x, y], i) => (
        <group key={i} position={[x, y, -1.0]} rotation={[0, 0, (i - 1) * 0.12]}>
          <Cyl r={0.035} h={0.5} c="#d9a441" /><Box p={[0, 0.27, 0]} s={[i === 1 ? 0.3 : 0.2, 0.1, 0.09]} c="#9aa3b5" m={0.7} r={0.35} />
        </group>
      ))}
      <Torus p={[-3.3, -0.35, -1.0]} r={0.27} t={0.07} c="#ea6b14" />
      <Torus p={[-2.35, -0.4, -1.0]} r={0.2} t={0.08} c="#f2c230" />
      {/* work bench under the pegboard */}
      <Box p={[-2.8, -0.82, -0.75]} s={[2.3, 0.1, 0.8]} c="#8b6239" />
      <Box p={[-2.8, -1.1, -0.9]} s={[2.2, 0.46, 0.4]} c="#3c455c" />
      {[-3.3, -2.3].map((x) => <Box key={x} p={[x, -1.1, -0.69]} s={[0.55, 0.06, 0.04]} c="#aab2c2" m={0.6} />)}
      <Box p={[-3.38, -0.6, -0.65]} s={[0.55, 0.32, 0.4]} c="#c4382c" />
      <Torus p={[-3.38, -0.42, -0.65]} r={0.15} t={0.025} c="#2a2f3d" arc={Math.PI} />
      <Cyl p={[-2.82, -0.62, -0.6]} r={0.14} h={0.3} c="#d7dce6" m={0.5} />
      <Cyl p={[-2.82, -0.62, -0.6]} r={0.145} h={0.13} c="#3f8f8a" />
      <Torus p={[-2.42, -0.72, -0.5]} r={0.13} t={0.05} c="#4f7fd0" rot={[Math.PI / 2, 0, 0]} />
      <Box p={[-2.08, -0.66, -0.65]} s={[0.26, 0.22, 0.26]} c="#f2b62c" rad={0.08} />
      {/* seats */}
      <Box p={[0, -0.75, -0.72]} s={[1.5, 1.75, 0.36]} c="#2f3548" rad={0.17} />
      <Box p={[0, -0.75, -0.55]} s={[1.0, 1.55, 0.1]} c="#3d445c" rad={0.05} />
      <Box p={[1.75, -0.9, -0.65]} s={[1.0, 1.4, 0.34]} c="#2f3548" rad={0.15} />
      <Box p={[1.4, -0.55, -0.25]} s={[0.6, 0.34, 0.34]} c="#c4382c" />
      <Torus p={[1.4, -0.35, -0.25]} r={0.16} t={0.025} c="#2a2f3d" arc={Math.PI} />
      {/* dashboard */}
      <Box p={[0, -1.78, 1.25]} s={[9, 0.95, 0.95]} c={dash} rad={0.2} />
      <Box p={[0, -1.29, 1.25]} s={[9, 0.07, 1.0]} c="#1f2433" />
      {[-1.6, 1.3].map((x) => <group key={x} position={[x, -1.62, 1.74]}>{[-0.07, 0, 0.07].map((y) => <Box key={y} p={[0, y, 0]} s={[0.5, 0.035, 0.03]} c="#151925" />)}</group>)}
      <Cyl p={[-0.84, -1.2, 0.8]} r={0.17} h={0.1} c="#11141d" />
      <Cyl p={[0.98, -1.2, 0.7]} r={0.17} h={0.1} c="#11141d" />
    </group>
  );
};
const Wheel: React.FC = () => (
  <group position={[0, -1.34, 0.88]} rotation={[-0.42, 0, 0]}>
    <Torus r={0.55} t={0.065} c="#1b1f2b" />
    <Box s={[1.05, 0.11, 0.08]} c="#1b1f2b" />
    <Box p={[0, -0.28, 0]} s={[0.11, 0.55, 0.08]} c="#1b1f2b" />
    <Cyl r={0.15} h={0.1} c="#30364a" rot={[Math.PI / 2, 0, 0]} />
  </group>
);

// ------------------------------------------------------------------ daydream, voice waves
const Tire: React.FC<{ p: P3; flat?: number }> = ({ p, flat = 0 }) => (
  <group position={[p[0], p[1] - flat * 0.06, p[2]]} scale={[1 + flat * 0.12, 1 - flat * 0.42, 1]}>
    <Torus r={0.14} t={0.068} c="#1d212c" />
    <Cyl r={0.085} h={0.07} c="#dfe5ef" m={0.85} rough={0.25} rot={[Math.PI / 2, 0, 0]} />
    <Ball p={[0, 0, 0.05]} r={0.03} c="#7a8296" />
  </group>
);
const Dream: React.FC<{ f: number }> = ({ f }) => {
  const IN = V[7], POP = V[9] + 8;
  if (f < IN || f >= POP + 14) return null;
  const s = sp(f, IN + 6, 10);
  const burst = f >= POP ? (f - POP) / 14 : 0;
  const flat = ip(f, [V[8] + 52, V[8] + 100], [0, 1]);
  const cloud: [number, number, number][] = [[0, 0, 0.5], [-0.5, 0.03, 0.34], [0.5, 0.03, 0.34], [-0.3, 0.27, 0.3], [0.3, 0.28, 0.32], [0, 0.33, 0.3], [-0.32, -0.24, 0.32], [0.3, -0.25, 0.3], [0, -0.27, 0.3]];
  if (burst > 0) {
    return <group position={[-0.28, 1.42, 0.35]}>{Array.from({ length: 22 }).map((_, i) => {
      const a = (i / 22) * Math.PI * 2, d = 0.35 + burst * (0.7 + rnd(i) * 0.5);
      return <Ball key={i} p={[Math.cos(a) * d, Math.sin(a) * d * 0.7, 0.1]} r={0.09 * (1 - burst)} c="#ffffff" />;
    })}</group>;
  }
  return (
    <group>
      <Ball p={[0.36, 0.98, 0.35]} r={0.055 * s} c="#ffffff" e="#8f97a8" />
      <Ball p={[0.18, 1.1, 0.35]} r={0.09 * s} c="#ffffff" e="#8f97a8" />
      <group position={[-0.28, 1.5 + Math.sin(f / 11) * 0.025, 0.35]} scale={s * 0.98}>
        {cloud.map(([x, y, r], i) => <mesh key={i} position={[x, y, -0.2]} scale={[1, 1, 0.25]}><sphereGeometry args={[r, 28, 18]} /><meshStandardMaterial color="#f4f7ff" emissive="#77809a" emissiveIntensity={0.55} roughness={1} /></mesh>)}
        {/* four shiny new tires */}
        {[0, 1, 2, 3].map((i) => <group key={i} scale={sp(f, IN + 12 + i * 5)} position={[-0.54 + i * 0.36, 0.17, 0.06]}><Tire p={[0, 0, 0]} flat={i === 0 ? flat : 0} /></group>)}
        {/* steak supper */}
        <group position={[0, -0.22, 0.08]} scale={sp(f, IN + 34)} rotation={[0.95, 0, 0]}>
          <Cyl r={0.3} h={0.04} c="#c3cbe0" rough={0.25} />
          <mesh position={[-0.04, 0.06, 0]} scale={[1.35, 0.45, 0.9]}><sphereGeometry args={[0.14, 24, 16]} /><Mat c="#8a4326" r={0.5} /></mesh>
          <Box p={[-0.04, 0.125, 0]} s={[0.2, 0.012, 0.025]} c="#3f1c10" rot={[0, 0.6, 0]} />
          <Ball p={[0.18, 0.05, 0.08]} r={0.05} c="#5ba33c" /><Ball p={[0.2, 0.05, -0.05]} r={0.045} c="#5ba33c" />
        </group>
        <group position={[0.46, -0.2, 0.1]} rotation={[0, 0, -0.2]}><Box s={[0.03, 0.26, 0.02]} c="#8b94a8" m={0.8} /><Box p={[0, 0.15, 0]} s={[0.1, 0.08, 0.02]} c="#8b94a8" m={0.8} /></group>
        {/* hiss from the first tire */}
        {flat > 0.02 ? [0, 1, 2, 3, 4].map((i) => {
          const t = ((f + i * 4) % 18) / 18;
          return <Ball key={i} p={[-0.68 - t * 0.28, 0.2 + t * 0.14 + (i % 2) * 0.04, 0.16]} r={0.025 + t * 0.05} c="#9fb4d8" o={1 - t} />;
        }) : null}
      </group>
    </group>
  );
};
const Waves: React.FC<{ f: number; at: P3 }> = ({ f, at }) => {
  const from = V[9] + 14;
  if (f < from || f >= V[10] - 30) return null;
  const s = sp(f, from);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const t = ((f - from + i * 9) % 27) / 27;
        return <Torus key={i} p={[at[0] + 0.05 + t * 0.12, at[1] + 0.25 + t * 0.35, at[2] + 0.2]} r={0.14 + t * 0.34} t={0.022} c="#ffd23e" e="#c98a00" arc={Math.PI * 0.7} rot={[0, 0, 0.45]} o={1 - t * 0.85} />;
      })}
      {/* a cheery cartoon headset with a wobbling grin */}
      <group position={[0.56, 1.14 + Math.sin(f / 4) * 0.04, 0.5]} scale={s * 0.8} rotation={[0, 0, Math.sin(f / 7) * 0.12]}>
        <Ball r={0.3} c="#ffd23e" s={[1, 1, 0.5]} />
        <Torus r={0.34} t={0.04} c="#2b3350" arc={Math.PI} />
        {[-1, 1].map((k) => <Box key={k} p={[k * 0.34, -0.02, 0.05]} s={[0.12, 0.22, 0.16]} c="#2b3350" />)}
        <Limb a={[-0.34, -0.1, 0.14]} b={[-0.1, -0.22, 0.2]} r={0.022} c="#2b3350" />
        {[-1, 1].map((k) => <Torus key={k} p={[k * 0.1, 0.05, 0.16]} r={0.05} t={0.015} c="#2b2430" arc={Math.PI} />)}
        <Torus p={[0, -0.05, 0.16]} r={0.1} t={0.022 + Math.abs(Math.sin(f * 0.6)) * 0.012} c="#2b2430" arc={Math.PI} rot={[0, 0, Math.PI]} />
      </group>
    </group>
  );
};
const HomeText: React.FC<{ f: number }> = ({ f }) => {
  const at = V[11] + 48;
  const tex = useTex(760, 300, (g) => {
    rrect(g, 0, 0, 760, 300, 50, "#f4f6fb"); g.fillStyle = "#2fc45a"; g.beginPath(); g.arc(80, 76, 40, 0, 7); g.fill();
    txt(g, "HOME", 220, 78, 58, "#39415a"); txt(g, "Any luck?", 380, 206, 112, "#10162a");
  }, "text");
  if (f < at || f >= V[12] - 4) return null;
  const s = sp(f, at, 9);
  return <group position={[0.26, -1.18, 1.82]} scale={s * 0.86} rotation={[-0.12, -0.06, 0]}><Box p={[0, 0, -0.04]} s={[1.0, 0.43, 0.06]} c="#151a27" /><Pic tex={tex} w={0.95} h={0.375} /></group>;
};

// ------------------------------------------------------------------ the cab scene, driven by the script
const CAL_AT: P3 = [-2.75, 0.3, 0.1];
const PHONE_MOUNT: P3 = [0.62, -0.82, 1.42];

const CabScene: React.FC = () => {
  const f = useCurrentFrame();
  const dusk = ip(f, [0, V[8], V[8] + 75, V[9] + 60, V[11]], [0, 0.18, 0.62, 0.85, 1]);
  const answered = V[3] - 10;
  const hasPhone = f >= answered + 6 && f < V[11] + 20;
  const ending = f >= V[14] - 4;
  const time = f < V[5] ? "4:10" : f < V[8] ? "4:13" : f < V[11] ? "4:21" : "4:30";

  // ---- poses
  let head: P3 = [0, 0.52, 0.05], tilt: P3 = [0, 0, 0], lean = 0;
  let face: Face = { eyes: 1.05, mouth: "grin", brow: 0.3 };
  const ear: P3 = [0.66, 0.34, 0.34];
  let R: P3 = [0.62, -0.78, 0.62], L: P3 = [-0.55, -0.92, 0.75];
  const drillRest: P3 = [-0.86, -1.02, 0.55];
  let drill: P3 | null = drillRest, drillRot: P3 = [0, 0, 0], spin = 0;
  let pencil: { p: P3; rot: P3; broken?: boolean } | null = null;

  if (f < answered + 6) {
    // hook to open loop: revving an empty drill, then the thumb finds the green button
    const rev = f < V[1];
    const j = rev ? Math.sin(f * 3.7) * 0.018 : 0;
    L = rev ? [-0.52 + j, 0.22 + j + Math.sin(f / 9) * 0.07, 0.62] : [-0.8, -0.55, 0.6];
    drill = rev ? [L[0] - 0.08, L[1] + 0.36, L[2]] : drillRest;
    drillRot = rev ? [0, 0, -0.32 + Math.sin(f / 9) * 0.12] : [0, 0, 0];
    spin = rev ? f * 1.9 : 0;
    face = { eyes: 1.2, mouth: rev ? "o" : "flat", brow: 0.9, look: rev ? -1 : 1 };
    R = path(f, [[0, [0.72, -0.55, 0.8]], [V[2] + 60, [0.72, -0.55, 0.8]], [answered - 8, [0.82, -1.17, 1.52]]]);
    tilt = [0, 0, rev ? 0.08 : -0.05];
  } else if (f < V[4] - 4) {
    // "Sorry, just wrapping something up"
    const fold = ip(f, [V[3] + 8, V[3] + 62], [0, 1]);
    R = ear; face = { eyes: 1, mouth: f > V[3] + 36 ? "talk" : "grin", brow: -0.2 };
    const rev = f >= V[3] + 66;
    if (rev) {
      const j = Math.sin(f * 3.7) * 0.018;
      L = [-0.72 + j, 0.02 + j, 0.65]; drill = [L[0] - 0.08, L[1] + 0.36, L[2]]; drillRot = [0, 0, -0.3]; spin = f * 1.9;
    } else L = [-0.55 + Math.sin(fold * Math.PI * 3) * 0.1, -0.66 + Math.abs(Math.sin(fold * Math.PI * 3)) * 0.12, 1.0];
    tilt = [0, 0.06, -0.1];
  } else if (f < V[5] - 4) {
    // "Saw your ad": bolt upright, drill drops
    const up = sp(f, V[4] + 4, 8);
    head = [0, 0.52 + up * 0.14, 0.05];
    R = ear; face = { eyes: 1.35, mouth: "o", brow: 1 };
    L = [-0.78, -0.15 - up * 0.35, 0.65];
    const fall = Math.max(0, f - V[4] - 14);
    drill = [-0.8 - fall * 0.004, 0.2 - fall * fall * 0.0035, 0.65];
    drillRot = [0, 0, -0.3 + fall * 0.12];
    if (drill[1] < -2.5) drill = null;
  } else if (f < V[6] - 4) {
    // flipping blank pages, then moving the coffee
    const mv = V[5] + 56;
    R = ear; face = { eyes: 0.95, mouth: "talk", brow: -0.6, look: -1, lids: 0.35 }; tilt = [0, -0.1, 0.1];
    drill = null;
    if (f < mv) L = [-0.5, -0.38 + Math.sin(f * 0.9) * 0.05, 0.85];
    else L = path(f, [[mv, [-0.5, -0.5, 0.85]], [mv + 8, [-0.84, -0.82, 0.86]], [mv + 22, [0.05, -0.28, 1.0]], [mv + 38, [0.92, -0.86, 0.76]]]);
  } else if (f < V[7] - 4) {
    // "book you solid": eyes huge, pencil stops halfway to his mouth
    drill = null; R = ear; face = { eyes: 1.55, mouth: "o", brow: 1 };
    L = path(f, [[V[6] - 4, [-0.55, -0.5, 0.75]], [V[6] + 30, [-0.36, 0.02, 0.68]]]);
    pencil = { p: [L[0] + 0.12, L[1] + 0.17, L[2] + 0.1], rot: [0, 0, 1.05] };
  } else if (f < V[8] - 4) {
    // daydream: pats the dash
    drill = null; R = ear;
    face = { eyes: 1.0, mouth: "grin", brow: 0.5, look: -0.6, lids: 0.3 };
    tilt = [-0.12, 0, 0.06];
    L = [-0.62, -0.92 + Math.abs(Math.sin(f / 5.5)) * 0.2, 1.1];
  } else if (f < V[9] - 4) {
    drill = null; R = ear; face = { eyes: 1.15, mouth: "frown", brow: 0.8, look: -0.4 };
    L = [-0.6, -0.62, 0.9];
  } else if (f < V[11] - 4) {
    // the pitch: face slides flat; then a dead stare into the camera
    drill = null; R = ear;
    const slide = ip(f, [V[9] + 20, V[9] + 90], [0, 1]);
    face = { eyes: 1.15 - slide * 0.2, mouth: slide > 0.4 ? "flat" : "frown", brow: 0.8 - slide * 1.0, lids: slide * 0.4 };
    head = [0, 0.52 - slide * 0.08, 0.05];
    L = [-0.62, -0.92, 0.85];
  } else if (f < V[12] - 4) {
    // chin on the wheel
    const down = ip(f, [V[11] - 4, V[11] + 26], [0.35, 1]);
    lean = down * 0.8; head = [0.04, 0.52 - down * 0.84, 0.05 + down * 0.56]; tilt = [0.05, 0, 0.14];
    face = { eyes: 0.95, mouth: f > V[11] + 30 ? "talk" : "flat", brow: -0.3, lids: 0.6 };
    R = [0.55, -0.86, 1.0]; L = [-0.52, -0.9, 1.05]; drill = null;
  } else if (f < V[13] - 4) {
    drill = null; face = { eyes: 0.9, mouth: "flat", lids: 0.55 };
    R = [0.9, -0.9, 0.6]; L = [-0.9, -0.9, 0.6];
  } else if (!ending) {
    // holds the calendar up to the windshield
    drill = null; const up = sp(f, V[13] - 2, 13);
    R = [0.64, -0.9 + up * 0.3, 1.2]; L = [-0.64, -0.9 + up * 0.3, 1.2];
    face = { eyes: 0.95, mouth: "flat", brow: -0.2, lids: 0.45 };
    tilt = [0, 0, 0.1];
  } else {
    // the phone lights up again; he slowly reaches for the drill
    const reach = ip(f, [V[14] + 18, V[14] + 74], [0, 1]);
    face = { eyes: 1.0 + reach * 0.2, mouth: "flat", brow: -0.4, look: reach > 0.4 ? -1 : 1, lids: 0.3 - reach * 0.3 };
    R = [0.62, -0.82, 0.62];
    L = lerp3([-0.4, -0.5, 0.75], [-0.52, -0.9, 1.4], reach);
    drill = [-0.56, -1.02, 1.5];
    tilt = [0, -0.25 * reach, 0];
  }

  const buzzing = f < V[1] || (ending && f > V[14] + 4);
  const jit = buzzing ? Math.sin(f * 2.9) * 0.03 : 0;
  const fogged = ip(f, [V[11], V[11] + 90, V[12], V[12] + 1], [0, 1, 1, 0.45]);
  const phoneBack = f >= V[11] + 20;
  const writeN = f < V[13] - 4 ? Math.floor(ip(f, [V[12] + 24, V[12] + 74], [0, 12])) : 12;
  const holding = f >= V[13] - 4 && !ending;
  const writing = f >= V[12] - 4 && f < V[13] - 4;
  const addr = f >= V[8] - 4 && f < V[8] + 50;
  const snapped = f >= V[8] + 24;

  // coffee follows the hand while he moves it
  const mv = V[5] + 56;
  let coffee: P3 = [-0.84, -1.0, 0.8];
  if (f >= mv + 8 && f < mv + 38) coffee = [L[0], L[1] - 0.05, L[2] + 0.12];
  else if (f >= mv + 38) coffee = [0.98, -1.0, 0.7];

  const flip = ((f - V[5]) % 9) / 9;

  return (
    <group>
      <Cab dusk={dusk} fogged={fogged} />
      {/* lights inside the cab follow the sky */}
      <pointLight position={[2.2, 1.4, 1.2]} color={mixC("#ffb25c", "#4f6fd8", dusk)} intensity={7} distance={9} />
      <pointLight position={[-2.6, 1.2, 2.2]} color={mixC("#ffe2b8", "#8ea4e8", dusk)} intensity={4} distance={8} />

      <Body head={head} tilt={tilt} face={face} L={L} R={R} t={f} lean={lean} />
      <Wheel />

      {/* dash */}
      <Box p={[PHONE_MOUNT[0], -1.19, 1.38]} s={[0.12, 0.2, 0.12]} c="#10131c" />
      {!hasPhone ? (
        <>
          <Phone p={[PHONE_MOUNT[0] + jit, PHONE_MOUNT[1], PHONE_MOUNT[2]]} rot={[-0.14, -0.12, jit * 2]} lit={!phoneBack || ending} />
          {buzzing ? [0, 1, 2].map((i) => {
            const t = ((f + i * 8) % 24) / 24;
            return [-1, 1].map((k) => <Torus key={`${i}${k}`} p={[PHONE_MOUNT[0], PHONE_MOUNT[1] + 0.05, 1.46]} r={0.28 + t * 0.2} t={0.014} c="#7dffb0" e="#2fc45a" arc={Math.PI * 0.34} rot={[0, 0, k > 0 ? -0.53 : Math.PI - 0.53]} o={1 - t} />);
          }) : null}
        </>
      ) : <Phone p={[R[0] + 0.02, R[1] + 0.2, R[2] - 0.02]} rot={[0, -0.35, -0.22]} screen={false} />}
      {ending || (f >= V[11] - 4 && f < V[12] - 4) ? null : <Bill p={[-0.6, -0.9, 1.5]} buzz={holding && f > V[13] + 30 ? f - V[13] - 30 : 0} />}
      <Clock p={[-0.6, -1.34, 1.82]} time={time} />
      <Coffee p={coffee} />
      {drill ? <Drill p={drill} rot={drillRot} spin={spin} /> : null}
      {f >= V[3] - 4 && f < V[4] - 4 ? <Sandwich p={[-0.24, -0.66, 1.05]} fold={ip(f, [V[3] + 8, V[3] + 62], [0, 1])} /> : null}
      {f >= V[5] - 4 && f < mv ? (
        <group position={[-0.28, -0.28, 0.9]} rotation={[0.15, 0.2, -0.1]}>
          <Box s={[0.56, 0.42, 0.04]} c="#fbf5e6" />
          <Box p={[0, 0.19, 0.01]} s={[0.56, 0.08, 0.05]} c="#c8491f" />
          <group position={[0, 0.17, 0.04]} rotation={[-flip * 2.6, 0, 0]}><Box p={[0, -0.19, 0]} s={[0.54, 0.36, 0.012]} c="#ffffff" /></group>
        </group>
      ) : null}
      {pencil ? <Pencil p={pencil.p} rot={pencil.rot} /> : null}

      {/* the calendar by the pegboard */}
      <Calendar p={CAL_AT} n={f >= V[12] - 4 ? writeN : 0} s={0.92} />
      {/* open loop: a chewed pencil hovers over Monday */}
      {f >= V[2] - 4 && f < V[2] + 60 ? (
        <>
          <Pencil p={[-3.1 + Math.sin(f / 8) * 0.06, 0.48 + Math.cos(f / 11) * 0.03, 0.32]} rot={[0, 0, 0.75]} />
          <Limb a={[-1.85, -0.75, 0.7]} b={[-2.83 + Math.sin(f / 8) * 0.06, 0.2, 0.34]} r={0.1} c={SHIRT} />
          <Ball p={[-2.9 + Math.sin(f / 8) * 0.06, 0.27, 0.33]} r={0.11} c={SKIN} />
        </>
      ) : null}
      {/* address beat: the tip snaps on the page */}
      {addr ? (() => {
        const press = ip(f, [V[8] + 4, V[8] + 24], [0, 1]);
        const tip: P3 = [-3.12, 0.3, 0.14 + (1 - press) * 0.3];
        const k = Math.max(0, f - V[8] - 24);
        return (
          <>
            <Pencil p={[tip[0] + 0.2 + (snapped ? 0.05 : 0), tip[1] + 0.3, tip[2] + 0.08]} rot={[0.15, 0, -0.6]} broken={snapped} />
            <Limb a={[-1.9, -0.7, 0.8]} b={[-2.8, 0.42, 0.34]} r={0.1} c={SHIRT} />
            <Ball p={[-2.86, 0.5, 0.3]} r={0.12} c={SKIN} />
            {snapped ? <Cyl p={[tip[0] - k * 0.022, tip[1] + k * 0.02 - k * k * 0.002, 0.32]} r={0.025} r2={0.004} h={0.09} c="#2a2f3a" rot={[0, 0, k * 0.5]} /> : null}
            {snapped && k < 9 ? [0, 1, 2, 3, 4].map((i) => <Box key={i} p={[tip[0] + Math.cos(i * 1.4) * (0.08 + k * 0.012), tip[1] + Math.sin(i * 1.4) * (0.08 + k * 0.012), 0.24]} s={[0.1, 0.022, 0.02]} rot={[0, 0, i * 1.4]} c="#d63a2f" />) : null}
          </>
        );
      })() : null}
      {/* writing AD GUY into Monday on autopilot */}
      {writing ? (() => {
        const w = ip(f, [V[12] + 24, V[12] + 74], [0, 1]);
        const row = w < 0.55 ? 0 : 1;
        const along = row === 0 ? w / 0.55 : (w - 0.55) / 0.45;
        const scrib = w > 0 && w < 1 ? Math.sin(f * 1.7) * 0.025 : 0;
        const tip: P3 = [-3.38 + along * 0.4, 0.32 - row * 0.11 + scrib, 0.16];
        return (
          <>
            <Pencil p={[tip[0] + 0.18, tip[1] + 0.3, 0.3]} rot={[0.25, 0, -0.55]} />
            <Limb a={[-1.8, -0.9, 0.9]} b={[tip[0] + 0.36, tip[1] + 0.12, 0.4]} r={0.1} c={SHIRT} />
            <Ball p={[tip[0] + 0.26, tip[1] + 0.2, 0.33]} r={0.11} c={SKIN} />
          </>
        );
      })() : null}
      {holding ? <Calendar p={[0, (L[1] + 0.12), 1.3]} s={0.74} n={12} /> : null}
      {holding ? [L, R].map((h, i) => <Ball key={i} p={[h[0] * 0.95, h[1] + 0.08, 1.4]} r={0.11} c={SKIN} />) : null}

      <Dream f={f} />
      {hasPhone ? <Waves f={f} at={ear} /> : null}
      <HomeText f={f} />
    </group>
  );
};

// ------------------------------------------------------------------ the van seen from the lot
const Lot: React.FC = () => {
  const f = useCurrentFrame();
  const body = "#dfe4f0";
  return (
    <group>
      <Sky dusk={0.92} p={[0, 4.5, -9]} w={19} h={19} />
      <Store p={[0.3, 0.55, -6]} dusk={1} s={0.95} />
      <Box p={[0, -1.75, 0]} s={[22, 0.3, 14]} c="#41466a" r={0.9} />
      {[-4.4, -2.2, 2.2, 4.4].map((x) => <Box key={x} p={[x, -1.58, 0.6]} s={[0.09, 0.02, 4.2]} c="#c9cbe0" />)}
      <Lamp p={[-1.95, -0.7, -2.6]} dusk={1} />
      <ParkedCar p={[3.5, -1.0, -3.6]} c="#59446e" />
      <mesh position={[0, -1.585, 0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.7, 1.1, 1]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#10132a" transparent opacity={0.55} depthWrite={false} /></mesh>
      {/* chinook meltwater and a cone in the foreground */}
      {([[-1.3, 2.4, 0.7], [1.0, 3.4, 0.9], [0.1, 1.9, 0.4]] as P3[]).map(([x, z, w], i) => (
        <mesh key={i} position={[x, -1.59, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, w * 0.45, 1]}><circleGeometry args={[1, 32]} /><meshStandardMaterial color="#8da0e0" roughness={0.08} metalness={0.7} /></mesh>
      ))}
      <group position={[1.55, -1.55, 1.7]}><Box s={[0.42, 0.06, 0.42]} c="#d9661c" /><Cyl p={[0, 0.3, 0]} r={0.04} r2={0.15} h={0.56} c="#ea6b14" /><Cyl p={[0, 0.3, 0]} r={0.083} r2={0.108} h={0.12} c="#f4f6fb" /></group>
      {/* the van, nose to camera */}
      {[-1.02, 1.02].map((x) => <group key={x}><Cyl p={[x, -1.16, 0.35]} r={0.43} h={0.34} c="#151823" rot={[0, 0, Math.PI / 2]} /></group>)}
      <Box p={[0, 0.36, -0.8]} s={[2.55, 2.5, 1.9]} c={body} rad={0.35} r={0.4} />
      <Box p={[0, -0.62, 0.3]} s={[2.5, 0.78, 0.62]} c={body} rad={0.24} r={0.4} />
      <Box p={[0, -1.03, 0.64]} s={[2.5, 0.26, 0.2]} c="#2c3246" />
      <Box p={[0, -0.66, 0.62]} s={[1.0, 0.34, 0.06]} c="#272d40" />
      {[-0.06, 0.06].map((y) => <Box key={y} p={[0, -0.66 + y, 0.66]} s={[0.9, 0.035, 0.02]} c="#8a93ad" />)}
      {[-0.9, 0.9].map((x) => <Box key={x} p={[x, -0.62, 0.61]} s={[0.38, 0.22, 0.08]} c="#fff1c4" e="#ffdd88" ei={0.35} />)}
      <Box p={[-0.7, 1.72, -0.5]} s={[0.12, 0.1, 1.3]} c="#3a4157" /><Box p={[0.7, 1.72, -0.5]} s={[0.12, 0.1, 1.3]} c="#3a4157" />
      <Box p={[0, 1.88, -0.4]} s={[0.55, 0.1, 1.7]} c="#b8742f" /><Box p={[0, 1.88, 0.42]} s={[1.8, 0.07, 0.1]} c="#3a4157" />
      {[-1.48, 1.48].map((x) => <group key={x}><Box p={[x * 0.94, 0.15, 0.2]} s={[0.22, 0.06, 0.1]} c="#2c3246" /><Box p={[x, 0.24, 0.22]} s={[0.22, 0.46, 0.16]} c="#2c3246" rad={0.08} /></group>)}
      {/* windshield with the man behind it */}
      <Box p={[0, 0.62, 0.14]} s={[2.18, 1.46, 0.08]} c="#1b2442" e="#39508a" ei={0.25} />
      <group position={[0, 0.62, 0.42]} scale={0.76}>
        <Body head={[0, 0.42, 0.05]} face={{ eyes: 1.2, mouth: "flat", brow: -0.1, lids: 0.15 }} L={[-0.42, -0.85, 0.4]} R={[0.64, 0.3, 0.3]} t={f % 90 < 4 ? 20 : f} />
        <Phone p={[0.67, 0.5, 0.3]} rot={[0, -0.3, -0.2]} screen={false} s={0.85} />
      </group>
      <Box p={[0, -0.2, 0.62]} s={[2.3, 0.18, 0.3]} c={body} rad={0.08} r={0.4} />
      <Torus p={[0, -0.13, 0.55]} r={0.34} t={0.045} c="#171b27" arc={Math.PI} />
      {[-0.55, 0.3].map((x, i) => <Box key={i} p={[x, 0.95 - i * 0.2, 0.9]} s={[0.025, 0.55, 0.005]} c="#8da4d8" rot={[0, 0, -0.55]} />)}
      <pointLight position={[0.4, 0.9, 1.5]} color="#ffd9a8" intensity={3.2} distance={3.5} />
      <pointLight position={[-3, 2.4, 2.5]} color="#6d86e0" intensity={14} distance={10} />
    </group>
  );
};

// ------------------------------------------------------------------ camera
// [frame, position, look-at]. Two keys one frame apart make a hard cut.
const CAM: [number, P3, P3][] = [
  // hook
  [0, [0, 0.6, 6.5], [0, 0.18, 0]], [V[1] - 8, [0, 0.45, 5.7], [0.05, 0.1, 0]],
  // whip to the empty week
  [V[1] + 3, [-2.75, 0.5, 5.0], [-2.75, 0.4, 0]], [V[1] + 56, [-2.75, 0.45, 4.5], [-2.75, 0.34, 0]],
  // down to the bill and the clock
  [V[1] + 68, [-0.6, -0.2, 4.7], [-0.6, -0.98, 1.6]], [V[2] - 5, [-0.6, -0.3, 4.3], [-0.6, -1.02, 1.6]],
  // push in on Monday
  [V[2] - 4, [-2.75, 0.55, 4.6], [-2.8, 0.38, 0]], [V[2] + 58, [-3.15, 0.55, 3.3], [-3.12, 0.4, 0]],
  // thumb on the green button
  [V[2] + 59, [0.65, -0.25, 4.6], [0.62, -0.78, 1.4]], [V[3] - 5, [0.65, -0.3, 4.1], [0.62, -0.8, 1.4]],
  // body 1: pulling out
  [V[3] - 4, [-0.15, 0.4, 5.5], [-0.03, 0.0, 0]], [V[4] - 5, [0, 0.75, 6.7], [0, 0.1, 0]],
  // rehook: fast push to the face
  [V[4] - 4, [0, 0.7, 6.2], [0, 0.3, 0]], [V[4] + 9, [0, 0.66, 4.3], [-0.05, 0.42, 0]], [V[5] - 5, [-0.1, 0.62, 4.7], [-0.15, 0.25, 0]],
  // body 2: pages and coffee
  [V[5] - 4, [-0.5, 0.55, 5.8], [-0.02, -0.02, 0]], [V[6] - 5, [0.45, 0.5, 5.7], [0.02, -0.05, 0]],
  // rehook: hard cut tight
  [V[6] - 4, [0.1, 0.5, 3.9], [0.06, 0.34, 0]], [V[7] - 5, [0.05, 0.52, 3.4], [0.04, 0.38, 0]],
  // the daydream
  [V[7] - 4, [0.15, 0.7, 5.6], [-0.02, 0.5, 0]], [V[7] + 22, [-0.1, 0.95, 6.6], [-0.06, 0.8, 0]], [V[8] - 5, [0.12, 0.9, 6.4], [-0.06, 0.76, 0]],
  // rehook: on the page
  [V[8] - 4, [-2.9, 0.55, 3.9], [-2.98, 0.4, 0]], [V[8] + 49, [-3.05, 0.5, 3.3], [-3.06, 0.36, 0]],
  // wider: sun going down, tire hissing
  [V[8] + 50, [-0.15, 0.9, 6.2], [-0.05, 0.82, 0]], [V[9] - 5, [0.05, 1.0, 7.0], [-0.05, 0.8, 0]],
  // body 3: the pitch
  [V[9] - 4, [0, 0.9, 6.6], [0, 0.55, 0]], [V[9] + 40, [0.2, 0.85, 6.2], [0.08, 0.55, 0]], [V[10] - 27, [0.1, 0.6, 4.8], [0.05, 0.45, 0]],
  [V[11] - 5, [0.1, 0.6, 4.6], [0.05, 0.45, 0]],
  // rehook: chin on the wheel
  [V[11] - 4, [0.35, 0.55, 6.2], [0.02, -0.18, 0.6]], [V[11] + 46, [0.05, 0.4, 5.7], [0.02, -0.28, 0.7]], [V[12] - 5, [0.12, 0.3, 5.3], [0.08, -0.45, 1.1]],
  // payoff: the pencil writes
  [V[12] - 4, [-2.9, 0.5, 4.4], [-2.95, 0.34, 0]], [V[13] - 5, [-3.1, 0.45, 3.2], [-3.08, 0.3, 0]],
  // pull back: holding it up
  [V[13] - 4, [0, 0.35, 5.2], [0, -0.1, 0]], [V[14] - 5, [-0.1, 0.65, 6.6], [-0.05, 0.1, 0]],
  // sign-off
  [V[14] - 4, [0.25, 0.55, 6.3], [0.05, 0.05, 0]], [TOTAL, [-0.3, 0.35, 5.2], [-0.1, -0.1, 0]],
];
const WIDE_FROM = V[10] - 26;
const WIDE_TO = V[11] - 4;

const Cam: React.FC = () => {
  const f = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  let pos: P3, look: P3;
  if (f >= WIDE_FROM && f < WIDE_TO) {
    const t = (f - WIDE_FROM) / (WIDE_TO - WIDE_FROM);
    pos = [0.5 - t * 0.5, 1.15, 10.8 - ip(f, [WIDE_FROM, WIDE_TO], [0, 1.6])];
    look = [0, 0.55, 0];
  } else {
    const fr = CAM.map((k) => k[0]);
    pos = [0, 1, 2].map((i) => ip(f, fr, CAM.map((k) => k[1][i]))) as P3;
    look = [0, 1, 2].map((i) => ip(f, fr, CAM.map((k) => k[2][i]))) as P3;
  }
  const shake = f >= WIDE_FROM && f < WIDE_FROM + 8 ? (rnd(f) - 0.5) * 0.12 : 0;
  camera.position.set(pos[0] + shake + Math.sin(f / 41) * 0.015, pos[1] + shake + Math.cos(f / 53) * 0.012, pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  camera.updateMatrixWorld();
  return null;
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  return (<><Cam />{f >= WIDE_FROM && f < WIDE_TO ? <Lot /> : <CabScene />}</>);
};

const CAPTIONS: [string, number, number][] = [
  ["Quick. Sound busy.", -14, V[1] - 4],
  ["Ad bill due at midnight.", V[1], V[2] - 4],
  ["What goes in Monday's box?", V[2], V[3] - 4],
  ["“Just wrapping something up.”", V[3], V[4] - 4],
  ["The ad actually worked?", V[4], V[5] - 4],
  ["“I could move some things.”", V[5], V[6] - 4],
  ["“I wanna book you solid.”", V[6], V[7] - 4],
  ["Already spent it.", V[7], V[8] - 4],
  ["“There's no address.”", V[8], V[9] - 4],
  ["“One easy monthly payment...”", V[9], WIDE_FROM],
  ["He's selling ads.", WIDE_FROM + 2, V[11] - 4],
  ["“Uh-huh. Yep. Sure.”", V[11], V[12] - 4],
  ["“Monday at nine.”", V[12], V[13] - 4],
  ["You're booked.", V[13], V[14] - 4],
  ["Tag your “uh-huh, sure” guy.", V[14], CARD],
];

export const AdCall: React.FC = () => {
  const f = useCurrentFrame();
  const dusk = ip(f, [V[8], V[9] + 60], [0, 1]);
  return (
    <AbsoluteFill>
      <Stage camera={{ position: [0, 0.6, 6.5], fov: 38 }} tint={mixC("#6a5a66", "#1d2750", dusk)} keyColor={mixC("#ffd9a0", "#a9bcf5", dusk)} shadows={false}>
        <World />
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(10,14,28,.5) 0%, rgba(10,14,28,.28) 20%, rgba(10,14,28,0) 30%)" }} />
      {CAPTIONS.map(([t, a, b]) => <Caption key={a} text={t} from={a} to={b} size={96} top={190} />)}
      <CommentCard from={CARD} question={"Tag your “uh-huh, sure” guy."} prompt="Tag them below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="adcall" n={i + 1} at={at} />)}
      <Sfx name="adcall/lot" at={0} volume={0.22} />
      <Sfx name="adcall/buzz" at={0} volume={0.45} />
      <Sfx name="adcall/drill" at={30} volume={0.2} />
      <Sfx name="adcall/clunk" at={V[4] + 30} volume={0.45} />
      <Sfx name="adcall/dream" at={V[7] + 8} volume={0.32} />
      <Sfx name="adcall/snap" at={V[8] + 24} volume={0.55} />
      <Sfx name="adcall/scratch" at={WIDE_FROM} volume={0.85} />
      <Sfx name="adcall/buzz" at={V[14] + 4} volume={0.28} />
      <Sfx name="jingle/warm-woman" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
