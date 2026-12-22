// "Slow sink? Don't call a plumber yet." — diy-or-pro type for landlords, toon-3d, teal winter night with amber lamps.
// Two real places: the tenant's townhouse kitchen (sink, washer alcove) and the landlord's kitchen table across town.
// The tenant's texts are speech bubbles with her on screen; the landlord's phone shows the same thread.
// Timing from tools/tts.py: 130 101 98 147 150 134 105 121 160 72 frames.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { C, Caption, CommentCard, FONT, Progress, Sfx, VoiceClip, clamp } from "../kit";
import { Stage } from "../stage3d";

export const toiletStopFrames = 1312;

const io = Easing.inOut(Easing.sin);
const seg = (f: number, a: number, b: number, e: (t: number) => number = io) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ip = (f: number, xs: number[], ys: number[]) => interpolate(f, xs, ys, clamp);
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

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


// ---------- timeline ----------
const LLO: V3 = [40, 0, 0]; // the landlord's kitchen sits 40 units to the side of the tenant's
const V = [0, 150, 269, 385, 562, 730, 879, 1014, 1165, 1355];
const CARD = 1343;
const JING = 1437;
export const sinkDrainFrames = 1557;
const w2 = (pos: V3, yaw: number, v: V3): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [pos[0] + v[0] * c + v[2] * s, pos[1] + v[1], pos[2] - v[0] * s + v[2] * c]; };

// which room is on screen
const inTenant = (f: number) => f < 150 || (f >= 562 && f < 670) || (f >= 730 && f < 879) || (f >= 945 && f < 1014) || (f >= 1165 && f < 1260) || f >= 1343;
const washerOn = (f: number) => f >= 735;

// ---------- the landlord's phone and the tenant's phone ----------
const MSGS: { t: string; at: number }[] = [
  { t: "Sink's draining really slow.", at: 30 },
  { t: "Plunged it. It's draining now.", at: 650 },
  { t: "It gurgles when the washer runs.", at: 812 },
];
function chatDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number, mode: "tenant" | "landlord") {
  g.fillStyle = "#eef1f6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#2b6ff5"; g.fillRect(0, 0, w, 76);
  g.fillStyle = "#fff"; g.font = FB(30); g.textAlign = "center";
  g.fillText(mode === "tenant" ? "Landlord" : "Tenant", w / 2, 50);
  let y = 100;
  for (const m of MSGS) {
    if (f < m.at) break;
    g.font = FR(27);
    const words = m.t.split(" "); const lines: string[] = []; let cur = "";
    for (const wd of words) { const t = cur ? cur + " " + wd : wd; if (g.measureText(t).width > w * 0.66) { lines.push(cur); cur = wd; } else cur = t; }
    lines.push(cur);
    const bh = lines.length * 36 + 26, bw = Math.max(...lines.map((l) => g.measureText(l).width)) + 36;
    const mine = mode === "tenant";
    const x = mine ? w - bw - 18 : 18;
    g.fillStyle = mine ? "#2b6ff5" : "#d3d8e2"; rr(g, x, y, bw, bh, 22); g.fill();
    g.fillStyle = mine ? "#fff" : "#1a2236"; g.textAlign = "left";
    lines.forEach((l, i) => g.fillText(l, x + 18, y + 38 + i * 36));
    y += bh + 14;
  }
}
// the landlord's phone calls the first plumber on the list; the call rings out to voicemail and the screen goes dark
function listDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number) {
  g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, w, h);
  const calling = f >= 385, vm = f >= 405;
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
      const on = f >= 418;
      g.fillStyle = on ? "#e0392b" : "#c3c8d4"; g.beginPath(); g.arc(w / 2, 470, 46, 0, 7); g.fill();
      if (on) for (let i = 0; i < 9; i++) { g.fillStyle = "#e0392b"; const hh = 20 + Math.abs(Math.sin(f / 3 + i * 1.7)) * 60; g.fillRect(40 + i * 34, 620 - hh / 2, 18, hh); }
    } else { g.fillStyle = "#5b6479"; g.font = FR(28); g.fillText("ringing", w / 2, 320); }
    g.fillStyle = "#e0392b"; g.beginPath(); g.arc(w / 2, h - 120, 44, 0, 7); g.fill();
  }
}
// the Freddy Fix It home screen from the real site, then estimate cards with price lines (bars, no numbers)
function siteDraw(g: CanvasRenderingContext2D, w: number, h: number, f: number, img: HTMLImageElement | null) {
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#161d30"); bg.addColorStop(1, "#0e1424");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ea6b14"; g.font = FB(40); g.textAlign = "left"; g.fillText("FREDDYFIXIT", 26, 70);
  if (img) {
    const sw = img.width, sy = 1100, sh = img.height - sy;
    const dw = w - 20, dh = dw * (sh / sw);
    g.drawImage(img, 0, sy, sw, sh, 10, 110, dw, dh);
  }
  const arr = (i: number) => seg(f, 1084 + i * 14, 1100 + i * 14, Easing.out(Easing.cubic));
  [0, 1, 2].forEach((i) => {
    const a = arr(i); if (a <= 0) return;
    const y = 520 + i * 112 + (1 - a) * 80;
    g.globalAlpha = a;
    g.fillStyle = "#1f2942"; rr(g, 24, y, w - 48, 98, 20); g.fill();
    g.strokeStyle = "#ea6b14"; g.lineWidth = 3; rr(g, 24, y, w - 48, 98, 20); g.stroke();
    g.fillStyle = "#5b6e96"; g.beginPath(); g.arc(80, y + 49, 28, 0, 7); g.fill();
    g.fillStyle = "#f0f4ff"; g.font = FB(26); g.textAlign = "left"; g.fillText("Estimate", 130, y + 44);
    g.fillStyle = "#6f7c9c"; g.fillRect(130, y + 58, 150, 12);
    g.fillStyle = "#ea6b14"; g.fillRect(w - 150, y + 36, 100, 18);
    g.globalAlpha = 1;
  });
}
type Screen = "chat" | "list" | "dark" | "site";
const llScreen = (f: number): Screen => (f < 269 ? "chat" : f < 475 ? "list" : f < 640 ? "dark" : f < 1014 ? "chat" : "site");
const PHW = 0.2, PHH = 0.4;
const PhoneBody: React.FC<{ tex: THREE.Texture | null; glow?: number }> = ({ tex, glow = 0 }) => (
  <group>
    <Box p={[0, 0, 0]} s={[PHW, PHH, 0.02]} c="#101216" rad={0.025} rough={0.35} metal={0.4} />
    {tex ? <mesh position={[0, 0, 0.0108]}><planeGeometry args={[PHW - 0.016, PHH - 0.03]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh> : null}
    {glow > 0 ? <pointLight position={[0, 0.2, 0.3]} intensity={glow} distance={3} decay={1.6} color="#cfe0ff" /> : null}
  </group>
);
const AnyPhone: React.FC<{ p: V3; q: THREE.Quaternion; f: number; screen: Screen; who: "tenant" | "landlord"; img: HTMLImageElement | null; glow?: number }> = ({ p, q, f, screen, who, img, glow }) => {
  const tex = useCanvasTex(360, 720, (g, w, h) => {
    if (screen === "chat") chatDraw(g, w, h, f, who);
    else if (screen === "list") listDraw(g, w, h, f);
    else if (screen === "site") siteDraw(g, w, h, f, img);
    else { g.fillStyle = "#07090d"; g.fillRect(0, 0, w, h); }
  });
  return <group position={p} quaternion={q}><PhoneBody tex={tex} glow={glow} /></group>;
};

// ---------- textures ----------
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
const nightWindow = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0e1a33"); gr.addColorStop(1, "#26385f"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(rnd(i) * w, rnd(i + 50) * h, 1.5 + rnd(i + 9) * 2.5, 0, 7); g.fill(); }
};

// ---------- the tenant's kitchen: counter and sink on the left wall, washer alcove at the back ----------
const SX = -1.5, SZ = -0.2;             // sink centre
const SINK_LOW = 0.73;
const lvl = (f: number) => {
  if (f < 562) return ip(f, [0, 150, 562], [0.842, 0.835, 0.83]);
  if (f < 650) return 0.83 + Math.sin(f * 0.5) * 0.004 * seg(f, 575, 590);
  if (f < 705) return lerp(0.83, SINK_LOW, seg(f, 650, 705, Easing.out(Easing.quad)));
  if (f < 735) return SINK_LOW;
  // the washer is draining: the water in the sink rises and falls in surges, each one louder than the last
  const r = seg(f, 735, 800);
  const surge = Math.pow(Math.max(0, Math.sin(f / 11 + Math.sin(f / 37) * 2)), 2);
  return SINK_LOW + 0.015 + (0.04 + 0.06 * r) * surge;
};
const gurglePower = (f: number) => (f < 735 ? 0 : seg(f, 735, 790) * (0.55 + 0.45 * Math.max(0, Math.sin(f / 11 + Math.sin(f / 37) * 2))));

const SinkWater: React.FC<{ f: number }> = ({ f }) => {
  const y = lvl(f);
  const gp = gurglePower(f);
  const slow = f < 562 ? 0.2 : 0;
  const draining = f >= 650 && f < 710;
  return (
    <group>
      <mesh position={[SX, y, SZ]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.43, 0.54]} /><meshStandardMaterial color="#6f7a78" roughness={0.12} metalness={0.2} /></mesh>
      {Array.from({ length: 9 }).map((_, k) => {
        const ph = (f * (0.03 + 0.05 * gp) + k * 0.331) % 1;
        const on = gp > 0.15 ? true : (slow > 0 && k < 3) || (f >= 575 && f < 650 && k < 4);
        if (!on) return null;
        const r = (0.016 + 0.034 * (0.4 + gp)) * Math.sin(Math.min(1, ph * 1.05) * Math.PI) ;
        if (r < 0.004) return null;
        return <Ball key={k} p={[SX + (rnd(k * 3 + 1) - 0.5) * 0.34, y + r * 0.4, SZ + (rnd(k * 3 + 2) - 0.5) * 0.44]} s={[r, r * 0.7, r]} c="#a3aeab" r={0.1} />;
      })}
      {gp > 0.6 ? Array.from({ length: 5 }).map((_, k) => {
        const tt = ((f * 0.09 + k * 0.2) % 1);
        return <Ball key={"d" + k} p={[SX + (rnd(k + 20) - 0.5) * 0.3, y + 0.02 + Math.sin(tt * Math.PI) * 0.09 * gp, SZ + (rnd(k + 30) - 0.5) * 0.4]} s={0.01} c="#b9c3c0" r={0.1} />;
      }) : null}
      {draining ? [0, 1, 2].map((k) => {
        const a = f * 0.35 + k * 2.1, rad = 0.12 * (1 - seg(f, 650, 710) * 0.8);
        return <Ball key={"s" + k} p={[SX + Math.cos(a) * rad, y + 0.004, SZ + Math.sin(a) * rad]} s={[0.035, 0.006, 0.012]} c="#3f4846" r={0.3} />;
      }) : null}
    </group>
  );
};

const Plunger: React.FC<{ p: V3; tilt?: [number, number] }> = ({ p, tilt = [0, 0] }) => (
  <group position={p} rotation={[tilt[0], 0, tilt[1]]}>
    <mesh position={[0, 0.045, 0]}><sphereGeometry args={[0.1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c2362c" roughness={0.5} side={THREE.DoubleSide} /></mesh>
    <Cyl p={[0, 0.3, 0]} r={0.013} h={0.52} c="#b88a55" rough={0.7} />
    <Ball p={[0, 0.565, 0]} s={0.02} c="#b88a55" r={0.7} />
  </group>
);

const Washer: React.FC<{ f: number }> = ({ f }) => {
  const on = washerOn(f);
  const sh = on ? Math.sin(f * 2.3) * 0.005 + Math.sin(f * 0.7) * 0.003 : 0;
  const spin = on ? f * 0.2 : 0;
  return (
    <group position={[0.85 + sh, 0, -1.98]}>
      <Box p={[0, 0.45, 0]} s={[0.68, 0.9, 0.68]} c="#f2f4f6" rad={0.03} rough={0.3} />
      <Box p={[0, 0.83, 0.345]} s={[0.6, 0.12, 0.02]} c="#dfe3e8" rad={0.01} />
      <Ball p={[0.2, 0.83, 0.36]} s={0.022} c={on ? "#3adf7a" : "#555"} e={on ? "#3adf7a" : "#000"} ei={on ? 1.5 : 0} />
      <mesh position={[0, 0.4, 0.35]}><torusGeometry args={[0.22, 0.03, 12, 36]} /><Mat c="#cfd4da" r={0.3} m={0.4} /></mesh>
      <mesh position={[0, 0.4, 0.352]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#14303f" roughness={0.1} transparent opacity={0.92} /></mesh>
      <group position={[0, 0.4, 0.356]} rotation={[0, 0, spin]}>
        {[0, 1, 2, 3].map((k) => <Ball key={k} p={[Math.cos(k * 1.57) * 0.11, Math.sin(k * 1.57) * 0.11, 0]} s={[0.05, 0.035, 0.012]} c={["#e8b04a", "#6aa0d8", "#f0f0f0", "#c8583a"][k]} r={0.9} />)}
      </group>
      {/* drain hose running up the wall behind it */}
      <Limb a={[0.2, 0.3, -0.36]} b={[0.2, 1.05, -0.4]} r={0.03} c="#3a3f45" />
    </group>
  );
};

const TenantKitchen: React.FC<{ f: number; leaning: boolean }> = ({ f, leaning }) => {
  const wall = "#2f6e76", cab = "#e6dcc6", top = "#c9c2b0";
  const win = useCanvasTex(256, 256, nightWindow);
  return (
    <group>
      <Floor p={[0, 0, 0.5]} size={[4.0, 5.8]} px={[800, 1160]} draw={woodTex} />
      {/* walls, ceiling */}
      <Box p={[0, 1.3, -2.45]} s={[4.1, 2.6, 0.12]} c={wall} rad={0.005} />
      <Box p={[-1.95, 1.3, 0.5]} s={[0.12, 2.6, 5.8]} c={wall} rad={0.005} />
      <mesh position={[0, 2.6, 0.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4.1, 5.8]} /><meshStandardMaterial color="#d8d4c6" side={THREE.DoubleSide} /></mesh>
      <Box p={[0, 0.05, -2.37]} s={[4.0, 0.1, 0.04]} c="#efe9da" />
      {/* window over the sink, night outside */}
      <Box p={[-1.88, 1.6, SZ]} s={[0.06, 0.95, 1.15]} c="#efe9da" rad={0.01} />
      <mesh position={[-1.845, 1.6, SZ]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.03, 0.83]} /><meshBasicMaterial map={win} toneMapped={false} /></mesh>
      <Box p={[-1.84, 1.6, SZ]} s={[0.03, 0.83, 0.04]} c="#efe9da" />
      {/* lower cabinets along the left wall with the sink cut in */}
      <Box p={[-1.5, 0.35, 0.0]} s={[0.6, 0.7, 2.4]} c={cab} rad={0.02} rough={0.5} />
      {[-0.95, -0.35, 0.25, 0.85].map((z, i) => <Box key={i} p={[-1.19, 0.38, z - 0.0]} s={[0.02, 0.5, 0.5]} c="#d6cbb2" rad={0.01} />)}
      {[-0.95, -0.35, 0.25, 0.85].map((z, i) => <Box key={"h" + i} p={[-1.17, 0.52, z]} s={[0.02, 0.03, 0.12]} c="#8f949b" metal={0.8} rough={0.3} />)}
      <Box p={[-1.5, 0.8, -0.84]} s={[0.6, 0.2, 0.72]} c={top} rad={0.01} rough={0.4} />
      <Box p={[-1.5, 0.8, 0.64]} s={[0.6, 0.2, 1.12]} c={top} rad={0.01} rough={0.4} />
      <Box p={[-1.76, 0.8, SZ]} s={[0.08, 0.2, 0.56]} c={top} rad={0.01} />
      <Box p={[-1.24, 0.8, SZ]} s={[0.08, 0.2, 0.56]} c={top} rad={0.01} />
      {/* basin walls and floor */}
      <Box p={[SX, 0.705, SZ]} s={[0.47, 0.02, 0.57]} c="#d9dde0" rad={0.005} rough={0.2} metal={0.5} />
      {/* tap */}
      <Cyl p={[-1.73, 0.98, SZ]} r={0.018} h={0.16} c="#c9ced6" metal={0.9} rough={0.2} />
      <Limb a={[-1.73, 1.06, SZ]} b={[-1.6, 1.11, SZ]} r={0.016} c="#c9ced6" metal={0.9} rough={0.2} />
      <Limb a={[-1.6, 1.11, SZ]} b={[-1.6, 1.0, SZ]} r={0.016} c="#c9ced6" metal={0.9} rough={0.2} />
      <SinkWater f={f} />
      {/* things on the counter: dish soap, mug, plant */}
      <Cyl p={[-1.7, 0.99, SZ + 0.5]} r={0.04} h={0.18} c="#68b6a8" />
      <Cyl p={[-1.62, 0.98, SZ - 0.55]} r={0.05} h={0.16} c="#e0702d" />
      <Cyl p={[-1.6, 0.97, 0.62]} r={0.07} h={0.14} c="#c46a3a" />
      <Ball p={[-1.6, 1.12, 0.62]} s={[0.12, 0.14, 0.12]} c="#4f9a54" r={0.9} />
      {/* back wall: fridge on the left, washer alcove on the right */}
      <Box p={[-0.75, 0.92, -2.0]} s={[0.78, 1.84, 0.7]} c="#cfd6dc" rad={0.04} rough={0.3} />
      <Box p={[-0.75, 1.3, -1.64]} s={[0.03, 0.4, 0.03]} c="#8f949b" metal={0.8} />
      <Box p={[0.25, 1.0, -2.0]} s={[0.1, 2.0, 0.8]} c="#e6dcc6" rad={0.01} />
      <Box p={[1.45, 1.0, -2.0]} s={[0.1, 2.0, 0.8]} c="#e6dcc6" rad={0.01} />
      <Box p={[0.85, 2.1, -2.0]} s={[1.3, 0.3, 0.8]} c="#e6dcc6" rad={0.01} />
      <Box p={[0.85, 1.35, -2.25]} s={[1.1, 0.04, 0.3]} c="#a47b53" rad={0.01} />
      <Cyl p={[0.6, 1.5, -2.25]} r={0.07} h={0.2} c="#e8dfd0" />
      <Box p={[1.05, 1.45, -2.25]} s={[0.2, 0.14, 0.12]} c="#6aa0d8" rad={0.02} />
      <Washer f={f} />
      {/* rug, bin, pendant */}
      <Box p={[0.1, 0.012, 1.0]} s={[1.5, 0.024, 1.0]} c="#7a4a3a" rad={0.01} rough={0.95} />
      <Cyl p={[1.5, 0.22, -0.4]} r={0.15} h={0.44} c="#58606b" />
      <Limb a={[-0.3, 2.6, 0.0]} b={[-0.3, 2.15, 0.0]} r={0.008} c="#222" />
      <mesh position={[-0.3, 2.05, 0.0]}><coneGeometry args={[0.28, 0.2, 24, 1, true]} /><meshStandardMaterial color="#e0902d" side={THREE.DoubleSide} roughness={0.6} /></mesh>
      <Ball p={[-0.3, 1.98, 0.0]} s={0.07} c="#fff2c8" e="#ffd88a" ei={1.6} />
      <pointLight position={[-0.3, 1.8, 0.2]} intensity={3.4} distance={7} decay={1.5} color="#ffcf8a" />
      <pointLight position={[0.9, 1.9, -1.2]} intensity={1.4} distance={5} decay={1.6} color="#ffd9a0" />
      {/* the plunger leaning on the end of the counter, once she has put it down */}
      {leaning ? <Plunger p={[-1.4, 0.0, 1.33]} tilt={[-0.13, -0.03]} /> : null}
    </group>
  );
};

// ---------- the landlord's kitchen ----------
const clockText = (f: number) => {
  const mins = 7 * 60 + 40 + Math.round(95 * seg(f, 455, 545, (x) => x) + (f > 700 ? 1 : 0));
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
};
const ClockFace: React.FC<{ f: number }> = ({ f }) => {
  const s = clockText(f);
  const tex = useCanvasTex(256, 96, (g, w, h) => { g.fillStyle = "#08130c"; g.fillRect(0, 0, w, h); g.fillStyle = "#4dff8a"; g.font = FB(76); g.textAlign = "center"; g.fillText(s, w / 2, h - 18); });
  return <mesh><planeGeometry args={[0.3, 0.11]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};
const plannerDraw = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#faf6ea"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#c8532a"; g.fillRect(0, 0, w, 44); g.fillStyle = "#fff"; g.font = FB(28); g.textAlign = "left"; g.fillText("WEDNESDAY", 14, 32);
  const rows = ["8", "9", "10", "11", "12", "1", "2", "3", "4", "5"], tx = ["Unit 4 showing", "Rent cheques", "Call insurer", "Move-out walkthrough", "Lunch? no", "Fridge delivery", "Unit 2 showing", "Pick up keys", "Inspection", "Tenant meeting"];
  rows.forEach((r, i) => {
    const y = 56 + i * 31;
    g.fillStyle = "#8a93a8"; g.font = FB(16); g.fillText(r, 10, y + 18);
    g.fillStyle = ["#ffd9a0", "#bfe0f0", "#d8f0c0", "#f4c8d0"][i % 4]; g.fillRect(36, y, w - 46, 26);
    g.fillStyle = "#2a3350"; g.font = FR(17); g.fillText(tx[i], 44, y + 19);
  });
};
const LandlordKitchen: React.FC<{ f: number; warm: number; penOnPlanner: boolean }> = ({ f, warm, penOnPlanner }) => {
  const wall = mix("#9aa89a", "#e9c690", warm);
  const win = useCanvasTex(256, 256, nightWindow);
  const plan = useCanvasTex(340, 360, plannerDraw);
  return (
    <group>
      <Floor p={[0, 0, -0.5]} size={[4.4, 6]} px={[800, 1000]} draw={woodTex} />
      <Box p={[0, 1.3, -3.1]} s={[4.6, 2.6, 0.15]} c={wall} rad={0.005} />
      <Box p={[-2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c={wall} rad={0.005} />
      <Box p={[2.3, 1.3, -0.5]} s={[0.15, 2.6, 6]} c={wall} rad={0.005} />
      <mesh position={[0, 2.6, -0.5]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4.6, 6]} /><meshStandardMaterial color="#e3dccb" side={THREE.DoubleSide} /></mesh>
      {/* window behind her, night outside */}
      <Box p={[0.5, 1.6, -3.0]} s={[1.2, 1.0, 0.06]} c="#f4f1ea" rad={0.01} />
      <mesh position={[0.5, 1.6, -2.96]}><planeGeometry args={[1.08, 0.88]} /><meshBasicMaterial map={win} toneMapped={false} /></mesh>
      <Box p={[0.5, 1.6, -2.95]} s={[0.04, 0.88, 0.03]} c="#f4f1ea" />
      {/* stove with its clock, left of the window */}
      <Box p={[-1.2, 0.46, -2.72]} s={[0.72, 0.92, 0.64]} c="#d2d6db" rad={0.03} rough={0.3} metal={0.3} />
      <Box p={[-1.2, 0.93, -2.72]} s={[0.72, 0.03, 0.64]} c="#23262c" rad={0.01} />
      {[[-0.12, -0.14], [0.12, -0.14], [-0.12, 0.12], [0.12, 0.12]].map(([x, z], i) => <Cyl key={i} p={[-1.2 + x, 0.955, -2.72 + z]} r={0.09} h={0.012} c="#101114" />)}
      <Box p={[-1.2, 0.42, -2.395]} s={[0.56, 0.4, 0.02]} c="#2a2e36" rad={0.015} rough={0.2} />
      <Box p={[-1.2, 0.68, -2.38]} s={[0.6, 0.03, 0.03]} c="#8f949b" metal={0.8} />
      <Box p={[-1.2, 1.12, -3.0]} s={[0.72, 0.28, 0.05]} c="#bfc3c9" rad={0.01} />
      <group position={[-1.2, 1.12, -2.97]}><ClockFace f={f} /></group>
      {/* counters either side */}
      <Box p={[-1.95, 0.45, -2.75]} s={[0.7, 0.9, 0.6]} c="#8a6a4a" rad={0.015} />
      <Box p={[-1.95, 0.92, -2.75]} s={[0.74, 0.05, 0.64]} c="#d8d3c8" rad={0.01} />
      <Box p={[0.3, 0.45, -2.75]} s={[1.9, 0.9, 0.6]} c="#8a6a4a" rad={0.015} />
      <Box p={[0.3, 0.92, -2.75]} s={[1.94, 0.05, 0.64]} c="#d8d3c8" rad={0.01} />
      <Cyl p={[-0.2, 1.05, -2.75]} r={0.09} h={0.2} c="#c8532a" />
      <Box p={[1.8, 0.92, -2.7]} s={[0.78, 1.84, 0.7]} c="#cfd6dc" rad={0.04} rough={0.3} />
      {/* the table: planner open at Wednesday, laptop, mug */}
      <Box p={[0.2, 0.74, -1.0]} s={[1.3, 0.05, 0.8]} c="#a47b53" rad={0.02} />
      {[[-0.55, -0.7], [0.95, -0.7], [-0.55, -1.3], [0.95, -1.3]].map(([x, z], i) => <Box key={i} p={[x, 0.36, z]} s={[0.06, 0.72, 0.06]} c="#8a6641" />)}
      <mesh position={[-0.1, 0.769, -1.12]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.4, 0.42]} /><meshStandardMaterial map={plan} roughness={0.8} /></mesh>
      <Box p={[0.62, 0.78, -0.98]} s={[0.34, 0.02, 0.23]} c="#9aa0a8" rad={0.01} metal={0.5} rough={0.4} />
      <group position={[0.62, 0.79, -0.87]} rotation={[0.28, 0, 0]}>
        <Box p={[0, 0.11, 0]} s={[0.34, 0.22, 0.012]} c="#a9afb7" rad={0.01} metal={0.5} rough={0.4} />
      </group>
      <Cyl p={[0.85, 0.82, -0.7]} r={0.04} h={0.1} c="#e8dfd0" />
      {penOnPlanner ? <Box p={[0.0, 0.775, -1.1]} s={[0.15, 0.012, 0.012]} c="#c2362c" r={[0, 0.5, 0]} /> : null}
      {/* chair */}
      <Box p={[0.2, 0.46, -1.75]} s={[0.5, 0.05, 0.5]} c="#4f5f8a" rad={0.02} />
      <Box p={[0.2, 0.85, -2.0]} s={[0.5, 0.7, 0.05]} c="#4f5f8a" rad={0.02} />
      {[[-0.02, -1.5], [0.42, -1.5], [-0.02, -2.0], [0.42, -2.0]].map(([x, z], i) => <Box key={"c" + i} p={[x, 0.22, z]} s={[0.04, 0.44, 0.04]} c="#38425f" />)}
      <Box p={[0.1, 0.012, 0.3]} s={[2.2, 0.024, 1.6]} c="#5a4a6a" rad={0.01} rough={0.95} />
      {/* pendant lamp: cool at first, warm once she has the app open */}
      <Limb a={[0.2, 2.6, -1.0]} b={[0.2, 2.1, -1.0]} r={0.008} c="#222" />
      <mesh position={[0.2, 2.0, -1.0]}><coneGeometry args={[0.28, 0.2, 24, 1, true]} /><meshStandardMaterial color="#e0902d" side={THREE.DoubleSide} roughness={0.6} /></mesh>
      <Ball p={[0.2, 1.93, -1.0]} s={0.07} c="#fff2c8" e="#ffd88a" ei={1.6} />
      <pointLight position={[0.2, 1.75, -0.8]} intensity={2.6 + warm * 6} distance={7} decay={1.5} color={mix("#bcd8e6", "#ffcf8a", warm)} />
      <pointLight position={[-1.2, 1.5, -2.2]} intensity={1.2} distance={4} decay={1.6} color="#ffd9a0" />
    </group>
  );
};

// ---------- cameras ----------
type Shot = { a: number; b: number; p0: V3; p1: V3; t0: V3; t1: V3; fov: number };
const o = (v: V3): V3 => add(LLO, v);
const SHOTS: Shot[] = [
  // WIDE, tenant's kitchen: who, where, what's wrong
  { a: 0, b: 80, p0: [-0.3, 1.5, 4.9], p1: [-0.5, 1.45, 4.4], t0: [-0.4, 0.95, -0.5], t1: [-0.55, 0.95, -0.4], fov: 62 },
  // closer: the sink is full of grey water
  { a: 80, b: 150, p0: [-0.3, 1.95, 2.5], p1: [-0.6, 1.9, 2.0], t0: [-1.5, 0.8, -0.2], t1: [-1.5, 0.8, -0.2], fov: 44 },
  // landlord at her table, planner full, stove clock behind
  { a: 150, b: 269, p0: o([1.1, 1.5, 2.1]), p1: o([0.75, 1.35, 1.45]), t0: o([0.0, 0.95, -1.5]), t1: o([0.05, 0.9, -1.3]), fov: 46 },
  // her phone: the plumber list
  { a: 269, b: 385, p0: o([0.55, 1.4, 0.55]), p1: o([0.35, 1.3, 0.15]), t0: o([0.1, 1.1, -1.4]), t1: o([0.1, 1.05, -1.3]), fov: 40 },
  // the call: ringing, voicemail
  { a: 385, b: 455, p0: o([-0.7, 1.4, 0.5]), p1: o([-0.4, 1.3, 0.1]), t0: o([0.1, 1.1, -1.4]), t1: o([0.1, 1.05, -1.3]), fov: 40 },
  // low across the table: phone face up and dark, stove clock running behind her
  { a: 455, b: 562, p0: o([1.0, 0.98, 0.7]), p1: o([0.8, 0.95, 0.4]), t0: o([-0.45, 1.05, -2.1]), t1: o([-0.55, 1.05, -2.2]), fov: 44 },
  // tenant plunges
  { a: 562, b: 670, p0: [0.0, 1.5, 3.6], p1: [-0.4, 1.45, 3.0], t0: [-1.3, 0.9, -0.2], t1: [-1.35, 0.9, -0.2], fov: 44 },
  // landlord reads the new text; the voicemail still silent
  { a: 670, b: 730, p0: o([0.75, 1.3, 0.7]), p1: o([0.5, 1.28, 0.3]), t0: o([0.2, 1.15, -1.6]), t1: o([0.2, 1.15, -1.6]), fov: 42 },
  // the washer starts
  { a: 730, b: 790, p0: [2.1, 0.8, 1.6], p1: [1.8, 0.85, 1.4], t0: [0.85, 0.55, -1.98], t1: [0.8, 0.6, -1.9], fov: 48 },
  // and the sink answers
  { a: 790, b: 879, p0: [-0.5, 2.0, 2.0], p1: [-0.7, 1.95, 1.6], t0: [-1.5, 0.75, -0.2], t1: [-1.5, 0.75, -0.2], fov: 46 },
  // landlord reads it, pen goes down
  { a: 879, b: 945, p0: o([-0.9, 1.4, 1.3]), p1: o([-0.6, 1.35, 0.9]), t0: o([0.1, 0.95, -1.3]), t1: o([0.1, 0.95, -1.3]), fov: 46 },
  // tenant leans the plunger away and watches the sink
  { a: 945, b: 1014, p0: [0.5, 1.6, 3.9], p1: [0.2, 1.5, 3.4], t0: [-1.3, 0.9, 0.2], t1: [-1.3, 0.9, 0.2], fov: 50 },
  // the phone: describe it once, estimates arrive
  { a: 1014, b: 1165, p0: o([0.45, 1.3, 1.0]), p1: o([0.3, 1.25, 0.45]), t0: o([0.1, 1.12, -1.3]), t1: o([0.1, 1.12, -1.3]), fov: 42 },
  // WIDE, tenant's kitchen: plunger by the sink, washer and sink going
  { a: 1165, b: 1260, p0: [-0.5, 1.5, 5.4], p1: [-0.6, 1.45, 4.9], t0: [-0.4, 0.95, -0.5], t1: [-0.5, 0.95, -0.4], fov: 68 },
  // WIDE, landlord's kitchen: phone glowing on the table
  { a: 1260, b: 1343, p0: o([1.4, 1.5, 3.2]), p1: o([1.0, 1.4, 2.6]), t0: o([0.2, 0.85, -1.4]), t1: o([0.2, 0.85, -1.4]), fov: 52 },
  // the plunger against the cabinet, sink gurgling beyond
  { a: 1343, b: 1600, p0: [0.4, 0.95, 2.6], p1: [0.1, 0.9, 2.0], t0: [-1.3, 0.8, 0.5], t1: [-1.35, 0.8, 0.3], fov: 46 },
];
const Cam: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const t = seg(f, s.a, Math.min(s.b, s.a + 150));
  const p = lerp3(s.p0, s.p1, t), tg = lerp3(s.t0, s.t1, t);
  camera.position.set(p[0] + Math.sin(f / 37) * 0.012, p[1] + Math.cos(f / 43) * 0.01, p[2]);
  camera.lookAt(...tg);
  const pc = camera as THREE.PerspectiveCamera; pc.fov = s.fov; pc.near = 0.05; pc.updateProjectionMatrix();
  return null;
};

// ---------- who is doing what ----------
const TP: V3 = [-0.98, 0, SZ];     // tenant stands at the sink, facing the wall (-x)
const TY = -Math.PI / 2;
const LP: V3 = [0.2, 0, -1.7];     // landlord's chair (relative to her kitchen)
const CAMDIR_T: V3 = [1.6, 1.4, 3.6];
const World: React.FC<{ img: HTMLImageElement | null }> = ({ img }) => {
  const f = useCurrentFrame();
  const warm = seg(f, 1014, 1060);
  const parts: React.ReactNode[] = [];

  if (inTenant(f)) {
    let hipY = 0.9, lean = 0.08, hp = 0.4, hy = 0, mouth = 0;
    let hl: V3 = [0.12, 0.95, 0.3], hr: V3 = [-0.12, 1.12, 0.32];
    let plunger: React.ReactNode = null, phone = false, leaning = false;
    const dy = f >= 575 && f < 650 ? 0.1 * (0.5 + 0.5 * Math.sin((f - 575) * 0.34)) * seg(f, 575, 590) : 0;
    if (f < 150) {
      // typing the text to her landlord, one thumb moving
      hr = [-0.12 + Math.sin(f / 4) * 0.012, 1.12 + Math.cos(f / 5) * 0.01, 0.32]; phone = true; hy = Math.sin(f / 30) * 0.08; hp = 0.45;
    } else if (f < 650) {
      lean = 0.3; hp = 0.52; hl = [0.07, 1.05 + dy, 0.52]; hr = [-0.07, 1.05 + dy, 0.52];
      plunger = <Plunger p={[SX, 0.72 + dy * 0.4, SZ]} />;
    } else if (f < 879) {
      // plunger lifted over the sink; her other hand types
      const typing = f >= 650 ? 1 : 0; void typing;
      hl = [0.06, 1.2, 0.5]; hr = [-0.12 + Math.sin(f / 4) * 0.012, 1.1, 0.3]; phone = true; hp = 0.5; hy = f > 740 ? Math.sin(f / 20) * 0.05 : 0;
      mouth = f > 760 ? 0.35 : 0;
      plunger = <Plunger p={w2(TP, TY, [0.06, 0.82, 0.5])} tilt={[0, 0.04]} />;
    } else {
      // plunger put down against the cabinet; she watches the sink with her arms crossed
      hl = [-0.12, 1.05, 0.28]; hr = [0.12, 1.07, 0.3]; hp = 0.38; leaning = true; mouth = 0.1; hy = Math.sin(f / 40) * 0.06;
    }
    parts.push(
      <group key="t">
        <TenantKitchen f={f} leaning={leaning} />
        <Person pos={TP} yaw={TY} hipY={hipY} lean={lean} hl={hl} hr={hr} headPitch={hp} headYaw={hy} mouth={mouth} look={TENANT} f={f} />
        {plunger}
        {phone ? (() => { const ph = w2(TP, TY, [hr[0], hr[1] + 0.03, hr[2] + 0.07]); return <AnyPhone p={ph} q={facing(ph, CAMDIR_T)} f={f} screen="chat" who="tenant" img={img} />; })() : null}
      </group>
    );
  } else {
    // landlord's kitchen
    let hl: V3 = [0.12, 1.0, 0.4], hr: V3 = [-0.22, 0.82, 0.52], hp = 0.3, mouth = 0, hy = 0, lean = 0;
    let phoneAt: "hand" | "table" | "none" = "hand";
    const screen = llScreen(f);
    let penHeld = true;
    if (f < 269) { hr = [-0.22 + Math.sin(f / 7) * 0.012, 0.82, 0.52]; }
    else if (f < 385) { hl = [0.05, 1.02, 0.42]; hr = [-0.05, 1.06, 0.42]; hp = 0.35; penHeld = false; }
    else if (f < 455) { hl = [0.05, 1.02, 0.42]; hr = [-0.2, 0.86, 0.5]; hp = 0.3; penHeld = false; }
    else if (f < 562) { phoneAt = "table"; hr = [-0.05, 1.12, 0.2]; hl = [0.15 + Math.sin(f / 5) * 0.01, 0.8 + Math.max(0, Math.sin(f / 5)) * 0.02, 0.55]; hp = 0.15; penHeld = false; hy = Math.sin(f / 50) * 0.06; }
    else if (f < 730) { hl = [0.04, 1.0, 0.4]; hr = [-0.06, 1.0, 0.4]; hp = 0.35; mouth = 0.2; hy = Math.sin(f / 6) * 0.04; penHeld = false; }
    else if (f < 945) { hl = [0.1, 1.0, 0.4]; hr = f < 915 ? [-0.2, 0.92, 0.5] : [-0.2, 0.82, 0.52]; hp = 0.3; penHeld = f < 918; }
    else if (f < 1165) { hl = [0.05, 1.0, 0.42]; hr = [-0.02 + Math.sin(f / 6) * 0.02, 1.03, 0.46]; hp = 0.25; mouth = seg(f, 1020, 1060) * 0.25; penHeld = false; }
    else { phoneAt = "table"; hl = [0.1, 0.8, 0.5]; hr = [-0.1, 0.8, 0.5]; hp = 0.15; mouth = 0.25; penHeld = false; }
    const penPos = w2(LP, 0, [hr[0], hr[1] + 0.04, hr[2]]);
    const pt = w2(LP, 0, [hl[0], hl[1] + 0.02, hl[2] + 0.06]);
    parts.push(
      <group key="l" position={LLO}>
        <LandlordKitchen f={f} warm={warm} penOnPlanner={f >= 918} />
        <Person pos={LP} seated hipY={0.5} lean={lean} hl={hl} hr={hr} headPitch={hp} headYaw={hy} mouth={mouth} look={LAND} f={f} />
        {penHeld ? <Box p={penPos} s={[0.014, 0.014, 0.16]} c="#c2362c" rad={0.005} r={[0.4, 0, 0]} /> : null}
        {phoneAt === "hand" ? <AnyPhone p={pt} q={facing(pt, [0.6, 1.3, 1.8])} f={f} screen={screen} who="landlord" img={img} />
          : phoneAt === "table" ? <AnyPhone p={[0.2, 0.775, -0.65]} q={new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))} f={f} screen={screen} who="landlord" img={img} glow={f >= 1165 ? 2.2 : 0} /> : null}
      </group>
    );
  }
  return (<><Cam f={f} />{parts}</>);
};

// ---------- on-screen text bubbles ----------
const Bubble: React.FC<{ from: number; to: number; x: number; y: number; w: number; text: string; who: string; tail?: "left" | "right" }> =
  ({ from, to, x, y, w, text, who, tail = "left" }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    if (f < from || f >= to) return null;
    const s = spring({ frame: f - from, fps, config: { damping: 11, mass: 0.6 } });
    const out = interpolate(f, [to - 6, to], [1, 0], clamp);
    return (
      <div style={{ position: "absolute", left: x, top: y, width: w, opacity: out * Math.min(1, s * 1.4), transform: `scale(${0.7 + 0.3 * s})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
        <div style={{ fontFamily: FONT, fontSize: 30, color: "#cfd8f0", marginBottom: 6, textShadow: "0 3px 0 rgba(0,0,0,.5)" }}>{who}</div>
        <div style={{ background: "#e9edf5", color: "#1a2236", fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 46, lineHeight: 1.15,
          padding: "22px 30px", borderRadius: 38, boxShadow: "0 12px 30px rgba(0,0,0,.4)", position: "relative" }}>
          {text}
          <div style={{ position: "absolute", bottom: -16, [tail]: 34, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderTop: "26px solid #e9edf5" } as React.CSSProperties} />
        </div>
      </div>
    );
  };

const CAPTIONS: [string, number, number][] = [
  ["Slow sink? Don't call a plumber yet.", -14, V[1] - 4],
  ["Full day tomorrow. She wants it sorted.", V[1], V[2] - 4],
  ["Plumber job, or plunger job?", V[2], V[3] - 4],
  ["Voicemail. So you wait.", V[3], V[4] - 4],
  ["Tenant: “Plunged it. It's draining now.”", V[4], V[5] - 4],
  ["Tenant: “It gurgles when the washer runs.”", V[5], V[6] - 4],
  ["Two drains at once. Past a plunger.", V[6], V[7] - 4],
  ["Describe it once. See the price first.", V[7], V[8] - 4],
  ["One slow drain: plunger. Two: plumber.", V[8], CARD],
];

// a sound that ends where its shot ends
const SfxT: React.FC<{ name: string; at: number; d: number; volume?: number }> = ({ name, at, d, volume = 0.3 }) => (
  <Sequence from={at} durationInFrames={d} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={(fr) => volume * interpolate(fr, [d - 8, d], [1, 0], clamp)} />
  </Sequence>
);

export const SinkDrain: React.FC = () => {
  const f = useCurrentFrame();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => delayRender("site screenshot"));
  useEffect(() => {
    const i = new Image();
    i.onload = () => { setImg(i); continueRender(handle); };
    i.src = staticFile("site/sinkdrain/home.png");
  }, [handle]);
  const warm = seg(f, 1014, 1060);
  return (
    <AbsoluteFill style={{ background: "#102a33" }}>
      <Stage camera={{ position: [0, 1.5, 5], fov: 50 }} tint={mix("#0f2b34", "#2b2a33", warm)} keyColor={mix("#a8d8e0", "#ffe2b8", warm)} shadows={false}>
        <World img={img} />
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(6,16,24,.66) 0%, rgba(6,16,24,.34) 20%, rgba(6,16,24,0) 32%)" }} />
      {CAPTIONS.map(([t, a, b]) => <Caption key={a} text={t} from={a} to={b} size={t.length > 34 ? 78 : 88} top={190} />)}
      <Bubble from={30} to={V[1] - 6} x={360} y={1080} w={600} who="Tenant" text="Sink's draining really slow." tail="left" />
      <Bubble from={642} to={V[5] - 4} x={420} y={1120} w={600} who="Tenant" text="Plunged it. It's draining now." tail="left" />
      <Bubble from={808} to={V[6] - 6} x={420} y={1120} w={600} who="Tenant" text="It gurgles when the washer runs." tail="left" />
      <CommentCard from={CARD} question={"Plunger or plumber first?"} prompt="Comment below" />
      <Progress />

      {V.map((at, i) => <VoiceClip key={i} name="sinkdrain" n={i + 1} at={at} />)}
      <Sfx name="sinkdrain/room" at={0} volume={0.14} />
      <Sfx name="sinkdrain/pop" at={30} volume={0.35} />
      <Sfx name="sinkdrain/buzz" at={152} volume={0.3} />
      <Sfx name="sinkdrain/ring" at={388} volume={0.3} />
      <Sfx name="sinkdrain/beep" at={418} volume={0.32} />
      <Sfx name="sinkdrain/plunge" at={580} volume={0.45} />
      <Sfx name="sinkdrain/swirl" at={652} volume={0.4} />
      <Sfx name="sinkdrain/pop" at={645} volume={0.3} />
      <SfxT name="sinkdrain/washer" at={735} d={622} volume={0.2} />
      <Sfx name="sinkdrain/gurgle" at={780} volume={0.45} />
      <Sfx name="sinkdrain/pop" at={810} volume={0.3} />
      <Sfx name="sinkdrain/tick" at={920} volume={0.4} />
      <Sfx name="sinkdrain/chime" at={1088} volume={0.3} />
      <Sfx name="sinkdrain/gurgle" at={1200} volume={0.3} />
      <Sfx name={JINGLE} at={JING} volume={0.7} />
    </AbsoluteFill>
  );
};
const JINGLE = "jingle/warm-woman";
