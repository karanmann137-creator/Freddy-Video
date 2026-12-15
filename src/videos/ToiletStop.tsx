// "Toilet won't stop." — helpful type for landlords, toon-3d.
// One real place per scene: a townhouse rental bathroom (the problem), the landlord's kitchen across town,
// the second plumber's kitchen. The tenant's and plumber's words are on screen as message / speech bubbles.
// Timing from tools/tts.py: 103 86 85 157 85 213 109 114 68 frames.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { C, Caption, CommentCard, FONT, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

type V3 = [number, number, number];
const V = [0, 122, 225, 327, 502, 607, 840, 968, 1112];
const CARD = 1104;
const JING = 1196;
export const toiletStopFrames = 1312;

const io = Easing.inOut(Easing.sin);
const seg = (f: number, a: number, b: number, e: (t: number) => number = io) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ip = (f: number, xs: number[], ys: number[]) => interpolate(f, xs, ys, clamp);
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------- offsets of the three places ----------
const BATH: V3 = [0, 0, 0], LL: V3 = [40, 0, 0], PL: V3 = [-40, 0, 0];

// ---------- timeline of the story ----------
const WATER_STOP = 806;
const wr = (f: number) => ip(f, [0, 122, 225, 327, 502, 540, 607, WATER_STOP, 968, 1040, 1105], [0.3, 1.0, 1.5, 1.7, 2.55, 2.8, 2.95, 3.1, 3.1, 1.9, 0.8]);
const running = (f: number) => f < WATER_STOP;

// ---------- canvas textures ----------
function useCanvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, key = 0) {
  const cv = React.useMemo(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, [w, h]);
  const tex = React.useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, [cv]);
  const g = cv.getContext("2d")!;
  g.save(); g.clearRect(0, 0, w, h); draw(g, w, h); g.restore();
  tex.needsUpdate = true;
  void key;
  return tex;
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const FB = (px: number) => `900 ${px}px Arial Black, Arial, sans-serif`;
const FR = (px: number) => `600 ${px}px Arial, sans-serif`;

// ---------- simple parts ----------
const Mat: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number }> = ({ c, r = 0.75, m = 0.03, e, ei = 0 }) =>
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000"} emissiveIntensity={ei} />;
const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; rad?: number; rough?: number; metal?: number; e?: string; ei?: number }> = ({ p, s, c, r, rad = 0.02, rough, metal, e, ei }) => (
  <RoundedBox position={p} rotation={r} args={s} radius={Math.min(rad, Math.min(...s) / 2.2)} smoothness={3}><Mat c={c} r={rough} m={metal} e={e} ei={ei} /></RoundedBox>
);
const Ball: React.FC<{ p: V3; s: V3 | number; c: string; r?: number; m?: number; e?: string; ei?: number }> = ({ p, s, c, r, m, e, ei }) => (
  <mesh position={p} scale={typeof s === "number" ? [s, s, s] : s}><sphereGeometry args={[1, 24, 18]} /><Mat c={c} r={r} m={m} e={e} ei={ei} /></mesh>
);
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; rot?: V3; rough?: number; metal?: number; seg?: number }> = ({ p, r, h, c, rot, rough, metal, seg = 20 }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r, r, h, seg]} /><Mat c={c} r={rough} m={metal} /></mesh>
);
const Limb: React.FC<{ a: V3; b: V3; r: number; c: string; metal?: number; rough?: number }> = ({ a, b, r, c, metal, rough = 0.85 }) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = A.clone().add(Bv).multiplyScalar(0.5);
  return <mesh position={mid} quaternion={q}><capsuleGeometry args={[r, len, 6, 14]} /><Mat c={c} r={rough} m={metal} /></mesh>;
};
const facing = (pos: V3, target: V3, roll = 0) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...target), new THREE.Vector3(...pos), new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
};
const elbowOf = (s: V3, w: V3, pole: V3, l1 = 0.3, l2 = 0.3): V3 => {
  const S = new THREE.Vector3(...s), W = new THREE.Vector3(...w), d = W.clone().sub(S);
  const L = Math.min(d.length(), l1 + l2 - 0.001), n = d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const P = new THREE.Vector3(...pole).sub(S); P.sub(n.clone().multiplyScalar(P.dot(n)));
  if (P.length() < 1e-4) P.set(0, -1, 0);
  P.normalize();
  const e = S.clone().add(n.clone().multiplyScalar(a)).add(P.multiplyScalar(h));
  return [e.x, e.y, e.z];
};
const rotX = (v: V3, a: number): V3 => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];

// ---------- people ----------
type Look = { skin: string; hair: string; top: string; bottom: string; sock: string; kind: "w" | "m"; glasses?: boolean; cap?: string };
const TENANT: Look = { skin: "#e8b48f", hair: "#3b2a22", top: "#7a5ea8", bottom: "#35384a", sock: "#f2f0ea", kind: "w" };
const LAND: Look = { skin: "#d9a07a", hair: "#7a4a2a", top: "#e0702d", bottom: "#3a3f55", sock: "#3a3f55", kind: "w", glasses: true };
const PLUMB: Look = { skin: "#c98f6a", hair: "#2a2220", top: "#4f7a5b", bottom: "#4a4f5c", sock: "#2c2c30", kind: "m", cap: "#2c3e66" };

const Person: React.FC<{
  pos: V3; yaw?: number; hipY?: number; lean?: number; seated?: boolean; hl: V3; hr: V3; headYaw?: number; headPitch?: number;
  mouth?: number; look: Look; f: number; step?: number; footsOut?: boolean;
}> = ({ pos, yaw = 0, hipY = 0.9, lean = 0, seated = false, hl, hr, headYaw = 0, headPitch = 0, mouth = 0, look, f, step = 0 }) => {
  const breath = Math.sin(f / 22) * 0.006;
  const H: V3 = [0, hipY + breath, 0];
  const sh = (side: number): V3 => { const v = rotX([side * 0.2, 0.52, 0], lean); return [v[0], H[1] + v[1], v[2]]; };
  const headC: V3 = (() => { const v = rotX([0, 0.8, 0.03], lean); return [0, H[1] + v[1], v[2]]; })();
  const foot = (side: number): V3 => seated ? [side * 0.13, 0.045, 0.52] : [side * 0.11, 0.045 + Math.max(0, Math.sin(step + (side > 0 ? 0 : Math.PI))) * 0.08 * (step ? 1 : 0), 0.02 + Math.sin(step + (side > 0 ? 0 : Math.PI)) * 0.1 * (step ? 1 : 0)];
  const legs = [1, -1].map((side) => {
    const hip: V3 = [side * 0.1, H[1], 0], ft = foot(side);
    const knee = elbowOf(hip, ft, seated ? [side * 0.1, H[1] + 0.8, 0.4] : [side * 0.1, H[1] * 0.6, 1.5], 0.45, 0.45);
    return { hip, ft, knee };
  });
  const arms = ([[1, hl], [-1, hr]] as [number, V3][]).map(([side, hnd]) => {
    const s = sh(side);
    return { s, e: elbowOf(s, hnd, [s[0] + side * 0.5, s[1] - 0.7, s[2] - 0.3], 0.3, 0.3), h: hnd };
  });
  const sleeve = look.top, skin = look.skin;
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      {legs.map((l, i) => (
        <group key={i}>
          <Limb a={l.hip} b={l.knee} r={0.082} c={look.bottom} />
          <Limb a={l.knee} b={l.ft} r={0.07} c={look.bottom} />
          <Box p={[l.ft[0], l.ft[1] - 0.005, l.ft[2] + 0.06]} s={[0.12, 0.07, 0.24]} c={look.sock} rad={0.03} />
        </group>
      ))}
      <group position={H} rotation={[lean, 0, 0]}>
        <mesh position={[0, 0.27, 0]} scale={[1.12, 1, 0.78]}><capsuleGeometry args={[0.17, 0.36, 6, 18]} /><Mat c={look.top} r={0.85} /></mesh>
        <Box p={[0, -0.02, 0]} s={[0.36, 0.16, 0.26]} c={look.bottom} rad={0.07} />
      </group>
      {arms.map((a, i) => (
        <group key={i}>
          <Limb a={a.s} b={a.e} r={0.058} c={sleeve} />
          <Limb a={a.e} b={a.h} r={0.05} c={sleeve} />
          <Ball p={a.h} s={0.055} c={skin} />
        </group>
      ))}
      <group position={headC} rotation={[headPitch, headYaw, 0]}>
        <Box p={[0, -0.12, 0]} s={[0.1, 0.12, 0.1]} c={skin} rad={0.04} />
        <Ball p={[0, 0.05, 0]} s={[0.155, 0.17, 0.155]} c={skin} r={0.65} />
        {look.kind === "w" ? (
          <>
            <Ball p={[0, 0.09, -0.03]} s={[0.165, 0.165, 0.16]} c={look.hair} r={0.8} />
            <Ball p={[0, 0.2, -0.14]} s={0.085} c={look.hair} r={0.8} />
          </>
        ) : (
          <>
            <Ball p={[0, 0.115, -0.01]} s={[0.165, 0.11, 0.165]} c={look.cap ?? look.hair} r={0.8} />
            <Box p={[0, 0.09, 0.14]} s={[0.2, 0.025, 0.12]} c={look.cap ?? look.hair} rad={0.012} />
          </>
        )}
        {[1, -1].map((s) => <Ball key={s} p={[s * 0.058, 0.07, 0.142]} s={0.017} c="#1b1b22" r={0.4} />)}
        {look.glasses ? [1, -1].map((s) => (
          <mesh key={s} position={[s * 0.058, 0.07, 0.15]}><torusGeometry args={[0.034, 0.004, 8, 20]} /><Mat c="#2a2a30" /></mesh>
        )) : null}
        <Ball p={[0, -0.005, 0.148]} s={[0.034, 0.008 + 0.022 * mouth, 0.012]} c={mouth > 0.3 ? "#6a2a2a" : "#8a4a42"} r={0.5} />
        <Ball p={[0, 0.04, 0.158]} s={0.018} c={skin} r={0.65} />
      </group>
    </group>
  );
};

// ---------- phones ----------
function chatDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number, mode: "tenant" | "landlord") {
  g.fillStyle = "#eef1f6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#2b6ff5"; g.fillRect(0, 0, w, 76);
  g.fillStyle = "#fff"; g.font = FB(30); g.textAlign = "center";
  g.fillText(mode === "tenant" ? "Landlord" : "Tenant", w / 2, 50);
  const bubble = (text: string, y: number, mine: boolean) => {
    g.font = FR(27);
    const words = text.split(" "); const lines: string[] = []; let cur = "";
    for (const wd of words) { const t = cur ? cur + " " + wd : wd; if (g.measureText(t).width > w * 0.66) { lines.push(cur); cur = wd; } else cur = t; }
    lines.push(cur);
    const bh = lines.length * 36 + 26, bw = Math.max(...lines.map((l) => g.measureText(l).width)) + 36;
    const x = mine ? w - bw - 18 : 18;
    g.fillStyle = mine ? "#2b6ff5" : "#d3d8e2"; rr(g, x, y, bw, bh, 22); g.fill();
    g.fillStyle = mine ? "#fff" : "#1a2236"; g.textAlign = "left";
    lines.forEach((l, i) => g.fillText(l, x + 18, y + 38 + i * 36));
    return y + bh + 14;
  };
  let y = 100;
  const first = "Toilet won't stop. Water's rising.";
  const reply = "Turn the valve clockwise till it stops.";
  if (mode === "tenant") {
    y = bubble(first, y, true);
    if (f >= 668) bubble(reply, y, false);
  } else {
    y = bubble(first, y, false);
    if (f >= 655) bubble(reply, y, true);
    else {
      const n = Math.floor(ip(f, [610, 650], [0, reply.length]));
      g.fillStyle = "#fff"; rr(g, 16, h - 96, w - 32, 70, 30); g.fill();
      g.fillStyle = "#1a2236"; g.font = FR(24); g.textAlign = "left";
      g.fillText(reply.slice(0, n).slice(-24), 34, h - 52);
    }
  }
}
function listDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, w, h);
  const calling = f >= 345, vm = f >= 360;
  g.fillStyle = "#1a2236"; g.fillRect(0, 0, w, 76);
  g.fillStyle = "#fff"; g.font = FB(30); g.textAlign = "center"; g.fillText(vm ? "Voicemail" : calling ? "Calling…" : "Plumbers", w / 2, 50);
  if (!calling) {
    ["Plumber 1", "Plumber 2", "Plumber 3"].forEach((n, i) => {
      const y = 110 + i * 150;
      g.fillStyle = f >= 340 && i === 0 ? "#dbe9ff" : "#fff"; rr(g, 18, y, w - 36, 126, 22); g.fill();
      g.fillStyle = "#1a2236"; g.font = FB(32); g.textAlign = "left"; g.fillText(n, 44, y + 74);
      g.fillStyle = "#27b36a"; g.beginPath(); g.arc(w - 78, y + 63, 36, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.font = FB(34); g.textAlign = "center"; g.fillText("☎", w - 78, y + 76);
    });
  } else {
    g.fillStyle = "#1a2236"; g.font = FB(40); g.textAlign = "center"; g.fillText("Plumber 1", w / 2, 250);
    if (vm) {
      g.fillStyle = "#5b6479"; g.font = FR(28); g.fillText("Leave a message", w / 2, 320);
      const on = f >= 376;
      g.fillStyle = on ? "#e0392b" : "#c3c8d4"; g.beginPath(); g.arc(w / 2, 470, 46, 0, 7); g.fill();
      if (on) for (let i = 0; i < 9; i++) { g.fillStyle = "#e0392b"; const hh = 20 + Math.abs(Math.sin(f / 3 + i * 1.7)) * 60; g.fillRect(40 + i * 34, 620 - hh / 2, 18, hh); }
    } else { g.fillStyle = "#5b6479"; g.font = FR(28); g.fillText("ringing", w / 2, 320); }
    g.fillStyle = "#e0392b"; g.beginPath(); g.arc(w / 2, h - 120, 44, 0, 7); g.fill();
  }
}
function siteDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number, img: HTMLImageElement | null) {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#161d30"); bg.addColorStop(1, "#0e1424");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ea6b14"; g.font = FB(40); g.textAlign = "left"; g.fillText("FREDDYFIXIT", 26, 70);
  if (img) {
    const sw = img.width, sy = 1100, sh = img.height - sy;
    const dw = w - 20, dh = dw * (sh / sw);
    g.drawImage(img, 0, sy, sw, sh, 10, 110, dw, dh);
  }
  const arr = (i: number) => seg(f, 886 + i * 14, 902 + i * 14, Easing.out(Easing.cubic));
  [0, 1, 2].forEach((i) => {
    const a = arr(i); if (a <= 0) return;
    const y = 520 + i * 112 + (1 - a) * 80;
    g.globalAlpha = a;
    g.fillStyle = "#1f2942"; rr(g, 24, y, w - 48, 98, 20); g.fill();
    g.strokeStyle = "#ea6b14"; g.lineWidth = 3; rr(g, 24, y, w - 48, 98, 20); g.stroke();
    g.fillStyle = "#5b6e96"; g.beginPath(); g.arc(80, y + 49, 28, 0, 7); g.fill();
    g.fillStyle = "#f0f4ff"; g.font = FB(26); g.textAlign = "left"; g.fillText("Estimate", 130, y + 44);
    g.fillStyle = "#6f7c9c"; g.fillRect(130, y + 58, 150, 12);
    g.globalAlpha = 1;
  });
}
const PHW = 0.2, PHH = 0.4;
const Phone: React.FC<{ p: V3; q: THREE.Quaternion; tex: THREE.Texture; scale?: number }> = ({ p, q, tex, scale = 1 }) => (
  <group position={p} quaternion={q} scale={scale}>
    <Box p={[0, 0, 0]} s={[PHW, PHH, 0.02]} c="#101216" rad={0.025} rough={0.35} metal={0.4} />
    <mesh position={[0, 0, 0.0108]}><planeGeometry args={[PHW - 0.016, PHH - 0.03]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
  </group>
);
const ChatPhone: React.FC<{ p: V3; q: THREE.Quaternion; f: number; mode: "tenant" | "landlord"; scale?: number }> = ({ p, q, f, mode, scale }) => {
  const tex = useCanvasTex(360, 720, (g, w, h) => chatDraw(g, w, h, f, mode));
  return <Phone p={p} q={q} tex={tex} scale={scale} />;
};
const ListPhone: React.FC<{ p: V3; q: THREE.Quaternion; f: number; scale?: number }> = ({ p, q, f, scale }) => {
  const tex = useCanvasTex(360, 720, (g, w, h) => listDraw(g, w, h, f));
  return <Phone p={p} q={q} tex={tex} scale={scale} />;
};
const SitePhone: React.FC<{ p: V3; q: THREE.Quaternion; f: number; img: HTMLImageElement | null; scale?: number }> = ({ p, q, f, img, scale }) => {
  const tex = useCanvasTex(360, 720, (g, w, h) => siteDraw(g, w, h, f, img));
  return <Phone p={p} q={q} tex={tex} scale={scale} />;
};

// ---------- the bathroom ----------
const tileTex = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#cfd5dc"; g.fillRect(0, 0, w, h);
  const t = 80;
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    g.fillStyle = ((x + y) / t) % 2 === 0 ? "#f1f4f7" : "#dfe5ec"; g.fillRect(x + 3, y + 3, t - 6, t - 6);
  }
};
const woodTex = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#6b4a2d"; g.fillRect(0, 0, w, h);
  const bh = 22;
  for (let y = 0, i = 0; y < h; y += bh, i++) {
    g.fillStyle = ["#9a6b3f", "#8a5d36", "#a87848", "#935f38"][i % 4]; g.fillRect(0, y + 1, w, bh - 2);
    for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(60,35,15,.5)"; g.fillRect(((rnd(i * 7 + k) * w) | 0), y + 1, 3, bh - 2); }
  }
};
const Floor: React.FC<{ p: V3; size: [number, number]; px: [number, number]; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void }> = ({ p, size, px, draw }) => {
  const tex = useCanvasTex(px[0], px[1], draw);
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={size} /><meshStandardMaterial map={tex} roughness={0.5} metalness={0.04} /></mesh>;
};

const Water: React.FC<{ f: number }> = ({ f }) => {
  const r = wr(f);
  return (
    <mesh position={[0.7, 0.014, 0.0]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.97, 1]}>
      <circleGeometry args={[1, 48]} />
      <meshStandardMaterial color="#6fb1d8" roughness={0.08} metalness={0.15} transparent opacity={0.72} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};
const Overflow: React.FC<{ f: number }> = ({ f }) => {
  if (!running(f) || (f >= 730 && f < 800)) return null;
  const surge = ip(f, [WATER_STOP - 40, WATER_STOP], [1, 0.2]);
  return (
    <>
      {Array.from({ length: 16 }).map((_, k) => {
        const t = ((f * 0.045 + k / 16) % 1);
        const side = k % 4;
        const dir: V3 = [[-1, 0, 0], [-0.8, 0, 0.6], [-0.8, 0, -0.6], [-0.3, 0, 0.9]][side];
        const x = 0.74 + dir[0] * 0.18 * t * 1.6, z = -0.1 + dir[2] * 0.3 * (0.4 + t);
        const y = 0.58 - 0.56 * t * t;
        return <Ball key={k} p={[x, y, z]} s={0.022 * (k % 3 === 0 ? 1.3 : 1)} c="#9fd0ee" r={0.1} />;
      }).filter((_, k) => k / 16 < surge + 0.2)}
      <mesh position={[0.78, 0.46, -0.1]}><cylinderGeometry args={[0.2, 0.17, 0.26, 20, 1, true]} /><meshStandardMaterial color="#9fd0ee" transparent opacity={0.4 * surge} roughness={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </>
  );
};
const Toilet: React.FC<{ f: number; handle: number }> = ({ f, handle }) => {
  const W = "#f7f8fa";
  const wob = running(f) ? Math.sin(f * 0.9) * 0.004 : 0;
  return (
    <group>
      <group position={[0, 0, 0.4]}>
      <Box p={[1.31, 0.68, -0.1]} s={[0.24, 0.4, 0.56]} c={W} rad={0.05} rough={0.25} />
      <Box p={[1.31, 0.9, -0.1]} s={[0.27, 0.04, 0.6]} c="#eceff3" rad={0.02} rough={0.25} />
      <Cyl p={[1.1, 0.2, -0.1]} r={0.15} h={0.4} c={W} rough={0.25} />
      <Ball p={[0.95, 0.42, -0.1]} s={[0.34, 0.2, 0.27]} c={W} r={0.25} />
      <mesh position={[0.92, 0.605, -0.1]} rotation={[Math.PI / 2, 0, 0]} scale={[1.2, 1, 1]}><torusGeometry args={[0.24, 0.035, 12, 32]} /><Mat c="#ffffff" r={0.3} /></mesh>
      <mesh position={[0.92, 0.585 + wob, -0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.2, 1, 1]}><circleGeometry args={[0.215, 28]} /><meshStandardMaterial color="#79b9de" roughness={0.05} /></mesh>
      <Box p={[1.2, 0.94, -0.1]} s={[0.03, 0.34, 0.5]} c="#ffffff" rad={0.012} rough={0.3} r={[0, 0, 0.12]} />
      <Cyl p={[1.28, 0.945, 0.12]} r={0.022} h={0.06} c="#c9ced6" rot={[0, 0, Math.PI / 2]} metal={0.7} rough={0.3} />
      <Overflow f={f} />
      </group>
      {/* shut-off valve low on the wall behind the toilet, and its supply line up to the tank */}
      <Cyl p={[1.46, 0.22, -0.5]} r={0.03} h={0.07} c="#c9ced6" rot={[0, 0, Math.PI / 2]} metal={0.85} rough={0.25} />
      <Limb a={[1.45, 0.22, -0.5]} b={[1.45, 0.3, -0.5]} r={0.012} c="#c9ced6" metal={0.85} rough={0.25} />
      <Limb a={[1.45, 0.3, -0.5]} b={[1.45, 0.3, 0.3]} r={0.012} c="#c9ced6" metal={0.85} rough={0.25} />
      <Limb a={[1.45, 0.3, 0.3]} b={[1.4, 0.5, 0.3]} r={0.012} c="#c9ced6" metal={0.85} rough={0.25} />
      <group position={[1.4, 0.22, -0.5]} rotation={[handle, 0, 0]}>
        <Ball p={[0, 0, 0]} s={[0.018, 0.058, 0.022]} c="#c8532a" r={0.45} />
      </group>
    </group>
  );
};
const Bathroom: React.FC<{ f: number; handle: number }> = ({ f, handle }) => {
  const wall = "#9bc1c9", trim = "#f4f1ea";
  return (
    <group>
      <Floor p={[0, 0, 1]} size={[3, 6.8]} px={[600, 1360]} draw={tileTex} />
      {/* walls */}
      <Box p={[-1.575, 1.225, 1]} s={[0.15, 2.45, 6.8]} c={wall} rad={0.005} />
      <Box p={[1.575, 1.225, 1]} s={[0.15, 2.45, 6.8]} c={wall} rad={0.005} />
      <Box p={[-1.0, 1.225, -2.4]} s={[1.0, 2.45, 0.15]} c={wall} rad={0.005} />
      <Box p={[1.0, 1.225, -2.4]} s={[1.0, 2.45, 0.15]} c={wall} rad={0.005} />
      <Box p={[0, 2.25, -2.4]} s={[1.0, 0.4, 0.15]} c={wall} rad={0.005} />
      <Box p={[-0.52, 1.02, -2.4]} s={[0.05, 2.05, 0.2]} c={trim} />
      <Box p={[0.52, 1.02, -2.4]} s={[0.05, 2.05, 0.2]} c={trim} />
      <Box p={[0, 2.05, -2.4]} s={[1.1, 0.05, 0.2]} c={trim} />
      <Box p={[0, 0.02, -2.4]} s={[1.0, 0.03, 0.16]} c="#b9bec6" />
      <mesh position={[0, 2.45, 1]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 6.8]} /><meshStandardMaterial color="#e9edf0" side={THREE.DoubleSide} /></mesh>
      <Box p={[0, 0.05, -2.31]} s={[3.0, 0.1, 0.03]} c={trim} />
      {/* the door, swung open into the hallway */}
      <Box p={[-0.52, 1.0, -3.0]} s={[0.05, 2.0, 1.0]} c="#d8d2c4" rad={0.01} />
      {/* vanity, mirror, bathtub, mat, plant */}
      <Box p={[-1.2, 0.43, 0.7]} s={[0.55, 0.86, 1.0]} c="#f2f4f6" rad={0.03} rough={0.35} />
      <Box p={[-1.2, 0.88, 0.7]} s={[0.58, 0.05, 1.04]} c="#c9a97a" rad={0.015} />
      <Ball p={[-1.2, 0.92, 0.7]} s={[0.22, 0.04, 0.3]} c="#ffffff" r={0.2} />
      <Limb a={[-1.38, 0.95, 0.7]} b={[-1.38, 1.1, 0.7]} r={0.016} c="#c9ced6" metal={0.8} rough={0.3} />
      <Box p={[-1.48, 1.55, 0.7]} s={[0.03, 0.8, 0.62]} c="#cfe6ef" rad={0.015} rough={0.12} e="#a9d3e6" ei={0.25} />
      <Box p={[-1.1, 0.27, 3.0]} s={[0.8, 0.55, 2.0]} c="#f7f8fa" rad={0.07} rough={0.28} />
      <Box p={[-1.45, 1.4, 3.0]} s={[0.03, 1.6, 2.0]} c="#f0c987" rad={0.01} />
      <Box p={[0, 0.012, -1.45]} s={[0.85, 0.024, 0.55]} c="#e0a83a" rad={0.01} rough={0.95} />
      <Cyl p={[-1.15, 0.14, -2.05]} r={0.12} h={0.28} c="#c46a3a" />
      <Ball p={[-1.15, 0.45, -2.05]} s={[0.2, 0.24, 0.2]} c="#4f9a54" r={0.9} />
      <Box p={[0.6, 1.25, -2.31]} s={[0.4, 0.05, 0.05]} c="#c9ced6" metal={0.7} rough={0.3} />
      <pointLight position={[0, 2.1, 0.6]} intensity={5} distance={9} decay={1.6} color="#ffe6c2" />
      <Toilet f={f} handle={handle} />
      <Water f={f} />
      {/* hallway beyond the door */}
      <Floor p={[0, 0, -3.65]} size={[8, 2.5]} px={[1024, 320]} draw={woodTex} />
      <Box p={[0, 1.225, -4.9]} s={[8, 2.45, 0.15]} c="#e6d6b8" rad={0.005} />
      <Box p={[-1.95, 1.225, -3.65]} s={[0.15, 2.45, 2.5]} c="#e6d6b8" rad={0.005} />
      <Box p={[3.95, 1.225, -3.65]} s={[0.15, 2.45, 2.5]} c="#e6d6b8" rad={0.005} />
      <mesh position={[0, 2.45, -3.65]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[8, 2.5]} /><meshStandardMaterial color="#efe8da" side={THREE.DoubleSide} /></mesh>
      <Box p={[0, 1.45, -4.8]} s={[0.7, 0.5, 0.04]} c="#3a4a66" rad={0.01} />
      <Box p={[0, 1.45, -4.78]} s={[0.6, 0.4, 0.03]} c="#e8b86a" rad={0.01} />
      <Box p={[0, 0.4, -4.55]} s={[1.0, 0.04, 0.3]} c="#7a5a3a" />
      <Box p={[-0.45, 0.2, -4.55]} s={[0.05, 0.4, 0.26]} c="#7a5a3a" /><Box p={[0.45, 0.2, -4.55]} s={[0.05, 0.4, 0.26]} c="#7a5a3a" />
      <Cyl p={[0.3, 0.5, -4.55]} r={0.06} h={0.16} c="#f4e3b8" />
      <Ball p={[0.3, 0.72, -4.55]} s={[0.15, 0.12, 0.15]} c="#fff2c8" e="#ffd88a" ei={1.2} />
      <pointLight position={[0, 1.9, -3.7]} intensity={4} distance={7} decay={1.6} color="#ffd9a0" />
    </group>
  );
};

// ---------- the landlord's kitchen ----------
const Clock7: React.FC = () => {
  const tex = useCanvasTex(256, 96, (g, w, h) => { g.fillStyle = "#08130c"; g.fillRect(0, 0, w, h); g.fillStyle = "#4dff8a"; g.font = FB(76); g.textAlign = "center"; g.fillText("7:42", w / 2, h - 18); });
  return <mesh position={[0, 0, 0]}><planeGeometry args={[0.28, 0.105]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};
const Kitchen: React.FC<{ f: number; warm: number; plate: V3 }> = ({ f, warm, plate }) => {
  const wall = mix("#d9c39a", "#f0c98a", warm);
  const winTex = useCanvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1a2140"); gr.addColorStop(1, "#38426e"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(rnd(i) * w, rnd(i + 50) * h, 2 + rnd(i + 9) * 2, 0, 7); g.fill(); }
  });
  return (
    <group>
      <Floor p={[0, 0, -0.5]} size={[4.4, 6]} px={[800, 1000]} draw={woodTex} />
      <Box p={[0, 1.3, -3.1]} s={[4.6, 2.6, 0.15]} c={wall} rad={0.005} />
      <Box p={[-2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c={wall} rad={0.005} />
      <Box p={[2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c={wall} rad={0.005} />
      <mesh position={[0, 2.6, -0.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4.6, 6]} /><meshStandardMaterial color="#efe6d2" side={THREE.DoubleSide} /></mesh>
      {/* window onto the winter night */}
      <Box p={[1.2, 1.55, -3.0]} s={[1.3, 1.1, 0.06]} c="#f4f1ea" rad={0.01} />
      <mesh position={[1.2, 1.55, -2.96]}><planeGeometry args={[1.18, 0.98]} /><meshBasicMaterial map={winTex} toneMapped={false} /></mesh>
      <Box p={[1.2, 1.55, -2.95]} s={[0.04, 0.98, 0.03]} c="#f4f1ea" /><Box p={[1.2, 1.55, -2.95]} s={[1.18, 0.04, 0.03]} c="#f4f1ea" />
      {/* counter with the microwave */}
      <Box p={[-1.1, 0.45, -2.7]} s={[2.2, 0.9, 0.6]} c="#8a6a4a" rad={0.015} />
      <Box p={[-1.1, 0.92, -2.7]} s={[2.24, 0.05, 0.64]} c="#d8d3c8" rad={0.01} />
      <group position={[-1.2, 1.12, -2.68]}>
        <Box p={[0, 0, 0]} s={[0.6, 0.34, 0.4]} c="#e9ebee" rad={0.03} rough={0.3} />
        <Box p={[-0.08, 0, 0.19]} s={[0.36, 0.26, 0.03]} c="#2a2e36" rad={0.015} rough={0.2} />
        <group position={[-0.08, 0, 0.208]}><Clock7 /></group>
      </group>
      <Cyl p={[-0.4, 1.05, -2.7]} r={0.09} h={0.2} c="#c8532a" />
      <Box p={[-1.3, 0.45, 0.5]} s={[0.02, 0.01, 0.02]} c="#000" />
      {/* table, chair, supper */}
      <Box p={[0.2, 0.74, -1.0]} s={[1.3, 0.05, 0.8]} c="#a47b53" rad={0.02} />
      {[[-0.55, -0.7], [0.95, -0.7], [-0.55, -1.3], [0.95, -1.3]].map(([x, z], i) => <Box key={i} p={[x, 0.36, z]} s={[0.06, 0.72, 0.06]} c="#8a6641" />)}
      <Box p={[0.2, 0.46, -1.75]} s={[0.5, 0.05, 0.5]} c="#4f5f8a" rad={0.02} />
      <Box p={[0.2, 0.85, -2.0]} s={[0.5, 0.7, 0.05]} c="#4f5f8a" rad={0.02} />
      {[[-0.02, -1.5], [0.42, -1.5], [-0.02, -2.0], [0.42, -2.0]].map(([x, z], i) => <Box key={i} p={[x, 0.22, z]} s={[0.04, 0.44, 0.04]} c="#38425f" />)}
      <group position={plate}>
        <Cyl p={[0, 0.01, 0]} r={0.2} h={0.02} c="#f5f5f2" rough={0.3} />
        <Ball p={[-0.05, 0.04, 0.02]} s={[0.1, 0.03, 0.08]} c="#d9a441" r={0.9} />
        <Ball p={[0.07, 0.04, -0.05]} s={[0.06, 0.03, 0.05]} c="#7a9a46" r={0.9} />
        <Box p={[0.13, 0.025, 0.06]} s={[0.015, 0.012, 0.16]} c="#c9ced6" metal={0.8} />
      </group>
      <Cyl p={[0.8, 0.84, -1.2]} r={0.045} h={0.14} c="#cfe6ef" rough={0.1} />
      {/* pendant lamp */}
      <Limb a={[0.2, 2.6, -1.0]} b={[0.2, 2.1, -1.0]} r={0.008} c="#222" />
      <mesh position={[0.2, 2.0, -1.0]}><coneGeometry args={[0.28, 0.2, 24, 1, true]} /><meshStandardMaterial color="#e0702d" side={THREE.DoubleSide} roughness={0.6} /></mesh>
      <Ball p={[0.2, 1.93, -1.0]} s={0.07} c="#fff2c8" e="#ffd88a" ei={1.6} />
      <pointLight position={[0.2, 1.8, -0.8]} intensity={2.2 + warm * 5.5} distance={7} decay={1.5} color={mix("#c9d4ff", "#ffcf8a", warm)} />
    </group>
  );
};

// ---------- the plumber's kitchen ----------
const calDraw = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#c8532a"; g.fillRect(0, 0, w, 70); g.fillStyle = "#fff"; g.font = FB(36); g.textAlign = "center"; g.fillText("DECEMBER", w / 2, 50);
  const dn = ["S", "M", "T", "W", "T", "F", "S"]; const cw = w / 7;
  dn.forEach((d, i) => { g.fillStyle = i === 2 ? "#c8532a" : "#8a93a8"; g.font = FB(26); g.fillText(d, cw * i + cw / 2, 108); });
  g.fillStyle = "#c8532a"; g.globalAlpha = 0.18; g.fillRect(cw * 2, 120, cw, h - 130); g.globalAlpha = 1;
  g.fillStyle = "#c8532a"; g.font = FB(26); g.fillText("TUE", cw * 2 + cw / 2, h - 12);
  for (let d = 1; d <= 31; d++) {
    const idx = d + 1, col = idx % 7, row = Math.floor(idx / 7);
    const x = cw * col + cw / 2, y = 160 + row * 54;
    if (d === 15) { g.strokeStyle = "#c8532a"; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 8, 22, 0, 7); g.stroke(); }
    g.fillStyle = d === 15 ? "#c8532a" : "#3a4256"; g.font = FB(24); g.fillText(String(d), x, y);
  }
};
const PlumberKitchen: React.FC = () => {
  const cal = useCanvasTex(280, 420, calDraw);
  return (
    <group>
      <Floor p={[0, 0, -0.5]} size={[4.4, 6]} px={[800, 1000]} draw={woodTex} />
      <Box p={[0, 1.3, -3.1]} s={[4.6, 2.6, 0.15]} c="#a9c9ae" rad={0.005} />
      <Box p={[-2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c="#a9c9ae" rad={0.005} />
      <Box p={[2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c="#a9c9ae" rad={0.005} />
      <mesh position={[0, 2.6, -0.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4.6, 6]} /><meshStandardMaterial color="#f1ecd9" side={THREE.DoubleSide} /></mesh>
      <Box p={[1.6, 0.95, -2.7]} s={[0.8, 1.9, 0.7]} c="#e8ecef" rad={0.04} rough={0.3} />
      <Box p={[1.6, 1.3, -2.33]} s={[0.04, 0.4, 0.03]} c="#9aa3b0" />
      <Box p={[-1.3, 0.45, -2.75]} s={[1.8, 0.9, 0.6]} c="#7a6a56" rad={0.015} />
      <Box p={[-1.3, 0.92, -2.75]} s={[1.84, 0.05, 0.64]} c="#d8d3c8" rad={0.01} />
      <Cyl p={[-1.7, 1.02, -2.7]} r={0.06} h={0.14} c="#e0702d" />
      <Box p={[-0.7, 1.02, -2.7]} s={[0.26, 0.12, 0.2]} c="#8fb0d8" rad={0.02} />
      <Box p={[0.45, 1.55, -3.0]} s={[0.62, 0.9, 0.04]} c="#f4f1ea" rad={0.01} />
      <mesh position={[0.45, 1.55, -2.975]}><planeGeometry args={[0.56, 0.84]} /><meshBasicMaterial map={cal} toneMapped={false} /></mesh>
      <pointLight position={[-0.2, 2.1, -0.6]} intensity={4} distance={8} decay={1.5} color="#ffe3b5" />
    </group>
  );
};

// ---------- cameras ----------
type Shot = { a: number; b: number; p0: V3; p1: V3; t0: V3; t1: V3; fov: number; fov1?: number };
const o = (off: V3, v: V3): V3 => add(off, v);
const SHOTS: Shot[] = [
  // bathroom wide: who, where, what's wrong
  { a: 0, b: 122, p0: [0.3, 1.5, 4.5], p1: [0.1, 1.4, 3.7], t0: [0.25, 0.8, -2.4], t1: [0.1, 0.75, -2.2], fov: 52 },
  // low, along the floor: the water crawls toward the hardwood
  { a: 122, b: 225, p0: [0.1, 0.6, 2.7], p1: [0.0, 0.45, 1.7], t0: [0.0, 0.35, -2.9], t1: [0.0, 0.3, -3.0], fov: 56 },
  // landlord's kitchen, wide
  { a: 225, b: 327, p0: o(LL, [0.8, 1.5, 3.2]), p1: o(LL, [0.5, 1.3, 2.3]), t0: o(LL, [0.0, 1.0, -1.7]), t1: o(LL, [0.1, 0.95, -1.5]), fov: 52 },
  // her phone: a list of plumbers, then voicemail
  { a: 327, b: 395, p0: o(LL, [0.35, 1.2, 0.4]), p1: o(LL, [0.2, 1.15, 0.0]), t0: o(LL, [0.1, 1.0, -1.0]), t1: o(LL, [0.1, 1.0, -1.0]), fov: 44 },
  // second plumber in his own kitchen: wide, then closer
  { a: 395, b: 440, p0: o(PL, [0.9, 1.45, 3.6]), p1: o(PL, [0.6, 1.4, 3.0]), t0: o(PL, [-0.1, 1.0, -1.4]), t1: o(PL, [-0.1, 1.0, -1.4]), fov: 52 },
  { a: 440, b: 502, p0: o(PL, [0.2, 1.5, 2.3]), p1: o(PL, [0.1, 1.45, 1.8]), t0: o(PL, [0.0, 1.3, -1.5]), t1: o(PL, [0.0, 1.3, -1.5]), fov: 42 },
  // back in the bathroom, from the left: water crosses the threshold
  { a: 502, b: 607, p0: [-1.0, 1.25, 3.4], p1: [-0.6, 1.15, 2.3], t0: [0.0, 0.3, -2.5], t1: [0.0, 0.3, -2.7], fov: 52 },
  // landlord types her reply
  { a: 607, b: 665, p0: o(LL, [1.0, 1.3, 0.9]), p1: o(LL, [0.8, 1.25, 0.6]), t0: o(LL, [0.2, 1.0, -1.5]), t1: o(LL, [0.2, 1.0, -1.4]), fov: 42 },
  // tenant crouches at the valve, reading
  { a: 665, b: 735, p0: [-0.9, 1.1, -2.0], p1: [-0.5, 1.0, -1.9], t0: [1.0, 0.6, -0.7], t1: [1.05, 0.55, -0.7], fov: 50 },
  // valve close-up, the turn
  { a: 735, b: 800, p0: [-0.2, 0.7, 0.9], p1: [0.1, 0.55, 0.5], t0: [1.15, 0.35, -0.7], t1: [1.3, 0.3, -0.65], fov: 52 },
  // pulled back: water has stopped
  { a: 800, b: 840, p0: [-0.9, 1.3, 3.0], p1: [-0.6, 1.25, 2.6], t0: [0.8, 0.5, -0.2], t1: [0.7, 0.5, -0.3], fov: 50 },
  // landlord, calm, light warms
  { a: 840, b: 870, p0: o(LL, [0.5, 1.3, 2.4]), p1: o(LL, [0.35, 1.25, 1.8]), t0: o(LL, [0.15, 1.0, -1.5]), t1: o(LL, [0.15, 1.05, -1.4]), fov: 46 },
  // the phone: describe it once, estimates arrive
  { a: 870, b: 968, p0: o(LL, [0.35, 1.3, 0.7]), p1: o(LL, [0.2, 1.3, 0.3]), t0: o(LL, [0.05, 1.2, -1.1]), t1: o(LL, [0.05, 1.2, -1.1]), fov: 42 },
  // bathroom wide, mopping
  { a: 968, b: 1040, p0: [0.4, 1.7, 5.2], p1: [0.2, 1.6, 4.6], t0: [0.3, 0.7, -1.6], t1: [0.3, 0.7, -1.5], fov: 52 },
  // the valve handle, in focus
  { a: 1040, b: 1330, p0: [0.1, 0.5, 0.5], p1: [0.4, 0.38, 0.2], t0: [1.35, 0.28, -0.55], t1: [1.4, 0.25, -0.5], fov: 44 },
];
const Cam: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const t = seg(f, s.a, Math.min(s.b, s.a + 150));
  const p = lerp3(s.p0, s.p1, t), tg = lerp3(s.t0, s.t1, t);
  const sway = (rnd(Math.floor(f / 2)) - 0.5) * 0.0;
  camera.position.set(p[0] + Math.sin(f / 37) * 0.012 + sway, p[1] + Math.cos(f / 43) * 0.01, p[2]);
  camera.lookAt(...tg);
  const pc = camera as THREE.PerspectiveCamera; pc.fov = lerp(s.fov, s.fov1 ?? s.fov, t); pc.near = 0.05; pc.updateProjectionMatrix();
  return null;
};

// ---------- who is doing what ----------
const doorX = 0;
const World: React.FC<{ img: HTMLImageElement | null }> = ({ img }) => {
  const f = useCurrentFrame();
  const inBath = (f < 225) || (f >= 502 && f < 607) || (f >= 665 && f < 840) || f >= 968;
  const inLL = (f >= 225 && f < 327) || (f >= 327 && f < 395) || (f >= 607 && f < 665) || (f >= 840 && f < 968);
  const inPL = f >= 395 && f < 502;
  const warm = seg(f, 840, 880);
  const parts: React.ReactNode[] = [];

  if (inBath) {
    // tenant
    let pos: V3, yaw = 0, hipY = 0.9, lean = 0, hl: V3, hr: V3, hp = 0.3, hy = 0, mouth = 0, step = 0;
    if (f < 502) {
      pos = [doorX, 0, -2.1]; hl = [0.1, 1.12, 0.3]; hr = [-0.1, 1.12, 0.3]; hp = 0.35;
      if (f > 150) hy = Math.sin(f / 30) * 0.15;
    } else if (f < 607) {
      const t = seg(f, 502, 530);
      pos = [doorX, 0, lerp(-2.1, -2.75, t)]; hl = [0.1, 1.15, 0.3]; hr = [-0.1, 1.15, 0.3]; hp = 0.4; step = t > 0 && t < 1 ? f * 0.6 : 0;
    } else if (f < 840) {
      pos = [0.95, 0, -0.95]; yaw = Math.PI / 2;
      const c = seg(f, 665, 700);
      const c2 = seg(f, 812, 838);
      hipY = lerp(lerp(0.9, 0.55, c), 0.9, c2); lean = lerp(lerp(0, 0.55, c), 0.1, c2);
      hl = [0.1, lerp(1.15, 0.85, c), 0.3];
      const turn = seg(f, 765, 804);
      const reach: V3 = [-0.0, 0.2, 0.62 + 0.02];
      hr = f < 700 ? [-0.1, 1.12, 0.3] : lerp3([-0.1, 1.0, 0.3], [-0.42, 0.28, 0.46], seg(f, 700, 735)) as V3;
      if (f >= 735) hr = [-0.42 + Math.sin(turn * 2.4) * 0.02, 0.27 + Math.cos(turn * 1.6) * 0.03, 0.46];
      void reach;
      hp = lerp(0.35, 0.45, c); hy = lerp(0, 0.5, seg(f, 700, 735));
      if (f >= 806) { hp = -0.05; mouth = 0.6; hy = 0; hl = [0.1, 0.8, 0.25]; }
    } else {
      // mopping
      const s = Math.sin((f - 968) / 11) * 0.25;
      pos = [0.2, 0, -0.9]; lean = 0.15; hl = [0.1 + s, 0.8, 0.4]; hr = [-0.05 + s, 1.0, 0.3]; hp = 0.4;
    }
    parts.push(
      <group key="bath"><Bathroom f={f} handle={f < 765 ? 0 : -seg(f, 765, 804) * 1.57 - (f >= 804 ? 0 : 0)} />
        <Person pos={pos} yaw={yaw} hipY={hipY} lean={lean} hl={hl} hr={hr} headPitch={hp} headYaw={hy} mouth={mouth} look={TENANT} f={f} step={step} />
        {/* tenant's phone: in her hand while she reads and types */}
        {f < 840 ? (() => {
          const base = pos;
          let ph: V3, q: THREE.Quaternion;
          if (f < 607) { ph = add(base, [0, 1.15, 0.32]); q = facing(ph, [0.2, 1.6, 4.0], 0); }
          else { ph = add(base, [0.0, 0.0, 0.0]); const wp: V3 = [pos[0] + 0.3, 0.95, pos[2] - 0.15]; ph = wp; q = facing(ph, [ph[0] - 3, ph[1] + 0.3, ph[2] - 1.4], 0); }
          return <ChatPhone p={ph} q={q} f={f} mode="tenant" scale={1.0} />;
        })() : null}
        {f >= 968 ? (() => {
          const s = Math.sin((f - 968) / 11) * 0.25;
          const head: V3 = [0.2 + s * 1.9, 0.04, -0.9 + 0.75];
          return <group><Limb a={[0.2 + (-0.05 + s), 1.0, -0.9 + 0.3]} b={head} r={0.014} c="#8a6a4a" />
            <Box p={[head[0], 0.03, head[2]]} s={[0.4, 0.04, 0.16]} c="#e8c85a" rad={0.015} rough={0.95} /></group>;
        })() : null}
      </group>
    );
  }

  if (inLL) {
    const P0: V3 = [0.2, 0, -1.7];
    const slide = seg(f, 268, 306);
    const plate: V3 = [lerp(0.38, 0.6, slide), 0.77, lerp(-0.95, -0.55, slide)];
    let hl: V3 = [0.2, 0.82, 0.5], hr: V3 = [0.12, 0.95, 0.35], hp = 0.25, hy = 0, mouth = 0, phoneMode: "none" | "list" | "chat" | "site" = "none";
    let ph: V3 = [0, 0, 0], q = new THREE.Quaternion();
    if (f < 327) {
      hl = [plate[0] - P0[0], plate[1] + 0.04, plate[2] - P0[2]]; if (f < 262) hl = [0.15, 0.8, 0.5];
      hr = [-0.1, 0.98, 0.38];
      phoneMode = "chat"; ph = add(P0, [-0.1, 1.02, 0.42]); q = facing(ph, [0.8, 1.5, 3.0], 0);
    } else if (f < 395) {
      hr = [-0.1, 1.0, 0.45]; hl = [0.12, 0.8, 0.5]; hp = 0.3;
      phoneMode = "list"; ph = add(P0, [-0.1, 1.04, 0.6]); q = facing(ph, [0.3, 1.2, 0.3], 0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 0)));
    } else if (f < 665) {
      hr = [-0.1, 1.0, 0.4]; hl = [0.1, 1.0, 0.4]; hp = 0.4;
      phoneMode = "chat"; ph = add(P0, [-0.02, 1.0, 0.42]); q = facing(ph, [1.0, 1.3, 1.0], 0);
    } else {
      const lift = seg(f, 846, 880);
      hr = [-0.12, lerp(0.95, 1.12, lift), lerp(0.4, 0.5, lift)]; hl = [0.1, 0.8, 0.45]; hp = 0.15; mouth = lift * 0.25;
      phoneMode = "site"; ph = add(P0, [hr[0], hr[1] + 0.02, hr[2] + 0.06]); q = facing(ph, [0.3, 1.28, 1.3], 0);
    }
    parts.push(
      <group key="ll" position={LL}>
        <Kitchen f={f} warm={warm} plate={plate} />
        <Person pos={P0} seated hipY={0.5} hl={hl} hr={hr} headPitch={hp} headYaw={hy} mouth={mouth} look={LAND} f={f} />
      </group>
    );
    parts.push(
      <group key="llp" position={LL}>
        {phoneMode === "list" ? <ListPhone p={ph} q={q} f={f} scale={1.0} /> : null}
        {phoneMode === "chat" ? <ChatPhone p={ph} q={q} f={f} mode="landlord" scale={1.0} /> : null}
        {phoneMode === "site" ? <SitePhone p={ph} q={q} f={f} img={img} scale={1.0} /> : null}
      </group>
    );
  }

  if (inPL) {
    const talk = f > 470 ? 0.5 : 0.2 + (Math.sin(f / 3) + 1) * 0.1;
    const P0: V3 = [-0.45, 0, -1.3];
    parts.push(
      <group key="pl" position={PL}>
        <PlumberKitchen />
        <Person pos={P0} hl={[0.2, 1.0, 0.25]} hr={[-0.16, 1.6, 0.05]} headPitch={0.0} headYaw={0.1} mouth={talk * (f > 460 ? 1 : 0)} look={PLUMB} f={f} />
        <group position={add(P0, [-0.2, 1.62, 0.05])} rotation={[0, 0.2, 0.15]}><Box p={[0, 0, 0]} s={[0.05, 0.16, 0.02]} c="#101216" rad={0.01} /></group>
      </group>
    );
  }

  return (<><Cam f={f} />{parts}</>);
};

// ---------- on-screen text bubbles ----------
const Bubble: React.FC<{ from: number; to: number; x: number; y: number; w: number; text: string; who: string; mine?: boolean; tail?: "left" | "right" }> =
  ({ from, to, x, y, w, text, who, mine, tail = "left" }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    if (f < from || f >= to) return null;
    const s = spring({ frame: f - from, fps, config: { damping: 11, mass: 0.6 } });
    const out = interpolate(f, [to - 6, to], [1, 0], clamp);
    return (
      <div style={{ position: "absolute", left: x, top: y, width: w, opacity: out * Math.min(1, s * 1.4), transform: `scale(${0.7 + 0.3 * s})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
        <div style={{ fontFamily: FONT, fontSize: 30, color: "#cfd8f0", marginBottom: 6, textShadow: "0 3px 0 rgba(0,0,0,.5)" }}>{who}</div>
        <div style={{ background: mine ? "#2b6ff5" : "#e9edf5", color: mine ? "#fff" : "#1a2236", fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 46, lineHeight: 1.15,
          padding: "22px 30px", borderRadius: 38, boxShadow: "0 12px 30px rgba(0,0,0,.4)", position: "relative" }}>
          {text}
          <div style={{ position: "absolute", bottom: -16, [tail]: 34, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent",
            borderTop: `26px solid ${mine ? "#2b6ff5" : "#e9edf5"}` } as React.CSSProperties} />
        </div>
      </div>
    );
  };

const CAPTIONS: [string, number, number][] = [
  ["Tenant: “Toilet won't stop. Water's rising.”", -14, V[1] - 4],
  ["Next stop: the hardwood hallway.", V[1], V[2] - 4],
  ["You're across town. Now what?", V[2], V[3] - 4],
  ["Voicemail.", V[3], 395],
  ["Plumber: “Maybe Thursday.”", 395, V[4] - 4],
  ["Water reaches the hallway floor.", V[4], V[5] - 4],
  ["Text: “Turn the valve clockwise till it stops.”", V[5], WATER_STOP],
  ["Describe it once. Estimates come to you.", V[6], V[7] - 4],
  ["Stop the water first. Then shop.", V[7], CARD],
];

// stays quiet under a cut: a sound that ends where its shot ends
const SfxT: React.FC<{ name: string; at: number; d: number; volume?: number }> = ({ name, at, d, volume = 0.3 }) => (
  <Sequence from={at} durationInFrames={d} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={(fr) => volume * interpolate(fr, [d - 8, d], [1, 0], clamp)} />
  </Sequence>
);

export const ToiletStop: React.FC = () => {
  const f = useCurrentFrame();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => delayRender("site screenshot"));
  useEffect(() => {
    const i = new Image();
    i.onload = () => { setImg(i); continueRender(handle); };
    i.src = staticFile("site/toiletstop/home.png");
  }, [handle]);
  const warm = seg(f, 840, 880);
  return (
    <AbsoluteFill style={{ background: "#1b2236" }}>
      <Stage camera={{ position: [0, 1.5, 5], fov: 50 }} tint={mix("#202a47", "#3a3350", warm)} keyColor={mix("#dfe6ff", "#ffe2b8", warm)} shadows={false}>
        <World img={img} />
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(10,14,28,.62) 0%, rgba(10,14,28,.34) 20%, rgba(10,14,28,0) 32%)" }} />
      {CAPTIONS.map(([t, a, b]) => <Caption key={a} text={t} from={a} to={b} size={t.length > 34 ? 78 : 88} top={190} />)}
      <Bubble from={8} to={V[1] - 6} x={56} y={1010} w={560} who="Tenant" mine text="Toilet won't stop. Water's rising." />
      <Bubble from={455} to={V[4] - 4} x={540} y={450} w={440} who="Plumber 2" text="Maybe Thursday." tail="left" />
      <Bubble from={668} to={738} x={540} y={1040} w={470} who="Landlord" text="Turn the valve clockwise till it stops." tail="right" />
      <CommentCard from={CARD} question={"Worst “it won't stop” text you've gotten?"} prompt="Comment below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="toiletstop" n={i + 1} at={at} />)}
      <Sfx name="toiletstop/room" at={0} volume={0.14} />
      <SfxT name="toiletstop/run_a" at={0} d={225} volume={0.2} />
      <Sfx name="toiletstop/pop" at={8} volume={0.4} />
      <Sfx name="toiletstop/pop2" at={232} volume={0.3} />
      <Sfx name="toiletstop/ring" at={344} volume={0.32} />
      <Sfx name="toiletstop/beep" at={376} volume={0.35} />
      <Sfx name="toiletstop/thump" at={V[4]} volume={0.6} />
      <SfxT name="toiletstop/run_a" at={V[4]} d={105} volume={0.22} />
      <Sfx name="toiletstop/pop" at={650} volume={0.35} />
      <SfxT name="toiletstop/run_a" at={665} d={WATER_STOP - 665} volume={0.22} />
      <Sfx name="toiletstop/squeak" at={768} volume={0.28} />
      <Sfx name="toiletstop/gulp" at={WATER_STOP} volume={0.45} />
      <Sfx name="toiletstop/chime" at={892} volume={0.28} />
      <Sfx name="toiletstop/swish" at={978} volume={0.14} />
      <Sfx name="toiletstop/swish" at={1012} volume={0.14} />
      <Sfx name="jingle/warm-man" at={JING} volume={0.7} />
    </AbsoluteFill>
  );
};
