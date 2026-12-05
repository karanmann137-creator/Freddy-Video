// "Don't paint over that stain yet." — diy-or-pro for clients, needle-felt look.
// One real place: a Calgary kitchen on a bright winter morning, with the bathroom right above it
// cut open like a dollhouse, the basement doorway beside it and the back yard outside.
// Everything is lumpy wool: a fibre texture on every surface and loose fibres standing off the edges.
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { Caption, CommentCard, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

// ---------- timing (30 fps). Line lengths from tools/tts.py: 88 130 94 154 157 147 134 127 156 175 173 160 132 119 ----------
const V = [4, 106, 264, 374, 544, 716, 878, 1028, 1180, 1352, 1543, 1732, 1908, 2072];
const B = { b2: 100, cup: 178, b3: 252, b4: 368, b5: 538, b6: 710, b7: 872, b8: 1022, up: 1098, b9: 1172, b10: 1344, b11: 1536, b12: 1724, b13: 1900, card: 2068, total: 2232 };
export const ceilingStainFrames = B.total;

type V3 = [number, number, number];
const io = Easing.inOut(Easing.cubic);
const seg = (f: number, a: number, b: number, e = io) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const V3of = (a: V3) => new THREE.Vector3(...a);

// ---------- felt: fibre texture, lumpy geometry, loose fibres ----------
const cache = new Map<string, any>();
const once = <T,>(k: string, make: () => T): T => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
const feltCanvas = () => once("feltCanvas", () => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!;
  g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 170; i++) { const x = rnd(i) * 512, y = rnd(i + 999) * 512, r = 8 + rnd(i + 5) * 28, v = rnd(i + 7) > 0.5 ? 255 : 195;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.5)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.lineCap = "round";
  for (let i = 0; i < 9000; i++) {
    const x = rnd(i * 3) * 512, y = rnd(i * 3 + 1) * 512, a = rnd(i * 3 + 2) * 6.283, l = 5 + rnd(i + 17) * 13, v = Math.floor(150 + rnd(i + 31) * 105);
    g.strokeStyle = `rgba(${v},${v},${v},.8)`; g.lineWidth = 1 + rnd(i + 41) * 1.4;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.8) * l * 0.6, y + Math.sin(a + 0.8) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
});
const feltTex = (rx: number, ry: number) => once(`tex${rx}x${ry}`, () => {
  const t = new THREE.CanvasTexture(feltCanvas()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
});
const lumpy = (g: THREE.BufferGeometry, amp: number) => {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x + amp * Math.sin(y * 11 + z * 7 + 1.3), y + amp * Math.sin(z * 12 + x * 8 + 2.1), z + amp * Math.sin(x * 10 + y * 9 + 4.2));
  }
  g.computeVertexNormals(); return g;
};
const fibres = (g: THREE.BufferGeometry, len: number, density: number) => {
  const mesh = new THREE.Mesh(g);
  let s = 12345; const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const sampler = new MeshSurfaceSampler(mesh); (sampler as any).setRandomGenerator(rand); sampler.build();
  const pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
  let area = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = idx ? idx.count / 3 : pos.count / 3;
  for (let i = 0; i < tri; i++) { const at = (k: number) => (idx ? idx.getX(i * 3 + k) : i * 3 + k); a.fromBufferAttribute(pos, at(0)); b.fromBufferAttribute(pos, at(1)); c.fromBufferAttribute(pos, at(2)); area += b.sub(a).cross(c.sub(a)).length() / 2; }
  const n = Math.min(1100, Math.max(40, Math.floor(area * density)));
  const out: number[] = []; const p = new THREE.Vector3(), nm = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(p, nm);
    const t = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    const m = p.clone().addScaledVector(nm, len * 0.45).addScaledVector(t, len * 0.5);
    const e = m.clone().addScaledVector(nm, len * (rand() - 0.3) * 0.6).addScaledVector(t, len * 0.6).add(new THREE.Vector3((rand() - 0.5) * len, (rand() - 0.5) * len, 0));
    out.push(p.x, p.y, p.z, m.x, m.y, m.z, m.x, m.y, m.z, e.x, e.y, e.z);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); return fg;
};
type Shape = { k: "ball"; r: number } | { k: "box"; s: V3; rad?: number } | { k: "cyl"; r: number; r2?: number; h: number } | { k: "cap"; r: number; l: number } | { k: "torus"; r: number; t: number } | { k: "cone"; r: number; h: number };
const makeGeo = (s: Shape) => {
  if (s.k === "ball") return lumpy(new THREE.SphereGeometry(s.r, 28, 20), Math.min(0.016, s.r * 0.05));
  if (s.k === "box") return lumpy(new RoundedBoxGeometry(s.s[0], s.s[1], s.s[2], 5, Math.min(s.rad ?? 0.07, Math.min(...s.s) / 2.15)), Math.min(0.012, Math.min(...s.s) * 0.07));
  if (s.k === "cyl") return lumpy(new THREE.CylinderGeometry(s.r, s.r2 ?? s.r, s.h, 28, 6), Math.min(0.01, s.r * 0.06));
  if (s.k === "cap") return lumpy(new THREE.CapsuleGeometry(s.r, s.l, 8, 20), Math.min(0.012, s.r * 0.07));
  if (s.k === "cone") return lumpy(new THREE.ConeGeometry(s.r, s.h, 24, 10), 0.025);
  return lumpy(new THREE.TorusGeometry(s.r, s.t, 14, 40), Math.min(0.008, s.t * 0.1));
};
const Felt: React.FC<{ g: Shape; c: string; p?: V3; r?: V3; s?: V3 | number; q?: THREE.Quaternion; fz?: number; e?: string; ei?: number; rep?: number }> =
  ({ g, c, p, r, s, q, fz = 1, e, ei, rep = 2 }) => {
    const key = JSON.stringify(g);
    const geo = once("g" + key, () => makeGeo(g));
    const fg = fz > 0 ? once("f" + key, () => fibres(geo, 0.045, 260)) : null;
    const tex = feltTex(rep, rep);
    return (
      <group position={p} {...(q ? { quaternion: q } : { rotation: r ?? [0, 0, 0] })} scale={typeof s === "number" ? [s, s, s] : s ?? [1, 1, 1]}>
        <mesh geometry={geo}><meshStandardMaterial color={c} map={tex} bumpMap={tex} bumpScale={2.2} roughness={1} metalness={0} emissive={e ?? "#000000"} emissiveIntensity={ei ?? 0} /></mesh>
        {fg ? <lineSegments geometry={fg}><lineBasicMaterial color={mix(c, "#ffffff", 0.22)} transparent opacity={0.55 * fz} /></lineSegments> : null}
      </group>
    );
  };
const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; rad?: number; fz?: number; e?: string; ei?: number; rep?: number }> = ({ s, rad, ...o }) => <Felt g={{ k: "box", s, rad }} {...o} />;
const Ball: React.FC<{ p: V3; rr: number; c: string; s?: V3; fz?: number; e?: string; ei?: number }> = ({ rr, ...o }) => <Felt g={{ k: "ball", r: rr }} {...o} />;
const Cyl: React.FC<{ p: V3; rr: number; h: number; c: string; r?: V3; r2?: number; fz?: number; e?: string; ei?: number }> = ({ rr, h, r2, ...o }) => <Felt g={{ k: "cyl", r: rr, h, r2 }} {...o} />;
/** a wool sausage from a to b */
const Rod: React.FC<{ a: V3; b: V3; rr: number; c: string; fz?: number }> = ({ a, b, rr, c, fz = 1 }) => {
  const A = V3of(a), Bv = V3of(b), d = Bv.clone().sub(A), len = Math.max(0.02, d.length());
  const l = Math.round(len * 20) / 20;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = A.clone().add(Bv).multiplyScalar(0.5);
  return <Felt g={{ k: "cap", r: rr, l: Math.max(0.01, l) }} c={c} p={[mid.x, mid.y, mid.z]} q={q} s={[1, len / Math.max(0.01, l) > 1.5 ? 1 : (len + 2 * rr) / (Math.max(0.01, l) + 2 * rr), 1]} fz={fz} />;
};
const softDot = () => once("dot", () => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
});
const Glow: React.FC<{ p: V3; size: number; color: string; o: number; add?: boolean }> = ({ p, size, color, o, add = true }) => o <= 0.01 ? null :
  <sprite position={p} scale={[size, size, 1]}><spriteMaterial map={softDot()} color={color} transparent opacity={o} depthWrite={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} /></sprite>;
const Shadow: React.FC<{ p: V3; w: number; d: number; o?: number }> = ({ p, w, d, o = 0.42 }) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={softDot()} color="#2a1a10" transparent opacity={o} depthWrite={false} /></mesh>
);

// ---------- people ----------
type Look = { top: string; legs: string; hair: string; skin: string; cap?: string; bib?: string; bun?: boolean };
const ANA: Look = { top: "#2f8a8c", legs: "#3d4a72", hair: "#6b3d22", skin: "#e8b394", bun: true };
const JO: Look = { top: "#b84f6b", legs: "#51565f", hair: "#2c211d", skin: "#b57a56" };
const PRO: Look = { top: "#d8742c", legs: "#33476e", hair: "#3a2a20", skin: "#dca27f", cap: "#33476e", bib: "#33476e" };
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const elbowOf = (s: V3, w: V3, pole: V3, l1: number, l2: number): V3 => {
  const S = V3of(s), d = V3of(w).sub(S), L = Math.min(d.length(), l1 + l2 - 0.002), n = d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const P = V3of(pole).sub(S); P.sub(n.clone().multiplyScalar(P.dot(n))).normalize();
  const e = S.clone().add(n.clone().multiplyScalar(a)).add(P.multiplyScalar(h)); return [e.x, e.y, e.z];
};
const ARM = 1.12;
const shoulderOf = (pos: V3, ry: number, side: -1 | 1, lift = 0): V3 => add(pos, rotY([side * 0.29, 1.5 + lift, 0], ry));
/** keep a wanted hand position within arm's reach */
const reach = (s: V3, w: V3, max = ARM - 0.02): V3 => { const d = V3of(w).sub(V3of(s)); if (d.length() <= max) return w; d.setLength(max); return [s[0] + d.x, s[1] + d.y, s[2] + d.z]; };
const Person: React.FC<{ pos: V3; ry?: number; look: Look; l?: V3; r?: V3; headY?: number; headX?: number; walk?: number; lift?: number; shadow?: boolean; mouth?: "o" | "smile" }> =
  ({ pos, ry = 0, look, l, r, headY = 0, headX = 0, walk = 0, lift = 0, shadow = true, mouth = "smile" }) => {
    const rest = (side: -1 | 1) => add(pos, rotY([side * 0.42, 0.88, 0.08], ry));
    const arm = (side: -1 | 1, want?: V3) => {
      const s = shoulderOf(pos, ry, side, lift), w = reach(s, want ?? rest(side));
      const e = elbowOf(s, w, add(s, rotY([side * 0.9, -0.55, -0.35], ry)), 0.56, 0.56);
      return <group><Rod a={s} b={e} rr={0.105} c={look.top} /><Rod a={e} b={lerp3(e, w, 0.86)} rr={0.09} c={look.top} /><Ball p={w} rr={0.095} c={look.skin} fz={0.5} /></group>;
    };
    const leg = (side: -1 | 1) => {
      const sw = Math.sin(walk + (side > 0 ? Math.PI : 0)) * (walk ? 0.2 : 0);
      const hip = add(pos, rotY([side * 0.13, 0.9, 0], ry)), foot = add(pos, rotY([side * 0.17, 0.13 + Math.max(0, sw) * 0.4, sw], ry));
      return <group><Rod a={hip} b={foot} rr={0.12} c={look.legs} /><Box p={add(foot, rotY([0, -0.06, 0.07], ry))} s={[0.22, 0.14, 0.36]} c="#4a3426" r={[0, ry, 0]} /></group>;
    };
    return (
      <group>
        {shadow ? <Shadow p={[pos[0], pos[1] + 0.015, pos[2]]} w={1.1} d={0.8} /> : null}
        {leg(-1)}{leg(1)}
        <Felt g={{ k: "cap", r: 0.27, l: 0.42 }} c={look.top} p={add(pos, [0, 1.2 + lift * 0.5, 0])} r={[0, ry, 0]} s={[1.05, 1, 0.82]} />
        {look.bib ? <Box p={add(pos, rotY([0, 1.1, 0.2], ry))} s={[0.34, 0.46, 0.1]} c={look.bib} r={[0, ry, 0]} /> : null}
        {arm(-1, l)}{arm(1, r)}
        <group position={add(pos, [0, 1.96 + lift * 0.4, 0])} rotation={[0, ry + headY, 0]}>
          <group rotation={[headX, 0, 0]}>
            <Ball p={[0, 0, 0]} rr={0.28} c={look.skin} fz={0.35} />
            <Ball p={[0, 0.11, -0.07]} rr={0.285} c={look.hair} s={[1.04, 0.92, 1]} />
            {look.bun ? <Ball p={[0, 0.36, -0.14]} rr={0.13} c={look.hair} /> : null}
            {look.cap ? <><Ball p={[0, 0.17, -0.01]} rr={0.27} c={look.cap} s={[1.1, 0.62, 1.1]} /><Box p={[0, 0.17, 0.3]} s={[0.34, 0.05, 0.2]} c={look.cap} /></> : null}
            {[-1, 1].map((k) => <mesh key={k} position={[k * 0.095, 0.0, 0.268]}><sphereGeometry args={[0.028, 12, 10]} /><meshStandardMaterial color="#1d1512" roughness={0.4} /></mesh>)}
            {[-1, 1].map((k) => <mesh key={"c" + k} position={[k * 0.16, -0.075, 0.232]} scale={[1, 0.65, 0.4]}><sphereGeometry args={[0.052, 12, 10]} /><meshStandardMaterial color="#d9776a" roughness={1} transparent opacity={0.75} /></mesh>)}
            {mouth === "o" ? <mesh position={[0, -0.13, 0.255]}><sphereGeometry args={[0.036, 12, 10]} /><meshStandardMaterial color="#6d2f2a" /></mesh>
              : <mesh position={[0, -0.095, 0.262]} rotation={[0.25, 0, Math.PI]}><torusGeometry args={[0.055, 0.012, 8, 20, Math.PI]} /><meshStandardMaterial color="#7a3a30" /></mesh>}
          </group>
        </group>
      </group>
    );
  };

// ---------- ceiling geometry and the stain painted on it ----------
const ST = { x: 0.15, z: -0.35 };
const PIV: V3 = [0, 3.425, -0.2]; // middle of the ceiling board
const SLOPE = 0.205;
const ceilPt = (x: number, z: number, drop = 0): V3 => [x, PIV[1] + (z - PIV[2]) * Math.tan(SLOPE) - drop, z];
const shapeR = (a: number) => 1 + 0.13 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a + 4) + 0.04 * Math.sin(9 * a);
const LINE_R = 0.6;
const stainEdge = (a: number, r: number): { x: number; z: number } => ({ x: ST.x + Math.cos(a) * r * shapeR(a) * 1.12, z: ST.z + Math.sin(a) * r * shapeR(a) * 0.95 });
const pencilAngle = (t: number) => Math.PI * 0.95 - t * Math.PI * 2;

function useCanvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = React.useMemo(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, [w, h]);
  const tex = React.useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [cv]);
  const g = cv.getContext("2d")!; g.save(); g.clearRect(0, 0, w, h); draw(g, w, h); g.restore(); tex.needsUpdate = true; return tex;
}
const fibreWash = (g: CanvasRenderingContext2D, w: number, h: number, base: string, o = 0.55) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "multiply"; g.globalAlpha = o;
  for (let x = 0; x < w; x += 512) for (let y = 0; y < h; y += 512) g.drawImage(feltCanvas(), x, y);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

type Stain = { r: number; a: number; line: number; paint: number };
const stainAt = (f: number): Stain => {
  if (f >= B.card) return { r: 0.52, a: 1, line: 1, paint: 0 };
  let r = 0.46, a = 1;
  if (f >= B.b2) { const t = seg(f, 118, 172); a = lerp(1, 0.3, t); r = lerp(0.46, 0.37, t); }
  if (f >= B.b3) { const t = seg(f, B.b3 + 6, 352); a = lerp(0.5, 1, Math.min(1, t * 2)); r = lerp(0.37, 0.53, t); }
  if (f >= B.b4) { r = 0.53; a = 1; }
  if (f >= B.b8) r = lerp(0.53, 0.84, seg(f, 1024, 1076));
  if (f >= B.up) r = lerp(0.84, 0.87, seg(f, B.up, B.b10));
  return { r, a, line: seg(f, 624, 702, Easing.inOut(Easing.sin)), paint: f >= B.b13 ? seg(f, 1912, 1962) : 0 };
};

const Ceiling: React.FC<{ f: number }> = ({ f }) => {
  const s = stainAt(f);
  const W = 1280, H = 736;
  const px = (x: number) => ((x + 3.2) / 6.4) * W;
  const py = (z: number) => ((1.6 - z) / 3.6) * H;
  const under = useCanvasTex(W, H, (g) => {
    fibreWash(g, W, H, "#f3e6cf", 0.5);
    const path = (r: number) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * 6.2832, e = stainEdge(a, r); i ? g.lineTo(px(e.x), py(e.z)) : g.moveTo(px(e.x), py(e.z)); } g.closePath(); };
    g.globalAlpha = s.a;
    g.shadowColor = "rgba(150,100,40,.85)"; g.shadowBlur = 26; path(s.r); g.fillStyle = "rgba(196,146,80,.78)"; g.fill(); g.shadowBlur = 0;
    path(s.r * 0.62); g.fillStyle = "rgba(214,170,106,.7)"; g.fill();
    path(s.r * 0.34); g.fillStyle = "rgba(170,116,58,.55)"; g.fill();
    path(s.r * 0.97); g.strokeStyle = "rgba(122,74,30,.92)"; g.lineWidth = 11; g.stroke();
    g.lineCap = "round";
    for (let i = 0; i < 900; i++) {
      const a = rnd(i) * 6.2832, k = i < 520 ? 0.9 + rnd(i + 3) * 0.17 : Math.sqrt(rnd(i + 3)) * 0.9, e = stainEdge(a, s.r * k), l = 7 + rnd(i + 8) * 16, d = rnd(i + 9) * 6.28;
      g.strokeStyle = i % 3 ? "rgba(128,78,32,.75)" : "rgba(188,134,70,.8)"; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(px(e.x), py(e.z)); g.quadraticCurveTo(px(e.x) + Math.cos(d + 1) * l * 0.6, py(e.z) + Math.sin(d + 1) * l * 0.6, px(e.x) + Math.cos(d) * l, py(e.z) + Math.sin(d) * l); g.stroke();
    }
    g.globalAlpha = 1;
    if (s.line > 0.002) {
      g.strokeStyle = "#2b2d33"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
      const n = Math.max(2, Math.floor(150 * s.line));
      for (let i = 0; i <= n; i++) { const e = stainEdge(pencilAngle(i / 150), LINE_R); const jx = (rnd(i) - 0.5) * 2.5; i ? g.lineTo(px(e.x) + jx, py(e.z)) : g.moveTo(px(e.x), py(e.z)); }
      g.stroke();
    }
    if (s.paint > 0) {
      // roller strokes: bands of fresh white sweeping across the stain
      const x0 = px(-1.15), x1 = px(1.45);
      for (let k = 0; k < 5; k++) {
        const t = clampN(s.paint * 5 - k, 0, 1); if (t <= 0) continue;
        const yy = py(0.75) + k * ((py(-1.45) - py(0.75)) / 5), hh = (py(-1.45) - py(0.75)) / 5 + 16;
        const w2 = (x1 - x0) * t, from = k % 2 ? x1 - w2 : x0;
        g.fillStyle = "#fbfaf4"; g.beginPath(); g.roundRect(from, yy - 8, w2, hh, 30); g.fill();
        g.strokeStyle = "rgba(205,200,188,.5)"; g.lineWidth = 2; for (let j = 0; j < 7; j++) { g.beginPath(); g.moveTo(from + 10, yy + j * (hh / 7)); g.lineTo(from + w2 - 10, yy + j * (hh / 7) + (rnd(k * 9 + j) - 0.5) * 8); g.stroke(); }
      }
    }
  });
  // top of the drywall, seen when the floor above is lifted away
  const wet = f >= B.b13 ? seg(f, 1968, 2060) : 0;
  const top = useCanvasTex(768, 440, (g, w, h) => {
    fibreWash(g, w, h, "#cfc4ae", 0.6);
    const blot = (cx: number, cy: number, r: number, c: string) => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, c); gr.addColorStop(0.75, c); gr.addColorStop(1, "rgba(90,60,35,0)"); g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, q = r * shapeR(a); i ? g.lineTo(cx + Math.cos(a) * q * 1.2, cy + Math.sin(a) * q * 0.8) : g.moveTo(cx + Math.cos(a) * q * 1.2, cy + Math.sin(a) * q * 0.8); } g.fill(); };
    const cx = ((ST.x + 3.2) / 6.4) * w, cy = ((ST.z + 2) / 3.6) * h;
    blot(cx, cy, 80 + wet * 90, "rgba(120,84,50,.85)"); blot(cx + 10, cy + 6, 45 + wet * 60, "rgba(80,52,32,.9)");
  });
  const slope = f >= B.b13 && f < B.card ? lerp(SLOPE, -0.34, seg(f, 1964, 2012)) : SLOPE;
  const sag = f >= B.b9 && f < B.b11 ? seg(f, 1190, 1252, Easing.out(Easing.back(1.6))) * (1 + 0.04 * Math.sin(f / 4)) : 0;
  const sag2 = f >= B.b9 && f < B.b11 ? seg(f, 1222, 1266, Easing.out(Easing.back(2.2))) : 0;
  const L = 3.6 / Math.cos(SLOPE);
  return (
    <group>
      <group position={PIV} rotation={[-slope, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[6.4, L]} /><meshStandardMaterial map={under} emissive="#ffffff" emissiveMap={under} emissiveIntensity={0.3} roughness={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[6.4, L]} /><meshStandardMaterial map={top} roughness={1} /></mesh>
        <Box p={[0, 0.03, L / 2]} s={[6.5, 0.14, 0.1]} c="#e6d8bd" />
        {wet > 0 ? Array.from({ length: 26 }).map((_, i) => {
          const grow = clampN(wet * 1.9 - i / 30, 0, 1); if (grow <= 0) return null;
          const a = rnd(i) * 6.28, d = Math.sqrt(rnd(i + 4)) * 0.75;
          return <Ball key={i} p={[ST.x + Math.cos(a) * d * 1.2, 0.09, (ST.z - PIV[2]) + Math.sin(a) * d * 0.75]} rr={0.1} c={i % 3 ? "#5f8a4a" : "#8fae5e"} s={[grow * (0.5 + rnd(i + 2) * 0.8), grow * 0.6, grow * (0.5 + rnd(i + 3) * 0.7)]} />;
        }) : null}
        {wet > 0.1 ? <Ball p={[ST.x, -0.03, ST.z - PIV[2]]} rr={0.5} c="#9a7448" s={[1.3 * wet, 0.28 * wet, 0.9 * wet]} /> : null}
      </group>
      {sag > 0.01 ? <>
        <Ball p={ceilPt(ST.x + 0.05, ST.z, sag * 0.04)} rr={0.5} c="#c9a066" s={[1.2, 0.62 * sag, 0.95]} />
        <Ball p={ceilPt(ST.x + 0.1, ST.z + 0.05, 0.25 * sag)} rr={0.2} c="#b68a52" s={[1, sag, 1]} />
      </> : null}
      {sag2 > 0.01 ? <Ball p={ceilPt(ST.x - 0.45, ST.z + 0.35, 0.07)} rr={0.15} c="#d8b47c" s={[sag2, sag2, sag2]} /> : null}
      {sag2 > 0.5 ? [0, 1].map((k) => { const t = ((f + k * 17) % 34) / 34; const p = ceilPt(ST.x + 0.1, ST.z + 0.05, 0.48 + t * t * 1.5); return <Ball key={k} p={p} rr={0.045} c="#5aa7d8" s={[1, 1.5, 1]} fz={0} />; }) : null}
    </group>
  );
};
function clampN(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }

// ---------- kitchen ----------
const WALL = "#e9bd68", SAGE = "#8fae8a", WOOD = "#a8703f", CREAM = "#f1e3c8";
const Pine: React.FC<{ p: V3; s?: number; bend?: number; snow?: boolean }> = ({ p, s = 1, bend = 0, snow = true }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.25, 0]} rr={0.1} h={0.5} c="#6f4a2f" />
    <group rotation={[0, 0, bend]}>
      {[0, 1, 2].map((i) => <group key={i}>
        <Felt g={{ k: "cone", r: 0.62 - i * 0.14, h: 0.8 }} c="#3f7552" p={[-bend * i * 0.18, 0.75 + i * 0.45, 0]} />
        {snow ? <Felt g={{ k: "cone", r: 0.24 - i * 0.04, h: 0.28 }} c="#f4f7fb" p={[-bend * i * 0.18, 1.04 + i * 0.45, 0]} s={1.08} /> : null}
      </group>)}
    </group>
  </group>
);
const Window: React.FC<{ f: number }> = ({ f }) => (
  <group position={[-1.75, 1.92, -1.97]}>
    <mesh><planeGeometry args={[1.55, 1.35]} /><meshBasicMaterial color="#a9d8f2" /></mesh>
    <mesh position={[0.4, 0.34, 0.005]}><circleGeometry args={[0.16, 32]} /><meshBasicMaterial color="#ffeaa0" /></mesh>
    <Ball p={[-0.2, -0.78, -0.04]} rr={0.55} c="#f4f7fb" s={[1.5, 0.55, 0.12]} />
    <group position={[-0.42, -0.62, 0.06]} scale={[0.5, 0.5, 0.12]}><Pine p={[0, 0, 0]} /></group>
    {Array.from({ length: 9 }).map((_, i) => { const t = (rnd(i) + f / (140 + rnd(i + 2) * 90)) % 1; return <mesh key={i} position={[-0.68 + rnd(i + 5) * 1.36 + Math.sin(f / 30 + i) * 0.05, 0.62 - t * 1.2, 0.09]}><sphereGeometry args={[0.018, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>; })}
    {[[0, 0.72, 1.75, 0.11], [0, -0.72, 1.85, 0.15], [-0.82, 0, 0.11, 1.45], [0.82, 0, 0.11, 1.45], [0, 0, 0.055, 1.35], [0, 0.0, 1.55, 0.055]].map(([x, y, w, h], i) => <Box key={i} p={[x, y, 0.08]} s={[w, h, 0.12]} c="#fbf6ea" />)}
    <Cyl p={[0.52, -0.55, 0.22]} rr={0.1} h={0.18} c="#c4663f" r2={0.075} />
    {[-0.07, 0.02, 0.09].map((x, i) => <Ball key={i} p={[0.52 + x, -0.38 + (i % 2) * 0.06, 0.22]} rr={0.075} c="#4f8a52" />)}
  </group>
);
const PaintCan: React.FC<{ p: V3; open?: boolean; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0, 0]} rr={0.19} h={0.36} c="#c9ced6" />
    <Cyl p={[0, 0.0, 0]} rr={0.197} h={0.18} c="#f7f4ec" />
    <Ball p={[0, 0.0, 0.19]} rr={0.05} c="#ea6b14" s={[1, 1, 0.25]} />
    <Cyl p={[0, 0.19, 0]} rr={0.2} h={0.035} c="#aab0ba" />
    <Felt g={{ k: "torus", r: 0.19, t: 0.012 }} c="#6d727c" p={[0, 0.17, 0]} r={[-0.5, 0, 0]} fz={0} />
  </group>
);
const Table: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Shadow p={[0, 0.012, 0]} w={1.7} d={1.3} />
    <Cyl p={[0, 0.98, 0]} rr={0.68} h={0.11} c="#c7794a" />
    <Cyl p={[0, 0.5, 0]} rr={0.1} h={0.9} c={WOOD} />
    <Cyl p={[0, 0.06, 0]} rr={0.4} h={0.1} c={WOOD} />
  </group>
);
const Bowl: React.FC<{ p: V3; f: number }> = ({ p, f }) => {
  const hit = f >= 334 && f < 366 ? (f - 334) / 32 : -1;
  return (
    <group position={p}>
      <Cyl p={[0, 0.1, 0]} rr={0.27} r2={0.16} h={0.19} c="#4f86b8" />
      <Cyl p={[0, 0.2, 0]} rr={0.235} h={0.025} c="#f6efdc" fz={0} />
      {Array.from({ length: 16 }).map((_, i) => <Felt key={i} g={{ k: "torus", r: 0.034, t: 0.017 }} c="#d9a441" p={[Math.cos(i * 2.4) * Math.sqrt(i / 16) * 0.19, 0.222, Math.sin(i * 2.4) * Math.sqrt(i / 16) * 0.19]} r={[Math.PI / 2 + (rnd(i) - 0.5), 0, 0]} fz={0} />)}
      {hit >= 0 ? <>
        {Array.from({ length: 9 }).map((_, i) => { const a = (i / 9) * 6.28; return <Ball key={i} p={[Math.cos(a) * hit * 0.48, 0.24 + Math.sin(hit * Math.PI) * (0.22 + rnd(i) * 0.12), Math.sin(a) * hit * 0.4]} rr={0.034} c="#fbf7ea" fz={0} />; })}
        <Felt g={{ k: "torus", r: 0.1, t: 0.012 }} c="#bfd9ea" p={[0, 0.235, 0]} r={[Math.PI / 2, 0, 0]} s={0.5 + hit * 1.9} fz={0} />
      </> : null}
    </group>
  );
};
const Stool: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Shadow p={[0, 0.013, 0.1]} w={1.3} d={1.0} />
    {[-0.36, 0.36].map((x) => [-0.24, 0.28].map((z) => <Rod key={`${x}${z}`} a={[x * 1.15, 0.03, z * 1.2]} b={[x * 0.85, 0.7, z * 0.7]} rr={0.055} c="#7d5230" />))}
    <Box p={[0, 0.72, 0]} s={[0.84, 0.1, 0.52]} c="#d89a58" />
    <Box p={[0, 0.36, 0.34]} s={[0.84, 0.09, 0.28]} c="#d89a58" />
  </group>
);
const Lamp: React.FC<{ on: number }> = ({ on }) => {
  const p = ceilPt(1.08, -0.05, 0.02);
  return (
    <group>
      <Cyl p={p} rr={0.2} h={0.07} c="#b9a27a" r={[-SLOPE, 0, 0]} />
      <Ball p={[p[0], p[1] - 0.09, p[2]]} rr={0.19} c="#fff2c4" s={[1, 0.7, 1]} e="#ffd66b" ei={0.65 * on} />
      <Glow p={[p[0], p[1] - 0.14, p[2] + 0.1]} size={0.9} color="#ffcf6a" o={0.4 * on} />
    </group>
  );
};
const Valve: React.FC<{ turn: number }> = ({ turn }) => (
  <group position={[3.82, 0, -1.55]}>
    <Cyl p={[0.0, 1.55, -0.08]} rr={0.085} h={2.9} c="#c07a4a" />
    <Rod a={[0, 1.38, -0.08]} b={[0, 1.38, 0.22]} rr={0.07} c="#b99a52" />
    <group position={[0, 1.38, 0.3]} rotation={[0, 0, turn]}>
      <Felt g={{ k: "torus", r: 0.27, t: 0.058 }} c="#d9432f" />
      {[0, 1, 2].map((k) => <group key={k} rotation={[0, 0, (k * Math.PI) / 3]}><Box p={[0, 0, 0]} s={[0.52, 0.055, 0.055]} c="#d9432f" /></group>)}
      <Ball p={[0, 0, 0.03]} rr={0.075} c="#b5362a" />
    </group>
  </group>
);
const Kitchen: React.FC<{ f: number }> = ({ f }) => {
  const card = f >= B.card;
  const tableAt: V3 = f < B.b5 || card ? [0.15, 0, -0.45] : f >= B.b9 ? [-2.1, 0, -1.15] : [1.8, 0, -0.75];
  const door = seg(f, B.cup + 4, B.cup + 24);
  const plankTex = feltTex(3, 0.4);
  return (
    <group>
      {/* floor: wool planks */}
      {Array.from({ length: 12 }).map((_, i) => <mesh key={i} position={[0.6, -0.04, -1.8 + i * 0.52]}><boxGeometry args={[11, 0.08, 0.5]} /><meshStandardMaterial color={i % 2 ? "#b88154" : "#a97247"} map={plankTex} bumpMap={plankTex} bumpScale={2} roughness={1} /></mesh>)}
      <Box p={[0.15, 0.01, -0.15]} s={[3.0, 0.04, 1.9]} c="#c9574a" rad={0.02} rep={4} />
      <Box p={[0.15, 0.035, -0.15]} s={[2.6, 0.02, 1.52]} c="#e8cfa4" rad={0.01} rep={4} />
      {/* back wall, with the basement doorway on the right */}
      <mesh position={[-1.05, 1.7, -2.05]}><planeGeometry args={[8.3, 3.5]} /><meshStandardMaterial color={WALL} map={feltTex(5, 2)} bumpMap={feltTex(5, 2)} bumpScale={2.5} roughness={1} /></mesh>
      <mesh position={[5.9, 1.7, -2.05]}><planeGeometry args={[2.4, 3.5]} /><meshStandardMaterial color={WALL} map={feltTex(2, 2)} roughness={1} /></mesh>
      <mesh position={[3.9, 1.7, -2.5]}><planeGeometry args={[1.8, 3.5]} /><meshStandardMaterial color="#564a58" map={feltTex(1.5, 2)} roughness={1} /></mesh>
      {[3.14, 4.68].map((x) => <Box key={x} p={[x, 1.55, -1.96]} s={[0.14, 3.1, 0.16]} c="#fbf6ea" />)}
      <Box p={[3.91, 3.08, -1.96]} s={[1.68, 0.14, 0.16]} c="#fbf6ea" />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[4.3, 0.55 - i * 0.18, -1.95 - i * 0.14]} s={[0.66, 0.1, 0.2]} c={mix("#8a6248", "#3d2f33", i / 3)} />)}
      <Rod a={[4.55, 1.45, -1.9]} b={[4.2, 0.75, -2.4]} rr={0.04} c="#8a6248" />
      {/* the house carries on past the doorway */}
      <mesh position={[5.2, 5.2, -2.04]}><planeGeometry args={[3.9, 4.1]} /><meshStandardMaterial color="#d9a653" map={feltTex(3, 3)} roughness={1} /></mesh>
      <Box p={[5.2, 3.2, -1.95]} s={[3.9, 0.22, 0.14]} c="#8a6a52" />
      <Valve turn={-seg(f, 1424, 1474) * Math.PI * 2.4} />
      <Window f={f} />
      {/* skirting and a little felt picture */}
      <Box p={[-1.05, 0.09, -1.99]} s={[8.2, 0.18, 0.08]} c="#fbf6ea" />
      <Box p={[-0.2, 2.2, -2.0]} s={[0.62, 0.74, 0.07]} c={WOOD} />
      <Box p={[-0.2, 2.2, -1.95]} s={[0.48, 0.6, 0.04]} c="#8cc0d8" />
      <Ball p={[-0.2, 2.08, -1.92]} rr={0.16} c="#f4f7fb" s={[1.3, 0.7, 0.2]} />
      <Ball p={[-0.1, 2.32, -1.92]} rr={0.07} c="#f0b23e" s={[1, 1, 0.3]} />
      {/* counter and upper cupboard with the paint can */}
      <Box p={[1.95, 0.5, -1.66]} s={[2.0, 0.96, 0.66]} c={SAGE} />
      <Box p={[1.95, 1.03, -1.63]} s={[2.1, 0.11, 0.76]} c={CREAM} />
      {[1.46, 2.44].map((x) => <group key={x}><Box p={[x, 0.48, -1.31]} s={[0.86, 0.74, 0.06]} c="#9dbb97" /><Ball p={[x + (x < 2 ? 0.3 : -0.3), 0.62, -1.25]} rr={0.045} c="#fbf6ea" /></group>)}
      <Box p={[2.18, 2.34, -1.99]} s={[1.5, 0.98, 0.08]} c="#5f7a5c" />
      {[[2.18, 2.86, 1.58, 0.1], [2.18, 1.84, 1.58, 0.1]].map(([x, y, w, h]) => <Box key={y} p={[x, y, -1.76]} s={[w, h, 0.5]} c={SAGE} />)}
      {[1.43, 2.93].map((x) => <Box key={x} p={[x, 2.35, -1.76]} s={[0.1, 1.04, 0.5]} c={SAGE} />)}
      <Box p={[2.58, 2.35, -1.49]} s={[0.66, 0.94, 0.07]} c="#9dbb97" />
      <group position={[1.49, 2.35, -1.49]} rotation={[0, -door * 2.0, 0]}><Box p={[0.34, 0, 0]} s={[0.66, 0.94, 0.07]} c="#9dbb97" /><Ball p={[0.57, -0.2, 0.06]} rr={0.045} c="#fbf6ea" /></group>
      {f < B.cup ? null : f >= B.b3 && !card ? <PaintCan p={[2.5, 1.27, -1.55]} /> : null}
      {card ? <PaintCan p={[-0.2, 1.22, -0.25]} /> : null}
      {/* kettle */}
      <Cyl p={[1.2, 1.24, -1.65]} rr={0.17} r2={0.2} h={0.3} c="#d9654a" /><Ball p={[1.2, 1.43, -1.65]} rr={0.06} c="#4a3426" /><Rod a={[1.35, 1.22, -1.65]} b={[1.52, 1.4, -1.65]} rr={0.035} c="#d9654a" />
      {/* table, breakfast and chair */}
      <Table p={tableAt} />
      {f < B.b5 || card ? <>
        <Bowl p={[tableAt[0] + (card ? 0.28 : 0), 1.035, tableAt[2] + 0.1]} f={f} />
        {!card ? <><Cyl p={[tableAt[0] - 0.42, 1.14, tableAt[2] + 0.12]} rr={0.095} h={0.2} c="#e7b13f" /><Felt g={{ k: "torus", r: 0.065, t: 0.018 }} c="#e7b13f" p={[tableAt[0] - 0.53, 1.14, tableAt[2] + 0.12]} /></> : null}
      </> : null}
      <Lamp on={f >= B.b9 && f < B.b11 ? (f > 1200 && f % 13 < 3 ? 0.35 : 1) : 0.8} />
      {/* drop that lands in the cereal */}
      {f >= 296 && f < 334 ? (() => { const hang = seg(f, 296, 318), fall = seg(f, 320, 334, Easing.in(Easing.quad)); const top = ceilPt(ST.x, ST.z + 0.1, 0.05 + hang * 0.05)[1]; return <Ball p={[ST.x, lerp(top, 1.26, fall), ST.z + 0.1]} rr={0.07} c="#4a9fd6" s={[hang, hang * (1.2 + fall * 0.6), hang]} fz={0} />; })() : null}
    </group>
  );
};

// ---------- bathroom, right above ----------
const FLOOR2 = 4.07;
const bathLift = (f: number) => (f >= B.b12 && f < B.card ? lerp(0, 1.75, seg(f, 1726, 1752)) + seg(f, 1964, 2012) * 0.85 : 0);
const flush = (f: number) => (f >= 788 && f < 868 ? seg(f, 788, 800) * (1 - seg(f, 845, 868)) : 0);
const sinkOn = (f: number) => (f >= 892 && f < 950 ? seg(f, 892, 900) * (1 - seg(f, 938, 950)) : 0);
const showerOn = (f: number) => (f >= 958 && f < 1136 ? seg(f, 958, 970) * (1 - seg(f, 1126, 1136)) : 0);
const WATER = "#6fc3ee";
const Bathroom: React.FC<{ f: number }> = ({ f }) => {
  const lift = bathLift(f);
  const glow = (a: number) => (f >= a && f < a + 40 ? Math.sin(((f - a) / 40) * Math.PI) : 0);
  const gt = glow(436), gs = glow(466), gb = glow(496);
  const fl = flush(f), sk = sinkOn(f), sh = showerOn(f);
  return (
    <group position={[0, lift, 0]}>
      <Box p={[0, FLOOR2 - 0.12, -0.2]} s={[6.5, 0.25, 3.6]} c="#8a6a52" />
      {Array.from({ length: 13 }).map((_, i) => <Box key={i} p={[-3 + i * 0.5, FLOOR2 + 0.02, -0.25]} s={[0.46, 0.05, 3.4]} c={i % 2 ? "#dfe7e4" : "#c3d3d0"} fz={0} />)}
      <mesh position={[0, 5.35, -1.97]}><planeGeometry args={[6.4, 2.6]} /><meshStandardMaterial color="#8fcbc0" map={feltTex(5, 2)} bumpMap={feltTex(5, 2)} bumpScale={2.5} roughness={1} /></mesh>
      {[4.65, 5.25].map((y) => <Box key={y} p={[0, y, -1.95]} s={[6.4, 0.035, 0.03]} c="#d9f0ea" fz={0} />)}
      {[-3.25, 3.25].map((x) => <Box key={x} p={[x, 5.35, -0.2]} s={[0.18, 2.6, 3.55]} c="#d9c7a8" />)}
      <Box p={[0, 6.72, -0.2]} s={[6.7, 0.2, 3.7]} c="#d9c7a8" />
      {/* toilet */}
      <group position={[-1.7, FLOOR2, -1.15]}>
        <Box p={[0, 0.82, -0.52]} s={[0.78, 0.66, 0.3]} c="#f7f6f1" e="#ff9a3c" ei={gt * 0.65} />
        <Cyl p={[0, 0.23, 0.02]} rr={0.2} h={0.42} c="#eceae4" />
        <Cyl p={[0, 0.52, 0.06]} rr={0.42} r2={0.24} h={0.28} c="#f7f6f1" e="#ff9a3c" ei={gt * 0.65} />
        <Cyl p={[0, 0.67, 0.06]} rr={0.3} h={0.03} c="#bfe3f2" fz={0} />
        <Felt g={{ k: "torus", r: 0.355, t: 0.062 }} c="#ffffff" p={[0, 0.68, 0.06]} r={[Math.PI / 2, 0, 0]} />
        <Box p={[-0.24, 1.0 - (f >= 782 && f < 800 ? 0.07 : 0), -0.34]} s={[0.2, 0.07, 0.07]} c="#c7a13c" />
        {fl > 0 ? [0, 1, 2, 3, 4, 5].map((k) => { const a = f / 3.2 + k * 1.047, rr = 0.22 - ((f - 788) % 30) / 220; return <Ball key={k} p={[Math.cos(a) * rr, 0.72 + Math.sin(a * 2) * 0.03, 0.06 + Math.sin(a) * rr]} rr={0.075 * fl} c="#3f9fd8" fz={0} />; }) : null}
        <Glow p={[0, 0.7, 0.4]} size={2.1} color="#ff9a3c" o={gt * 0.55 + fl * 0.35} />
      </group>
      {/* sink and mirror */}
      <group position={[-0.05, FLOOR2, -1.5]}>
        <Box p={[0, 0.42, 0]} s={[0.98, 0.8, 0.6]} c="#b8895d" e="#ff9a3c" ei={gs * 0.5} />
        <Box p={[0, 0.9, 0.03]} s={[1.1, 0.19, 0.72]} c="#f7f6f1" e="#ff9a3c" ei={gs * 0.65} />
        <Cyl p={[0, 1.0, 0.1]} rr={0.27} h={0.02} c="#bfe3f2" fz={0} />
        <Rod a={[0, 1.0, -0.2]} b={[0, 1.25, -0.2]} rr={0.045} c="#c7a13c" /><Rod a={[0, 1.25, -0.2]} b={[0, 1.25, 0.08]} rr={0.045} c="#c7a13c" />
        {sk > 0 ? <><Rod a={[0, 1.2, 0.09]} b={[0, 1.2 - 0.18 * sk - 0.01, 0.09]} rr={0.04} c={WATER} fz={0} />{[0, 1, 2].map((k) => { const t = ((f + k * 5) % 15) / 15; return <Ball key={k} p={[(k - 1) * t * 0.2, 1.03 + Math.sin(t * Math.PI) * 0.12, 0.12]} rr={0.03} c={WATER} fz={0} />; })}</> : null}
        <Cyl p={[0, 1.75, -0.42]} rr={0.4} h={0.07} c="#c7a13c" r={[Math.PI / 2, 0, 0]} /><mesh position={[0, 1.75, -0.37]}><circleGeometry args={[0.32, 32]} /><meshStandardMaterial color="#cfeaf2" roughness={0.35} /></mesh>
        <Glow p={[0, 1.05, 0.55]} size={2.1} color="#ff9a3c" o={gs * 0.55 + sk * 0.3} />
      </group>
      {/* tub and shower */}
      <group position={[1.72, FLOOR2, -1.05]}>
        <Box p={[0, 0.36, 0]} s={[1.6, 0.62, 0.95]} c="#f7f6f1" rad={0.24} e="#ff9a3c" ei={gb * 0.65} />
        <Box p={[0, 0.69, 0]} s={[1.38, 0.05, 0.74]} c={sh > 0.2 ? WATER : "#bfe3f2"} fz={0} />
        {[-0.6, 0.6].map((x) => <Ball key={x} p={[x, 0.04, 0.35]} rr={0.1} c="#c7a13c" />)}
        <Rod a={[0.66, 0.7, -0.55]} b={[0.66, 2.1, -0.55]} rr={0.04} c="#c7a13c" /><Rod a={[0.66, 2.1, -0.55]} b={[0.24, 2.12, -0.2]} rr={0.04} c="#c7a13c" />
        <Cyl p={[0.18, 2.06, -0.16]} rr={0.17} r2={0.2} h={0.09} c="#d9b455" r={[0.3, 0, 0.4]} />
        <group position={[0.66, 1.2, -0.45]} rotation={[0, 0, -seg(f, 1114, 1132) * 2.4]}><Felt g={{ k: "torus", r: 0.11, t: 0.033 }} c="#d9432f" /><Box p={[0, 0, 0]} s={[0.22, 0.035, 0.035]} c="#d9432f" /></group>
        {sh > 0 ? Array.from({ length: 34 }).map((_, i) => { const t = ((f * 1.0 + rnd(i) * 18) % 18) / 18, a = rnd(i + 3) * 6.28, d = rnd(i + 6) * 0.38; return <Ball key={i} p={[0.14 + Math.cos(a) * d * (0.3 + t) - t * 0.18, 2.0 - t * 1.3 * (0.4 + sh * 0.6), -0.14 + Math.sin(a) * d * (0.3 + t)]} rr={0.028} c={WATER} s={[sh, 2.1 * sh, sh]} fz={0} />; }) : null}
        <Glow p={[0.1, 0.9, 0.65]} size={2.4} color="#ff9a3c" o={gb * 0.55} />
      </group>
      {/* towel, mat */}
      <Rod a={[-0.98, 5.45, -1.9]} b={[-0.98, 5.45, -1.9]} rr={0.05} c="#c7a13c" /><Box p={[-0.9, 5.15, -1.88]} s={[0.4, 0.66, 0.1]} c="#ea8a4a" />
      <Box p={[-0.1, FLOOR2 + 0.07, -0.4]} s={[0.9, 0.05, 0.5]} c="#e7b13f" />
      {/* someone reaches in and shuts the shower off */}
      {f >= B.up && f < B.b9 ? (() => { const t = seg(f, B.up, 1114); const hand: V3 = lerp3([0.95, 5.15, 0.0], [2.34, 5.27, -1.36], t); return <Person pos={[1.45, FLOOR2, -0.55]} ry={2.45} look={ANA} r={hand} headY={-0.9} lift={0} shadow={false} />; })() : null}
    </group>
  );
};
/** the felt flap that hides the bathroom until the story looks upstairs */
const Flap: React.FC<{ f: number }> = ({ f }) => {
  const open = f >= B.b4 && f < B.card ? seg(f, 378, 418, Easing.inOut(Easing.cubic)) : 0;
  if (open >= 0.995) return null;
  return (
    <group position={[0, 6.8 + open * 0.2, 1.72]} rotation={[-open * 2.2, 0, 0]} scale={[1, 1 - open * 0.55, 1]}>
      <Box p={[0, -1.37, 0]} s={[6.6, 2.72, 0.1]} c="#52719a" rep={5} />
      {Array.from({ length: 28 }).map((_, i) => <Box key={i} p={[-3.15 + i * 0.233, -2.6, 0.075]} s={[0.12, 0.03, 0.025]} c="#f1e3c8" fz={0} />)}
      {[-1.9, 1.9].map((x) => <group key={x}><Box p={[x, -1.15, 0.09]} s={[0.78, 0.9, 0.07]} c="#fbf6ea" /><Box p={[x, -1.15, 0.13]} s={[0.62, 0.74, 0.04]} c="#a9d8f2" /><Box p={[x, -1.15, 0.16]} s={[0.05, 0.74, 0.03]} c="#fbf6ea" fz={0} /></group>)}
    </group>
  );
};
const Roof: React.FC = () => (
  <group>
    {[-1, 1].map((k) => <group key={k} position={[k * 1.75, 7.65, -0.4]} rotation={[0, 0, -k * 0.44]}><Box p={[0, 0, 0]} s={[3.9, 0.26, 3.4]} c="#8d4a3e" /><Box p={[0, 0.2, 0]} s={[3.8, 0.16, 3.5]} c="#f4f7fb" /></group>)}
    <mesh position={[0, 7.25, -1.0]}><circleGeometry args={[1.5, 3, Math.PI / 2]} /><meshStandardMaterial color="#a65d4b" map={feltTex(2, 2)} roughness={1} /></mesh>
    <Box p={[0, 7.0, 1.55]} s={[6.9, 0.24, 0.14]} c="#8d4a3e" />
  </group>
);
/** the ceiling's front edge between the two floors */
const Joists: React.FC<{ f: number }> = ({ f }) => {
  const lift = bathLift(f);
  if (lift <= 0.02) return <Box p={[0, 3.86, 1.62]} s={[6.6, 0.26, 0.14]} c="#8a6a52" />;
  const topY = FLOOR2 - 0.24 + lift, h = topY - 3.1;
  return (
    <group>
      <mesh position={[0, 3.1 + h / 2, -1.96]}><planeGeometry args={[6.4, h]} /><meshStandardMaterial color="#4a3a42" map={feltTex(5, 1.5)} roughness={1} /></mesh>
      {[-2.6, -1.35, 1.35, 2.75].map((x) => <Box key={x} p={[x, 3.15 + h / 2, -1.5]} s={[0.16, h, 0.5]} c="#c99763" />)}
      {/* the drain from the tub, where the trouble starts */}
      <Cyl p={[1.9, topY - 0.3, -1.2]} rr={0.11} h={0.6} c="#e8e4da" /><Ball p={[1.9, topY - 0.62, -1.2]} rr={0.14} c="#d8d3c6" />
    </group>
  );
};
/** the blue wool thread: water wandering from a hidden spot to the stain */
const Thread: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1752 || (f >= B.b13 && f < 1964) || f >= B.card) return null;
  const lift = bathLift(f);
  const top = FLOOR2 - 0.24 + lift - 0.62;
  const wire = 1.0;
  const pts: V3[] = [[1.9, top, -1.2], [1.65, top - 0.55, -0.4], [1.95, ceilPt(0, 0.7)[1] + 0.35, 0.7], [1.15, ceilPt(0, 1.2)[1] + 0.16, 1.25], [0.55, ceilPt(0, 0.9)[1] + 0.55 * wire, 1.35], [-0.35, ceilPt(0, 1.1)[1] + 0.18, 1.45], [-0.55, ceilPt(0, 1.6)[1] + 0.12, 1.78], [-0.3, ceilPt(0, 1.58)[1] - 0.14, 1.66], [0.0, ceilPt(0, 0.7, 0.06)[1], 0.7], [ST.x, ceilPt(0, ST.z, 0.07)[1], ST.z]];
  const grow = f >= B.b13 ? 1 : seg(f, 1756, 1862, Easing.inOut(Easing.sin));
  const curve = new THREE.CatmullRomCurve3(pts.map(V3of));
  const part = Array.from({ length: 70 }).map((_, i) => curve.getPoint((i / 69) * Math.max(0.02, grow)));
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(part), 120, 0.05, 10, false);
  const head = part[part.length - 1];
  const hide = f >= B.b13 ? seg(f, 1964, 1990) : 0;
  const t = (f % 24) / 24;
  const d = curve.getPoint(Math.min(0.999, t * grow));
  return hide >= 1 ? <>{[0, 1].map((k) => { const u = ((f + k * 15) % 30) / 30; return <Ball key={k} p={[lerp(0.75, 0.2, u), lerp(top, 3.55, u * u), lerp(-0.9, -0.1, u)]} rr={0.06} c="#4a9fd6" s={[1, 1.6, 1]} fz={0} />; })}</> : (
    <group>
      <mesh geometry={geo}><meshStandardMaterial color="#2f8fe0" map={feltTex(12, 1)} emissive="#1c6fc0" emissiveIntensity={0.45} roughness={1} /></mesh>
      <Ball p={[head.x, head.y, head.z]} rr={0.09} c="#6fc3ee" e="#2f8fe0" ei={0.6} />
      <Ball p={[d.x, d.y, d.z]} rr={0.075} c="#bfe7ff" e="#2f8fe0" ei={0.5} fz={0} />
      <Glow p={[head.x, head.y, head.z + 0.1]} size={0.8} color="#6fc3ee" o={0.5} />
    </group>
  );
};

// ---------- hand-held things ----------
const Roller: React.FC<{ low: V3; head: V3; loaded?: boolean }> = ({ low, head }) => {
  const d = V3of(head).sub(V3of(low)).normalize();
  const neck: V3 = [head[0] - d.x * 0.22, head[1] - d.y * 0.22, head[2] - d.z * 0.22];
  return (
    <group>
      <Rod a={[low[0] - d.x * 0.25, low[1] - d.y * 0.25, low[2] - d.z * 0.25]} b={neck} rr={0.035} c="#b8895d" />
      <Rod a={neck} b={[head[0] + 0.3, head[1] - 0.06, head[2]]} rr={0.022} c="#ea6b14" fz={0} />
      <Felt g={{ k: "cyl", r: 0.13, h: 0.52 }} c="#fdfcf6" p={head} r={[0, 0, Math.PI / 2]} />
      <Ball p={[head[0] - 0.1, head[1] - 0.15 - ((head[0] * 7) % 1) * 0.01, head[2]]} rr={0.045} c="#fdfcf6" s={[1, 1.7, 1]} />
    </group>
  );
};

/** everyone in the kitchen, shot by shot */
const People: React.FC<{ f: number }> = ({ f }) => {
  if (f < B.cup) {
    // someone raises a loaded roller; a second person catches the pole just short of the stain
    const up = interpolate(f, [0, 36], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    const jolt = f >= 36 && f < 64 ? Math.sin((f - 36) * 0.9) * 0.06 * (1 - (f - 36) / 28) : 0;
    const down = seg(f, 108, 140);
    const head: V3 = lerp3(lerp3([-0.12, 2.3, -0.12], [0.08, 3.02, -0.28], up), [-0.55, 1.95, 0.45], down);
    head[1] += jolt + (f > 50 && f < 108 ? Math.sin(f / 9) * 0.025 : 0);
    const low: V3 = lerp3(lerp3([-0.9, 1.12, 0.5], [-0.82, 1.3, 0.42], up), [-1.0, 0.55, 0.65], down);
    const along = (t: number) => lerp3(low, head, t);
    const grab = seg(f, 12, 36, Easing.out(Easing.cubic)) * (1 - seg(f, 100, 124));
    const shrug = seg(f, 142, 156) * (1 - seg(f, 170, 177));
    const A: V3 = [-1.33, 0, 0.45], Bp: V3 = [lerp(1.12, 0.52, seg(f, 4, 30)) + seg(f, 104, 134) * 0.6, 0, 0.2];
    return (
      <group>
        <Person pos={A} ry={0.65} look={ANA} lift={shrug * 0.09} headX={lerp(-0.38, 0, down)} headY={lerp(0.05, -0.45, down) + shrug * 0.1}
          l={shrug > 0.02 ? lerp3(along(0.08), [-2.0, 1.45, 0.75], shrug) : along(0.08)} r={shrug > 0.02 ? lerp3(along(0.34), [-0.6, 1.45, 0.95], shrug) : along(0.34)} mouth={f < 40 ? "o" : "smile"} />
        {f < 142 ? <Roller low={low} head={head} /> : <><Roller low={[-1.95, 0.35, -0.2]} head={[-2.4, 1.85, -1.5]} /></>}
        <Person pos={Bp} ry={-0.75} look={JO} headX={lerp(-0.25, 0, down)} headY={0.25} mouth={f > 20 && f < 110 ? "o" : "smile"}
          l={lerp3(add(Bp, [-0.45, 1.0, 0.3]), along(0.54), grab)} walk={(f > 4 && f < 30) || (f > 104 && f < 134) ? f / 3 : 0} />
      </group>
    );
  }
  if (f < B.b3) {
    // the paint can comes out of the cupboard
    const out = seg(f, B.cup + 26, B.cup + 58);
    const can: V3 = lerp3([2.0, 2.2, -1.62], [1.75, 1.5, -0.45], out);
    return (
      <group>
        <PaintCan p={can} s={1.15} />
        <Person pos={[1.12, 0, -0.62]} ry={lerp(0.95, 0.25, out)} look={ANA} r={[can[0] + 0.17, can[1] - 0.1, can[2] + 0.1]} l={lerp3([0.9, 1.2, -0.3], [can[0] - 0.22, can[1] - 0.12, can[2] + 0.08], out)} headY={lerp(0.6, -0.1, out)} headX={lerp(-0.1, 0.12, out)} />
      </group>
    );
  }
  if (f < B.b4) {
    const look = seg(f, 300, 336);
    return <Person pos={[-0.88, 0, -0.55]} ry={0.55} look={JO} headX={lerp(-0.45, 0.25, look)} headY={0.15} mouth={f > 330 ? "o" : "smile"} r={[-0.36, 1.2 + (f < 320 ? Math.sin(f / 10) * 0.05 : 0.12), -0.15]} l={f > 334 ? [-0.8, 1.75, -0.05] : undefined} />;
  }
  if (f < B.b5) return <Person pos={[-1.38, 0, 0.35]} ry={0.5} look={ANA} headX={-0.45 * seg(f, 390, 430)} headY={0.2} r={lerp3([-0.95, 1.0, 0.5], [-0.65, 2.15, 0.45], seg(f, 420, 444))} />;
  if (f < B.b6) {
    const step1 = seg(f, 556, 576), step2 = seg(f, 580, 604);
    const t = stainAt(f).line;
    const e = stainEdge(pencilAngle(t), LINE_R);
    const tip = ceilPt(e.x, e.z, 0.015);
    const pos: V3 = [lerp(lerp(-1.45, -0.78, step1), -0.62, step2) + (t > 0 ? (e.x - ST.x) * 0.2 : 0), lerp(lerp(0, 0.4, step1), 0.77, step2), lerp(lerp(0.8, 0.0, step1), -0.38, step2)];
    const sh = shoulderOf(pos, 0.45, 1);
    const draw = seg(f, 606, 624);
    const d = V3of(tip).sub(V3of(sh)); const hl = Math.min(ARM - 0.05, d.length() - 0.24); d.setLength(hl);
    const hand: V3 = lerp3(add(pos, [0.5, 1.05, 0.2]), [sh[0] + d.x, sh[1] + d.y, sh[2] + d.z], draw);
    const penTip: V3 = lerp3(add(hand, [0.12, 0.22, 0]), tip, draw);
    return (
      <group>
        <Stool p={[-0.62, 0, -0.38]} />
        <Person pos={pos} ry={0.45} look={ANA} headX={-0.4 * draw} headY={0.25} r={hand} l={draw > 0.5 ? add(pos, [-0.55, 1.15, 0.15]) : undefined} shadow={f < 556} walk={f < 604 ? f / 4 : 0} />
        <Rod a={hand} b={lerp3(hand, penTip, 0.88)} rr={0.028} c="#f2c53d" fz={0} />
        <Rod a={lerp3(hand, penTip, 0.88)} b={penTip} rr={0.014} c="#2b2d33" fz={0} />
      </group>
    );
  }
  if (f < B.b9) return <><Stool p={[-2.25, 0, -0.9]} /><Person pos={[-0.98, 0, 0.55]} ry={0.55} look={ANA} headX={-0.46 + 0.05 * Math.sin(f / 22)} headY={0.25 + (f > 940 ? 0.1 * Math.sin(f / 14) : 0)} r={f > 800 && f < 870 ? [-0.43, 1.75, 0.85] : [-0.53, 1.15, 0.9]} /></>;
  if (f < B.b10) {
    const back = seg(f, 1196, 1250);
    return <Person pos={[lerp(-0.4, -0.68, back), 0, lerp(0.3, 0.75, back)]} ry={0.6} look={ANA} headX={-0.45} headY={0.2} mouth="o" walk={f > 1196 && f < 1250 ? f / 3.5 : 0} l={lerp3([-0.8, 1.0, 0.7], [-0.45, 1.55, 1.25], back)} r={lerp3([-0.1, 1.0, 0.7], [-0.15, 1.7, 1.05], back)} />;
  }
  if (f < B.b11) {
    // backs out from under the bubble, turns the main valve, then calls
    const go = seg(f, 1352, 1416, Easing.inOut(Easing.sin));
    const call = seg(f, 1480, 1500);
    const pos: V3 = [lerp(-0.68, 3.12, go), 0, lerp(0.75, -0.95, go)];
    const a = -seg(f, 1424, 1474) * Math.PI * 2.4;
    const grip: V3 = [3.82 + Math.cos(a + 2.6) * 0.26, 1.38 + Math.sin(a + 2.6) * 0.26, -1.19];
    const ry = lerp(lerp(-0.75, 1.2, seg(f, 1410, 1424)), 0.1, call);
    const phone: V3 = [3.55, 1.55, -0.45];
    const handR: V3 | undefined = f < 1414 ? undefined : call > 0 ? lerp3(grip, [phone[0] + 0.12, phone[1] - 0.16, phone[2]], call) : lerp3([3.5, 1.1, -0.9], grip, seg(f, 1414, 1426));
    return (
      <group>
        <Person pos={pos} ry={ry} look={ANA} walk={f > 1352 && f < 1416 ? f / 3.2 : 0} r={handR} l={f >= 1426 && f < 1480 ? [grip[0] - 0.1, grip[1] - 0.18, grip[2]] : undefined} headY={call * -0.15} headX={call * 0.18} mouth={f < 1420 ? "o" : "smile"} />
        {call > 0.15 ? <group position={lerp3(grip, phone, call)} rotation={[-0.15, 0.1, -0.08]}>
          <Box p={[0, 0, 0]} s={[0.32, 0.56, 0.07]} c="#2b2f3a" fz={0.4} />
          <mesh position={[0, 0, 0.045]}><planeGeometry args={[0.25, 0.46]} /><meshBasicMaterial color="#dff1ff" /></mesh>
          <mesh position={[0, -0.07, 0.05]}><circleGeometry args={[0.075 * (1 + 0.12 * Math.sin(f / 3)), 24]} /><meshBasicMaterial color="#2fbf6a" /></mesh>
          <Rod a={[-0.028, -0.045, 0.065]} b={[0.028, -0.095, 0.065]} rr={0.014} c="#ffffff" fz={0} />
          {[0, 1].map((k) => { const t = ((f + k * 14) % 28) / 28; return <mesh key={k} position={[0, -0.07, 0.048]} scale={1 + t * 1.5}><ringGeometry args={[0.08, 0.089, 28]} /><meshBasicMaterial color="#2fbf6a" transparent opacity={1 - t} /></mesh>; })}
        </group> : null}
      </group>
    );
  }
  if (f >= B.b12 && f < B.b13) {
    // a pro with a flashlight follows the thread
    const t = seg(f, 1756, 1862, Easing.inOut(Easing.sin));
    const aim: V3 = t < 0.5 ? lerp3([1.9, 4.9, -0.8], [0.7, 4.0, 1.2], t * 2) : lerp3([0.7, 4.0, 1.2], [0.1, 3.35, -0.2], (t - 0.5) * 2);
    const pos: V3 = [lerp(-1.42, -1.08, t), 0, 0.85];
    const sh = shoulderOf(pos, 0.55, 1);
    const d = V3of(aim).sub(V3of(sh)).normalize();
    const hand: V3 = [sh[0] + d.x * 0.75, sh[1] + d.y * 0.75, sh[2] + d.z * 0.75 + 0.15];
    const tip: V3 = [hand[0] + d.x * 0.3, hand[1] + d.y * 0.3, hand[2] + d.z * 0.3];
    const dir = V3of(aim).sub(V3of(tip)), len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    const mid = lerp3(tip, aim, 0.5);
    return (
      <group>
        <Person pos={pos} ry={0.55} look={PRO} r={hand} headX={-0.4} headY={0.25} />
        <Rod a={hand} b={tip} rr={0.07} c="#e7b13f" />
        <mesh position={mid} quaternion={q}><coneGeometry args={[0.45, len, 32, 1, true]} /><meshBasicMaterial color="#fff3bf" transparent opacity={0.2} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>
        <Glow p={tip} size={0.5} color="#fff3bf" o={0.85} />
      </group>
    );
  }
  if (f >= B.b13 && f < B.card) {
    const p = stainAt(f).paint;
    if (f >= 1972) return null;
    const row = Math.min(4, Math.floor(p * 5)), u = p * 5 - row;
    const x = lerp(-0.8, 1.1, row % 2 ? 1 - u : u), z = lerp(0.55, -1.25, p);
    const head = ceilPt(x, z, 0.13);
    const pos: V3 = [1.2 + x * 0.14, 0, 0.65];
    const low: V3 = lerp3([pos[0] - 0.35, 1.55, 0.55], head, 0.04);
    return <><Person pos={pos} ry={-0.75} look={ANA} l={low} r={lerp3(low, head, 0.28)} headX={-0.42} headY={-0.15} /><Roller low={low} head={head} /></>;
  }
  if (f >= B.card) return <Person pos={[-1.35, 0, 0.35]} ry={0.55} look={ANA} headX={-0.42 + 0.04 * Math.sin(f / 12)} headY={0.2} r={[-0.8, 1.6 + 0.04 * Math.sin(f / 9), 0.7]} />;
  return null;
};

// ---------- small flying bits ----------
const Warning: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1262 || f >= B.b10) return null;
  const s = seg(f, 1262, 1280, Easing.out(Easing.back(2.4))) * (1 + 0.06 * Math.sin(f / 4));
  const geo = once("tri", () => { const sh = new THREE.Shape(); sh.moveTo(0, 0.34); sh.lineTo(0.37, -0.28); sh.lineTo(-0.37, -0.28); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 4 }); });
  return (
    <group position={[0.64, 2.18, 0.75]} scale={s * 0.9}>
      <mesh geometry={geo}><meshStandardMaterial color="#ea6b14" map={feltTex(3, 3)} emissive="#ea6b14" emissiveIntensity={0.25} roughness={1} /></mesh>
      <Rod a={[0, 0.13, 0.13]} b={[0, -0.06, 0.13]} rr={0.037} c="#ffffff" fz={0} />
      <Ball p={[0, -0.17, 0.13]} rr={0.045} c="#ffffff" fz={0} />
    </group>
  );
};
const Hops: React.FC<{ f: number }> = ({ f }) => {
  if (f < 884 || f >= B.b8) return null;
  const from: V3 = f < 954 ? [-0.05, 4.75, -0.8] : [1.75, 4.75, -0.6];
  const to: V3 = ceilPt(ST.x + (f < 954 ? 0 : 0.25), ST.z + 0.2, 0.18);
  return <>{[0, 1].map((k) => {
    const t = ((f + k * 17) % 34) / 34;
    const p = lerp3(from, to, t); p[2] = 1.9; p[0] += Math.sin(t * Math.PI) * 0.45; p[1] += Math.sin(t * Math.PI) * 0.25;
    return <group key={k} position={p} rotation={[0, 0, Math.PI]} scale={Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.9 + 0.15}><Felt g={{ k: "cone", r: 0.16, h: 0.24 }} c="#ea6b14" p={[0, 0.14, 0]} e="#ea6b14" ei={0.3} /><Rod a={[0, 0.04, 0]} b={[0, -0.17, 0]} rr={0.05} c="#ea6b14" /></group>;
  })}</>;
};
const Timer: React.FC<{ f: number }> = ({ f }) => {
  if (f < B.b6 || f >= B.b8) return null;
  const a = -Math.max(0, f - 800) * 0.045;
  return (
    <group position={[1.55, 1.46, -0.2]} scale={seg(f, 800, 814, Easing.out(Easing.back(2))) * 0.5 + 0.7}>
      <Cyl p={[0, 0, 0]} rr={0.36} h={0.2} c="#d9432f" r={[Math.PI / 2, 0, 0]} />
      <Cyl p={[0, 0, 0.11]} rr={0.27} h={0.04} c="#fbf6ea" r={[Math.PI / 2, 0, 0]} fz={0.4} />
      <group position={[0, 0, 0.16]} rotation={[0, 0, a]}><Rod a={[0, 0, 0]} b={[0, 0.19, 0]} rr={0.025} c="#1d2330" fz={0} /></group>
      <Ball p={[0, 0, 0.17]} rr={0.04} c="#1d2330" fz={0} />
      <Ball p={[0, 0.41, 0]} rr={0.08} c="#c9ced6" />
    </group>
  );
};

// ---------- outside: the same house, a chinook ----------
const OX = 40;
const gable = () => once("gable", () => { const sh = new THREE.Shape(); sh.moveTo(-1.55, 0); sh.lineTo(1.55, 0); sh.lineTo(0, 1.38); sh.closePath(); const g = new THREE.ShapeGeometry(sh); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); return g; });
const Outside: React.FC<{ f: number }> = ({ f }) => {
  const wind = seg(f, B.b11, 1580) * (0.75 + 0.25 * Math.sin(f / 7) + 0.12 * Math.sin(f / 3.1));
  const slide = seg(f, 1556, 1612, Easing.in(Easing.quad));
  const fall = seg(f, 1612, 1632, Easing.in(Easing.quad));
  const tip = seg(f, 1616, 1642, Easing.in(Easing.cubic)) * (1 - seg(f, 1652, 1682, Easing.out(Easing.cubic)));
  const push = seg(f, 1634, 1650);
  const ladderTop: V3 = [lerp(2.05, 1.3, tip), lerp(2.15, 1.7, tip), lerp(-0.25, 0.85, tip)];
  const ladderBot: V3 = [2.05, 0.1, 0.0];
  const pos: V3 = [lerp(0.15, 0.78, seg(f, 1612, 1642)), 0, 0.95];
  const rung = (side: number, a: V3): V3 => [a[0] + side * 0.17, a[1], a[2]];
  return (
    <group position={[OX, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><planeGeometry args={[40, 26]} /><meshStandardMaterial color="#eef4fa" map={feltTex(14, 9)} bumpMap={feltTex(14, 9)} bumpScale={3} roughness={1} /></mesh>
      {[[-2.6, 0.9], [2.9, 1.5], [-1.2, 2.1], [0.9, 2.6]].map(([x, z], i) => <Ball key={i} p={[x, 0.0, z]} rr={0.6} c="#f6f9fd" s={[1.5, 0.28, 0.8]} />)}
      <Ball p={[-0.3, 0.015, 1.5]} rr={0.5} c="#8fb8d4" s={[0.4 + slide * 0.9, 0.04, 0.35 + slide * 0.4]} fz={0} />
      {/* chinook arch: clear sky under a long bank of cloud */}
      {Array.from({ length: 15 }).map((_, i) => { const u = i / 14 * 2 - 1; return <Ball key={i} p={[u * 7 + ((f - B.b11) / 190), 7.6 - u * u * 1.8 + Math.sin(i * 3) * 0.18, -5]} rr={0.9} c={i % 2 ? "#66809f" : "#7b93b0"} s={[1.15, 0.7 + rnd(i) * 0.25, 0.4]} />; })}
      {/* house */}
      <Shadow p={[-0.45, 0.01, 0]} w={4.2} d={2.6} o={0.3} />
      <Box p={[-0.45, 1.35, -0.6]} s={[2.9, 2.75, 1.6]} c="#e9bd68" rep={4} />
      <Box p={[-0.95, 1.5, 0.23]} s={[0.95, 0.9, 0.08]} c="#fbf6ea" /><Box p={[-0.95, 1.5, 0.28]} s={[0.76, 0.72, 0.04]} c="#ffd98a" e="#ffb347" ei={0.5} /><Box p={[-0.95, 1.5, 0.32]} s={[0.05, 0.72, 0.03]} c="#fbf6ea" fz={0} />
      <Box p={[0.35, 0.82, 0.23]} s={[0.7, 1.6, 0.08]} c="#8a5a3c" /><Ball p={[0.57, 0.8, 0.31]} rr={0.05} c="#e7b13f" />
      <mesh position={[-0.45, 2.7, 0.215]} geometry={gable()}><meshStandardMaterial color="#d9a653" map={feltTex(3, 3)} roughness={1} /></mesh>
      {[-1, 1].map((k) => <group key={k} position={[-0.45 + k * 0.82, 3.52, -0.45]} rotation={[0, 0, -k * 0.6]}>
        <Box p={[0, 0, 0]} s={[2.15, 0.2, 2.0]} c="#8d4a3e" />
        {k < 0 ? <Box p={[0, 0.2, 0]} s={[2.0, 0.2, 2.05]} c="#f4f7fb" />
          : <><Box p={[-0.55, 0.2, 0]} s={[0.9, 0.2, 2.05]} c="#f4f7fb" />{fall < 1 ? <Box p={[0.42 + slide * 0.75, 0.2, 0]} s={[1.0, 0.22, 2.07]} c="#ffffff" /> : null}</>}
      </group>)}
      <Cyl p={[-1.05, 3.9, -0.7]} rr={0.17} h={0.8} c="#a65d4b" />
      {/* snow slab lands and breaks up */}
      {fall > 0 ? Array.from({ length: 7 }).map((_, i) => <Ball key={i} p={[1.15 - 0.25 + (rnd(i) - 0.35) * 1.1 * fall, lerp(2.9 + rnd(i + 2) * 0.3, 0.1, Math.min(1, fall * (1 + rnd(i) * 0.4))), 0.55 + rnd(i + 5) * 0.45 * fall]} rr={0.12 + rnd(i + 9) * 0.1} c="#ffffff" />) : null}
      {[-1.7, -1.1, -0.5, 0.3, 0.9].map((x, i) => { const t = ((f + i * 11) % 26) / 26; return <Ball key={i} p={[x, 2.6 - t * t * 2.4, 0.62]} rr={0.04} c="#5aa7d8" s={[1, 1.7, 1]} fz={0} />; })}
      <Pine p={[-2.35, 0, 0.55]} s={1.15} bend={-wind * 0.3} snow={f < 1590} />
      <Pine p={[-3.4, 0, -1.4]} s={1.5} bend={-wind * 0.22} snow={f < 1620} />
      {/* wool wisps of warm wind */}
      {[0, 1, 2, 3].map((i) => { const t = ((f - B.b11) / 46 + i * 0.27) % 1; return <group key={i} position={[lerp(-3.6, 3.8, t), 4.25 + i * 0.42, 0.6]} scale={Math.sin(t * Math.PI) * wind}><Rod a={[-0.5, 0, 0]} b={[-0.12, 0.1, 0]} rr={0.038} c="#ffcf8a" /><Rod a={[-0.12, 0.1, 0]} b={[0.25, 0.08, 0]} rr={0.05} c="#ffcf8a" /><Rod a={[0.25, 0.08, 0]} b={[0.5, -0.04, 0]} rr={0.032} c="#ffcf8a" /></group>; })}
      {/* shed with the ladder */}
      <Box p={[2.15, 1.18, -0.85]} s={[1.5, 2.35, 0.8]} c="#7ba7a0" rep={3} />
      <Box p={[2.05, 1.12, -0.41]} s={[0.82, 2.1, 0.06]} c="#2f3b44" />
      <Box p={[2.15, 2.48, -0.7]} s={[1.75, 0.18, 1.35]} c="#8d4a3e" r={[0.12, 0, -0.06]} /><Box p={[2.15, 2.62, -0.7]} s={[1.6, 0.13, 1.25]} c="#f4f7fb" r={[0.12, 0, -0.06]} />
      <group position={[2.5, 1.12, -0.38]} rotation={[0, lerp(2.0, 0.05, seg(f, 1686, 1708)), 0]}><Box p={[-0.42, 0, 0]} s={[0.84, 2.1, 0.07]} c="#a3c9c1" /><Ball p={[-0.7, 0, 0.07]} rr={0.055} c="#e7b13f" /></group>
      {f < 1698 ? <>
        {[-1, 1].map((s) => <Rod key={s} a={rung(s, ladderBot)} b={rung(s, ladderTop)} rr={0.045} c="#c99763" />)}
        {[0.2, 0.38, 0.56, 0.74, 0.92].map((u) => <Rod key={u} a={rung(-1, lerp3(ladderBot, ladderTop, u))} b={rung(1, lerp3(ladderBot, ladderTop, u))} rr={0.032} c="#c99763" />)}
      </> : null}
      <Person pos={pos} ry={lerp(0.2, 1.75, seg(f, 1612, 1636))} look={JO} walk={f > 1612 && f < 1642 ? f / 3.4 : 0} headX={f < 1612 ? -0.35 : 0} headY={f < 1612 ? 0.1 : -0.55} mouth={f > 1616 && f < 1660 ? "o" : "smile"}
        r={f < 1634 || f > 1708 ? undefined : lerp3([1.2, 1.2, 0.9], f < 1698 ? rung(-1, lerp3(ladderBot, ladderTop, 0.74)) : [1.7, 1.3, -0.2], push)}
        l={f < 1634 || f > 1698 ? undefined : lerp3([1.0, 1.1, 1.2], rung(-1, lerp3(ladderBot, ladderTop, 0.55)), push)} />
    </group>
  );
};

// ---------- camera ----------
type Shot = { a: number; b: number; p0: V3; t0: V3; p1: V3; t1: V3; e?: (x: number) => number };
const SHOTS: Shot[] = [
  { a: 0, b: B.b2, p0: [0.5, 1.25, 9.7], t0: [-0.05, 2.35, -0.1], p1: [0.15, 1.2, 8.3], t1: [-0.02, 2.55, -0.2], e: Easing.out(Easing.sin) },
  { a: B.b2, b: B.cup, p0: [0.1, 1.35, 8.4], t0: [-0.15, 2.45, -0.2], p1: [-0.9, 1.7, 8.5], t1: [-0.65, 2.15, -0.2] },
  { a: B.cup, b: B.b3, p0: [0.5, 2.0, 6.6], t0: [1.75, 2.1, -1.4], p1: [1.2, 1.9, 5.2], t1: [1.65, 2.0, -1.2] },
  { a: B.b3, b: 304, p0: [0.9, 1.3, 7.4], t0: [-0.05, 2.75, -0.35], p1: [0.65, 1.55, 6.5], t1: [0.0, 2.65, -0.35] },
  { a: 304, b: B.b4, p0: [0.65, 1.55, 6.5], t0: [0.0, 2.65, -0.35], p1: [0.45, 2.4, 5.4], t1: [-0.12, 1.55, -0.35] },
  { a: B.b4, b: 440, p0: [0, 2.2, 9.5], t0: [0, 2.8, 0], p1: [0, 3.7, 13.4], t1: [0, 4.35, 0] },
  { a: 440, b: B.b5, p0: [0, 3.7, 13.4], t0: [0, 4.35, 0], p1: [0, 4.0, 12.3], t1: [0, 4.5, 0] },
  { a: B.b5, b: 622, p0: [1.0, 1.6, 8.4], t0: [-0.5, 2.1, -0.2], p1: [0.45, 1.5, 7.2], t1: [-0.2, 2.45, -0.3] },
  { a: 622, b: B.b6, p0: [0.45, 1.5, 7.2], t0: [-0.2, 2.45, -0.3], p1: [0.25, 1.0, 6.0], t1: [0.02, 2.9, -0.35] },
  { a: B.b6, b: B.b7, p0: [0.2, 3.5, 13.4], t0: [0, 4.15, 0], p1: [-0.65, 3.85, 11.4], t1: [-0.45, 3.95, 0] },
  { a: B.b7, b: B.b8, p0: [-0.35, 3.6, 12.2], t0: [-0.15, 4.05, 0], p1: [0.75, 3.5, 11.6], t1: [0.45, 4.0, 0] },
  { a: B.b8, b: B.up, p0: [0.35, 0.95, 5.3], t0: [0.15, 3.0, -0.35], p1: [0.2, 0.8, 4.5], t1: [0.15, 3.1, -0.35] },
  { a: B.up, b: B.b9, p0: [0.6, 5.3, 9.4], t0: [1.25, 4.95, -0.9], p1: [1.0, 5.25, 7.8], t1: [1.55, 5.0, -1.0] },
  { a: B.b9, b: 1262, p0: [0.75, 1.2, 7.3], t0: [0.15, 2.7, -0.3], p1: [0.65, 1.2, 6.4], t1: [0.2, 2.8, -0.3] },
  { a: 1262, b: B.b10, p0: [0.65, 1.2, 6.4], t0: [0.2, 2.8, -0.3], p1: [0.2, 1.3, 7.2], t1: [0.0, 2.55, -0.2] },
  { a: B.b10, b: 1420, p0: [0.3, 1.7, 9.0], t0: [0.2, 2.05, -0.3], p1: [2.5, 1.85, 7.6], t1: [3.0, 1.9, -0.9] },
  { a: 1420, b: 1478, p0: [2.5, 1.85, 7.6], t0: [3.0, 1.9, -0.9], p1: [2.9, 1.8, 6.0], t1: [3.45, 1.7, -1.1] },
  { a: 1478, b: B.b11, p0: [2.9, 1.8, 6.0], t0: [3.45, 1.7, -1.1], p1: [3.0, 1.9, 4.9], t1: [3.25, 1.9, -0.8] },
  { a: B.b11, b: 1606, p0: [OX - 1.0, 2.6, 15.2], t0: [OX - 0.35, 3.0, 0], p1: [OX + 0.1, 2.5, 13.4], t1: [OX + 0.1, 2.75, 0] },
  { a: 1606, b: 1648, p0: [OX + 0.1, 2.5, 13.4], t0: [OX + 0.1, 2.75, 0], p1: [OX + 0.95, 2.0, 9.8], t1: [OX + 1.0, 1.9, 0] },
  { a: 1648, b: B.b12, p0: [OX + 0.95, 2.0, 9.8], t0: [OX + 1.0, 1.9, 0], p1: [OX + 1.3, 1.8, 8.5], t1: [OX + 1.3, 1.75, 0] },
  { a: B.b12, b: 1756, p0: [0.1, 2.2, 9.8], t0: [0, 3.2, 0], p1: [0.4, 2.45, 11.4], t1: [0.15, 3.85, 0] },
  { a: 1756, b: B.b13, p0: [0.4, 2.45, 11.4], t0: [0.15, 3.85, 0], p1: [-0.25, 2.2, 9.5], t1: [0.05, 3.55, 0] },
  { a: B.b13, b: 1964, p0: [-0.1, 1.05, 7.1], t0: [0.3, 2.8, -0.3], p1: [0.0, 0.95, 6.0], t1: [0.3, 3.0, -0.35] },
  { a: 1964, b: 2014, p0: [0.0, 0.95, 6.0], t0: [0.3, 3.0, -0.35], p1: [0.3, 5.9, 7.6], t1: [0.15, 3.9, -0.2] },
  { a: 2014, b: B.card, p0: [0.3, 5.9, 7.6], t0: [0.15, 3.9, -0.2], p1: [0.15, 5.45, 6.0], t1: [0.15, 3.7, -0.2] },
  { a: B.card, b: B.total, p0: [0.3, 1.3, 9.2], t0: [-0.1, 2.35, -0.2], p1: [-0.15, 1.35, 7.8], t1: [-0.1, 2.35, -0.3] },
];
const CamRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const t = seg(f, s.a, s.b, s.e ?? Easing.inOut(Easing.sin));
  const p = lerp3(s.p0, s.p1, t), tg = lerp3(s.t0, s.t1, t);
  camera.position.set(...p); camera.lookAt(...tg);
  const pc = camera as THREE.PerspectiveCamera; pc.fov = 38; pc.near = 0.1; pc.far = 80; pc.updateProjectionMatrix();
  const outside = f >= B.b11 && f < B.b12;
  const col = outside ? "#a8d4f0" : "#bcd9ea";
  (scene.background as THREE.Color)?.set?.(col);
  if (scene.fog) { (scene.fog as THREE.Fog).color.set(col); (scene.fog as THREE.Fog).near = 18; (scene.fog as THREE.Fog).far = 44; }
  return null;
};
/** snowy yard around the cut-open house, so the wide shots have a world */
const Yard: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -1]}><planeGeometry args={[34, 20]} /><meshStandardMaterial color="#eef4fa" map={feltTex(12, 7)} roughness={1} /></mesh>
    <Pine p={[-4.7, 0, -2.8]} s={2.1} /><Pine p={[6.9, 0, -3.2]} s={2.4} /><Pine p={[-6.2, 0, -4]} s={2.8} />
    {[[-3.4, 3.3], [3.8, 3.6], [0.2, 4.4]].map(([x, z], i) => <Ball key={i} p={[x, -0.1, z]} rr={0.7} c="#f6f9fd" s={[1.7, 0.25, 0.7]} />)}
    {/* wall and floor edge on the left of the house */}
    <Box p={[-3.38, 1.9, -0.2]} s={[0.2, 3.8, 3.6]} c="#d9c7a8" />
  </group>
);

const World: React.FC = () => {
  const f = useCurrentFrame();
  const outside = f >= B.b11 && f < B.b12;
  return (
    <>
      <CamRig f={f} />
      <ambientLight intensity={0.42} color="#fff3df" />
      {outside ? <Outside f={f} /> : <>
        <Yard />
        <Kitchen f={f} />
        <Ceiling f={f} />
        <Joists f={f} />
        {f >= B.b4 && f < B.card ? <Bathroom f={f} /> : <Box p={[0, 5.4, -0.4]} s={[6.5, 2.8, 3.0]} c="#d9c7a8" rep={5} />}
        <Flap f={f} />
        <Roof />
        <Thread f={f} />
        <People f={f} />
        <Warning f={f} />
        <Hops f={f} />
        <Timer f={f} />
      </>}
    </>
  );
};

/** a quiet morning room all the way through, looped */
const Bed: React.FC = () => <Audio loop src={staticFile("sfx/stain/room.wav")} volume={0.16} />;

export const CeilingStain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#bcd9ea" }}>
      <Stage tint="#bcd9ea" keyColor="#fff1d8" camera={{ position: [0.5, 1.25, 9.7], fov: 38 }} shadows={false}>
        <World />
      </Stage>
      {/* a soft dark band so the captions always read */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(15,21,36,.74) 0%, rgba(15,21,36,.6) 19%, rgba(15,21,36,0) 31%)" }} />
      <Caption text="Don't paint over that stain yet." from={-16} to={B.b2} size={108} />
      <Caption text="It dried up. All good?" from={B.b2} to={B.b3} size={108} />
      <Caption text="Now it's back. Bigger." from={B.b3} to={B.b4} size={112} />
      <Caption text="Comes and goes? Look upstairs." from={B.b4} to={B.b5} size={100} />
      <Caption text="Safe step: pencil around it" from={B.b5} to={B.b6} size={104} />
      <Caption text="One thing at a time" from={B.b6} to={B.b7} size={112} />
      <Caption text="Sink, then shower. Check the line." from={B.b7} to={B.b8} size={96} />
      <Caption text="Past the line? That's your clue." from={B.b8} to={B.b9} size={100} />
      <Caption text="Sagging or near a light? Stop." from={B.b9} to={B.b10} size={100} />
      <Caption text="Water off. Call a licensed pro." from={B.b10} to={B.b11} size={100} />
      <Caption text="Melting snow? Roof means licensed pro." from={B.b11} to={B.b12} size={94} />
      <Caption text="Finding the source: pro job" from={B.b12} to={B.b13} size={104} />
      <Caption text="Paint only hides the clue" from={B.b13} to={B.card} size={108} />
      <CommentCard from={B.card} question="How many times has yours returned?" prompt="Drop your number" />
      {V.map((at, i) => <VoiceClip key={i} name="stain" n={i + 1} at={at} />)}
      {/* one bed under everything, then a sound only on the actions that matter */}
      <Bed />
      <Sfx name="stain/catch" at={35} volume={0.55} />
      <Sfx name="stain/drip" at={333} volume={0.6} />
      <Sfx name="stain/flap" at={378} volume={0.4} />
      <Sfx name="stain/flush" at={788} volume={0.24} />
      <Sfx name="stain/shower" at={958} volume={0.2} />
      <Sfx name="stain/sag" at={1192} volume={0.5} />
      <Sfx name="stain/wind" at={B.b11 + 2} volume={0.24} />
      <Sfx name="stain/chime" at={B.card + 2} volume={0.25} />
      <Progress />
    </AbsoluteFill>
  );
};
