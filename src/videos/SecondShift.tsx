// "9:40 p.m. Unpaid shift." — comparison type for contractors, black-and-white film-noir look.
// One real place: a work van cab parked in the pro's own snowy driveway at night, the lit kitchen window ahead.
// Everything is grey until "There's a better way", then one orange accent spreads from the phone.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { C, Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

// ---------- timing (30 fps). Line lengths from tools/tts.py: 94 122 135 126 142 96 96 39 96 87 53 106 ----------
const V = [4, 114, 254, 407, 551, 711, 825, 955, 1012, 1124, 1227, 1310];
const B = { b2: 106, b3: 246, b4: 399, b5: 543, b6: 703, b7: 817, b8: 938, b9: 1006, b10: 1118, b11: 1220, ext: 1291, card: 1356, total: 1465 };
export const secondShiftFrames = B.total;

type V3 = [number, number, number];
const io = Easing.inOut(Easing.cubic);
const seg = (f: number, a: number, b: number, e = io) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const warmth = (f: number) => seg(f, 962, 1004);

// ---------- canvas textures, redrawn from the frame number ----------
function useCanvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = React.useMemo(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, [w, h]);
  const tex = React.useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, [cv]);
  const g = cv.getContext("2d")!;
  g.save(); g.clearRect(0, 0, w, h); draw(g, w, h); g.restore();
  tex.needsUpdate = true;
  return tex;
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const F = (px: number) => `900 ${px}px Arial Black, Arial, sans-serif`;
const glowCanvas = (() => { let c: HTMLCanvasElement | null = null; return () => {
  if (c) return c; c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; }; })();
const Glow: React.FC<{ pos: V3; size: number; color: string; opacity: number }> = ({ pos, size, color, opacity }) => {
  const t = React.useMemo(() => new THREE.CanvasTexture(glowCanvas()), []);
  return <sprite position={pos} scale={[size, size, 1]}><spriteMaterial map={t} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>;
};

// ---------- simple parts ----------
const Mat: React.FC<{ c: string; r?: number; m?: number }> = ({ c, r = 0.7, m = 0.05 }) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;
const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; rad?: number; rough?: number; metal?: number }> = ({ p, s, c, r, rad = 0.03, rough, metal }) => (
  <RoundedBox position={p} rotation={r} args={s} radius={Math.min(rad, Math.min(...s) / 2.2)} smoothness={3}><Mat c={c} r={rough} m={metal} /></RoundedBox>
);
const Ball: React.FC<{ p: V3; s: V3 | number; c: string; r?: number }> = ({ p, s, c, r }) => (
  <mesh position={p} scale={typeof s === "number" ? [s, s, s] : s}><sphereGeometry args={[1, 24, 18]} /><Mat c={c} r={r} /></mesh>
);
const Limb: React.FC<{ a: V3; b: V3; r: number; c: string }> = ({ a, b, r, c }) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = A.clone().add(Bv).multiplyScalar(0.5);
  return <mesh position={mid} quaternion={q}><capsuleGeometry args={[r, len, 6, 18]} /><Mat c={c} r={0.85} /></mesh>;
};
const facing = (pos: V3, target: V3, roll = 0) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...target), new THREE.Vector3(...pos), new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
};
/** two-bone arm from shoulder to wrist, elbow pushed toward `pole` */
const elbowOf = (s: V3, w: V3, pole: V3, l1 = 0.5, l2 = 0.48): V3 => {
  const S = new THREE.Vector3(...s), W = new THREE.Vector3(...w), d = W.clone().sub(S);
  const L = Math.min(d.length(), l1 + l2 - 0.001), n = d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const P = new THREE.Vector3(...pole).sub(S); P.sub(n.clone().multiplyScalar(P.dot(n))).normalize();
  const e = S.clone().add(n.clone().multiplyScalar(a)).add(P.multiplyScalar(h));
  return [e.x, e.y, e.z];
};
const JACKET = "#55565c", GLOVE = "#a3a3a6", CUFF = "#2a2a2d", SKIN = "#c4c0bb", JEANS = "#3b3d45";
const Arm: React.FC<{ s: V3; w: V3; pole: V3; l1?: number; l2?: number; r?: number }> = ({ s, w, pole, l1, l2, r = 0.092 }) => {
  const e = elbowOf(s, w, pole, l1, l2);
  const near = lerp3(e, w, 0.86);
  return <group><Limb a={s} b={e} r={r * 1.12} c={JACKET} /><Limb a={e} b={near} r={r} c={JACKET} /><Limb a={near} b={w} r={r * 0.82} c={CUFF} /></group>;
};
/** work glove: wrist at origin, fingers along +y, palm faces +z, thumb on side `side`; `press` swings the thumb in */
const Glove: React.FC<{ p: V3; q: THREE.Quaternion; side?: 1 | -1; curl?: number; thumb?: V3; scale?: number }> = ({ p, q, side = 1, curl = 0.7, thumb, scale = 1 }) => {
  const tip: V3 = thumb ?? [side * 0.13, 0.15, 0.06];
  const base: V3 = [side * 0.065, 0.04, 0.02], mid = lerp3(base, tip, 0.55); mid[0] += side * 0.035;
  return (
    <group position={p} quaternion={q} scale={scale}>
      <Box p={[0, 0.085, 0]} s={[0.15, 0.16, 0.075]} c={GLOVE} rad={0.035} />
      {[-0.054, -0.018, 0.018, 0.054].map((x, i) => {
        const k: V3 = [x, 0.16, 0], m: V3 = [x, 0.16 + 0.06 * (1 - curl * 0.5), curl * 0.045], t: V3 = [x, 0.16 + 0.08 * (1 - curl), curl * 0.1];
        return <group key={i}><Limb a={k} b={m} r={0.019} c={GLOVE} /><Limb a={m} b={t} r={0.018} c={GLOVE} /></group>;
      })}
      <Limb a={base} b={mid} r={0.027} c={GLOVE} /><Limb a={mid} b={tip} r={0.023} c={GLOVE} />
      <Box p={[0, 0.005, 0]} s={[0.14, 0.04, 0.085]} c={CUFF} />
    </group>
  );
};
const quatY = (dir: V3, normal: V3) => { // glove: +y along dir, +z toward normal
  const y = new THREE.Vector3(...dir).normalize(); const z = new THREE.Vector3(...normal); z.sub(y.clone().multiplyScalar(z.dot(y))).normalize();
  const x = y.clone().cross(z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};

// ---------- the driver ----------
const HEAD: V3 = [-0.76, 1.86, 0.3];
const Head: React.FC<{ yaw: number; pitch: number; lids: number; smile: number; f: number }> = ({ yaw, pitch, lids, smile, f }) => {
  const blink = (f % 97) < 5 ? 1 : 0;
  const shut = Math.max(lids, blink);
  return (
    <group position={HEAD} rotation={[pitch, yaw, 0, "YXZ"]}>
      {/* face looks along -z */}
      <Ball p={[0, 0, 0]} s={[0.205, 0.25, 0.215]} c={SKIN} r={0.75} />
      <Ball p={[0, -0.105, -0.035]} s={[0.175, 0.14, 0.175]} c="#8f8c89" r={0.95} />
      {/* toque */}
      <mesh position={[0, 0.075, 0.012]} scale={[1.07, 1.12, 1.07]}><sphereGeometry args={[0.215, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c="#28282b" r={0.95} /></mesh>
      <mesh position={[0, 0.082, 0.012]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.222, 0.036, 12, 36]} /><Mat c="#3a3a3e" r={0.95} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Ball p={[s * 0.074, 0.005, -0.193]} s={[0.036, 0.03, 0.02]} c="#eceae6" />
          <Ball p={[s * 0.072, 0.002, -0.211]} s={0.0145} c="#111113" />
          <Ball p={[s * 0.074, 0.03 - shut * 0.026, -0.2]} s={[0.042, 0.014 + shut * 0.012, 0.022]} c="#a8a4a0" />
          <Box p={[s * 0.077, 0.058 + smile * 0.008, -0.205]} s={[0.075, 0.016, 0.02]} r={[0, s * -0.3, s * (-0.12 + smile * 0.18)]} c="#222224" />
          <Box p={[s * 0.075, -0.033, -0.196]} s={[0.055, 0.007, 0.012]} r={[0, s * -0.3, s * 0.1]} c="#8a8581" />
          <Ball p={[s * 0.207, -0.015, 0.02]} s={[0.028, 0.055, 0.04]} c={SKIN} />
        </group>
      ))}
      <Limb a={[0, 0.01, -0.205]} b={[0, -0.055, -0.238]} r={0.022} c={SKIN} />
      {/* mouth: flat and tired, lifts at the ends after the turn */}
      <Box p={[0, -0.12 - smile * 0.006, -0.206]} s={[0.07, 0.013, 0.014]} c="#3b3433" />
      {[-1, 1].map((s) => <Box key={s} p={[s * 0.044, -0.123 + smile * 0.012, -0.2]} s={[0.03, 0.012, 0.012]} r={[0, s * -0.35, s * (smile * 0.7 - 0.2)]} c="#3b3433" />)}
    </group>
  );
};
const SH_R: V3 = [-0.44, 1.46, 0.34], SH_L: V3 = [-1.08, 1.46, 0.34];
const Torso: React.FC<{ breath: number }> = ({ breath }) => (
  <group>
    <Limb a={[-0.76, 0.82, 0.42]} b={[-0.76, 1.34 + breath, 0.37]} r={0.27} c={JACKET} />
    <Limb a={SH_L} b={SH_R} r={0.15} c={JACKET} />
    <Limb a={[-0.76, 1.52, 0.33]} b={[-0.76, 1.68, 0.3]} r={0.075} c={SKIN} />
    <mesh position={[-0.76, 1.58, 0.32]} rotation={[Math.PI / 2 - 0.1, 0, 0]}><torusGeometry args={[0.13, 0.055, 12, 32]} /><Mat c="#303034" r={0.95} /></mesh>
    <Box p={[-0.76, 1.2, 0.095]} s={[0.014, 0.6, 0.02]} c="#1d1d20" />
    <Box p={[-0.9, 1.25, 0.11]} s={[0.15, 0.015, 0.02]} c="#222225" />
    {/* legs */}
    <Limb a={[-0.9, 0.7, 0.35]} b={[-0.93, 0.78, -0.35]} r={0.13} c={JEANS} />
    <Limb a={[-0.6, 0.7, 0.35]} b={[-0.55, 0.78, -0.35]} r={0.13} c={JEANS} />
    <Limb a={[-0.93, 0.76, -0.38]} b={[-0.93, 0.15, -0.55]} r={0.105} c={JEANS} />
    <Limb a={[-0.55, 0.76, -0.38]} b={[-0.55, 0.15, -0.55]} r={0.105} c={JEANS} />
  </group>
);

// ---------- phone ----------
type PhoneState = { f: number };
function drawPhone(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  const warm = warmth(f);
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#eeeeee"); bg.addColorStop(1, "#bdbdbd");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#151515";
  const person = (y: number, r: number) => { g.fillStyle = "#777"; g.beginPath(); g.arc(w / 2, y, r, 0, 7); g.fill(); g.fillStyle = "#eee"; g.beginPath(); g.arc(w / 2, y - r * 0.25, r * 0.34, 0, 7); g.fill(); g.beginPath(); g.arc(w / 2, y + r * 0.72, r * 0.6, Math.PI, 0); g.fill(); };
  const handset = (x: number, y: number, s: number, col: string) => { g.save(); g.translate(x, y); g.rotate(-0.75); g.fillStyle = col; rr(g, -s, -s * 0.28, s * 2, s * 0.4, s * 0.18); g.fill(); rr(g, -s, -s * 0.2, s * 0.6, s * 0.65, s * 0.18); g.fill(); rr(g, s * 0.4, -s * 0.2, s * 0.6, s * 0.65, s * 0.18); g.fill(); g.restore(); };
  const callButton = (y: number, down: number) => { g.fillStyle = down ? "#111" : "#333"; g.beginPath(); g.arc(w / 2, y, 88 - down * 8, 0, 7); g.fill(); handset(w / 2, y, 40, "#fff"); };
  if (f < B.b3) { // hook: about to call a client back
    person(200, 105);
    g.fillStyle = "#111"; g.font = F(58); g.fillText("Call back", w / 2, 380);
    const calling = f >= 20;
    g.font = F(38); g.fillStyle = "#555"; g.fillText(calling ? "Calling" + ".".repeat(1 + (Math.floor(f / 9) % 3)) : "Missed call", w / 2, 450);
    if (calling) for (let k = 0; k < 3; k++) { const t = ((f - 20 + k * 14) % 42) / 42; g.strokeStyle = `rgba(30,30,30,${1 - t})`; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 680, 90 + t * 110, 0, 7); g.stroke(); }
    callButton(680, f >= 14 && f < 24 ? 1 : 0);
  } else if (f < B.b5) { // callbacks: ring, ring, voicemail, next
    const second = f >= 366;
    person(190, 95);
    g.fillStyle = "#111"; g.font = F(52); g.fillText(second ? "Next one" : "Call back", w / 2, 350);
    if (f >= 343 && !second) {
      const d = seg(f, 343, 353, Easing.out(Easing.back(1.8)));
      g.save(); g.translate(0, (d - 1) * 300);
      g.fillStyle = "#161616"; rr(g, 30, 410, w - 60, 190, 34); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 11; g.beginPath(); g.arc(104, 505, 28, 0, 7); g.stroke(); g.beginPath(); g.arc(184, 505, 28, 0, 7); g.stroke(); g.beginPath(); g.moveTo(104, 533); g.lineTo(184, 533); g.stroke();
      g.fillStyle = "#fff"; g.font = F(46); g.textAlign = "left"; g.fillText("Voicemail", 232, 505); g.restore(); g.textAlign = "center";
    } else {
      g.font = F(40); g.fillStyle = "#444"; g.fillText("Ringing" + ".".repeat(1 + (Math.floor(f / 8) % 3)), w / 2, 430);
      for (const s of [309, 331, 384]) { const t = (f - s) / 18; if (t > 0 && t < 1) { g.strokeStyle = `rgba(20,20,20,${1 - t})`; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, 700, 90 + t * 130, 0, 7); g.stroke(); } }
    }
    callButton(700, f >= 366 && f < 374 ? 1 : 0);
  } else if (f < B.b8) { // sent, nothing, follow up, follow up again
    g.fillStyle = "#222"; g.fillRect(0, 0, w, 110); g.fillStyle = "#fff"; g.font = F(42); g.fillText("Estimate", w / 2, 58);
    const bubble = (y: number, text: string, at: number) => {
      if (f < at) return; const s = seg(f, at, at + 10, Easing.out(Easing.back(1.7)));
      g.save(); g.translate(w - 40, y + 60); g.scale(s, s); g.fillStyle = "#252525"; rr(g, -430, -60, 430, 120, 40); g.fill(); g.fillStyle = "#fff"; g.font = F(34); g.textAlign = "center"; g.fillText(text, -215, 2); g.restore();
      g.fillStyle = "#666"; g.font = F(24); g.textAlign = "right"; if (f > at + 14) g.fillText("Delivered · no reply", w - 46, y + 145); g.textAlign = "center";
    };
    bubble(170, "Here's your estimate", 556);
    bubble(355, "Just following up", 606);
    bubble(540, "Following up again", 650);
    if (f > 682) { g.fillStyle = "#888"; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.3 + 0.7 * Math.max(0, Math.sin(f / 5 - i)); g.beginPath(); g.arc(80 + i * 46, 800, 13, 0, 7); g.fill(); } g.globalAlpha = 1; }
  } else { // after the turn: quiet, then jobs that match the trade
    const dark = g.createLinearGradient(0, 0, 0, h); dark.addColorStop(0, mix("#202020", "#3a2414", warm)); dark.addColorStop(1, "#101010");
    g.fillStyle = dark; g.fillRect(0, 0, w, h);
    const wrench = (x: number, y: number, s: number) => { g.save(); g.translate(x, y); g.rotate(0.75); g.fillStyle = "#fff"; rr(g, -s * 0.18, -s * 0.5, s * 0.36, s * 1.35, s * 0.16); g.fill(); g.beginPath(); g.arc(0, -s * 0.68, s * 0.44, 0, 7); g.fill(); g.fillStyle = C.orange; g.fillRect(-s * 0.14, -s * 1.2, s * 0.28, s * 0.52); g.restore(); };
    const card = (y: number, dx: number, alpha: number, sent: number, press: number) => {
      g.save(); g.globalAlpha = alpha; g.translate(dx, y);
      g.fillStyle = "#f5f5f5"; rr(g, 30, 0, w - 60, 330, 36); g.fill();
      g.fillStyle = C.orange; g.beginPath(); g.arc(122, 94, 62, 0, 7); g.fill(); wrench(122, 98, 52);
      g.textAlign = "left"; g.fillStyle = "#111"; g.font = F(44); g.fillText("New job", 208, 74); g.font = F(27); g.fillStyle = "#555"; g.fillText("Matches your trade", 208, 124);
      g.fillStyle = sent > 0 ? "#222" : C.orange; rr(g, 62 + press * 6, 190 + press * 4, w - 124 - press * 12, 104 - press * 8, 30); g.fill();
      g.fillStyle = "#fff"; g.font = F(36); g.textAlign = "center"; g.fillText(sent > 0 ? "Estimate sent ✓" : "Send estimate", w / 2, 243);
      g.restore();
    };
    g.fillStyle = "#fff"; g.textAlign = "center";
    if (f < V[8] + 8) { g.globalAlpha = warm; g.fillStyle = C.orange; g.beginPath(); g.arc(w / 2, h / 2, 40 + warm * 70 + Math.sin(f / 6) * 8, 0, 7); g.fill(); g.globalAlpha = 1; }
    else {
      g.font = F(40); g.fillStyle = "#fff"; g.fillText("Jobs for you", w / 2, 70);
      const in1 = seg(f, V[8] + 8, V[8] + 30, Easing.out(Easing.cubic)), in2 = seg(f, V[8] + 50, V[8] + 72, Easing.out(Easing.cubic));
      const swipe = seg(f, 1188, 1206, Easing.in(Easing.cubic));
      card(130, (1 - in1) * w, 1, f >= 1158 ? 1 : 0, f >= 1150 && f < 1158 ? 1 : 0);
      if (swipe < 1) card(500, (1 - in2) * w - swipe * w * 1.15, 1 - swipe * 0.5, 0, 0);
    }
  }
}
const Phone: React.FC<{ p: V3; q: THREE.Quaternion; f: number; scale?: number }> = ({ p, q, f, scale = 1 }) => {
  const tex = useCanvasTex(512, 900, (g, w, h) => drawPhone(g, w, h, f));
  return (
    <group position={p} quaternion={q} scale={scale}>
      <Box p={[0, 0, 0]} s={[0.34, 0.6, 0.04]} c="#0c0c0e" rad={0.035} rough={0.35} metal={0.4} />
      <mesh position={[0, 0, 0.0215]}><planeGeometry args={[0.31, 0.545]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

// ---------- dash clock ----------
const CLOCK: V3 = [-0.1, 1.03, -0.74];
const clockText = (f: number) => (f < 9 ? "9:39" : f < 860 ? "9:40" : f < 878 ? "9:58" : f < 896 ? "10:21" : f < 914 ? "10:47" : "11:05");
const Clock: React.FC<{ f: number; p: V3; q: THREE.Quaternion; scale?: number }> = ({ f, p, q, scale = 1 }) => {
  const flips = [9, 860, 878, 896, 914];
  const since = Math.min(...flips.map((a) => (f >= a ? f - a : 999)));
  const tex = useCanvasTex(500, 220, (g, w, h) => {
    g.fillStyle = "#060606"; g.fillRect(0, 0, w, h);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = warmth(f) > 0.5 ? "#ffb070" : "#f4f4f4"; g.font = "900 140px Arial Black, Arial, sans-serif";
    g.translate(w / 2, h / 2 + 4); g.scale(1, since < 8 ? 0.15 + 0.85 * (since / 8) : 1); g.fillText(clockText(f), -22, 0);
    g.font = F(34); g.fillText("PM", 205, 42);
  });
  return (
    <group position={p} quaternion={q} scale={scale}>
      <Box p={[0, 0, -0.045]} s={[0.4, 0.19, 0.09]} c="#1b1b1e" rad={0.04} metal={0.3} rough={0.4} />
      <mesh position={[0, 0, 0.003]}><planeGeometry args={[0.355, 0.156]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

// ---------- cab ----------
const Cab: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box p={[0, -0.05, 0]} s={[3.7, 0.1, 3.6]} c="#141416" />
    {/* dash: top, face, hood over the gauges, vents, glovebox */}
    <Box p={[0, 1.0, -1.17]} s={[3.5, 0.1, 0.62]} c="#323236" rad={0.05} rough={0.55} />
    <Box p={[0, 0.66, -0.99]} s={[3.5, 0.6, 0.22]} c="#222225" rad={0.08} />
    <Box p={[-0.76, 1.08, -1.0]} s={[0.72, 0.13, 0.28]} c="#2c2c30" rad={0.06} />
    {[-0.9, -0.62].map((x) => <group key={x} position={[x, 0.94, -0.86]}><mesh><circleGeometry args={[0.1, 28]} /><meshBasicMaterial color="#0a0a0b" /></mesh><mesh><torusGeometry args={[0.1, 0.008, 8, 32]} /><Mat c="#9a9a9e" m={0.6} r={0.35} /></mesh><Box p={[0.022, 0.025, 0.006]} s={[0.012, 0.085, 0.006]} r={[0, 0, -0.8]} c="#e8e8e8" /></group>)}
    {[-0.3, 0.45, 1.35, -1.45].map((x) => <group key={x}>{[0, 1, 2].map((k) => <Box key={k} p={[x, 0.82 - k * 0.04, -0.872]} s={[0.24, 0.016, 0.03]} c="#6c6c70" metal={0.5} rough={0.4} />)}</group>)}
    <Box p={[0.92, 0.62, -0.87]} s={[0.78, 0.3, 0.03]} c="#2a2a2e" /><Box p={[0.92, 0.72, -0.845]} s={[0.16, 0.03, 0.02]} c="#8d8d92" metal={0.6} />
    {/* centre stack */}
    <Box p={[0.05, 0.42, -0.83]} s={[0.56, 0.5, 0.14]} c="#19191c" rad={0.05} />
    {[-0.1, 0.2].map((x) => <mesh key={x} position={[x, 0.47, -0.745]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.05, 20]} /><Mat c="#b5b5b8" m={0.6} r={0.35} /></mesh>)}
    {/* steering wheel + column */}
    <group position={[-0.76, 0.98, -0.62]} rotation={[-0.5, 0, 0]}>
      <mesh><torusGeometry args={[0.33, 0.034, 14, 48]} /><Mat c="#101012" r={0.45} /></mesh>
      {[Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83].map((a) => <Limb key={a} a={[0, 0, 0]} b={[Math.cos(a + Math.PI) * 0.32, Math.sin(a + Math.PI) * 0.32, 0]} r={0.022} c="#17171a" />)}
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.095, 0.095, 0.07, 24]} /><Mat c="#26262a" /></mesh>
    </group>
    {/* coffee cup, loose papers and a tape measure on the dash */}
    <mesh position={[0.62, 1.16, -1.12]}><cylinderGeometry args={[0.085, 0.07, 0.22, 24]} /><Mat c="#cfcdca" r={0.8} /></mesh>
    <mesh position={[0.62, 1.275, -1.12]}><cylinderGeometry args={[0.092, 0.092, 0.025, 24]} /><Mat c="#1c1c1e" /></mesh>
    <Box p={[1.15, 1.062, -1.17]} s={[0.4, 0.015, 0.3]} r={[0, 0.3, 0]} c="#d8d6d2" />
    <Box p={[1.2, 1.076, -1.14]} s={[0.36, 0.012, 0.27]} r={[0, -0.15, 0]} c="#bebcb8" />
    <Box p={[0.25, 1.1, -1.25]} s={[0.15, 0.1, 0.13]} c="#77777b" rad={0.045} />
    {/* seats */}
    {[-0.76, 0.78].map((x) => <group key={x}>
      <Box p={[x, 0.46, 0.38]} s={[0.78, 0.24, 0.72]} c="#26262a" rad={0.1} rough={0.9} />
      <Box p={[x, 1.02, 0.78]} s={[0.76, 1.0, 0.2]} r={[-0.12, 0, 0]} c="#2c2c30" rad={0.1} rough={0.9} />
      <Box p={[x, x < 0 ? 1.56 : 1.72, 0.86]} s={[0.34, x < 0 ? 0.16 : 0.24, 0.15]} c="#242428" rad={0.07} />
    </group>)}
    {/* tool bag on the passenger seat */}
    <Box p={[0.82, 0.72, 0.28]} s={[0.54, 0.28, 0.34]} c="#505055" rad={0.12} rough={0.95} />
    <mesh position={[0.82, 0.88, 0.28]}><torusGeometry args={[0.15, 0.022, 10, 28, Math.PI]} /><Mat c="#18181a" /></mesh>
    <Limb a={[0.68, 0.84, 0.25]} b={[0.56, 1.08, 0.18]} r={0.02} c="#bdbdc0" />
    <Limb a={[0.92, 0.84, 0.3]} b={[1.02, 1.03, 0.3]} r={0.035} c="#8a8a8e" />
    {/* doors, pillars, roof */}
    {[-1, 1].map((s) => <group key={s}>
      <Box p={[s * 1.74, 0.62, -0.1]} s={[0.12, 1.05, 2.4]} c="#232326" rad={0.04} />
      <Box p={[s * 1.66, 0.96, 0.0]} s={[0.09, 0.07, 1.1]} c="#46464b" />
      <Limb a={[s * 1.68, 1.08, -1.46]} b={[s * 1.58, 2.5, -0.8]} r={0.075} c="#222225" />
      <Limb a={[s * 1.72, 1.1, 0.9]} b={[s * 1.66, 2.52, 0.8]} r={0.09} c="#1d1d20" />
    </group>)}
    <Box p={[0, 2.6, 0.15]} s={[3.6, 0.14, 1.95]} c="#252528" rad={0.06} />
    <Box p={[0, 2.5, -0.79]} s={[3.4, 0.1, 0.16]} c="#1b1b1e" />
    {/* driver side window: night, a far streetlight, snow on the sill */}
    <group position={[-1.665, 1.66, -0.18]} rotation={[0, Math.PI / 2, 0]}>
      <Box p={[0, 0, -0.02]} s={[1.42, 0.98, 0.02]} c="#55555b" />
      <mesh><planeGeometry args={[1.32, 0.88]} /><meshBasicMaterial color="#1c212b" /></mesh>
      <Glow pos={[-0.32, 0.2, 0.03]} size={0.55} color="#ffffff" opacity={0.7} />
      <mesh position={[-0.32, 0.2, 0.012]}><circleGeometry args={[0.035, 20]} /><meshBasicMaterial color="#ffffff" /></mesh>
      <Box p={[-0.32, -0.13, 0.008]} s={[0.018, 0.62, 0.004]} c="#050506" />
      {Array.from({ length: 34 }).map((_, i) => <mesh key={i} position={[(rnd(i + 300) - 0.5) * 1.28, 0.43 - ((rnd(i + 340) * 0.86 + f * (0.0022 + rnd(i + 380) * 0.002)) % 0.86), 0.014]}><circleGeometry args={[0.007 + rnd(i + 410) * 0.008, 8]} /><meshBasicMaterial color="#e8e8ee" /></mesh>)}
      <Box p={[0, -0.45, 0.03]} s={[1.3, 0.07, 0.04]} c="#cfcfd5" rad={0.03} />
    </group>
    {/* visors, mirror, dome light */}
    {[-0.85, 0.85].map((x) => <Box key={x} p={[x, 2.45, -0.66]} s={[0.75, 0.05, 0.22]} r={[0.25, 0, 0]} c="#303034" />)}
    <Limb a={[0.06, 2.47, -0.84]} b={[0.06, 2.3, -0.86]} r={0.016} c="#222" />
    <Box p={[0.06, 2.26, -0.86]} s={[0.44, 0.13, 0.07]} c="#141416" metal={0.4} />
    <mesh position={[-0.55, 2.52, -0.2]}><boxGeometry args={[0.32, 0.02, 0.2]} /><meshBasicMaterial color={f >= B.b4 && f < B.b5 ? "#ffffff" : "#4c4c50"} /></mesh>
  </group>
);

// ---------- windshield: fog, flakes, wipers ----------
const WS_P: V3 = [0, 1.775, -1.19], WS_R: V3 = [0.43, 0, 0];
const Windshield: React.FC<{ f: number }> = ({ f }) => {
  const fog = seg(f, 110, 235) * (1 - 0.35 * seg(f, B.b5, B.b5 + 40)) * (1 - seg(f, 1030, 1105));
  const wipe = f >= 662 && f < 700 ? Math.sin(((f - 662) / 38) * Math.PI) : 0;
  const swept = seg(f, 662, 681) * (1 - seg(f, 700, 760));
  const tex = useCanvasTex(640, 300, (g, w, h) => {
    const edge = (x: number, y: number, r: number, a: number) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(215,215,218,${a})`); gr.addColorStop(1, "rgba(215,215,218,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    if (fog > 0.01) {
      for (let i = 0; i < 70; i++) {
        const side = i % 3; const t = rnd(i);
        const x = side === 0 ? t * w : side === 1 ? (i % 2 ? w * 0.1 * rnd(i + 2) : w - w * 0.1 * rnd(i + 2)) : t * w;
        const y = side === 0 ? h - rnd(i + 4) * h * 0.22 * fog : side === 1 ? rnd(i + 7) * h : rnd(i + 8) * h * 0.14;
        edge(x + Math.sin(f / 40 + i) * 5, y, (50 + rnd(i + 1) * 85) * (0.35 + fog), 0.5 * fog);
      }
      g.fillStyle = `rgba(200,200,204,${0.2 * fog})`; g.fillRect(0, 0, w, h);
    }
    // snow caught on the glass
    for (let i = 0; i < 130; i++) {
      const born = rnd(i + 20) * 520 - 420; if (f < born) continue;
      const x = rnd(i + 31) * w, y = rnd(i + 57) * h;
      const d = Math.hypot(x - w * 0.28, y - h);
      if (swept > 0.3 && d < h * 1.02) continue;
      g.fillStyle = `rgba(255,255,255,${0.25 + rnd(i + 3) * 0.4})`; g.beginPath(); g.arc(x, y, 1.2 + rnd(i + 5) * 2.4, 0, 7); g.fill();
    }
  });
  return (
    <group>
      <mesh position={WS_P} rotation={WS_R}><planeGeometry args={[3.3, 1.55]} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>
      <group position={[0, 1.775, -1.17]} rotation={WS_R}>
        {[-0.86, 0.45].map((x) => (
          <group key={x} position={[x, -0.7, 0.02]} rotation={[0, 0, 1.45 - wipe * 1.35]}>
            <Box p={[0.4, 0, 0]} s={[0.8, 0.018, 0.02]} c="#0a0a0b" /><Box p={[0.55, 0.026, 0]} s={[0.6, 0.032, 0.015]} c="#050506" />
          </group>
        ))}
      </group>
    </group>
  );
};

// ---------- the house ahead ----------
const WIN: V3 = [0.55, 1.55, -8.93];
function drawWindow(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  const warm = warmth(f);
  const wall = g.createRadialGradient(w * 0.62, h * 0.22, 20, w / 2, h / 2, w * 0.8);
  wall.addColorStop(0, mix("#ffffff", "#ffd9a8", warm)); wall.addColorStop(1, mix("#7e7e80", "#c25a14", warm));
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  g.fillStyle = "#2b2b2d"; // pendant lamp
  g.fillRect(w * 0.615, 0, 8, h * 0.13); g.beginPath(); g.moveTo(w * 0.54, h * 0.23); g.quadraticCurveTo(w * 0.62, h * 0.05, w * 0.70, h * 0.23); g.fill();
  g.fillStyle = "rgba(40,40,42,.8)"; g.fillRect(w * 0.06, h * 0.18, w * 0.26, 14); for (let i = 0; i < 4; i++) { rr(g, w * 0.08 + i * 55, h * 0.18 - 46 - (i % 2) * 14, 38, 46 + (i % 2) * 14, 8); g.fill(); }
  // table
  g.fillStyle = "#2a2a2c"; g.fillRect(0, h * 0.72, w, 36); g.fillStyle = "#454548"; g.fillRect(0, h * 0.72 + 36, w, h);
  // the one plate waiting
  const cx = w * 0.4, py = h * 0.70;
  g.fillStyle = "#f6f6f6"; g.beginPath(); g.ellipse(cx, py, 150, 30, 0, 0, 7); g.fill(); g.strokeStyle = "#1e1e20"; g.lineWidth = 6; g.stroke();
  g.fillStyle = "#6a6a6d"; g.beginPath(); g.ellipse(cx - 45, py - 20, 56, 30, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#9a9a9d"; g.beginPath(); g.ellipse(cx + 38, py - 12, 66, 24, 0, Math.PI, 0); g.fill();
  for (let i = 0; i < 7; i++) { g.fillStyle = "#4a4a4d"; g.beginPath(); g.arc(cx + 15 + i * 13, py - 14 - (i % 3) * 7, 9, 0, 7); g.fill(); }
  g.fillStyle = "#222"; g.fillRect(cx - 200, py - 4, 10, 42); g.fillRect(cx + 190, py - 4, 10, 42);
  // steam, fading away to nothing
  const steam = 1 - seg(f, 250, 735);
  if (steam > 0.02) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(40,40,44,${0.55 * steam})`; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 14; i++) { const yy = py - 50 - i * 11 * (0.5 + steam * 0.5); const xx = cx - 70 + k * 70 + Math.sin(i * 0.7 - f / 7 + k * 2) * 17; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  // partner comes in and puts a second plate over the supper
  const enter = seg(f, 748, 778), down = seg(f, 772, 800), leave = seg(f, 808, 840);
  if (enter > 0 && f < 960) {
    const bx = w * 1.17 - enter * w * 0.31 + leave * w * 0.32;
    g.fillStyle = "#19191b";
    g.beginPath(); g.arc(bx, h * 0.31, 66, 0, 7); g.fill();
    g.beginPath(); g.arc(bx + 40, h * 0.25, 34, 0, 7); g.fill();
    g.beginPath(); g.moveTo(bx - 95, h * 0.72); g.quadraticCurveTo(bx - 100, h * 0.40, bx, h * 0.41); g.quadraticCurveTo(bx + 110, h * 0.42, bx + 110, h * 0.72); g.fill();
    const hx = lerp(bx - 100, cx + 20, seg(f, 758, 778)), hy = lerp(h * 0.50, py - 78, down);
    const hx2 = leave > 0 ? lerp(cx + 20, bx - 90, leave) : hx, hy2 = leave > 0 ? lerp(py - 78, h * 0.55, leave) : hy;
    g.strokeStyle = "#19191b"; g.lineWidth = 46; g.lineJoin = "round"; g.beginPath(); g.moveTo(bx - 55, h * 0.47); g.quadraticCurveTo(bx - 150, h * 0.64, hx2, hy2 - 8); g.stroke();
    g.beginPath(); g.arc(hx2, hy2 - 8, 30, 0, 7); g.fill();
  }
  if (f >= 768 && f < 1600) { // the cover plate
    const y = lerp(h * 0.45, py - 28, down);
    const x = lerp(w * 0.62, cx, seg(f, 758, 780));
    g.fillStyle = "#dcdcde"; g.beginPath(); g.ellipse(x, y, 148, 46, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x, y, 148, 20, 0, 0, Math.PI); g.fill(); g.strokeStyle = "#1e1e20"; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, 148, 46, 0, Math.PI, 0); g.stroke(); g.beginPath(); g.ellipse(x, y, 148, 20, 0, 0, Math.PI); g.stroke();
  }
  // window bars
  g.fillStyle = "#101012"; g.fillRect(w / 2 - 8, 0, 16, h * 0.04); g.fillRect(w * 0.5 - 6, 0, 12, 0);
}
const KitchenWindow: React.FC<{ f: number }> = ({ f }) => {
  const tex = useCanvasTex(900, 720, (g, w, h) => drawWindow(g, w, h, f));
  const warm = warmth(f);
  return (
    <group position={WIN}>
      <Box p={[0, 0, -0.06]} s={[2.4, 1.97, 0.1]} c="#c9c9cc" />
      <mesh position={[0, 0, 0.0]}><planeGeometry args={[2.22, 1.78]} /><meshBasicMaterial map={tex} toneMapped={false} fog={false} /></mesh>
      <Box p={[0, 0.5, 0.03]} s={[2.22, 0.035, 0.04]} c="#b5b5b8" />
      <Box p={[0, -1.04, 0.12]} s={[2.6, 0.14, 0.34]} c="#e4e4e8" rad={0.06} />
      <Glow pos={[0, 0, 0.3]} size={4.6} color={mix("#bbbbbb", C.orange, warm)} opacity={0.2 + warm * 0.15} />
    </group>
  );
};
const House: React.FC<{ f: number }> = ({ f }) => {
  const porch = f < 741 ? 1 : f < 745 ? 0.5 : seg(f, 972, 994);
  const warm = warmth(f);
  return (
    <group>
      {/* driveway and snow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, -8]}><planeGeometry args={[40, 20]} /><Mat c="#9c9ca2" r={0.95} /></mesh>
      {[-0.95, 0.95].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.44, -5.2]}><planeGeometry args={[0.45, 8]} /><Mat c="#55555b" r={1} /></mesh>)}
      {[[-3.6, -5.5, 1.3], [3.4, -4.6, 1.1], [-4.6, -8.2, 1.6], [4.3, -7.8, 1.5], [-2.6, -8.7, 0.7]].map(([x, z, s], i) => <Ball key={i} p={[x, -0.55, z]} s={[s, s * 0.42, s * 0.8]} c="#c9c9cf" r={0.95} />)}
      {/* walls, siding, roof with snow */}
      <Box p={[0, 1.5, -9.4]} s={[9.2, 4.0, 0.7]} c="#37373b" />
      {Array.from({ length: 15 }).map((_, i) => <Box key={i} p={[0, -0.25 + i * 0.25, -9.035]} s={[9.2, 0.025, 0.02]} c="#202023" />)}
      <Box p={[0, 3.72, -9.1]} s={[10, 0.42, 1.5]} c="#17171a" r={[0.12, 0, 0]} />
      <Box p={[0, 3.98, -9.1]} s={[10.1, 0.2, 1.55]} c="#d2d2d8" r={[0.12, 0, 0]} rad={0.09} />
      <mesh position={[-1.2, 4.35, -9.6]} rotation={[0, 0, 0]} scale={[3.2, 1, 0.5]}><coneGeometry args={[1, 1.1, 4]} /><Mat c="#222226" /></mesh>
      <Box p={[2.9, 4.5, -9.7]} s={[0.45, 1.1, 0.45]} c="#2a2a2e" />
      {/* front door + step */}
      <Box p={[-1.62, 0.72, -9.0]} s={[1.0, 2.35, 0.1]} c="#1d1d20" />
      <Box p={[-1.62, 1.45, -8.94]} s={[0.46, 0.42, 0.03]} c="#6d6d72" />
      <Ball p={[-1.28, 0.7, -8.93]} s={0.05} c="#d8d8da" />
      <Box p={[-1.62, -0.38, -8.65]} s={[1.5, 0.18, 0.7]} c="#b7b7bd" />
      {/* porch light */}
      <group position={[-0.87, 1.92, -8.92]}>
        <Box p={[0, 0.16, 0.05]} s={[0.24, 0.07, 0.18]} c="#111113" />
        <mesh position={[0, 0, 0.1]}><sphereGeometry args={[0.115, 20, 16]} /><meshBasicMaterial color={porch > 0.5 ? mix("#ffffff", "#ffb066", warm) : "#2c2c30"} fog={false} /></mesh>
        {porch > 0.01 ? <><Glow pos={[0, 0, 0.25]} size={2.0} color={mix("#ffffff", C.orange, warm)} opacity={0.75 * porch} /><pointLight position={[0, -0.1, 0.7]} intensity={5 * porch} distance={5} color={mix("#ffffff", "#ff8a2a", warm)} /></> : null}
      </group>
      <KitchenWindow f={f} />
      {/* under the window: drifts, a split-log stack and the snow shovel by the door */}
      {[[0.2, -0.5, -8.6, 1.0, 0.36], [1.55, -0.48, -8.55, 0.8, 0.42], [-0.7, -0.52, -8.45, 0.6, 0.26], [-2.7, -0.5, -8.6, 0.9, 0.4]].map(([x, y, z, rx, ry], i) => <Ball key={"d" + i} p={[x, y, z]} s={[rx, ry, 0.42]} c="#cfcfd6" r={0.95} />)}
      {/* a bench under the window with snow along it */}
      <group position={[1.15, 0, -8.72]}>
        {[0.02, 0.3].map((y) => <Box key={y} p={[0, 0.12 + y, -0.14]} s={[1.15, 0.12, 0.05]} c="#6a6a70" />)}
        <Box p={[0, -0.02, 0.05]} s={[1.2, 0.08, 0.38]} c="#6a6a70" />
        {[-0.52, 0.52].map((x) => <Box key={x} p={[x, -0.2, 0.05]} s={[0.08, 0.32, 0.34]} c="#2a2a2e" />)}
        <Box p={[0.04, 0.06, 0.07]} s={[1.08, 0.1, 0.34]} c="#dcdce2" rad={0.05} />
        <Box p={[0, 0.51, -0.14]} s={[1.1, 0.07, 0.09]} c="#dcdce2" rad={0.035} />
      </group>
      <Limb a={[-0.3, -0.05, -8.62]} b={[-0.46, 1.0, -8.95]} r={0.028} c="#9d9da2" />
      <Box p={[-0.28, -0.14, -8.58]} s={[0.36, 0.34, 0.06]} r={[-0.3, 0, 0.15]} c="#26262a" />
      <pointLight position={[0.55, 0.9, -7.8]} intensity={6} distance={6} color={mix("#e8e8e8", "#ff8a2a", warm)} />
      {/* dark upstairs window, fence, bare tree */}
      <Box p={[2.85, 2.75, -9.02]} s={[0.9, 0.6, 0.05]} c="#0e0e11" metal={0.5} rough={0.3} />
      {Array.from({ length: 9 }).map((_, i) => <group key={i}><Box p={[2.4 + i * 0.4, 0.0, -7.2]} s={[0.16, 0.95, 0.08]} c="#26262a" /><Ball p={[2.4 + i * 0.4, 0.5, -7.2]} s={[0.12, 0.07, 0.09]} c="#d5d5da" /></group>)}
      <group position={[-3.15, -0.45, -7.4]}>
        <Limb a={[0, 0, 0]} b={[0.05, 2.1, 0]} r={0.13} c="#151517" />
        {[[0.05, 1.4, 0.8, 2.4], [0.05, 1.8, -0.7, 2.8], [0.05, 2.1, 0.35, 3.3], [0.45, 1.9, 0.95, 2.1], [-0.35, 2.3, -0.85, 2.35]].map((b, i) => <Limb key={i} a={[b[0], b[1], 0]} b={[b[2], b[3], 0]} r={0.045} c="#151517" />)}
      </group>
    </group>
  );
};
const Snowfall: React.FC<{ f: number; zMin: number; zMax: number; n?: number }> = ({ f, zMin, zMax, n = 150 }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => {
      const y = 4.6 - ((rnd(i) * 5.2 + f * (0.011 + rnd(i + 2) * 0.012)) % 5.2);
      return <mesh key={i} position={[(rnd(i + 5) - 0.5) * 10 + Math.sin(f / 30 + i) * 0.12, y, lerp(zMin, zMax, rnd(i + 11))]} scale={0.012 + rnd(i + 13) * 0.016}><sphereGeometry args={[1, 6, 6]} /><meshBasicMaterial color="#e9e9ee" transparent opacity={0.85} /></mesh>;
    })}
  </group>
);

// ---------- paper things ----------
function drawClipboard(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  g.fillStyle = "#e8e6e2"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#1c1c1e"; g.font = F(56); g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("CALL BACK", 40, 70);
  for (let i = 0; i < 6; i++) {
    const y = 175 + i * 105;
    g.strokeStyle = "#1c1c1e"; g.lineWidth = 6; g.strokeRect(40, y - 22, 44, 44);
    g.strokeStyle = "#55555a"; g.lineWidth = 13; g.lineCap = "round"; g.beginPath(); g.moveTo(120, y); g.lineTo(120 + 220 + rnd(i) * 170, y); g.stroke();
    const struck = i < 2 ? 1 : i === 2 ? seg(f, 351, 364) : 0;
    if (struck > 0) { g.strokeStyle = "#101012"; g.lineWidth = 11; g.beginPath(); g.moveTo(105, y + 8); g.lineTo(105 + struck * 400, y - 12); g.stroke(); }
  }
}
function drawNotepad(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  g.fillStyle = "#e9e7e3"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#222"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(50 + i * 68, 26, 11, 0, 7); g.fill(); }
  g.strokeStyle = "#b9b7b3"; g.lineWidth = 3; for (let y = 150; y < h; y += 90) { g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); }
  g.fillStyle = "#222"; g.font = F(52); g.textAlign = "left"; g.fillText("PRICE ???", 40, 100);
  const p = Math.max(0, Math.min(1, (f - B.b4 + 14) / 130));
  g.lineCap = "round"; g.strokeStyle = "#2a2a2d"; g.lineWidth = 7;
  for (let row = 0; row < 5; row++) {
    const t = Math.max(0, Math.min(1, p * 5.2 - row)); if (t <= 0) continue;
    const y = 190 + row * 90; g.beginPath();
    for (let i = 0; i <= 90 * t; i++) { const x = 50 + i * 5.6; const yy = y + Math.sin(i * 0.9 + row * 3) * 17 * rnd(i + row * 40) + Math.sin(i * 0.37) * 9; i && i % 22 ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
    if (row < 4 && t > 0.97) { g.lineWidth = 10; g.beginPath(); g.moveTo(40, y + 16); for (let k = 1; k < 9; k++) g.lineTo(40 + k * 68, y + (k % 2 ? -22 : 18)); g.stroke(); g.lineWidth = 7; }
  }
}
function drawInvoice(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  g.fillStyle = "#f1efeb"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#17171a"; g.fillRect(0, 0, w, 130); g.fillStyle = "#fff"; g.font = F(70); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("INVOICE", 44, 68);
  g.fillStyle = "#8b8985"; for (let i = 0; i < 3; i++) { rr(g, 44, 185 + i * 62, 240 + rnd(i + 70) * 250, 20, 10); g.fill(); }
  const pulse = 0.5 + 0.5 * Math.sin(f / 6);
  g.fillStyle = `rgba(0,0,0,${0.07 + pulse * 0.1})`; rr(g, 24, 395, w - 48, 200, 24); g.fill();
  g.fillStyle = "#111"; g.font = F(62); g.fillText("HOURS", 52, 450);
  g.strokeStyle = "#111"; g.lineWidth = 7; g.setLineDash([]); g.beginPath(); g.moveTo(52, 560); g.lineTo(w - 52, 560); g.stroke();
  if (Math.floor(f / 12) % 2) g.fillRect(64, 488, 8, 58);
  g.fillStyle = "#8b8985"; for (let i = 0; i < 2; i++) { rr(g, 44, 650 + i * 62, 380, 20, 10); g.fill(); }
}
const Paper: React.FC<{ p: V3; q: THREE.Quaternion; w: number; h: number; draw: (g: CanvasRenderingContext2D, w: number, h: number, f: number) => void; f: number; px?: [number, number]; board?: boolean }> = ({ p, q, w, h, draw, f, px = [640, 800], board = true }) => {
  const tex = useCanvasTex(px[0], px[1], (g, cw, ch) => draw(g, cw, ch, f));
  return (
    <group position={p} quaternion={q}>
      {board ? <Box p={[0, 0.012, -0.022]} s={[w + 0.07, h + 0.1, 0.03]} c="#3d3d41" rad={0.03} /> : null}
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} color="#d0d0d0" toneMapped={false} /></mesh>
      {board ? <Box p={[0, h / 2 + 0.018, 0.012]} s={[w * 0.42, 0.07, 0.035]} c="#a9a9ad" metal={0.7} rough={0.35} /> : null}
    </group>
  );
};
/** a stubby pencil from eraser to tip; snaps in two at frame `snap` */
const Pencil: React.FC<{ tip: V3; end: V3; broke?: number }> = ({ tip, end, broke = 0 }) => {
  const mid = lerp3(tip, end, 0.45);
  const off: V3 = broke ? [-0.13 * broke, 0.1 * Math.sin(broke * Math.PI) + 0.012 * broke, -0.13 * broke] : [0, 0, 0];
  const add = (a: V3): V3 => [a[0] + off[0], a[1] + off[1] - broke * broke * 0.02, a[2] + off[2]];
  const tipDir = new THREE.Vector3(...tip).sub(new THREE.Vector3(...mid)).normalize();
  return (
    <group>
      <Limb a={mid} b={end} r={0.019} c="#4a4a4f" />
      <Ball p={end} s={0.024} c="#d8d8d8" />
      <group>
        <Limb a={add(mid)} b={add(lerp3(mid, tip, 0.72))} r={0.019} c="#4a4a4f" />
        <mesh position={add(lerp3(mid, tip, 0.88))} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipDir)}><coneGeometry args={[0.022, 0.075, 12]} /><Mat c="#e4ded4" /></mesh>
      </group>
    </group>
  );
};

// ---------- the van seen from the driveway (last beat) ----------
const VanOutside: React.FC<{ f: number }> = ({ f }) => (
  <group position={[-0.55, -0.45, -3.4]} rotation={[0, 0.42, 0]}>
    <Box p={[0, 1.2, 0]} s={[1.75, 1.55, 2.9]} c="#4b4b51" rad={0.22} rough={0.4} metal={0.35} />
    <Box p={[0, 2.01, 0]} s={[1.62, 0.13, 2.6]} c="#e2e2e7" rad={0.06} />
    {[-0.5, 0.5].map((x) => <Limb key={x} a={[x, 2.18, -1.1]} b={[x, 2.18, 1.1]} r={0.035} c="#222226" />)}
    {[-0.35, 0, 0.35].map((z) => <Limb key={z} a={[-0.5, 2.19, z * 2]} b={[0.5, 2.19, z * 2]} r={0.025} c="#222226" />)}
    {/* rear doors */}
    {[-0.41, 0.41].map((x) => <group key={x}><Box p={[x, 1.58, 1.455]} s={[0.64, 0.5, 0.03]} c="#101013" metal={0.6} rough={0.2} /><Box p={[x * 0.12, 1.1, 1.47]} s={[0.04, 0.2, 0.03]} c="#cfcfd3" metal={0.7} /></group>)}
    <Box p={[0, 1.2, 1.458]} s={[0.018, 1.4, 0.015]} c="#17171a" />
    {[-0.79, 0.79].map((x) => <group key={x}><Box p={[x, 0.97, 1.455]} s={[0.11, 0.34, 0.05]} c="#8d8d92" /></group>)}
    <Box p={[0, 0.44, 1.48]} s={[1.8, 0.2, 0.18]} c="#1b1b1e" />
    {/* side windows and wheels */}
    <Box p={[0.885, 1.55, -0.85]} s={[0.03, 0.55, 0.8]} c="#131316" metal={0.6} rough={0.2} />
    {[-0.86, 0.86].map((x) => [-0.95, 0.9].map((z) => <group key={x + "" + z} position={[x, 0.33, z]} rotation={[0, 0, Math.PI / 2]}><mesh><cylinderGeometry args={[0.34, 0.34, 0.22, 28]} /><Mat c="#111113" r={0.9} /></mesh><mesh><cylinderGeometry args={[0.15, 0.15, 0.235, 20]} /><Mat c="#9b9ba0" m={0.6} r={0.35} /></mesh></group>))}
    {/* the phone glow through the rear window */}
    <Glow pos={[-0.4, 1.55, 1.52]} size={0.75} color={C.orange} opacity={0.75 + Math.sin(f / 7) * 0.15} />
    <pointLight position={[-0.4, 1.6, 1.9]} intensity={1.6} distance={3} color="#ff8a2a" />
  </group>
);

// ---------- camera ----------
type Shot = { a: number; b: number; p0: V3; t0: V3; p1: V3; t1: V3; fov: number; fov1?: number };
const SHOTS: Shot[] = [
  { a: 0, b: B.b2, p0: [1.22, 1.9, -0.76], t0: [-0.4, 1.64, -0.18], p1: [1.04, 1.87, -0.76], t1: [-0.44, 1.69, -0.15], fov: 54, fov1: 51 },
  { a: B.b2, b: B.b3, p0: [0.24, 1.96, -0.93], t0: [0.45, 1.62, -6], p1: [-0.22, 2.2, 2.2], t1: [0.0, 1.55, -4], fov: 50, fov1: 54 },
  { a: B.b3, b: B.b4, p0: [-0.19, 1.95, 0.96], t0: [-0.25, 1.36, -0.65], p1: [-0.22, 1.9, 0.82], t1: [-0.26, 1.38, -0.7], fov: 50 },
  { a: B.b4, b: B.b5, p0: [-0.55, 2.28, 0.55], t0: [-0.7, 1.15, -0.5], p1: [-0.72, 2.06, 0.34], t1: [-0.72, 0.86, -0.28], fov: 50, fov1: 46 },
  { a: B.b5, b: B.b6, p0: [-0.22, 1.72, 0.62], t0: [-0.2, 1.57, -0.8], p1: [-0.18, 1.74, 0.46], t1: [-0.2, 1.58, -0.8], fov: 47 },
  { a: B.b6, b: 748, p0: [0.1, 1.95, 0.6], t0: [0, 1.52, -6], p1: [-0.02, 1.7, -2.45], t1: [-0.05, 1.5, -9], fov: 50, fov1: 48 },
  { a: 748, b: B.b7, p0: [-0.02, 1.7, -2.45], t0: [-0.05, 1.5, -9], p1: [0.42, 1.55, -4.15], t1: [0.42, 1.42, -9], fov: 48, fov1: 44 },
  { a: B.b7, b: B.b8, p0: [-0.08, 1.98, 0.66], t0: [-0.22, 1.02, -0.62], p1: [-0.14, 1.86, 0.5], t1: [-0.2, 1.04, -0.64], fov: 52, fov1: 50 },
  { a: B.b8, b: B.b9, p0: [0.12, 2.08, 1.4], t0: [-0.25, 1.38, -2.2], p1: [0.18, 2.18, 1.85], t1: [-0.12, 1.42, -3], fov: 54 },
  { a: B.b9, b: B.b10, p0: [-0.24, 1.72, 0.62], t0: [-0.2, 1.55, -0.8], p1: [-0.2, 1.72, 0.42], t1: [-0.2, 1.57, -0.8], fov: 47 },
  { a: B.b10, b: B.b11, p0: [-0.06, 1.7, 0.44], t0: [-0.22, 1.54, -0.8], p1: [-0.18, 1.69, 0.3], t1: [-0.21, 1.54, -0.8], fov: 47 },
  { a: B.b11, b: B.ext, p0: [1.16, 1.94, -0.8], t0: [-0.5, 1.6, -0.14], p1: [1.0, 1.9, -0.82], t1: [-0.52, 1.62, -0.12], fov: 54 },
  { a: B.ext, b: B.total + 1, p0: [0.55, 1.75, 2.6], t0: [-0.05, 1.25, -5], p1: [0.2, 2.15, 4.1], t1: [-0.05, 1.3, -5], fov: 48 },
];
const Cam: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const t = seg(f, s.a, s.b, Easing.inOut(Easing.sin));
  // the push through the windshield starts moving right away and lands before the plate is covered
  const tt = s.a === B.b6 ? seg(f, s.a, 736) : s.a === 748 ? seg(f, 750, 776) * 0.9 + seg(f, 776, s.b) * 0.1 : s.a === B.b2 ? seg(f, s.a, 215) : t;
  const p = lerp3(s.p0, s.p1, tt), tg = lerp3(s.t0, s.t1, tt);
  const jolt = (f >= 529 && f < 537) ? (rnd(f) - 0.5) * 0.012 : 0;
  camera.position.set(p[0] + jolt, p[1] + jolt, p[2]); camera.lookAt(...tg);
  const pc = camera as THREE.PerspectiveCamera; pc.fov = lerp(s.fov, s.fov1 ?? s.fov, tt); pc.near = 0.05; pc.updateProjectionMatrix();
  (scene as any).environmentIntensity = 0.28;
  return null;
};

// ---------- what the pro is doing, beat by beat ----------
const MOUNT: V3 = [-0.2, 1.46, -0.8];
const World: React.FC = () => {
  const f = useCurrentFrame();
  const warm = warmth(f);
  const outside = f >= B.ext;
  const breath = Math.sin(f / 16) * 0.008;
  const lightCol = mix("#dfe4ea", "#ff8a2a", warm);
  const shot = f < B.b2 ? 1 : f < B.b3 ? 2 : f < B.b4 ? 3 : f < B.b5 ? 4 : f < B.b6 ? 5 : f < B.b7 ? 6 : f < B.b8 ? 7 : f < B.b9 ? 8 : f < B.b10 ? 9 : f < B.b11 ? 10 : 11;
  const mounted = shot !== 1 && shot !== 4 && shot !== 7 && shot !== 11;
  const camAt: V3 = shot === 10 ? [-0.14, 1.7, 0.37] : [-0.22, 1.72, 0.55];
  const mountQ = facing(MOUNT, shot === 2 || shot === 8 ? [-0.5, 1.7, 0.5] : shot === 11 ? [0.8, 1.8, -0.2] : camAt);
  const ring = (shot === 3) && ((f >= 309 && f < 322) || (f >= 331 && f < 343) || (f >= 384 && f < 397)) ? Math.sin(f * 2.6) * 0.006 : 0;

  return (
    <group>
      <Cam f={f} />
      <House f={f} />
      <Snowfall f={f} zMin={-8.6} zMax={outside ? 2 : -1.9} n={outside ? 200 : 140} />
      <directionalLight position={[-5, 4, -3]} intensity={0.55} color="#cfd6e4" />
      {outside ? <VanOutside f={f} /> : (
        <group>
          <Cab f={f} />
          <Windshield f={f} />
          {/* the dash clock */}
          {shot === 9 || shot === 10 ? null : shot === 7 ? <Clock f={f} p={[-0.2, 1.235, -0.76]} q={facing([-0.2, 1.235, -0.76], [-0.12, 1.9, 0.55])} scale={1.3} />
            : shot === 1 ? <Clock f={f} p={[-0.2, 1.19, -0.47]} q={facing([-0.2, 1.19, -0.47], [0.95, 1.82, -0.72])} scale={1} />
              : <Clock f={f} p={CLOCK} q={facing(CLOCK, [-0.35, 1.6, 0.5])} />}
          {mounted ? <group>
            <Limb a={[MOUNT[0], 1.04, -0.92]} b={[MOUNT[0], MOUNT[1] - 0.12, MOUNT[2] - 0.05]} r={0.025} c="#101012" />
            <Box p={[MOUNT[0], 1.065, -0.92]} s={[0.17, 0.05, 0.15]} c="#141416" />
            <Phone p={[MOUNT[0] + ring, MOUNT[1], MOUNT[2]]} q={mountQ} f={f} />
          </group> : null}
          <pointLight position={[MOUNT[0], MOUNT[1], MOUNT[2] + 0.24]} intensity={shot === 11 ? 0.25 : mounted ? 0.55 + warm * (0.8 + 0.8 * seg(f, 962, 1000) * (1 - seg(f, 1010, 1060))) : 0} distance={3.2} color={lightCol} />
          {warm > 0 && shot !== 11 ? <Glow pos={[MOUNT[0], MOUNT[1], MOUNT[2] - 0.06]} size={0.7 + warm * 0.5 + (shot === 8 ? seg(f, 962, 1004) * 1.0 : 0)} color={C.orange} opacity={0.5 * warm} /> : null}
          {/* cool moonlight and a low fill so the cab keeps its shape */}
          <pointLight position={[1.4, 2.2, 0.1]} intensity={0.55} distance={4} color={mix("#cfd8ea", "#ffd2a8", warm * 0.5)} />

          {shot === 1 ? <Hook f={f} breath={breath} /> : null}
          {shot === 2 || shot === 8 ? <group>
            <Torso breath={breath} />
            <Head f={f} yaw={shot === 2 ? -0.18 + Math.sin(f / 40) * 0.05 : -0.25} pitch={shot === 2 ? -0.16 : lerp(-0.2, 0.05, seg(f, 950, 990))} lids={shot === 2 ? 0.55 : 0} smile={warm} />
            <Arm s={SH_L} w={[-0.98, 1.1, -0.43]} pole={[-1.6, 0.9, 0.2]} />
            <Glove p={[-0.98, 1.1, -0.43]} q={quatY([0.1, 0.5, -0.8], [0, -1, -0.3])} side={1} curl={0.9} />
            <Arm s={SH_R} w={[-0.5, 0.88, -0.14]} pole={[-0.1, 0.9, 0.4]} />
            <Glove p={[-0.5, 0.88, -0.14]} q={quatY([0, -0.1, -1], [0, -1, 0])} side={-1} curl={0.4} />
          </group> : null}
          {shot === 3 ? <Callbacks f={f} /> : null}
          {shot === 4 ? <Quoting f={f} /> : null}
          {shot === 7 ? <Invoice f={f} /> : null}
          {shot === 9 || shot === 10 ? <Thumbing f={f} /> : null}
          {shot === 11 ? <Wallet f={f} breath={breath} /> : null}
        </group>
      )}
    </group>
  );
};

const Hook: React.FC<{ f: number; breath: number }> = ({ f, breath }) => {
  const p: V3 = [-0.3, 1.38 + Math.sin(f / 14) * 0.006, -0.17];
  const q = facing(p, [0.45, 1.95, -0.55]);
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  // gloved thumb comes down on the call button, then lifts a little
  const press = seg(f, 2, 15, Easing.in(Easing.cubic)) * (1 - 0.55 * seg(f, 22, 36));
  const wrist = loc(0.2, -0.33, -0.02);
  const qh = quatY(new THREE.Vector3(...loc(0.07, -0.18, -0.03)).sub(new THREE.Vector3(...wrist)).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3);
  const goal = new THREE.Vector3(...loc(0.015, -0.14, lerp(0.15, 0.045, press))).sub(new THREE.Vector3(...wrist)).applyQuaternion(qh.clone().invert());
  return (
    <group>
      <Torso breath={breath} />
      <Head f={f} yaw={-0.78} pitch={-0.3 - 0.05 * seg(f, 40, 100)} lids={0.5} smile={0} />
      <Phone p={p} q={q} f={f} scale={0.92} />
      <Glove p={wrist} q={qh} side={-1} curl={0.55} thumb={[goal.x, goal.y, goal.z]} />
      <Arm s={SH_R} w={wrist} pole={[0.3, 0.7, 0.4]} />
      <Arm s={SH_L} w={[-0.95, 1.06, -0.42]} pole={[-1.6, 0.9, 0.2]} />
      <Glove p={[-0.95, 1.06, -0.42]} q={quatY([0.1, 0.5, -0.8], [0, -1, -0.3])} side={1} curl={0.9} />
      <pointLight position={[-0.24, 1.56, -0.12]} intensity={0.75 + (f > 13 && f < 20 ? 0.5 : 0)} distance={2.2} color="#e6ecf4" />
      <pointLight position={[-1.45, 2.15, -0.5]} intensity={1.3} distance={2.6} color="#ffffff" />
    </group>
  );
};

/** ring, ring, voicemail: pencil strikes a line, gloved thumb dials the next one */
const Callbacks: React.FC<{ f: number }> = ({ f }) => {
  const cp: V3 = [-0.3, 0.88, -0.38];
  const q = facing(cp, [-0.25, 1.9, 0.5], 0.06);
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [cp[0] + v.x, cp[1] + v.y, cp[2] + v.z]; };
  const s = seg(f, 351, 364);
  const away = seg(f, 247, 268);
  const tip = loc(lerp(-0.16, 0.14, s), -0.0 - s * 0.012, 0.03 + (1 - away) * 0.08 + (f < 340 ? 0.025 + Math.abs(Math.sin(f / 9)) * 0.012 : 0));
  const end: V3 = [tip[0] + 0.12, tip[1] + 0.07, tip[2] + 0.09];
  const handW: V3 = [end[0] + 0.09, end[1] - 0.09, end[2] + 0.1];
  // left hand dials: reaches up to the phone and taps
  const dial = seg(f, 357, 368) * (1 - seg(f, 376, 390));
  const lw: V3 = lerp3([-0.62, 0.93, -0.2], [-0.35, 1.07, -0.62], dial);
  return (
    <group>
      {/* the knee the clipboard rests on */}
      <Limb a={[-0.34, 0.55, 0.5]} b={[-0.31, 0.7, -0.4]} r={0.15} c={JEANS} />
      <Paper p={cp} q={q} w={0.4} h={0.5} draw={drawClipboard} f={f} />
      <Pencil tip={tip} end={end} />
      <Arm s={[0.36, 0.95, 0.55]} w={handW} pole={[0.8, 0.5, 0]} />
      <Glove p={handW} q={quatY([end[0] - handW[0], end[1] - handW[1], end[2] - handW[2]], [-0.5, 0.2, 0.6])} side={1} curl={0.85} thumb={[0.05, 0.17, 0.09]} />
      <Arm s={[-0.9, 0.95, 0.5]} w={lw} pole={[-1.2, 0.5, 0]} />
      <Glove p={lw} q={quatY(lerp3([0.5, 0.7, -0.5], [0.5, 0.85, -0.3], dial), [0.2, 0.3, 1])} side={1} curl={0.8} thumb={lerp3([0.12, 0.14, 0.05], [0.07, 0.26, 0.0], dial)} />
      <pointLight position={[-0.1, 1.5, 0.1]} intensity={0.55} distance={1.6} color="#ffffff" />
    </group>
  );
};

/** working out a price on the knee under the dome light; the stubby pencil snaps */
const Quoting: React.FC<{ f: number }> = ({ f }) => {
  const np: V3 = [-0.72, 0.945, -0.24];
  const q = facing(np, [-0.72, 2.1, 0.22]);
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [np[0] + v.x, np[1] + v.y, np[2] + v.z]; };
  const broke = seg(f, 529, 541, Easing.out(Easing.quad));
  const p = Math.max(0, Math.min(0.999, (f - B.b4 + 14) / 130)) * 5.2;
  const row = Math.min(4, Math.floor(p)), t = p - Math.floor(p);
  const tx = broke > 0 ? -0.02 : -0.14 + t * 0.27 + Math.sin(f * 1.7) * 0.008;
  const ty = 0.125 - row * 0.056 + Math.sin(f * 2.3) * 0.008 * (broke > 0 ? 0 : 1);
  const tip = loc(tx, ty, 0.012);
  const end = loc(tx + 0.155, ty - 0.1, 0.13);
  const hw = loc(tx + 0.25, ty - 0.215, 0.1);
  return (
    <group>
      <Limb a={[-0.74, 0.5, 0.62]} b={[-0.72, 0.64, -0.36]} r={0.19} c={JEANS} />
      <Limb a={[-1.18, 0.45, 0.55]} b={[-1.16, 0.56, -0.38]} r={0.17} c={JEANS} />
      <Paper p={np} q={q} w={0.4} h={0.48} draw={drawNotepad} f={f} px={[640, 768]} />
      <Pencil tip={tip} end={end} broke={broke} />
      <Glove p={hw} q={quatY([end[0] - hw[0], end[1] - hw[1], end[2] - hw[2]], [-0.5, 0.5, 0.5])} side={1} curl={0.85} thumb={[0.05, 0.18, 0.09]} />
      <Arm s={[-0.2, 1.2, 0.72]} w={hw} pole={[0.3, 0.8, 0.2]} r={0.08} />
      <Glove p={loc(-0.34, -0.24, -0.005)} q={quatY(new THREE.Vector3(0.75, 0.65, 0).applyQuaternion(q).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3)} side={-1} curl={0.55} thumb={[-0.085, 0.19, 0.07]} />
      <Arm s={[-1.3, 1.15, 0.72]} w={loc(-0.34, -0.24, -0.005)} pole={[-1.7, 0.7, 0.2]} r={0.08} />
      <spotLight position={[-0.6, 2.46, -0.15]} target-position={np} angle={0.55} penumbra={0.7} intensity={5} distance={4} color="#ffffff" />
      <pointLight position={[-0.7, 1.45, -0.2]} intensity={0.35 + (f % 41 < 3 ? -0.2 : 0)} distance={1.3} />
    </group>
  );
};

const Invoice: React.FC<{ f: number }> = ({ f }) => {
  const slide = seg(f, B.b7, B.b7 + 26, Easing.out(Easing.cubic));
  const base: V3 = [-0.29, 0.85, -0.27];
  const p: V3 = lerp3([0.45, 0.84, -0.22], base, slide);
  const q = facing(p, [-0.14, 1.92, 0.58], lerp(-0.5, 0.05, slide));
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  const hw = loc(0.34, -0.25, 0.0);
  const tap = Math.max(0, Math.sin((f - 870) / 7)) * (f > 870 ? 1 : 0);
  const lw = loc(-0.34, -0.29, 0.02 + tap * 0.01);
  return (
    <group>
      <Limb a={[-0.34, 0.5, 0.55]} b={[-0.32, 0.68, -0.35]} r={0.16} c={JEANS} />
      <Paper p={p} q={q} w={0.42} h={0.52} draw={drawInvoice} f={f} />
      <Arm s={[0.5, 0.95, 0.5]} w={hw} pole={[0.9, 0.5, 0]} />
      <Glove p={hw} q={quatY(new THREE.Vector3(-0.8, 0.5, 0).applyQuaternion(q).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3)} side={1} curl={0.25} thumb={[0.09, 0.17, 0.07]} />
      <Arm s={[-0.95, 0.95, 0.52]} w={lw} pole={[-1.3, 0.4, 0]} />
      <Glove p={lw} q={quatY(new THREE.Vector3(0.7, 0.7, 0).applyQuaternion(q).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3)} side={-1} curl={0.2} />
      <pointLight position={[-0.55, 1.5, -0.05]} intensity={0.55} distance={1.6} color="#ffffff" />
    </group>
  );
};

/** the thumb taps one job to send an estimate and swipes the other away */
const Thumbing: React.FC<{ f: number }> = ({ f }) => {
  const q = facing(MOUNT, f < B.b10 ? [-0.22, 1.72, 0.55] : [-0.14, 1.7, 0.37]);
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [MOUNT[0] + v.x, MOUNT[1] + v.y, MOUNT[2] + v.z]; };
  // screen points (phone is .31 x .545): top card button y=+.06, lower card centre y=-.09
  const reachIn = seg(f, 1128, 1148);
  const toSwipe = seg(f, 1170, 1186);
  const swipe = seg(f, 1188, 1206, Easing.in(Easing.cubic));
  const tapDown = seg(f, 1146, 1151) * (1 - seg(f, 1159, 1166));
  let tx = lerp(0.2, 0.04, reachIn), ty = lerp(-0.28, 0.095, reachIn), tz = lerp(0.2, 0.09, reachIn) - tapDown * 0.062;
  tx = lerp(tx, 0.08, toSwipe); ty = lerp(ty, -0.1, toSwipe); tz = lerp(tz, 0.035, toSwipe);
  tx -= swipe * 0.24; tz += seg(f, 1206, 1218) * 0.1;
  if (f < B.b10) { const hover = seg(f, 1070, 1110); tx = 0.2; ty = lerp(-0.42, -0.28, hover); tz = 0.2; }
  const tip = loc(tx, ty, tz);
  const wrist = loc(tx + 0.13, ty - 0.23, tz + 0.07);
  const qh = quatY(new THREE.Vector3(...loc(tx + 0.1, ty - 0.08, tz + 0.04)).sub(new THREE.Vector3(...wrist)).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3);
  const goal = new THREE.Vector3(...tip).sub(new THREE.Vector3(...wrist)).applyQuaternion(qh.clone().invert());
  return (
    <group>
      <Glove p={wrist} q={qh} side={-1} curl={0.85} thumb={[goal.x, goal.y, goal.z]} />
      <Arm s={[0.4, 0.9, 0.25]} w={wrist} pole={[0.5, 0.5, -0.3]} r={0.075} />
      <pointLight position={[-0.05, 1.3, -0.4]} intensity={0.08} distance={1.2} color="#ffb070" />
    </group>
  );
};

/** the worn wallet folds shut and goes back in the jacket */
const Wallet: React.FC<{ f: number; breath: number }> = ({ f, breath }) => {
  const shut = seg(f, 1226, 1240, Easing.in(Easing.quad));
  const tuck = seg(f, 1250, 1276);
  const p: V3 = lerp3([-0.34, 1.28, -0.2], [-0.68, 1.26, 0.07], tuck);
  const q = facing(p, [0.5, 1.9, -0.7]);
  const loc = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  const wr = loc(0.17, -0.19, -0.01), wl = lerp3(loc(-0.19, -0.17, -0.01), [-0.9, 1.05, -0.2], tuck);
  const sc = 1 - 0.35 * seg(f, 1266, 1280);
  return (
    <group>
      <Torso breath={breath} />
      <Head f={f} yaw={lerp(-0.75, -0.95, tuck)} pitch={lerp(-0.28, -0.05, tuck)} lids={0} smile={1} />
      {f < 1280 ? <group position={p} quaternion={q} scale={sc}>
        <Box p={[0.075, 0, 0]} s={[0.15, 0.2, 0.034]} c="#2f2b29" rad={0.014} />
        <group rotation={[0, lerp(-0.35, -Math.PI + 0.05, shut) + Math.PI, 0]}>
          <Box p={[-0.075, 0, shut * 0.036]} s={[0.15, 0.2, 0.034]} c="#3a3532" rad={0.014} />
        </group>
        {shut < 0.5 ? <Box p={[0.075, 0.035, 0.022]} s={[0.12, 0.05, 0.008]} c="#bdbdbd" /> : null}
      </group> : null}
      <Glove p={wr} q={quatY(new THREE.Vector3(-0.55, 0.83, 0).applyQuaternion(q).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3)} side={1} curl={0.55} />
      <Arm s={SH_R} w={wr} pole={[0.1, 0.8, 0.5]} />
      <Glove p={wl} q={quatY(new THREE.Vector3(0.6, 0.8, 0).applyQuaternion(q).toArray() as V3, new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() as V3)} side={-1} curl={0.55} />
      <Arm s={SH_L} w={wl} pole={[-1.6, 0.9, 0.2]} />
      <pointLight position={[-0.24, 1.7, -0.45]} intensity={0.55} distance={2.4} color="#ff9a45" />
      {/* the phone stays lit beside him, the job still on it */}
      <Limb a={[0.1, 0.98, -0.68]} b={[0.1, 1.13, -0.63]} r={0.022} c="#101012" />
      <Phone p={[0.1, 1.29, -0.62]} q={facing([0.1, 1.29, -0.62], [1.1, 1.92, -0.8])} f={f} scale={0.66} />
      <pointLight position={[-1.45, 2.15, -0.5]} intensity={0.9} distance={2.6} color="#ffffff" />
    </group>
  );
};

// ---------- film grain: one seeded noise tile, shifted every other frame ----------
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const url = React.useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const d = g.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = Math.floor(rnd(i * 0.731) * 255); d.data.set([v, v, v, 255], i * 4); }
    g.putImageData(d, 0, 0); return c.toDataURL();
  }, []);
  const k = Math.floor(f / 2);
  return <AbsoluteFill style={{ backgroundImage: `url(${url})`, backgroundPosition: `${Math.floor(rnd(k) * 256)}px ${Math.floor(rnd(k + 99) * 256)}px`, opacity: 0.09, mixBlendMode: "overlay", pointerEvents: "none" }} />;
};

const Icons: React.FC = () => {
  const f = useCurrentFrame();
  if (f < B.card + 8) return null;
  const hits = [V[11] + 68, V[11] + 82, V[11] + 100];
  return (
    <div style={{ position: "absolute", top: 1450, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 90 }}>
      {[0, 1, 2].map((i) => {
        const inS = seg(f, B.card + 8 + i * 5, B.card + 22 + i * 5, Easing.out(Easing.back(2)));
        const hit = f >= hits[i] ? Math.sin(Math.min(1, (f - hits[i]) / 16) * Math.PI) : 0;
        const lit = f >= hits[i];
        const wave = Math.sin(f / 7 - i * 1.6) * 14;
        return (
          <div key={i} style={{ width: 210, height: 210, borderRadius: 105, background: lit ? C.orange : "rgba(255,255,255,.12)", border: "6px solid #fff",
            display: "flex", alignItems: "center", justifyContent: "center", transform: `translateY(${wave}px) scale(${inS * (1 + hit * 0.25)})` }}>
            <svg width={120} height={120} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: `rotate(${i === 0 && lit ? Math.sin(f * 1.4) * 10 : 0}deg)` }}>
              {i === 0 ? <path d="M6.5 3h3l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2 4.500 1.500v3a2.500 2.500 0 0 1-2.700 2.500C10.5 19.5 4.500 13.500 4 5.700A2.500 2.500 0 0 1 6.5 3z" />
                : i === 1 ? <><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M8.500 8h7M8.500 12h7M8.500 16h4" /></>
                  : <><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" /><path d="M8 10.500h.01M12 10.500h.01M16 10.500h.01" /></>}
            </svg>
          </div>
        );
      })}
    </div>
  );
};

export const SecondShift: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#08090b" }}>
      <Stage tint="#090a0d" camera={{ position: [1, 1.8, -0.6], fov: 50 }} shadows={false}>
        <World />
      </Stage>
      <Grain />
      {/* a dark band so the captions always read */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.35) 20%, rgba(0,0,0,0) 32%)" }} />
      <Caption text="9:40 p.m. Unpaid shift." from={-16} to={B.b2} size={116} />
      <Caption text="Home. But not inside yet." from={B.b2} to={B.b3} size={104} />
      <Caption text="Callback. Voicemail. Next." from={B.b3} to={B.b4} size={104} />
      <Caption text="Quoting on your knee" from={B.b4} to={B.b5} size={108} />
      <Caption text="Follow up. Follow up again." from={B.b5} to={B.b6} size={104} />
      <Caption text="Supper's stone cold." from={B.b6} to={B.b7} size={112} />
      <Caption text="None of it's billable." from={B.b7} to={B.b8} size={112} />
      <Caption text="There's a better way." from={B.b8} to={B.b9} size={116} />
      <Caption text="Jobs in your trade come to you" from={B.b9} to={B.b10} size={96} />
      <Caption text="Quote only the jobs you want" from={B.b10} to={B.b11} size={100} />
      <Caption text="No paying for leads." from={B.b11} to={V[11] + 6} size={116} />
      <CommentCard from={B.card} question="Callbacks, quotes, or follow-ups?" />
      <Icons />
      {V.map((at, i) => <VoiceClip key={i} name="shift" n={i + 1} at={at} />)}
      {/* one bed under everything, then a sound only on the actions that matter */}
      <Sfx name="shift/bed" at={0} volume={0.2} />
      <Sfx name="shift/dial" at={13} volume={0.4} />
      <Sfx name="shift/voicemail" at={362} volume={0.25} />
      <Sfx name="shift/snap" at={529} volume={0.55} />
      <Sfx name="shift/porch" at={741} volume={0.55} />
      <Sfx name="shift/turn" at={942} volume={0.4} />
      <Sfx name="shift/chime" at={B.card + 2} volume={0.3} />
      <Progress />
    </AbsoluteFill>
  );
};
