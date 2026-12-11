// "His ad finally got a reply." — trade-life, clay. One place: a work van in a hardware store lot at dusk
// (wide, cab, and his own view of the phone), plus one cut to the sender at a bright sales desk.
// Characters move on twos for a stop-motion feel; everything is built in code with a thumbprint bump.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

// voice clip lengths (frames): 61 131 77 108 86 99 109 125 111 71
const V = [4, 78, 224, 316, 440, 556, 672, 797, 940, 1081];
const JINGLE = V[9] + 71 + 10;
const TOTAL = JINGLE + 108 + 12;
export const adReplyFrames = TOTAL;
// shot boundaries
const S2 = V[1] - 5, S3 = V[2] - 8, POV = V[2] + 40, FACE1 = V[3] + 78, POV2 = V[4] - 6, HOLD = V[4] + 62,
  DESK = V[5] - 24, POV3 = V[5] + 38, FACE2 = V[5] + 80, TOSS = V[6] - 8, WIDE = V[6] + 34, PICK = V[7] - 8,
  APP = V[7] + 36, JOB = V[8] - 8, NOD = V[8] + 50, GO = V[8] + 78, OUT = V[9] - 6;

type P3 = [number, number, number];
const ease = Easing.inOut(Easing.cubic);
const ip = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const sp = (f: number, at: number, d = 11) => spring({ frame: f - at, fps: 30, config: { damping: d, mass: 0.6 } });
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ------------------------------------------------------------------ clay
let BUMP: THREE.CanvasTexture | null = null;
const bump = () => {
  if (BUMP) return BUMP;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rnd(i) * 256, y = rnd(i + 1000) * 256, r = 5 + rnd(i + 2000) * 18, v = rnd(i + 3000) > 0.5 ? 255 : 0;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${v},${v},${v},.22)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a few thumbprint whorls
  g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = rnd(i + 50) * 256, y = rnd(i + 90) * 256;
    for (let r = 4; r < 22; r += 5) { g.beginPath(); g.ellipse(x, y, r, r * 0.7, i, 0.3, 4.6); g.stroke(); }
  }
  BUMP = new THREE.CanvasTexture(cv); BUMP.wrapS = BUMP.wrapT = THREE.RepeatWrapping; BUMP.repeat.set(2, 2);
  return BUMP;
};
/** push vertices in and out a little, by position (so seams stay closed) */
const lumpy = <T extends THREE.BufferGeometry>(g: T, a: number) => {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x + a * Math.sin(y * 7.1 + z * 4.3), y + a * Math.sin(z * 6.7 + x * 5.1), z + a * Math.sin(x * 7.9 + y * 3.9));
  }
  g.computeVertexNormals();
  return g;
};
const Mat: React.FC<{ c: string; e?: string; ei?: number; o?: number; r?: number }> = ({ c, e, ei = 1, o, r = 0.88 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0} bumpMap={bump()} bumpScale={1.6} envMapIntensity={0.55}
    emissive={e ?? "#000000"} emissiveIntensity={e ? ei : 0} transparent={o !== undefined} opacity={o ?? 1} />
);
type M = { c: string; e?: string; ei?: number; o?: number };
const Box: React.FC<M & { p?: P3; s: P3; rad?: number; rot?: P3 }> = ({ p = [0, 0, 0], s, rad = 0.08, rot, ...m }) => {
  const geo = useMemo(() => {
    const r = Math.min(rad, Math.min(...s) / 2.2);
    return lumpy(new RoundedBoxGeometry(s[0], s[1], s[2], 5, r), Math.min(0.012, Math.min(...s) * 0.08));
  }, [s[0], s[1], s[2], rad]);
  return <mesh position={p} rotation={rot} geometry={geo}><Mat {...m} /></mesh>;
};
const Ball: React.FC<M & { p?: P3; r: number; s?: P3; rot?: P3 }> = ({ p = [0, 0, 0], r, s, rot, ...m }) => {
  const geo = useMemo(() => lumpy(new THREE.SphereGeometry(r, 36, 26), Math.min(0.014, r * 0.04)), [r]);
  return <mesh position={p} scale={s} rotation={rot} geometry={geo}><Mat {...m} /></mesh>;
};
const Cyl: React.FC<M & { p?: P3; r: number; r2?: number; h: number; rot?: P3 }> = ({ p = [0, 0, 0], r, r2, h, rot, ...m }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r, r2 ?? r, h, 28]} /><Mat {...m} /></mesh>
);
const Torus: React.FC<M & { p?: P3; r: number; t: number; rot?: P3; arc?: number }> = ({ p = [0, 0, 0], r, t, rot, arc, ...m }) => (
  <mesh position={p} rotation={rot}><torusGeometry args={[r, t, 14, 40, arc ?? Math.PI * 2]} /><Mat {...m} /></mesh>
);
const Limb: React.FC<{ a: P3; b: P3; r: number; c: string }> = ({ a, b, r, c }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}><capsuleGeometry args={[r, Math.max(0.01, d.length()), 8, 18]} /><Mat c={c} /></mesh>;
};

// ------------------------------------------------------------------ painted surfaces (signs, screens, paper)
const useTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) =>
  useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [key]);
const Pic: React.FC<{ tex: THREE.Texture; w: number; h: number; p?: P3; rot?: P3; o?: number; dim?: string }> = ({ tex, w, h, p = [0, 0, 0], rot, o, dim = "#ffffff" }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={tex} color={dim} toneMapped={false} fog={false} transparent opacity={o ?? 1} />
  </mesh>
);
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, c: string) => {
  g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
};
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, c: string, weight = 900, align: CanvasTextAlign = "center") => {
  g.fillStyle = c; g.font = `${weight} ${size}px ${weight >= 800 ? "Arial Black, Arial" : "Arial"}`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y);
};

// ------------------------------------------------------------------ the phone screen
type Screen = { mode: "thread" | "app" | "job" | "dim"; n?: number; typing?: number; draft?: string };
const bubble = (g: CanvasRenderingContext2D, lines: string[], y: number, mine: boolean, k: number) => {
  const w = 520, h = 40 + lines.length * 66, x = mine ? 600 - w - 20 : 20;
  g.save(); g.translate(0, (1 - k) * 60); g.globalAlpha = Math.min(1, k);
  rr(g, x, y, w, h, 40, mine ? "#2b7de9" : "#ffffff");
  lines.forEach((l, i) => txt(g, l, x + 30, y + 55 + i * 66, 46, mine ? "#ffffff" : "#141a2c", 900, "left"));
  g.restore();
};
const PhoneScreen: React.FC<Screen & { w: number; shot: HTMLImageElement; k?: number; dots?: number }> = ({ mode, n = 1, typing = -1, draft = "", w, shot, k = 1, dots = 0 }) => {
  const tex = useTex(600, 1200, (g) => {
    if (mode === "dim") { g.fillStyle = "#101624"; g.fillRect(0, 0, 600, 1200); return; }
    if (mode === "thread") {
      g.fillStyle = "#dfe5f2"; g.fillRect(0, 0, 600, 1200);
      g.fillStyle = "#c4cde0"; g.fillRect(0, 0, 600, 150); txt(g, "New number", 300, 82, 46, "#232b44");
      bubble(g, ["Saw your ad!", "Free next week?"], 200, false, 1);
      if (n >= 2) bubble(g, ["Yes! What's", "the job?"], 420, true, n === 2 ? k : 1);
      if (n >= 3) bubble(g, ["No job! Want a", "bigger ad", "package?"], 640, false, k);
      if (typing >= 0) {
        rr(g, 20, 640, 220, 100, 48, "#ffffff");
        for (let i = 0; i < 3; i++) { g.fillStyle = (dots % 3) === i ? "#4a5470" : "#b6bed2"; g.beginPath(); g.arc(75 + i * 55, 690 - ((dots % 3) === i ? 10 : 0), 18, 0, 7); g.fill(); }
      }
      rr(g, 20, 1070, 560, 100, 50, "#ffffff"); txt(g, draft ? draft + "|" : "Message", 55, 1122, 44, draft ? "#141a2c" : "#8b94ab", 900, "left");
      return;
    }
    // the real contractor guide page, top of it
    g.fillStyle = "#1a2236"; g.fillRect(0, 0, 600, 1200);
    if (shot) g.drawImage(shot, 0, 0, 1080, 1060, 0, 0, 600, 589);
    if (mode === "job") {
      g.fillStyle = "#1a2236"; g.fillRect(0, 150, 600, 1050);
      const y = 200 + (1 - k) * 700;
      rr(g, 25, y, 550, 640, 40, "#f4f6fb");
      rr(g, 60, y + 40, 330, 70, 35, "#ea6b14"); txt(g, "YOUR TRADE", 225, y + 78, 36, "#fff");
      txt(g, "Leaky tap", 60, y + 200, 78, "#141a2c", 900, "left");
      ["Kitchen tap drips", "from the spout, even", "when it's shut off."].forEach((l, i) => txt(g, l, 60, y + 300 + i * 66, 46, "#39415a", 400, "left"));
      rr(g, 60, y + 510, 480, 92, 46, "#ea6b14"); txt(g, "Send estimate", 300, y + 558, 44, "#fff");
    }
  }, `s-${mode}-${n}-${typing}-${draft}-${k.toFixed(2)}-${typing >= 0 ? dots % 3 : 0}-${!!shot}`);
  return <Pic tex={tex} w={w} h={w * 2} />;
};
const Phone: React.FC<Screen & { p: P3; rot?: P3; w?: number; shot: HTMLImageElement; k?: number; dots?: number }> = ({ p, rot, w = 0.34, ...s }) => (
  <group position={p} rotation={rot}>
    <Box p={[0, 0, -w * 0.09]} s={[w * 1.12, w * 2.1, w * 0.14]} c="#232838" rad={w * 0.1} />
    <group position={[0, 0, 0.006]}><PhoneScreen w={w} {...s} /></group>
  </group>
);

// ------------------------------------------------------------------ people
type Face = { eyes?: number; mouth?: "grin" | "flat" | "o" | "frown" | "hold"; brow?: number; look?: number; lids?: number };
const SKIN = "#e8a57c";
const Head: React.FC<Face & { hair: string; cap?: boolean; headset?: boolean; t: number }> = ({ eyes = 1, mouth = "flat", brow = 0, look = 0, lids = 0, hair, cap, headset, t }) => {
  const blink = t % 91 < 4 && eyes < 1.2 ? 0.12 : 1;
  return (
    <group>
      <Ball r={0.45} c={SKIN} s={[1, 1.04, 0.95]} />
      {[-1, 1].map((s) => <Ball key={s} p={[s * 0.45, -0.02, 0]} r={0.11} c={SKIN} s={[0.6, 1, 0.8]} />)}
      <Ball p={[0, 0.09, -0.09]} r={0.46} c={hair} s={[1.04, 1, 0.95]} />
      {cap ? <>
        <mesh position={[0, 0.2, 0.01]}><sphereGeometry args={[0.48, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c="#2d4a7d" /></mesh>
        <Box p={[0, 0.23, 0.42]} s={[0.56, 0.08, 0.32]} c="#ea6b14" rot={[0.1, 0, 0]} />
        <Ball p={[0, 0.69, 0]} r={0.06} c="#ea6b14" />
        <Ball p={[0, -0.2, 0.09]} r={0.37} c="#bd8566" s={[1.02, 0.8, 0.93]} />
      </> : <>
        <Ball p={[0.05, 0.32, 0.13]} r={0.34} c={hair} s={[1.25, 0.55, 1]} />
        <Ball p={[0.34, -0.12, -0.22]} r={0.24} c={hair} s={[1, 1.7, 1]} />
        <Ball p={[-0.34, -0.12, -0.22]} r={0.24} c={hair} s={[1, 1.7, 1]} />
      </>}
      {headset ? <>
        <Torus p={[0, 0.03, 0]} r={0.52} t={0.038} c="#2a3047" arc={Math.PI} />
        {[-1, 1].map((s) => <Box key={s} p={[s * 0.52, 0, 0.02]} s={[0.14, 0.27, 0.22]} c="#2a3047" />)}
        <Limb a={[-0.52, -0.08, 0.12]} b={[-0.34, -0.28, 0.42]} r={0.025} c="#2a3047" />
        <Limb a={[-0.34, -0.28, 0.42]} b={[-0.17, -0.27, 0.5]} r={0.025} c="#2a3047" />
        <Ball p={[-0.14, -0.27, 0.5]} r={0.055} c="#2a3047" />
      </> : null}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.165, 0.05, 0.4]}>
          <Ball r={0.1 * eyes} c="#ffffff" s={[1, blink, 0.6]} />
          <Ball p={[look * 0.04, 0, 0.06 * eyes]} r={eyes > 1.25 ? 0.038 : 0.048} c="#1c1a24" s={[1, blink, 0.6]} />
          {lids > 0 ? <Box p={[0, 0.1 - lids * 0.08, 0.075]} s={[0.23, 0.095, 0.07]} c={SKIN} /> : null}
          <Box p={[0, 0.15 * Math.max(1, eyes * 0.95) + brow * 0.055, 0.045]} s={[0.18, 0.05, 0.06]} c="#4a2e1d" rot={[0, 0, -s * brow * 0.28]} />
        </group>
      ))}
      <Ball p={[0, -0.08, 0.45]} r={0.092} c="#df936c" />
      <group position={[0, -0.24, 0.455]}>
        {mouth === "grin" ? <>
          <Ball p={[0, -0.01, -0.01]} r={0.12} c="#5a201c" s={[1.2, 0.7, 0.35]} />
          <Box p={[0, 0.035, 0.03]} s={[0.19, 0.045, 0.04]} c="#fff8ee" />
        </> : null}
        {mouth === "frown" ? <Torus r={0.11} t={0.028} c="#6d2f28" arc={Math.PI} p={[0, -0.08, 0]} /> : null}
        {mouth === "flat" ? <Box p={[0, -0.01, 0.01]} s={[0.2, 0.045, 0.04]} c="#6d2f28" /> : null}
        {mouth === "o" ? <Ball r={0.08} c="#4c1d1a" s={[0.95, 1.2, 0.45]} p={[0, -0.02, 0.01]} /> : null}
        {mouth === "hold" ? <>
          <Torus r={0.05} t={0.022} c="#6d2f28" p={[0, 0, 0.02]} />
          {[-1, 1].map((s) => <Ball key={s} p={[s * 0.2, 0.03, -0.09]} r={0.14} c={SKIN} />)}
        </> : null}
      </group>
    </group>
  );
};
const Arm: React.FC<{ side: 1 | -1; hand: P3; c: string }> = ({ side, hand, c }) => {
  const S: P3 = [side * 0.5, -0.2, -0.02], mid = lerp3(S, hand, 0.5);
  const dist = new THREE.Vector3(...hand).distanceTo(new THREE.Vector3(...S));
  const bend = Math.max(0.08, (1.5 - dist) * 0.5);
  const E: P3 = [mid[0] + side * bend * 0.7, mid[1] - bend, mid[2] - 0.05];
  return <>
    <Ball p={S} r={0.2} c={c} />
    <Limb a={S} b={E} r={0.16} c={c} />
    <Limb a={E} b={lerp3(E, hand, 0.86)} r={0.13} c={c} />
    <Ball p={hand} r={0.14} c={SKIN} s={[1, 0.92, 0.85]} />
  </>;
};
const Person: React.FC<{ head?: P3; tilt?: P3; face: Face; L: P3; R: P3; t: number; shirt: string; hair: string; cap?: boolean; headset?: boolean }> =
  ({ head = [0, 0.52, 0.05], tilt = [0, 0, 0], face, L, R, t, shirt, hair, cap, headset }) => (
    <group>
      <group position={[0, -0.72, -0.12]}>
        <mesh scale={[1.18, 1, 0.78]}><capsuleGeometry args={[0.44, 0.5, 10, 24]} /><Mat c={shirt} /></mesh>
        {cap ? [-1, 1].map((s) => <Box key={s} p={[s * 0.27, 0.02, 0.3]} s={[0.25, 0.9, 0.17]} c="#4d5a72" />) : null}
      </group>
      <Cyl p={[0, 0.02, 0]} r={0.16} h={0.3} c={SKIN} />
      <group position={head} rotation={tilt}><Head {...face} hair={hair} cap={cap} headset={headset} t={t} /></group>
      <Arm side={-1} hand={L} c={shirt} />
      <Arm side={1} hand={R} c={shirt} />
    </group>
  );
const Handyman: React.FC<Omit<React.ComponentProps<typeof Person>, "shirt" | "hair" | "cap">> = (p) => <Person {...p} shirt="#c04a32" hair="#5a3722" cap />;

// ------------------------------------------------------------------ the lot
const Sign: React.FC<{ p: P3; w: number }> = ({ p, w }) => {
  const tex = useTex(1000, 210, (g) => { rr(g, 0, 0, 1000, 210, 46, "#2f7a57"); txt(g, "HARDWARE", 500, 112, 138, "#fff4d6"); }, "sign");
  return <group position={p}>
    <Box p={[0, 0, -0.08]} s={[w * 1.07, w * 0.26, 0.14]} c="#ffd27a" e="#ffb545" ei={0.7} />
    <Pic tex={tex} w={w} h={w * 0.21} />
  </group>;
};
/** `off` 0..1: window lights click off one at a time */
const Store: React.FC<{ off: number }> = ({ off }) => (
  <group>
    <Box p={[0, 1.0, -0.2]} s={[9, 3.4, 0.8]} c="#a8624a" />
    <Box p={[0, 2.82, -0.1]} s={[9.3, 0.3, 1.0]} c="#6f3d38" />
    {[-3, -2, -1, 0, 1, 2, 3].map((x, i) => {
      const lit = off * 7.4 <= i;
      return <group key={x} position={[x * 0.98, 0.35, 0.22]}>
        <Box s={[0.84, 1.35, 0.08]} c={lit ? "#ffcf7a" : "#232c47"} e={lit ? "#ffb54a" : undefined} ei={0.85} />
        <Box p={[0, 0, 0.05]} s={[0.05, 1.35, 0.04]} c="#4a2b2c" />
        <Box p={[0, 0.1, 0.05]} s={[0.84, 0.05, 0.04]} c="#4a2b2c" />
      </group>;
    })}
    <Box p={[0, 1.2, 0.35]} s={[7.4, 0.16, 0.5]} c="#2f7a57" />
  </group>
);
const Sky: React.FC = () => {
  const tex = useTex(512, 1024, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "#131c45"); gr.addColorStop(0.38, "#34407c"); gr.addColorStop(0.55, "#c4708a"); gr.addColorStop(0.66, "#ffb070"); gr.addColorStop(1, "#ffb070");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  }, "sky");
  return <Pic tex={tex} w={26} h={24} p={[0, 2.5, -9]} />;
};
const Snow: React.FC<{ f: number; z?: number }> = ({ f, z = 1.5 }) => (
  <group>{Array.from({ length: 70 }).map((_, i) => {
    const y = 5 - ((rnd(i) * 8 + f * (0.012 + rnd(i + 3) * 0.012)) % 8);
    return <mesh key={i} position={[(rnd(i + 1) - 0.5) * 8 + Math.sin(f / 25 + i) * 0.08, y, (rnd(i + 2) - 0.5) * 3 + z - 1.5]}><sphereGeometry args={[0.018 + rnd(i + 4) * 0.014, 8, 6]} /><meshBasicMaterial color="#f4f8ff" /></mesh>;
  })}</group>
);
const Lamp: React.FC<{ p: P3 }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 1.5, 0]} r={0.07} h={3.4} c="#333a52" />
    <Box p={[0.18, 3.2, 0]} s={[0.55, 0.2, 0.3]} c="#333a52" />
    <Ball p={[0.25, 3.07, 0]} r={0.12} c="#fff0c0" e="#ffd980" />
  </group>
);
const Wheel3: React.FC<{ p: P3; a: number }> = ({ p, a }) => (
  <group position={p}>
    <Torus r={0.34} t={0.17} c="#1e2230" />
    <group rotation={[0, 0, a]}>
      <Cyl r={0.2} h={0.24} c="#cdd4e2" rot={[Math.PI / 2, 0, 0]} />
      {[0, 1, 2].map((i) => <Box key={i} p={[0, 0, 0.13]} s={[0.34, 0.05, 0.03]} c="#6b748c" rot={[0, 0, i * 1.05]} />)}
    </group>
  </group>
);
/** The work van, side on, nose to the right, with a big window so we see him inside. */
const Van: React.FC<{ f: number; lights: number; roll: number; face: Face; L: P3; R: P3; head?: P3; tilt?: P3; children?: React.ReactNode }> =
  ({ f, lights, roll, face, L, R, head, tilt, children }) => {
    const body = "#e9e4d6";
    return (
      <group>
        {/* cargo box */}
        <Box p={[-1.0, 0.18, 0]} s={[1.55, 2.0, 1.25]} c={body} rad={0.22} />
        <Box p={[-1.0, 0.12, 0.63]} s={[1.2, 0.12, 0.05]} c="#ea6b14" />
        {/* ladder on the roof */}
        {[1.3, 1.5].map((y) => <Cyl key={y} p={[-0.75, y, 0]} r={0.045} h={2.0} c="#9aa3b8" rot={[0, 0, Math.PI / 2]} />)}
        {[-1.6, -1.15, -0.7, -0.25, 0.2].map((x) => <Cyl key={x} p={[x, 1.4, 0]} r={0.03} h={0.2} c="#9aa3b8" />)}
        {/* cab: floor, roof, pillars, hood */}
        <Box p={[0.55, -0.53, 0]} s={[1.65, 0.62, 1.25]} c={body} />
        <Box p={[0.37, 1.07, 0]} s={[1.3, 0.22, 1.25]} c={body} />
        <Box p={[1.02, 0.42, 0.52]} s={[0.13, 1.3, 0.13]} c={body} rot={[0, 0, 0.14]} />
        <Box p={[-0.2, 0.42, 0.52]} s={[0.14, 1.3, 0.13]} c={body} />
        <Box p={[0.4, 0.42, -0.55]} s={[1.3, 1.25, 0.12]} c="#3d455f" />
        <Box p={[1.45, -0.35, 0]} s={[0.6, 0.75, 1.2]} c={body} rad={0.24} />
        <Box p={[0.55, -0.35, 0.64]} s={[0.24, 0.07, 0.05]} c="#4a5268" />
        <Ball p={[1.73, -0.22, 0.42]} r={0.11} c="#fff4c4" e="#ffe08a" ei={lights * 1.6} />
        {lights > 0 ? <mesh position={[2.9, -0.45, 0.4]} rotation={[0, 0, Math.PI / 2 - 0.1]}><coneGeometry args={[0.55, 2.4, 24, 1, true]} /><meshBasicMaterial color="#ffe9a8" transparent opacity={0.48 * lights} side={THREE.DoubleSide} depthWrite={false} /></mesh> : null}
        <Wheel3 p={[-1.05, -0.9, 0.62]} a={-roll / 0.34} />
        <Wheel3 p={[1.05, -0.9, 0.62]} a={-roll / 0.34} />
        <group position={[0.38, 0.3, -0.05]} scale={0.66}><Handyman face={face} L={L} R={R} head={head} tilt={tilt} t={f} /></group>
        <pointLight position={[0.55, 0.7, 0.45]} color="#ffd9a0" intensity={1.6} distance={2.4} />
        {children}
      </group>
    );
  };

const Lot: React.FC<{ f: number; off?: number; children: React.ReactNode }> = ({ f, off = 0, children }) => (
  <group>
    <Sky />
    <group position={[0, -0.45, -3.8]}><Store off={off} /><Sign p={[0.1, 2.62, 0.65]} w={3.3} /></group>
    <Box p={[0, -1.42, 3]} s={[24, 0.24, 17]} c="#4a4f6d" />
    {Array.from({ length: 60 }).map((_, i) => <Ball key={i} p={[(rnd(i + 40) - 0.5) * 7, -1.31, 2.6 + rnd(i + 70) * 4]} r={0.025 + rnd(i + 80) * 0.07} s={[1.3, 0.45, 1]} c="#c6cde8" />)}
    {[-2.6, -0.2, 2.4].map((x) => <Box key={x} p={[x, -1.29, 0.2]} s={[0.1, 0.02, 2.6]} c="#d8dcec" />)}
    {[-1.5, 1.1].map((x) => <Box key={x} p={[x, -1.29, 4.2]} s={[0.1, 0.02, 2.8]} c="#d8dcec" />)}
    <Box p={[-0.2, -1.22, 3.0]} s={[1.5, 0.16, 0.3]} c="#b9bfd4" />
    {/* snowy curb in front */}
    <Box p={[0, -1.34, 2.15]} s={[9, 0.3, 0.55]} c="#8e93ab" />
    {Array.from({ length: 16 }).map((_, i) => <Ball key={i} p={[-3.6 + i * 0.48, -1.19, 2.12 + (rnd(i) - 0.5) * 0.2]} r={0.2 + rnd(i + 9) * 0.14} s={[1.3, 0.55, 1]} c="#eef3ff" />)}
    {Array.from({ length: 7 }).map((_, i) => <Ball key={i} p={[-3 + i, -1.3, -2.6]} r={0.35 + rnd(i + 20) * 0.2} s={[1.4, 0.5, 1]} c="#dfe6fa" />)}
    <Lamp p={[-2.9, -1.3, -2.4]} />
    <Snow f={f} />
    {children}
  </group>
);

// ------------------------------------------------------------------ the cab (seen from the dash)
const Cal: React.FC<{ p: P3; s?: number }> = ({ p, s = 1 }) => {
  const tex = useTex(800, 560, (g) => {
    rr(g, 0, 0, 800, 560, 28, "#fbf4e2"); g.fillStyle = "#cb4a22"; g.fillRect(0, 0, 800, 140); txt(g, "NEXT WEEK", 400, 76, 84, "#fff");
    ["MON", "TUE", "WED", "THU", "FRI"].forEach((d, i) => { g.strokeStyle = "#39415a"; g.lineWidth = 6; g.strokeRect(18 + i * 154, 165, 146, 370); txt(g, d, 91 + i * 154, 210, 44, "#39415a"); });
  }, "cal");
  return <group position={p} scale={s}>
    <Box p={[0, 0, -0.06]} s={[1.5, 1.07, 0.08]} c="#8a5a32" />
    <Pic tex={tex} w={1.4} h={0.98} />
    <Box p={[0, 0.62, -0.02]} s={[1.75, 0.24, 0.14]} c="#2b3149" />
    <Box p={[0, 0.5, 0.05]} s={[0.22, 0.2, 0.07]} c="#9aa3b8" />
  </group>;
};
const Receipt: React.FC<{ p: P3; s?: number }> = ({ p, s = 1 }) => {
  const tex = useTex(500, 520, (g) => {
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 500, 520);
    txt(g, "AD RECEIPT", 250, 80, 58, "#252c44");
    g.fillStyle = "#c3bdae"; for (let i = 0; i < 4; i++) g.fillRect(60, 170 + i * 46, 380 - (i % 2) * 90, 16);
    g.save(); g.translate(250, 420); g.rotate(-0.12); g.strokeStyle = "#cb3b2c"; g.lineWidth = 12; g.strokeRect(-130, -55, 260, 110); txt(g, "PAID", 0, 6, 78, "#cb3b2c"); g.restore();
  }, "rcpt");
  return <group position={p} rotation={[0, 0, -0.07]} scale={s}><Box p={[0, 0, -0.03]} s={[0.66, 0.69, 0.03]} c="#ddd5c0" /><Pic tex={tex} w={0.64} h={0.666} /></group>;
};
const DashClock: React.FC<{ p: P3; s?: number }> = ({ p, s = 1 }) => {
  const tex = useTex(300, 130, (g) => { rr(g, 0, 0, 300, 130, 24, "#07101c"); txt(g, "4:12", 150, 70, 92, "#63f2d2"); }, "clk");
  return <group position={p} scale={s}><Box p={[0, 0, -0.04]} s={[0.56, 0.26, 0.07]} c="#1a1f2e" /><Pic tex={tex} w={0.48} h={0.208} /></group>;
};
const Cab: React.FC<{ f: number; warm: number }> = ({ f, warm }) => (
  <group>
    <Sky />
    <group position={[0.1, -0.9, -5]}><Store off={0} /><Sign p={[-0.1, 2.15, 0.65]} w={2.7} /></group>
    <Box p={[0, -2.0, -3]} s={[16, 0.3, 4]} c="#4a4f6d" />
    <Snow f={f} z={-1.5} />
    {/* rear window frame */}
    <Box p={[0, 3.0, -1.35]} s={[8, 2.0, 0.25]} c="#59617c" />
    <Box p={[0, -1.35, -1.35]} s={[8, 1.9, 0.25]} c="#59617c" />
    {[-1, 1].map((s) => <Box key={s} p={[s * 2.6, 0.7, -1.35]} s={[1.9, 2.8, 0.25]} c="#59617c" rad={0.3} />)}
    {/* seat, and the passenger seat beside him */}
    <Box p={[0, -0.8, -0.75]} s={[1.5, 1.75, 0.4]} c="#333a55" rad={0.2} />
    <Box p={[1.72, -0.95, -0.65]} s={[1.05, 1.45, 0.4]} c="#333a55" rad={0.2} />
    <Box p={[1.72, -1.55, 0.1]} s={[1.05, 0.28, 1.0]} c="#3d4564" rad={0.13} />
    <Box p={[0, -2.9, -0.3]} s={[9, 0.6, 2.6]} c="#2a3048" />
    {/* tool bag and coil: it is a work van */}
    <Box p={[-1.7, -0.9, -0.7]} s={[0.8, 0.55, 0.45]} c="#c4382c" rad={0.16} />
    <Torus p={[-1.7, -0.62, -0.7]} r={0.22} t={0.04} c="#2a2f3d" arc={Math.PI} />
    <Box p={[-1.85, -0.5, -0.7]} s={[0.08, 0.35, 0.08]} c="#f2b62c" />
    <Box p={[-1.55, -0.52, -0.7]} s={[0.07, 0.32, 0.07]} c="#9aa3b8" />
    <pointLight position={[2.2, 1.5, 1.4]} color="#ffb870" intensity={5 + warm * 9} distance={9} />
    <pointLight position={[-2.4, 1.2, 2.0]} color="#9ab0ff" intensity={4} distance={8} />
  </group>
);
const Dash: React.FC<{ y?: number }> = ({ y = 0 }) => (
  <group position={[0, y, 0]}>
    <Box p={[0, -1.85, 1.2]} s={[8, 0.95, 0.95]} c="#3f4660" rad={0.28} />
    <Box p={[0, -2.9, 1.0]} s={[8, 1.3, 0.9]} c="#2a3048" />
    <Box p={[0, -1.36, 1.2]} s={[8, 0.1, 1.0]} c="#272d42" />
  </group>
);
const SteeringWheel: React.FC = () => (
  <group position={[0, -1.42, 0.9]} rotation={[-0.42, 0, 0]}>
    <Torus r={0.56} t={0.085} c="#222739" />
    <Box s={[1.05, 0.13, 0.1]} c="#222739" />
    <Cyl r={0.17} h={0.12} c="#3a4158" rot={[Math.PI / 2, 0, 0]} />
  </group>
);

// ------------------------------------------------------------------ the sales desk
const Desk: React.FC<{ f: number }> = ({ f }) => {
  const poster = useTex(900, 420, (g) => {
    rr(g, 0, 0, 900, 420, 36, "#ffffff"); txt(g, "AD SALES", 450, 95, 110, "#d2481f");
    [["SMALL", 90], ["BIGGER", 160], ["BIGGEST", 235]].forEach(([l, h], i) => { rr(g, 90 + i * 260, 370 - (h as number), 200, h as number, 18, ["#8fb4ff", "#4f86f0", "#2653c4"][i]); txt(g, l as string, 190 + i * 260, 395, 36, "#252c44"); });
  }, "poster");
  const t = f - DESK;
  const tap = (k: number) => Math.abs(Math.sin(f * 0.8 + k)) * 0.12;
  return (
    <group>
      <Box p={[0, 1, -2.4]} s={[10, 8, 0.2]} c="#f6dfa8" />
      <group position={[0, 1.42, -2.2]}><Box p={[0, 0, -0.05]} s={[3.0, 1.45, 0.08]} c="#8a5a32" /><Pic tex={poster} w={2.86} h={1.335} /></group>
      {/* window blinds and a plant */}
      <Box p={[-1.85, -0.2, -2.2]} s={[0.55, 0.5, 0.4]} c="#c76b45" />
      {[0, 1, 2, 3, 4].map((i) => <Ball key={i} p={[-1.85 + (rnd(i) - 0.5) * 0.6, 0.2 + rnd(i + 3) * 0.55, -2.15]} r={0.22} s={[0.7, 1.3, 0.5]} c="#4f9e57" />)}
      <group position={[0, -0.2, -0.5]}>
        <Box p={[0, -0.5, -0.65]} s={[1.5, 1.9, 0.3]} c="#d2481f" rad={0.25} />
        <Person face={{ mouth: "grin", brow: 0.6, eyes: 1.05 }} t={t} shirt="#3a9d8f" hair="#2d2230" headset L={[-0.35, -0.78 + tap(0), 0.8]} R={[0.35, -0.78 + tap(1.6), 0.8]} head={[0, 0.52 + Math.sin(f / 9) * 0.025, 0.05]} tilt={[0, 0, Math.sin(f / 17) * 0.09]} />
      </group>
      <Box p={[0, -1.3, 0.55]} s={[4.6, 0.22, 1.5]} c="#b9804a" />
      <Box p={[0, -2.2, 0.7]} s={[4.4, 1.7, 1.0]} c="#9c6638" />
      <Box p={[0, -1.13, 0.35]} s={[1.0, 0.08, 0.34]} c="#e4e8f2" />
      {Array.from({ length: 18 }).map((_, i) => <Box key={i} p={[-0.38 + (i % 6) * 0.152, -1.075, 0.26 + Math.floor(i / 6) * 0.09]} s={[0.11, 0.03, 0.06]} c="#7b849c" />)}
      <Cyl p={[1.25, -1.0, 0.6]} r={0.14} h={0.35} c="#ea6b14" />
      {[0, 1, 2].map((i) => <Box key={i} p={[-1.25, -1.15 + i * 0.07, 0.65]} s={[0.7, 0.06, 0.5]} c={["#fffaf0", "#ffe9b8", "#fffaf0"][i]} rot={[0, i * 0.15, 0]} />)}
      <pointLight position={[1.5, 2, 2]} color="#fff4d8" intensity={10} distance={10} />
    </group>
  );
};

// ------------------------------------------------------------------ camera
const Cam: React.FC<{ p: P3; at: P3; fov?: number }> = ({ p, at, fov = 38 }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(...p); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...at);
  return null;
};
const move = (f: number, a: number, b: number, p0: P3, p1: P3, at0: P3, at1: P3) => {
  const k = ip(f, [a, b], [0, 1]);
  return <Cam p={lerp3(p0, p1, k)} at={lerp3(at0, at1, k)} />;
};

// ------------------------------------------------------------------ the story
const Scene: React.FC<{ shot: HTMLImageElement }> = ({ shot }) => {
  const f = useCurrentFrame();
  const t = f - (f % 2); // characters move on twos
  const dots = Math.floor(f / 6);

  if (f < S2) {
    // wide: the van alone in the lot; the phone on the dash lights up and he jolts
    const jolt = sp(t, 8, 7);
    const buzz = f < 40 ? Math.sin(f * 2.8) * 0.025 : 0;
    return <>
      {move(f, 0, S2, [0, 1.2, 13.6], [0.15, 0.9, 11.2], [0, 0.35, 0], [0.12, 0.3, 0])}
      <Lot f={f}>
        <Van f={t} lights={0} roll={0} face={{ eyes: 1 + jolt * 0.4, mouth: jolt > 0.5 ? "o" : "flat", brow: jolt, look: 1 }} head={[0, 0.5 + jolt * 0.2, 0.05]} tilt={[0, 0.25, -0.1 * jolt]}
          L={lerp3([-0.4, -0.7, 0.6], [-0.6, 0.15, 0.7], jolt)} R={[0.5, -0.7, 0.7]}>
          <group position={[0.92 + buzz, 0.02, 0.66]} rotation={[0, -0.15, -0.12 + buzz * 2]}>
            <Phone p={[0, 0, 0]} w={0.26} mode="thread" n={1} shot={shot} />
          </group>
          <pointLight position={[0.9, 0.15, 0.9]} color="#9fd0ff" intensity={2.5 + Math.sin(f / 2)} distance={1.8} />
          {/* short buzz marks around the ringing phone */}
          {f < 42 && (f % 12) < 8 ? [-1, 1].map((s) => <Torus key={s} p={[0.92, 0.02, 0.68]} r={0.34} t={0.022} c="#ffe27a" e="#ffd23e" arc={0.8} rot={[0, 0, s > 0 ? -0.4 : Math.PI - 0.4]} />) : null}
        </Van>
      </Lot>
    </>;
  }
  if (f < S3) {
    // next week is blank, and the ad is paid for
    const k = ip(f, [S2, S3], [0, 1]), toReceipt = ip(f, [V[1] + 62, V[1] + 84], [0, 1]);
    return <>
      <Cam p={[-0.1 + toReceipt * 0.15, 0.25 - toReceipt * 0.35, 8.6 - k * 0.7]} at={[0, 0.1 - toReceipt * 0.25, 0]} />
      <Cab f={f} warm={0} />
      <group position={[0.55, -0.15, 0]} scale={0.92}>
        <Handyman t={t} face={{ eyes: 1, mouth: "frown", brow: 0.9, look: -1 }} head={[0, 0.52, 0.05]} tilt={toReceipt > 0.5 ? [0.25, -0.15, 0] : [-0.08, -0.4, 0.1]} L={[-0.5, -0.8, 0.8]} R={[0.35, -0.8, 0.8]} />
      </group>
      <Cal p={[-0.68, 0.98, 1.1]} s={0.92} />
      <Dash y={-0.05} />
      <Receipt p={[-0.55, -1.05, 1.85]} s={0.88 + sp(f, V[1] + 66) * 0.12} />
    </>;
  }
  if (f < POV) {
    // both hands to the phone, leaning in; camera heads over his shoulder
    const grab = sp(t, S3 + 6, 12), over = ip(f, [V[2] + 8, POV], [0, 1]);
    const ph: P3 = lerp3([0.9, -1.2, 1.4], [0.05, -0.5, 1.15], grab);
    return <>
      <Cam p={lerp3([0.1, 0.2, 7.6], [1.5, 1.0, 5.6], over)} at={lerp3([0, -0.1, 0], [-0.1, -0.2, 1.0], over)} />
      <Cab f={f} warm={0} />
      <Handyman t={t} face={{ eyes: 1.3, mouth: "o", brow: 0.9 }} head={[0, 0.52 - grab * 0.1, 0.05 + grab * 0.2]} tilt={[0.18 * grab, 0, 0]} L={[ph[0] - 0.3, ph[1] - 0.1, ph[2]]} R={[ph[0] + 0.3, ph[1] - 0.1, ph[2]]} />
      <Phone p={ph} w={0.42} rot={[-0.25, over * 0.5, 0]} mode="thread" n={1} shot={shot} />
      <Dash y={-0.25} />
    </>;
  }
  const pov = (screen: Screen, k: number, a: number, b: number, thumbs: boolean, clockOn: boolean) => {
    const push = ip(f, [a, b], [0, 1]);
    const tap = thumbs ? Math.abs(Math.sin(f * 0.7)) : 0;
    return <>
      <Cam p={[0, 0.05, 8.4 - push * 0.6]} at={[0, -0.05, 0]} />
      <Cab f={f} warm={screen.mode === "thread" ? 0 : sp(f, APP)} />
      <Dash y={-0.45} />
      {clockOn ? <DashClock p={[1.1, -1.78, 2.0]} s={0.9} /> : null}
      <group position={[0, -0.62 + Math.sin(f / 21) * 0.02, 1.7]}>
        <Phone p={[0, 0, 0]} w={1.12} {...screen} k={k} dots={dots} shot={shot} />
        {/* his hands and arms, coming up from the bottom of the frame */}
        {[-1, 1].map((s) => {
          const typing = thumbs && (Math.floor(f / 5) % 2 === (s > 0 ? 0 : 1));
          return <group key={s}>
            <Limb a={[s * 1.25, -2.4, 0.2]} b={[s * 0.78, -1.05, 0.05]} r={0.24} c="#c04a32" />
            <Ball p={[s * 0.72, -0.9, -0.02]} r={0.27} c={SKIN} s={[0.9, 1.15, 0.7]} />
            <Limb a={[s * 0.7, -0.88, 0.12]} b={[s * (typing ? 0.34 : 0.55), -0.8 - (typing ? tap * 0.06 : 0), 0.17]} r={0.11} c={SKIN} />
            {[0, 1, 2].map((i) => <Ball key={i} p={[s * 0.61, -0.55 + i * 0.22, 0.02]} r={0.1} c={SKIN} s={[1.1, 0.9, 0.9]} />)}
          </group>;
        })}
      </group>
    </>;
  };
  const face = (a: number, b: number, fc: Face, tilt: P3, handsUp: boolean, headY: number, mode: Screen["mode"], warm = 0) => (
    <>
      {move(f, a, b, [0.15, 0.3, 6.6], [0.05, 0.3, 5.7], [0, 0.0, 0], [0, 0.05, 0])}
      <Cab f={f} warm={warm} />
      <Handyman t={t} face={fc} tilt={tilt} head={[0, headY, 0.1]} L={handsUp ? [-0.36, -0.72, 0.9] : [-0.55, -0.9, 0.8]} R={handsUp ? [0.36, -0.72, 0.9] : [0.55, -0.9, 0.8]} />
      {handsUp ? <Phone p={[0, -0.7, 0.9]} w={0.36} rot={[-0.4, Math.PI, 0]} mode={mode} shot={shot} /> : null}
      {handsUp ? <pointLight position={[0, -0.25, 1.1]} color="#bfe0ff" intensity={1.8} distance={2} /> : null}
      <Dash y={-0.35} />
    </>
  );
  if (f < FACE1) {
    const typed = "Yes! What's".slice(0, Math.max(0, Math.floor((f - V[3] - 50) / 2.4)));
    return pov({ mode: "thread", n: 1, draft: typed }, 1, POV, FACE1, f > V[3] + 48, true);
  }
  if (f < POV2) return face(FACE1, POV2, { eyes: 1.2, mouth: "grin", brow: 0.9 }, [0.12, 0, 0.06], true, 0.52 + sp(t, FACE1, 7) * 0.06, "thread");
  if (f < HOLD) {
    const sent = V[4] + 16;
    return f < sent
      ? pov({ mode: "thread", n: 1, draft: "Yes! What's the job?" }, 1, POV2, HOLD, true, true)
      : pov({ mode: "thread", n: 2, typing: f > V[4] + 40 ? 1 : -1 }, sp(f, sent, 12), POV2, HOLD, false, true);
  }
  if (f < DESK) return face(HOLD, DESK, { eyes: 1.35, mouth: "hold", brow: 0.7, look: 0 }, [0.1, 0, 0], true, 0.54, "thread");
  if (f < POV3) return <>{move(f, DESK, POV3, [0.5, 0.35, 10.2], [0, 0.25, 8.3], [0, -0.1, 0], [0, 0, 0])}<Desk f={f} /></>;
  if (f < FACE2) return pov({ mode: "thread", n: 3 }, sp(f, POV3 + 2, 10), POV3, FACE2, false, true);
  if (f < TOSS) {
    const drop = ip(f, [FACE2, FACE2 + 14], [0, 1]);
    return face(FACE2, TOSS, { eyes: 1.2 - drop * 0.25, mouth: "frown", brow: 0.9, lids: drop * 0.45 }, [0.16 * drop, 0, -0.08 * drop], true, 0.52 - drop * 0.1, "thread");
  }
  if (f < WIDE) {
    // he tosses the phone on the passenger seat
    const k = ip(f, [TOSS + 12, TOSS + 30], [0, 1]);
    const ph: P3 = [0.35 + k * 1.1, -0.45 + Math.sin(k * Math.PI) * 0.75 - k * 0.88, 1.0 - k * 0.8];
    return <>
      <Cam p={[0.7, 0.55, 8.2]} at={[0.55, -0.45, 0]} />
      <Cab f={f} warm={0} />
      <group position={[-0.15, 0, 0]}>
        <Handyman t={t} face={{ eyes: 0.95, mouth: "frown", brow: 0.5, lids: 0.45, look: 1 }} tilt={[0.05, 0.25, -0.06]}
          L={[-0.55, -0.9, 0.8]} R={k < 0.15 ? [0.55, -0.5, 0.95] : lerp3([1.0, -0.15, 0.9], [0.6, -0.85, 0.8], (k - 0.15) / 0.85)} />
      </group>
      <Phone p={ph} w={0.34} rot={[-k * 1.35, 0, -k * 2.6]} mode={k < 0.6 ? "thread" : "dim"} n={3} shot={shot} />
      <Dash y={-0.45} />
    </>;
  }
  if (f < PICK) {
    // wide again: the store clicks its lights off
    const off = ip(f, [WIDE + 10, PICK - 12], [0, 1]);
    return <>
      {move(f, WIDE, PICK, [0.05, 0.8, 11.4], [0.15, 1.4, 14.6], [0, 0.35, 0], [0, 0.55, 0])}
      <Lot f={f} off={off}>
        <Van f={t} lights={0} roll={0} face={{ eyes: 0.9, mouth: "frown", brow: 0.6, lids: 0.5 }} head={[0, 0.42, 0.1]} tilt={[0.2, 0, 0.05]} L={[-0.4, -0.7, 0.7]} R={[0.5, -0.7, 0.7]} />
      </Lot>
    </>;
  }
  if (f < APP) {
    // picks it back up
    const up = sp(t, PICK + 8, 13);
    const ph: P3 = lerp3([1.4, -1.25, 0.35], [0.05, -0.55, 1.15], up);
    return <>
      {move(f, PICK, APP, [0.6, 0.5, 8], [0.2, 0.25, 6.8], [0.5, -0.45, 0], [0, -0.2, 0])}
      <Cab f={f} warm={up * 0.5} />
      <Handyman t={t} face={{ eyes: 1, mouth: "flat", brow: 0.2, look: up < 0.7 ? 1 : 0 }} tilt={[0.12 * up, 0.25 * (1 - up), 0]} L={up > 0.7 ? [ph[0] - 0.3, ph[1] - 0.12, ph[2]] : [-0.55, -0.9, 0.8]} R={[ph[0] + 0.28, ph[1] - 0.15, ph[2]]} />
      <Phone p={ph} w={0.4} rot={[-0.25 - (1 - up) * 1.1, 0, -(1 - up) * 2.4]} mode={up > 0.6 ? "app" : "dim"} shot={shot} />
      <Dash y={-0.35} />
    </>;
  }
  if (f < JOB) {
    const card = V[7] + 80;
    return pov({ mode: f < card ? "app" : "job" }, f < card ? 1 : sp(f, card, 13), APP, JOB, false, false);
  }
  if (f < NOD) return pov({ mode: "job" }, 1, JOB - 60, NOD, false, false);
  if (f < GO) {
    const nod = Math.sin(ip(f, [NOD + 2, GO], [0, 1]) * Math.PI * 4) * 0.18;
    return face(NOD, GO, { eyes: 1, mouth: "grin", brow: 0.3 }, [Math.abs(nod), 0, 0], true, 0.52, "job", 1);
  }
  if (f < OUT) {
    // turns the key: headlights on
    const turn = ip(f, [GO + 6, GO + 14], [0, 1]), on = ip(f, [GO + 14, GO + 17], [0, 1]);
    const shake = f > GO + 14 ? Math.sin(f * 2.7) * 0.012 : 0;
    return <>
      {move(f, GO, OUT, [0.7, 0.8, 11.6], [0.9, 0.9, 12.4], [0.55, 0.25, 0], [0.65, 0.3, 0])}
      <Lot f={f} off={1}>
        <group position={[0, shake, 0]}>
          <Van f={t} lights={on} roll={0} face={{ eyes: 1, mouth: "grin", brow: 0.3, look: 1 }} tilt={[0, 0.5, 0]} L={[-0.35, -0.55, 0.8]} R={lerp3([0.8, -0.4, 0.9], [0.75, -0.55, 0.9], turn)} />
        </group>
      </Lot>
    </>;
  }
  // pulling out of the lot
  const x = ip(f, [OUT, OUT + 72], [0, 3.9]);
  return <>
    {move(f, OUT, TOTAL, [0.9, 0.9, 12.4], [1.2, 1.2, 13.4], [0.65, 0.3, 0], [1.1, 0.4, 0])}
    <Lot f={f} off={1}>
      <group position={[x, Math.sin(f * 1.4) * 0.008, 0]}>
        <Van f={t} lights={1} roll={x} face={{ eyes: 1, mouth: "grin", brow: 0.3, look: 1 }} tilt={[0, 0.5, 0]} L={[-0.2, -0.65, 0.8]} R={[0.7, -0.6, 0.9]} />
      </group>
    </Lot>
  </>;
};

export const AdReply: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => delayRender("site screenshot"));
  useEffect(() => {
    const i = new Image();
    i.onload = () => { setImg(i); continueRender(handle); };
    i.src = staticFile("site/adreply/guide.png");
  }, [handle]);
  const f = useCurrentFrame();
  const flash = interpolate(f, [DESK, DESK + 6], [0.7, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#232c55" }}>
      <Stage camera={{ position: [0, 0.6, 10], fov: 38 }} floorY={-1.29} tint="#2a3361" keyColor="#ffd9b8" shadows={false}>
        <Scene shot={img!} />
      </Stage>
      {/* keeps captions readable over the sky and the sales wall */}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(12,16,34,.72) 0%, rgba(12,16,34,.55) 18%, rgba(12,16,34,0) 30%)" }} />
      {f >= DESK && f < DESK + 6 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}

      <Caption text="His ad finally got a reply." from={-14} to={S2} size={100} />
      <Caption text="Next week: empty." from={S2} to={S3} size={108} />
      <Caption text="Is this the job?" from={S3} to={V[3] - 6} size={108} />
      <Caption text={'"Saw your ad! Free next week?"'} from={V[3] - 6} to={POV2} size={84} />
      <Caption text={'"Yes! What\'s the job?"'} from={POV2} to={DESK} size={92} />
      <Caption text={'"No job. Want a bigger ad package?"'} from={DESK} to={TOSS} size={84} />
      <Caption text="One reply. Another sales pitch." from={TOSS} to={PICK} size={96} />
      <Caption text="Jobs in his trade, coming to him." from={PICK} to={JOB} size={96} />
      <Caption text="A reply isn't a job yet." from={JOB} to={OUT} size={100} />
      <CommentCard from={V[9] + 34} question="Worst reply your ad ever got?" prompt="Tell us below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="adreply" n={i + 1} at={at} />)}
      <Sfx name="adreply/lot" at={0} volume={0.16} />
      <Sfx name="adreply/buzz" at={0} volume={0.35} />
      <Sfx name="adreply/send" at={V[4] + 16} volume={0.3} />
      <Sfx name="adreply/typing" at={DESK} volume={0.45} />
      <Sfx name="adreply/thud" at={TOSS + 30} volume={0.45} />
      <Sfx name="adreply/chime" at={V[7] + 80} volume={0.25} />
      <Sfx name="adreply/engine" at={GO + 8} volume={0.35} />
      <Sfx name="jingle/warm-man" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
