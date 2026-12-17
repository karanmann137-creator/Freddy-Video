// "Across town for a free quote." — recruit, clay. One place: a stranger's snowy driveway and front step
// at winter dusk, cutting into the parked van cab. Characters move on twos for a stop-motion feel.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Caption, CommentCard, FONT, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

// voice clip lengths (frames): 96 57 99 102 125 83 96 80 154 92
const V = [4, 112, 183, 296, 414, 554, 665, 778, 874, 1052];
const JINGLE = V[9] + 92 + 10;
const TOTAL = JINGLE + 108 + 12;
export const priceShopperFrames = TOTAL;
// shot boundaries
const B = V[1] - 6, C_ = V[2] - 6, D = V[3] - 6, E = V[4] - 8, F = V[5] - 6, G_ = V[6] - 10, H = V[7] - 6, I = V[8] - 6, J = V[9] - 10;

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

// ------------------------------------------------------------------ people
type Face = { eyes?: number; mouth?: "grin" | "flat" | "o" | "frown" | "hold"; brow?: number; look?: number; lids?: number };
const SKIN = "#e8a57c";
const Head: React.FC<Face & { hair: string; cap?: boolean; headset?: boolean; toque?: string; t: number }> = ({ eyes = 1, mouth = "flat", brow = 0, look = 0, lids = 0, hair, cap, headset, toque, t }) => {
  const blink = t % 91 < 4 && eyes < 1.2 ? 0.12 : 1;
  return (
    <group>
      <Ball r={0.45} c={SKIN} s={[1, 1.04, 0.95]} />
      {[-1, 1].map((s) => <Ball key={s} p={[s * 0.45, -0.02, 0]} r={0.11} c={SKIN} s={[0.6, 1, 0.8]} />)}
      <Ball p={[0, 0.09, -0.09]} r={0.46} c={hair} s={[1.04, 1, 0.95]} />
      {toque ? <>
        <mesh position={[0, 0.17, 0]}><sphereGeometry args={[0.49, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={toque} /></mesh>
        <Torus p={[0, 0.19, 0]} r={0.47} t={0.06} c={toque} rot={[Math.PI / 2, 0, 0]} />
        <Ball p={[0, 0.72, 0]} r={0.13} c="#e8e2f0" />
        <Ball p={[0, -0.155, 0.47]} r={0.085} s={[2, 0.6, 0.8]} c={hair} />
      </> : cap ? <>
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
const Person: React.FC<{ head?: P3; tilt?: P3; face: Face; L: P3; R: P3; t: number; shirt: string; hair: string; cap?: boolean; headset?: boolean; toque?: string }> =
  ({ head = [0, 0.52, 0.05], tilt = [0, 0, 0], face, L, R, t, shirt, hair, cap, headset, toque }) => (
    <group>
      <group position={[0, -0.72, -0.12]}>
        <mesh scale={[1.18, 1, 0.78]}><capsuleGeometry args={[0.44, 0.5, 10, 24]} /><Mat c={shirt} /></mesh>
        {cap ? [-1, 1].map((s) => <Box key={s} p={[s * 0.27, 0.02, 0.3]} s={[0.25, 0.9, 0.17]} c="#4d5a72" />) : null}
      </group>
      <Cyl p={[0, 0.02, 0]} r={0.16} h={0.3} c={SKIN} />
      <group position={head} rotation={tilt}><Head {...face} hair={hair} cap={cap} headset={headset} toque={toque} t={t} /></group>
      <Arm side={-1} hand={L} c={shirt} />
      <Arm side={1} hand={R} c={shirt} />
    </group>
  );
const Handyman: React.FC<Omit<React.ComponentProps<typeof Person>, "shirt" | "hair" | "cap">> = (p) => <Person {...p} shirt="#c04a32" hair="#5a3722" cap />;

// ------------------------------------------------------------------ the place: a stranger's driveway and front step
const G = -1.3; // ground height
const S = 0.55; // standing people
const stand = (floor = G) => floor + 2.28 * S;

const Sky: React.FC = () => {
  const tex = useTex(512, 1024, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "#131c45"); gr.addColorStop(0.36, "#37457f"); gr.addColorStop(0.5, "#b9708c"); gr.addColorStop(0.6, "#f4a86c"); gr.addColorStop(1, "#f4a86c");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  }, "sky");
  return <Pic tex={tex} w={34} h={30} p={[0, 2.5, -10]} />;
};
const Snow: React.FC<{ f: number; z?: number; n?: number; y?: number }> = ({ f, z = 0, n = 70, y: y0 = 0 }) => (
  <group>{Array.from({ length: n }).map((_, i) => {
    const y = y0 + 5 - ((rnd(i) * 8 + f * (0.012 + rnd(i + 3) * 0.012)) % 8);
    return <mesh key={i} position={[(rnd(i + 1) - 0.5) * 8 + Math.sin(f / 25 + i) * 0.08, y, (rnd(i + 2) - 0.5) * 4 + z]}><sphereGeometry args={[0.016 + rnd(i + 4) * 0.013, 8, 6]} /><meshBasicMaterial color="#f4f8ff" /></mesh>;
  })}</group>
);
const Window: React.FC<{ p: P3; s: [number, number] }> = ({ p, s: [w, h] }) => (
  <group position={p}>
    <Box s={[w + 0.16, h + 0.16, 0.08]} c="#f0e6d2" />
    <Box p={[0, 0, 0.04]} s={[w, h, 0.05]} c="#ffd389" e="#ffb54a" ei={0.75} />
    <Box p={[0, 0, 0.08]} s={[0.05, h, 0.03]} c="#f0e6d2" />
    <Box p={[0, 0, 0.08]} s={[w, 0.05, 0.03]} c="#f0e6d2" />
    <Ball p={[0, -h / 2 - 0.06, 0.1]} r={0.1} s={[w * 5.4, 0.55, 1]} c="#eef3ff" />
  </group>
);
/** front step: two good stairs and a sagging, cracked middle one */
const Steps: React.FC = () => (
  <group position={[1.05, 0, 0]}>
    <Box p={[0, -0.93, -2.4]} s={[1.9, 0.74, 0.8]} c="#8a5c3b" />
    <Box p={[0, -0.55, -2.4]} s={[2.0, 0.1, 0.9]} c="#b07e50" />
    <Box p={[0, -0.77, -1.85]} s={[1.6, 0.13, 0.34]} c="#b07e50" />
    {/* broken one: two halves dropped into a V */}
    <Box p={[-0.4, -1.06, -1.5]} s={[0.82, 0.13, 0.34]} c="#c48c55" rot={[0, 0, -0.27]} />
    <Box p={[0.45, -1.09, -1.5]} s={[0.78, 0.13, 0.34]} c="#c48c55" rot={[0, 0, 0.34]} />
    {[[-0.02, -1.19, 0.5], [0.08, -1.22, -0.7], [0.03, -1.14, 1.2]].map(([x, y, r], i) => <Box key={i} p={[x, y, -1.36]} s={[0.19, 0.035, 0.05]} c="#e8c690" rot={[0, 0, r]} />)}
    <Box p={[0, -1.24, -1.13]} s={[1.6, 0.12, 0.34]} c="#9a6c45" />
    {[-0.97, 0.97].map((x) => <group key={x}>
      <Box p={[x, -0.25, -2.0]} s={[0.1, 0.8, 0.1]} c="#5d3d29" />
      <Box p={[x, -0.55, -1.15]} s={[0.1, 0.9, 0.1]} c="#5d3d29" />
      <Limb a={[x, 0.14, -2.0]} b={[x, -0.14, -1.15]} r={0.05} c="#5d3d29" />
    </group>)}
  </group>
);
const House: React.FC = () => (
  <group>
    <Box p={[0.2, 0.55, -3.35]} s={[7.4, 3.8, 0.8]} c="#7f95a8" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <Box key={i} p={[0.2, -1.0 + i * 0.5, -2.94]} s={[7.4, 0.035, 0.02]} c="#61778c" />)}
    <Box p={[0.2, 2.62, -3.1]} s={[7.9, 0.34, 1.5]} c="#4a3b4c" />
    <Box p={[0.2, 3.05, -3.4]} s={[7.2, 0.6, 1.0]} c="#5a485c" />
    {Array.from({ length: 16 }).map((_, i) => <Ball key={i} p={[-3.4 + i * 0.48, 2.82, -2.55 + rnd(i) * 0.1]} r={0.24 + rnd(i + 9) * 0.12} s={[1.3, 0.5, 1]} c="#eef3ff" />)}
    {/* front door on the landing */}
    <Box p={[0.85, 0.36, -2.92]} s={[1.05, 1.86, 0.1]} c="#f0e6d2" />
    <Box p={[0.85, 0.34, -2.85]} s={[0.86, 1.72, 0.08]} c="#a33b35" />
    <Window p={[0.85, 0.82, -2.82]} s={[0.4, 0.34]} />
    <Ball p={[1.13, 0.2, -2.77]} r={0.055} c="#f2c14e" />
    <Ball p={[1.62, 0.95, -2.88]} r={0.13} c="#fff0c0" e="#ffd980" />
    <pointLight position={[1.5, 0.9, -2.2]} color="#ffc47a" intensity={4} distance={4} />
    <Window p={[-1.45, 0.65, -2.93]} s={[1.3, 0.95]} />
    <Window p={[2.85, 0.65, -2.93]} s={[0.85, 0.95]} />
    <Steps />
  </group>
);
const Yard: React.FC<{ f: number; storm?: number }> = ({ f, storm = 0 }) => (
  <group>
    <Sky />
    <House />
    <Box p={[0, G - 0.12, 2.5]} s={[24, 0.24, 18]} c="#c3cbe6" />
    {/* cleared driveway with tyre tracks */}
    <Box p={[-0.6, G + 0.005, 2.6]} s={[4.6, 0.02, 7.4]} c="#687092" />
    {[-1.9, -0.9, 0.2].map((x) => <Box key={x} p={[x, G + 0.02, 3.4]} s={[0.22, 0.02, 5.6]} c="#565d7e" />)}
    {Array.from({ length: 34 }).map((_, i) => <Ball key={i} p={[(i % 2 ? 1.9 : -3.1) + (rnd(i) - 0.5) * 0.5, G + 0.05, -1 + (i >> 1) * 0.45]} r={0.2 + rnd(i + 9) * 0.2} s={[1.3, 0.6, 1]} c="#eef3ff" />)}
    {Array.from({ length: 70 }).map((_, i) => <Ball key={i} p={[(rnd(i + 40) - 0.5) * 8, G + 0.01, -1 + rnd(i + 70) * 9]} r={0.02 + rnd(i + 80) * 0.05} s={[1.3, 0.45, 1]} c="#eef3ff" />)}
    {[-3.0, 3.1].map((x, k) => <group key={x} position={[x, G, -1.9]}>
      {[0, 1, 2].map((i) => <group key={i}>
        <mesh position={[0, 0.55 + i * 0.5, 0]}><coneGeometry args={[0.7 - i * 0.17, 0.85, 18]} /><Mat c="#2f6150" /></mesh>
        <Ball p={[0, 0.98 + i * 0.5, 0]} r={0.14} s={[1, 0.6, 1]} c="#eef3ff" />
      </group>)}
    </group>)}
    <Snow f={f} z={0} n={60 + Math.round(storm * 150)} />
    <Snow f={f * 1.3 + 90} z={2.5} n={Math.round(storm * 80)} />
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
/** work van, side on, nose to the right; `x` is on the driveway, wheels on the ground */
const Van: React.FC<{ x: number; z: number; body?: string; stripe?: string; lights?: number; tail?: number; driver?: React.ReactNode; s?: number }> =
  ({ x, z, body = "#e9e4d6", stripe = "#ea6b14", lights = 1, tail = 0, driver, s = 0.74 }) => (
    <group position={[x, G + 1.41 * s, z]} scale={s}>
      <Box p={[-1.0, 0.18, 0]} s={[1.55, 2.0, 1.25]} c={body} rad={0.22} />
      <Box p={[-1.0, 0.12, 0.63]} s={[1.2, 0.14, 0.05]} c={stripe} />
      {[1.3, 1.5].map((y) => <Cyl key={y} p={[-0.75, y, 0]} r={0.045} h={2.0} c="#9aa3b8" rot={[0, 0, Math.PI / 2]} />)}
      {[-1.6, -1.15, -0.7, -0.25, 0.2].map((q) => <Cyl key={q} p={[q, 1.4, 0]} r={0.03} h={0.2} c="#9aa3b8" />)}
      <Box p={[0.55, -0.53, 0]} s={[1.65, 0.62, 1.25]} c={body} />
      <Box p={[0.37, 1.07, 0]} s={[1.3, 0.22, 1.25]} c={body} />
      <Box p={[1.02, 0.42, 0.52]} s={[0.13, 1.3, 0.13]} c={body} rot={[0, 0, 0.14]} />
      <Box p={[-0.2, 0.42, 0.52]} s={[0.14, 1.3, 0.13]} c={body} />
      <Box p={[0.4, 0.42, -0.55]} s={[1.3, 1.25, 0.12]} c="#3d455f" />
      <Box p={[1.45, -0.35, 0]} s={[0.6, 0.75, 1.2]} c={body} rad={0.24} />
      <Ball p={[1.73, -0.22, 0.42]} r={0.12} c="#fff4c4" e="#ffe08a" ei={lights * 1.6} />
      {lights > 0 ? <mesh position={[2.9, -0.5, 0.4]} rotation={[0, 0, Math.PI / 2 - 0.1]}><coneGeometry args={[0.5, 2.3, 24, 1, true]} /><meshBasicMaterial color="#ffe9a8" transparent opacity={0.3 * lights} side={THREE.DoubleSide} depthWrite={false} /></mesh> : null}
      <Box p={[-1.79, -0.25, 0.45]} s={[0.1, 0.34, 0.2]} c="#e5372c" e="#ff3a24" ei={0.3 + tail * 2} />
      <Wheel3 p={[-1.05, -0.9, 0.62]} a={-x / 0.25} />
      <Wheel3 p={[1.05, -0.9, 0.62]} a={-x / 0.25} />
      <group position={[0.38, 0.3, -0.05]} scale={0.62}>{driver}</group>
      {driver ? <pointLight position={[0.55, 0.7, 0.55]} color="#ffd9a0" intensity={1.4} distance={1.8} /> : null}
    </group>
  );

const Legs: React.FC<{ c: string; walk?: number }> = ({ c, walk = 0 }) => (
  <group>{[-1, 1].map((s) => {
    const sw = Math.sin(walk) * 0.28 * s;
    return <group key={s}>
      <Limb a={[s * 0.24, -1.2, -0.12]} b={[s * 0.27 + sw, -2.08, -0.1]} r={0.19} c={c} />
      <Box p={[s * 0.28 + sw, -2.15, 0.04]} s={[0.36, 0.26, 0.58]} c="#3b2a24" rad={0.12} />
    </group>;
  })}</group>
);
type Body = { face: Face; L?: P3; R?: P3; head?: P3; tilt?: P3; t: number; walk?: number };
const DOWN_L: P3 = [-0.68, -1.15, 0.15], DOWN_R: P3 = [0.68, -1.15, 0.15];
const Guy: React.FC<Body & { who: "me" | "owner" | "next"; p: P3; ry?: number; s?: number; children?: React.ReactNode }> =
  ({ who, p, ry = 0, s = S, walk = 0, children, L = DOWN_L, R = DOWN_R, ...b }) => (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Person {...b} L={L} R={R} shirt={who === "me" ? "#c04a32" : who === "owner" ? "#4f7d5a" : "#3a6ea5"} hair={who === "me" ? "#5a3722" : who === "owner" ? "#b9b3ab" : "#231f2b"} cap={who !== "owner"} toque={who === "owner" ? "#6a4b8c" : undefined} />
      <Legs c={who === "owner" ? "#565064" : "#3f4d6e"} walk={walk} />
      {children}
    </group>
  );

// ------------------------------------------------------------------ paper: clipboard and notepad (no real numbers anywhere)
const squiggle = (g: CanvasRenderingContext2D, x: number, y: number, len: number, seed: number, c: string, lw = 9) => {
  g.strokeStyle = c; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
  for (let i = 0; i <= len; i += 8) { const yy = y + Math.sin(i / 11 + seed) * 11 + (rnd(seed * 50 + i) - 0.5) * 13; if (i) g.lineTo(x + i, yy); else g.moveTo(x, yy); }
  g.stroke();
};
/** the homeowner's list of everyone else's prices; `add` 0..1 writes his at the bottom */
const Clipboard: React.FC<{ add: number; w?: number }> = ({ add, w = 1 }) => {
  const k = Math.round(add * 20) / 20;
  const tex = useTex(600, 820, (g) => {
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 600, 820);
    txt(g, "PRICES", 300, 80, 84, "#252c44");
    g.fillStyle = "#252c44"; g.fillRect(60, 135, 480, 8);
    for (let i = 0; i < 6; i++) { txt(g, "$", 90, 205 + i * 88, 62, "#39415a"); squiggle(g, 150, 205 + i * 88, 170 + rnd(i + 5) * 210, i + 1, "#39415a"); }
    if (k > 0) { g.fillStyle = "#ffe36e"; g.fillRect(40, 690, 520, 100); txt(g, "$", 90, 742, 66, "#c2321f"); squiggle(g, 150, 742, 330 * k, 9, "#c2321f", 12); }
  }, `clip-${k}`);
  return <group scale={w}>
    <Box p={[0, 0, -0.07]} s={[1.12, 1.5, 0.08]} c="#8a5a32" />
    <Pic tex={tex} w={1} h={1.367} />
    <Box p={[0, 0.74, 0.03]} s={[0.4, 0.16, 0.08]} c="#9aa3b8" />
  </group>;
};
/** his own notepad: price, struck out, then a smaller one */
const Pad: React.FC<{ strike: number; low: number; w?: number }> = ({ strike, low, w = 1 }) => {
  const a = Math.round(strike * 15) / 15, b = Math.round(low * 15) / 15;
  const tex = useTex(600, 700, (g) => {
    g.fillStyle = "#fff6c9"; g.fillRect(0, 0, 600, 700);
    g.fillStyle = "#cfe0f2"; for (let i = 0; i < 6; i++) g.fillRect(0, 170 + i * 95, 600, 5);
    txt(g, "FRONT STEP", 300, 75, 68, "#252c44");
    txt(g, "$", 75, 225, 110, "#252c44"); squiggle(g, 160, 225, 370, 3, "#252c44", 16);
    if (a > 0) { g.strokeStyle = "#cb3b2c"; g.lineWidth = 26; g.beginPath(); g.moveTo(40, 250); g.lineTo(40 + 520 * a, 195); g.stroke(); }
    if (b > 0) {
      txt(g, "$", 75, 500, 110, "#1f6b45"); squiggle(g, 160, 500, 180 * b, 7, "#1f6b45", 16);
      g.fillStyle = "#cb3b2c"; g.beginPath(); g.moveTo(455, 400); g.lineTo(505, 400); g.lineTo(505, 490); g.lineTo(550, 490); g.lineTo(480, 580); g.lineTo(410, 490); g.lineTo(455, 490); g.closePath(); g.fill();
    }
  }, `pad-${a}-${b}`);
  return <group scale={w}>
    <Box p={[0, 0, -0.06]} s={[1.08, 1.26, 0.07]} c="#3a4158" />
    <Pic tex={tex} w={1} h={1.167} />
    {[-0.35, -0.21, -0.07, 0.07, 0.21, 0.35].map((x) => <Torus key={x} p={[x, 0.6, 0.02]} r={0.05} t={0.016} c="#9aa3b8" />)}
  </group>;
};

// ------------------------------------------------------------------ the phone
type Screen = { mode: "clock" | "jobs" | "card"; time?: string; tap?: number };
const PhoneScreen: React.FC<Screen & { w: number; shot: HTMLImageElement }> = ({ mode, time = "5:10", tap = 0, w, shot }) => {
  const k = Math.round(tap * 10) / 10;
  const tex = useTex(600, 1200, (g) => {
    if (mode === "clock") {
      const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, "#1c2a5a"); gr.addColorStop(1, "#0b1020");
      g.fillStyle = gr; g.fillRect(0, 0, 600, 1200);
      txt(g, time, 300, 330, 230, "#ffffff");
      rr(g, 40, 560, 520, 230, 46, "#ea6b14"); txt(g, "Kid's hockey", 300, 640, 62, "#fff"); txt(g, "6:00", 300, 725, 78, "#fff");
      return;
    }
    g.fillStyle = "#1a2236"; g.fillRect(0, 0, 600, 1200);
    if (shot) g.drawImage(shot, 0, 0, 1080, 300, 0, 0, 600, 167);   // the real site header
    txt(g, "Jobs in your trade", 40, 240, 52, "#f0f4ff", 900, "left");
    [["Front step repair", "Sagging stair"], ["Deck board", "Loose plank"]].forEach(([a, b], i) => {
      const y = 310 + i * 390, on = i === 0 && k > 0;
      rr(g, 25, y, 550, 350, 40, "#f4f6fb");
      if (on) { g.strokeStyle = "#ea6b14"; g.lineWidth = 16; g.strokeRect(30, y + 5, 540, 340); }
      txt(g, a, 60, y + 80, 52, "#141a2c", 900, "left");
      txt(g, b, 60, y + 160, 44, "#39415a", 400, "left");
      rr(g, 60, y + 225, 480, 92, 46, on ? "#c2530c" : "#ea6b14"); txt(g, "Send estimate", 300, y + 273, 44, "#fff");
    });
  }, `ph-${mode}-${time}-${k}-${!!shot}`);
  return <Pic tex={tex} w={w} h={w * 2} />;
};
const Phone: React.FC<Screen & { p: P3; rot?: P3; w?: number; shot: HTMLImageElement }> = ({ p, rot, w = 0.4, ...s }) => (
  <group position={p} rotation={rot}>
    <Box p={[0, 0, -w * 0.09]} s={[w * 1.12, w * 2.1, w * 0.14]} c="#232838" rad={w * 0.1} />
    <group position={[0, 0, 0.006]}><PhoneScreen w={w} {...s} /></group>
  </group>
);

// ------------------------------------------------------------------ the van cab, same driveway through the windshield
const HockeyBag: React.FC = () => (
  <group position={[1.05, -0.95, 0.35]}>
    <Box s={[1.25, 0.66, 0.6]} c="#1f4fa8" rad={0.3} />
    <Box p={[0, 0.02, 0.31]} s={[1.18, 0.15, 0.03]} c="#f4f6fb" />
    <Torus p={[0, 0.33, 0]} r={0.27} t={0.045} c="#151a2a" arc={Math.PI} />
    <Limb a={[0.5, 0.1, -0.05]} b={[-0.05, 1.75, -0.25]} r={0.05} c="#d9a35c" />
    <Box p={[0.66, 0.02, -0.05]} s={[0.5, 0.17, 0.08]} c="#151a2a" rot={[0, 0, -0.25]} />
    <Torus p={[0.36, 0.5, -0.1]} r={0.062} t={0.03} c="#151a2a" rot={[Math.PI / 2, 0, -0.33]} />
  </group>
);
const Cab: React.FC<{ f: number; warm?: number; children: React.ReactNode }> = ({ f, warm = 0, children }) => (
  <group>
    <group position={[0.2, -0.55, -4.2]} scale={0.8}><Sky /><House /></group>
    <Box p={[0, -2.2, -3]} s={[16, 0.3, 4]} c="#c3cbe6" />
    <Snow f={f} z={-2} />
    <Box p={[0, 3.1, -1.35]} s={[8, 2.0, 0.25]} c="#59617c" />
    <Box p={[0, -1.45, -1.35]} s={[8, 1.6, 0.25]} c="#59617c" />
    {[-1, 1].map((s) => <Box key={s} p={[s * 2.55, 0.8, -1.35]} s={[1.6, 3.0, 0.25]} c="#59617c" rad={0.3} />)}
    <Box p={[-0.55, -0.8, -0.75]} s={[1.3, 1.75, 0.4]} c="#333a55" rad={0.2} />
    <Box p={[1.05, -0.95, -0.55]} s={[1.3, 1.5, 0.35]} c="#333a55" rad={0.2} />
    <Box p={[1.05, -1.42, 0.25]} s={[1.35, 0.28, 1.0]} c="#3d4564" rad={0.13} />
    <Box p={[0, -2.9, -0.3]} s={[9, 0.6, 2.6]} c="#2a3048" />
    <Box p={[0, -1.95, 1.15]} s={[8, 0.8, 0.95]} c="#3f4660" rad={0.28} />
    <Box p={[0, -2.9, 1.0]} s={[8, 1.3, 0.9]} c="#2a3048" />
    <pointLight position={[2.2, 1.5, 1.6]} color="#ffb870" intensity={4 + warm * 10} distance={9} />
    <pointLight position={[-2.4, 1.2, 2.0]} color="#9ab0ff" intensity={4} distance={8} />
    {children}
  </group>
);
const Hand: React.FC<{ p: P3; from: P3; c?: string }> = ({ p, from, c = "#c04a32" }) => (
  <group><Limb a={from} b={lerp3(from, p, 0.85)} r={0.14} c={c} /><Ball p={p} r={0.14} c={SKIN} s={[1, 1.1, 0.8]} /></group>
);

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
const OWNER: P3 = [1.45, stand(-0.5), -2.35];
const Clip: React.FC<{ add?: number }> = ({ add = 0 }) => <group position={[0, -0.75, 0.62]} rotation={[-0.15, 0, 0]}><Clipboard add={add} w={0.62} /></group>;
const holdL: P3 = [-0.33, -0.95, 0.68], holdR: P3 = [0.33, -0.95, 0.68];

const Scene: React.FC<{ shot: HTMLImageElement }> = ({ shot }) => {
  const f = useCurrentFrame();
  const t = f - (f % 2); // characters move on twos
  const bob = Math.sin(t / 13) * 0.02;

  if (f < B) {
    // wide: his van swings into the driveway; the homeowner waits beside the broken stair
    const x = interpolate(f, [0, 62], [-2.3, -1.0], { ...clamp, easing: Easing.out(Easing.cubic) });
    return <>
      {move(f, 0, B, [0.4, 2.9, 14.2], [0.25, 2.4, 12.4], [0, 0.15, -1], [0.05, 0.05, -1])}
      <Yard f={f} />
      <Guy who="owner" p={[OWNER[0], OWNER[1] + bob, OWNER[2]]} ry={-0.3} t={t} face={{ mouth: "flat", brow: 0.1, look: -1 }} L={holdL} R={holdR}><Clip /></Guy>
      <Van x={x} z={0.9} driver={<Handyman t={t} face={{ mouth: "flat", look: 1 }} tilt={[0, 0.45, 0]} L={[-0.3, -0.6, 0.8]} R={[0.6, -0.55, 0.9]} />} />
    </>;
  }
  if (f < C_) {
    // cab: 5:10, hockey bag beside him; he grabs the tape and pad and hops out
    const grab = sp(t, B + 34, 13), out = ip(f, [B + 56, C_], [0, 1]);
    const tape: P3 = lerp3([0.25, -1.4, 1.0], [-0.2, -0.55, 0.95], grab);
    return <>
      {move(f, B, C_, [0.05, 0.25, 10.4], [0, 0.1, 9.4], [0.05, -0.35, 0], [-0.05, -0.35, 0])}
      <Cab f={f}>
        <HockeyBag />
        <group position={[-0.65 - out * 1.7, -0.02, 0]}>
          <Handyman t={t} face={{ mouth: "flat", brow: 0.5, eyes: 1.1, look: f < B + 30 ? 1 : 0 }} tilt={[0.05, f < B + 30 ? 0.35 : -0.5 * out, 0]} L={[-0.55, -0.85, 0.75]} R={[tape[0] + 0.65, tape[1], tape[2]]} />
          <group position={[tape[0] + 0.65, tape[1], tape[2] + 0.14]}>
            <Box s={[0.34, 0.32, 0.16]} c="#f2b62c" rad={0.1} /><Ball p={[0, 0, 0.09]} r={0.08} c="#2a2f3d" />
          </group>
          {grab > 0.5 ? <group position={[-0.5, -0.82, 0.9]} rotation={[0, 0, 0.15]}><Pad strike={0} low={0} w={0.4} /></group> : null}
        </group>
        <group position={[0.42, -1.05, 1.75]} rotation={[-0.12, -0.18, 0]}><Phone p={[0, 0, 0]} w={0.56} mode="clock" time="5:10" shot={shot} /></group>
      </Cab>
    </>;
  }
  if (f < D) {
    // two-shot: he walks up, the homeowner points down at the broken stair
    const w = ip(f, [C_, C_ + 40], [0, 1]), point = sp(t, C_ + 34, 12);
    return <>
      {move(f, C_, D, [1.0, 1.25, 7.4], [1.35, 0.8, 6.1], [0.75, -0.05, -1.7], [0.95, -0.3, -1.7])}
      <Yard f={f} />
      <Guy who="owner" p={OWNER} ry={-0.35} t={t} face={{ mouth: "flat", brow: 0.5, look: -1 }} tilt={[0.18 * point, 0, 0]} L={holdL} R={lerp3(holdR, [-0.85, -1.3, 0.85], point)}>
        <group position={[-0.3, -0.85, 0.65]} rotation={[-0.2, 0.2, 0]}><Clipboard add={0} w={0.45} /></group>
      </Guy>
      <Guy who="me" p={[-1.4 + w * 1.45, stand() + Math.abs(Math.sin(w * 14)) * 0.05 * (1 - w), -0.95]} ry={0.55} t={t} walk={w < 1 ? w * 16 : 0} face={{ mouth: "flat", brow: 0.2, look: 1 }} tilt={[0.2 * point, 0.2, 0]} />
    </>;
  }
  if (f < E) {
    // measures the stair, writes, shows him; thumbs up
    const tape = ip(f, [D + 5, D + 26], [0, 1]), show = sp(t, D + 56, 12), happy = sp(t, D + 68, 9);
    if (f < D + 52) return <>
      {move(f, D, D + 52, [1.3, 0.7, 5.3], [1.1, 0.5, 4.5], [0.55, -0.65, -1.5], [0.6, -0.75, -1.4])}
      <Yard f={f} />
      <Guy who="me" p={[-0.05, stand() - 0.42, -1.15]} ry={0.65} t={t} face={{ mouth: "flat", brow: 0.4, look: 1 }} head={[0.1, 0.45, 0.2]} tilt={[0.45, 0.1, 0]} L={[0.15, -1.15, 1.0]} R={[0.85, -0.95, 0.9]} />
      <Box p={[0.3 + 0.75 * tape, -0.96, -1.22]} s={[1.5 * tape + 0.02, 0.07, 0.03]} c="#ffd93d" e="#e0a800" ei={0.4} />
      {Array.from({ length: Math.floor(tape * 12) }).map((_, i) => <Box key={i} p={[0.36 + i * 0.12, -0.96, -1.2]} s={[0.015, 0.05, 0.01]} c="#2a2f3d" />)}
      <Box p={[0.3, -0.94, -1.2]} s={[0.22, 0.2, 0.14]} c="#f2b62c" />
    </>;
    return <>
      {move(f, D + 52, E, [0.9, 0.9, 6.6], [1.0, 0.75, 5.9], [0.75, -0.05, -1.7], [0.8, -0.1, -1.7])}
      <Yard f={f} />
      <Guy who="owner" p={[OWNER[0], OWNER[1] + Math.sin(happy * Math.PI) * 0.06, OWNER[2]]} ry={-0.4} t={t} face={{ mouth: happy > 0.4 ? "grin" : "flat", brow: 0.5, look: -1 }} L={holdL} R={lerp3(holdR, [0.85, -0.15, 0.75], happy)}>
        <group position={[-0.35, -0.9, 0.65]}><Clipboard add={0} w={0.45} /></group>
        {happy > 0.5 ? <group position={[0.85, -0.15, 0.78]}><Ball r={0.16} c={SKIN} /><Limb a={[0, 0.05, 0]} b={[0.02, 0.34, 0]} r={0.065} c={SKIN} /></group> : null}
      </Guy>
      <Guy who="me" p={[0.0, stand(), -0.95]} ry={0.5} t={t} face={{ mouth: "grin", brow: 0.4, look: 1 }} L={[-0.1, -0.7, 0.8]} R={lerp3([0.3, -0.8, 0.8], [0.75, -0.35, 0.9], show)}>
        <group position={[0.28, -0.55 + show * 0.2, 0.95]} rotation={[0, -0.35, 0]}><Pad strike={0} low={0} w={0.75} /></group>
      </Guy>
    </>;
  }
  if (f < F) {
    // rehook: push in on his clipboard; then the smile drops
    const add = ip(f, [E + 48, E + 72], [0, 1]);
    if (f < E + 88) return <>
      {move(f, E, E + 88, [1.0, 0.75, 3.4], [1.1, 0.3, 1.7], [1.2, 0.2, -1.9], [1.2, 0.02, -1.85])}
      <Yard f={f} />
      <Guy who="owner" p={OWNER} ry={-0.2} t={t} face={{ mouth: "grin", look: 0 }} tilt={[0.2, 0, 0]} L={[-0.62, -0.75, 0.55]} R={[0.6, -0.7 - 0.25 * add, 0.7]} />
      <group position={[1.2, 0.12, -1.75]} rotation={[-0.08, -0.12, 0]}><Clipboard add={add} w={0.82} /></group>
      <Limb a={[1.22 + 0.45 * add, -0.56, -1.45]} b={[1.02 + 0.45 * add, -0.4, -1.68]} r={0.028} c="#2a2f3d" />
      <Ball p={[1.24 + 0.45 * add, -0.58, -1.43]} r={0.1} c={SKIN} />
    </>;
    const drop = sp(t, E + 94, 12);
    return <>
      {move(f, E + 88, F, [0.45, 0.55, 2.9], [0.4, 0.5, 2.4], [0.0, 0.18, -0.95], [0.0, 0.18, -0.95])}
      <Yard f={f} />
      <Guy who="me" p={[0.0, stand(), -0.95]} ry={0.15} t={t} face={{ mouth: drop > 0.4 ? "frown" : "grin", brow: 0.3 + drop * 0.6, eyes: 1 + drop * 0.2, look: 1 }} tilt={[0.12 * drop, 0, -0.07 * drop]} />
    </>;
  }
  if (f < G_) {
    // knocks some off, right there on the step
    const strike = ip(f, [F + 14, F + 26], [0, 1]), low = ip(f, [F + 34, F + 50], [0, 1]), up = sp(t, F + 56, 12);
    const py = -0.12 + up * 0.28;
    return <>
      {move(f, F, G_, [0.35, 0.55, 3.2], [0.2, 0.55, 3.9], [0.05, 0.05, -0.9], [0.05, 0.2, -0.9])}
      <Yard f={f} storm={ip(f, [F, F + 50], [0.3, 1])} />
      <Guy who="me" p={[0.0, stand(), -0.95]} ry={0.05} t={t} face={{ mouth: up > 0.5 ? "grin" : "flat", brow: 0.9, eyes: 1.1 + up * 0.15, look: 0 }} tilt={[0.18 * (1 - up), 0, 0]} L={[-0.45, -0.95 + up * 0.3, 0.8]} R={[0.45, -0.85 + up * 0.3, 0.85]} />
      <group position={[0.03, py, -0.3]} rotation={[-0.08, 0, 0]}><Pad strike={strike} low={low} w={0.66} /></group>
      <Ball p={[-0.34, py - 0.28, -0.24]} r={0.085} c={SKIN} />
      <group position={[0.36 - (1 - up) * 0.3 + Math.sin(f * 1.3) * 0.03 * (f < F + 52 ? 1 : 0), py - 0.22 + (f < F + 52 ? 0.05 : 0), -0.2]}>
        <Ball r={0.085} c={SKIN} /><Limb a={[0, 0.02, 0]} b={[-0.16, 0.22, 0.04]} r={0.022} c="#2a2f3d" />
      </group>
    </>;
  }
  if (f < H) {
    // reveal: that's the number to beat; the next guy pulls in
    const k = f - G_;
    if (k < 56) return <>
      {move(f, G_, G_ + 56, [0.9, 0.8, 5.2], [1.05, 0.65, 4.5], [1.2, 0.3, -2.1], [1.25, 0.25, -2.1])}
      <Yard f={f} storm={1} />
      <Guy who="owner" p={OWNER} ry={-0.2} t={t} face={{ mouth: Math.floor(f / 5) % 2 ? "o" : "grin", brow: 0.8, look: 0 }} L={holdL} R={holdR}><Clip add={1} /></Guy>
    </>;
    const x2 = interpolate(k, [56, 96], [-4.4, -0.55], { ...clamp, easing: Easing.out(Easing.cubic) });
    const look = sp(t, G_ + 82, 12);
    return <>
      {move(f, G_ + 56, H, [0.1, 3.6, 13.4], [0.15, 3.3, 12.4], [0, -0.1, -0.5], [0, -0.1, -0.5])}
      <Yard f={f} storm={1} />
      <Guy who="owner" p={OWNER} ry={-0.3} t={t} face={{ mouth: "grin", look: -1 }} L={holdL} R={holdR}><Clip add={1} /></Guy>
      <Van x={-1.3} z={0.5} lights={0} />
      <Guy who="me" p={[0.45, stand(), -0.9]} ry={look * -0.6} t={t} face={{ mouth: "o", brow: 0.9, eyes: 1.35, look: -1 }} tilt={[0.1, -0.2 * look, 0]} />
      <Van x={x2} z={3.0} body="#8fb1d9" stripe="#24427a" driver={<Person t={t} shirt="#3a6ea5" hair="#231f2b" cap face={{ mouth: "flat", brow: 0.6, eyes: 1.2, look: 1 }} tilt={[0, 0.35, 0]} L={[-0.3, -0.6, 0.8]} R={[0.6, -0.55, 0.9]} />} />
    </>;
  }
  if (f < I) {
    // back in the van: jobs in his trade, on his phone
    const tap = ip(f, [H + 42, H + 48], [0, 1]), warm = sp(t, H + 4, 14);
    const press = Math.sin(ip(f, [H + 36, H + 54], [0, 1]) * Math.PI);
    return <>
      {move(f, H, I, [0, -0.15, 7.6], [0, -0.2, 6.8], [0, -0.35, 0], [0, -0.35, 0])}
      <Cab f={f} warm={warm}>
        <HockeyBag />
        <group position={[-0.15, -0.3 + Math.sin(f / 21) * 0.02, 1.9]}>
          <Phone p={[0, 0, 0]} w={0.93} mode="jobs" tap={tap} shot={shot} />
          <Hand p={[-0.54, -0.5, 0]} from={[-1.2, -1.9, 0.1]} />
          {[-0.24, -0.5].map((y) => <Ball key={y} p={[-0.5, y, 0.04]} r={0.09} c={SKIN} />)}
          <Limb a={[1.3, -1.8, 0.4]} b={[0.66, -0.75, 0.3]} r={0.17} c="#c04a32" />
          <Ball p={[0.6 - press * 0.1, -0.64 + press * 0.1, 0.3]} r={0.17} c={SKIN} />
          <Limb a={[0.55 - press * 0.1, -0.55 + press * 0.1, 0.27]} b={[0.33 - press * 0.18, -0.2 - press * 0.02, 0.2 - press * 0.15]} r={0.075} c={SKIN} />
        </group>
      </Cab>
    </>;
  }
  if (f < J) {
    if (f < I + 62) return <>
      {move(f, I, I + 62, [0, 0.1, 9.8], [0.15, 0.05, 9.0], [0.05, -0.35, 0], [0.1, -0.4, 0])}
      <Cab f={f} warm={0.3}>
        <HockeyBag />
        <group position={[-0.68, -0.02, 0]}><Handyman t={t} face={{ mouth: "flat", brow: 0.4, look: f > I + 22 ? 1 : 0 }} tilt={[0.08, f > I + 22 ? 0.3 : 0, 0]} L={[-0.45, -0.8, 0.85]} R={[0.45, -0.8, 0.85]} /></group>
        <Torus p={[-0.68, -1.2, 1.05]} r={0.52} t={0.075} c="#222739" rot={[-0.4, 0, 0]} />
        <group position={[0.42, -1.05, 1.75]} rotation={[-0.12, -0.18, 0]}><Phone p={[0, 0, 0]} w={0.56} mode="clock" time="5:35" shot={shot} /></group>
      </Cab>
    </>;
    // wide: he backs out past the second van while the clipboard goes up for the next guy
    const x = interpolate(f, [I + 66, J], [-0.7, -3.4], { ...clamp, easing: Easing.inOut(Easing.quad) });
    const up = sp(t, I + 76, 12);
    return <>
      {move(f, I + 62, J, [0.1, 3.4, 13.0], [-0.2, 3.6, 14.0], [0, -0.1, -0.5], [-0.1, -0.1, -0.5])}
      <Yard f={f} storm={0.5} />
      <Guy who="owner" p={OWNER} ry={-0.2} t={t} face={{ mouth: "grin", look: 0 }} L={lerp3(holdL, [-0.5, 0.35, 0.7], up)} R={lerp3(holdR, [0.5, 0.35, 0.7], up)}>
        <group position={[0, -0.75 + up * 1.2, 0.75]}><Clipboard add={1} w={0.62} /></group>
      </Guy>
      <Guy who="next" p={[0.3, stand(), -0.95]} ry={0.65} t={t} face={{ mouth: "flat", look: 1 }} />
      <Van x={x} z={0.6} tail={1} driver={<Handyman t={t} face={{ mouth: "flat", look: -1 }} tilt={[0, -0.4, 0]} L={[-0.3, -0.6, 0.8]} R={[0.6, -0.55, 0.9]} />} />
      <Van x={0.75} z={2.9} body="#8fb1d9" stripe="#24427a" lights={0} s={0.66} />
    </>;
  }
  // heading down the snowy street
  const k = ip(f, [J, J + 130], [0, 1]);
  return <>
    <Cam p={[0, 1.4, 10]} at={[0, -0.1, 0]} />
    <Sky />
    <Box p={[0, G - 0.12, -1]} s={[26, 0.24, 24]} c="#c3cbe6" />
    <Box p={[0, G + 0.01, -1]} s={[3.4, 0.02, 20]} c="#565d7e" />
    {[0, 1, 2, 3, 4].map((i) => <group key={i}>{[-1, 1].map((s) => <group key={s} position={[s * 3.1, G + 0.7, 1 - i * 2.2]}>
      <Box s={[1.7, 1.4, 1.2]} c={["#7f95a8", "#a8786a", "#8a9a72"][(i + (s > 0 ? 1 : 0)) % 3]} />
      <Box p={[0, 0.82, 0]} s={[1.9, 0.26, 1.4]} c="#eef3ff" />
      <Window p={[-s * 0.45, 0, 0.62]} s={[0.4, 0.4]} />
    </group>)}</group>)}
    <group position={[0.25, G + 0.62 - k * 0.1, 3.2 - k * 5.5]}>
      {/* the van from behind */}
      <Box s={[1.25, 1.2, 0.9]} c="#c9c6c4" rad={0.2} />
      <Box p={[0, 0.1, 0.46]} s={[0.04, 0.9, 0.02]} c="#9aa3b8" />
      {[-0.27, 0.27].map((x) => <Box key={x} p={[x, 0.26, 0.47]} s={[0.4, 0.34, 0.02]} c="#232c47" />)}
      <Box p={[0, -0.28, 0.46]} s={[1.1, 0.1, 0.02]} c="#ea6b14" />
      {[-0.45, 0.45].map((x) => <group key={x}>
        <Box p={[x, -0.05, 0.47]} s={[0.15, 0.32, 0.05]} c="#ff4a30" e="#ff2a12" ei={2} />
        <pointLight position={[x, -0.1, 0.8]} color="#ff4a30" intensity={0.5} distance={1.6} />
        <Cyl p={[x * 1.05, -0.65, 0.1]} r={0.22} h={0.26} c="#1e2230" rot={[0, 0, Math.PI / 2]} />
      </group>)}
      {[-0.35, 0.35].map((x) => <Cyl key={x} p={[x, 0.68, 0]} r={0.035} h={0.9} c="#9aa3b8" rot={[Math.PI / 2, 0, 0]} />)}
    </group>
    <Snow f={f} z={3} n={90} />
  </>;
};

const Bubble: React.FC<{ from: number; to: number; text: string; x: number; y: number; w: number; size: number; tail: number }> = ({ from, to, text, x, y, w, size, tail }) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const s = spring({ frame: f - from, fps: 30, config: { damping: 12 } });
  return <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${s})`, background: "#fff", color: "#141a2c", fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.12, textAlign: "center", padding: "34px 30px", borderRadius: 60, boxSizing: "border-box", boxShadow: "0 14px 0 rgba(0,0,0,.25)" }}>
    {text}
    <div style={{ position: "absolute", bottom: -54, left: tail, width: 0, height: 0, borderLeft: "34px solid transparent", borderRight: "34px solid transparent", borderTop: "60px solid #fff" }} />
  </div>;
};

export const PriceShopper: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => delayRender("site screenshot"));
  useEffect(() => {
    const i = new Image();
    i.onload = () => { setImg(i); continueRender(handle); };
    i.src = staticFile("site/quote6pm/guide.png");
  }, [handle]);
  return (
    <AbsoluteFill style={{ background: "#232c55" }}>
      <Stage camera={{ position: [0, 2, 12], fov: 38 }} floorY={G + 0.02} tint="#333f6e" keyColor="#ffd9b8" shadows={false}>
        <Scene shot={img!} />
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(12,16,34,.72) 0%, rgba(12,16,34,.5) 19%, rgba(12,16,34,0) 31%)" }} />

      <Caption text="Across town for a free quote." from={-14} to={B} size={104} />
      <Caption text="Kid's hockey at six." from={B} to={C_} size={104} />
      <Caption text="A job, or a gas bill?" from={C_} to={D} size={104} />
      <Caption text="He loves your price." from={D} to={E} size={104} />
      <Bubble from={D + 68} to={E} text="Looks good!" x={520} y={560} w={470} size={66} tail={260} />
      <Caption text="Under a list of other prices." from={E} to={F} size={96} />
      <Caption text="So you knock some off." from={F} to={G_} size={100} />
      <Bubble from={G_ + 4} to={G_ + 56} text={'"Great. Next guy can beat that."'} x={90} y={190} w={900} size={86} tail={520} />
      <Caption text={'"Great. Next guy can beat that."'} from={G_ + 56} to={H} size={88} />
      <Caption text="Quote only the jobs you want." from={H} to={I} size={96} />
      <Caption text="Get a photo before you drive." from={I} to={J} size={100} />
      <CommentCard from={V[9] + 40} question="How far was your worst one?" prompt="Tell us below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="quote6pm" n={i + 1} at={at} />)}
      <Sfx name="quote6pm/street" at={0} volume={0.16} />
      <Sfx name="quote6pm/arrive" at={0} volume={0.35} />
      <Sfx name="quote6pm/tape" at={D + 5} volume={0.4} />
      <Sfx name="quote6pm/scratch" at={F + 14} volume={0.4} />
      <Sfx name="quote6pm/arrive" at={G_ + 56} volume={0.45} />
      <Sfx name="quote6pm/tap" at={H + 44} volume={0.35} />
      <Sfx name="jingle/warm-woman" at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
