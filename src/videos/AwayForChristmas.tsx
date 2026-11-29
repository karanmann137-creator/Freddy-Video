// "Away for Christmas: heat or water off?" — helpful video for clients, neon look.
// One place: a Calgary bungalow cut open like a dollhouse (front hall, kitchen, basement), every edge a glowing
// neon tube on dark walls, snow falling outside. The camera never leaves the house: it pushes into the thermostat,
// the pipe under the kitchen sink, the main valve in the basement, the laundry tap, the boiler and the furnace.
// The house's neon turns from warm orange to cold blue as the cold snap hits, and back again on the rewind.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Stage } from "../stage3d";
import { C, Caption, CommentCard, Progress, Sfx, Voice, clamp } from "../kit";

type V3 = [number, number, number];
const rnd = (i: number) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const sm = (f: number, a: number, b: number) => { const t = interpolate(f, [a, b], [0, 1], clamp); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// beat starts (frames @30fps) = previous start + its voice line + ~18 frames of breath (30 before the split and the question)
const B = [0, 155, 311, 478, 628, 763, 826, 994, 1165, 1300, 1480, 1662, 1849, 1986];
const TOTAL = 2106;

const WARM = "#ff9a3c", COLD = "#4fd0ff", PINK = "#ff5ad8", WATER = "#3aa8ff", GREEN = "#55ff8a", RED = "#ff3b4a", YELLOW = "#ffd23f";
const WALL = "#14132a", FLOOR = "#1c1a36";

// ---------------- neon primitives ----------------
const Seg: React.FC<{ a: V3; b: V3; color: string; r?: number; glow?: number }> = ({ a, b, color, r = 0.025, glow = 1 }) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const d = Bv.clone().sub(A); const len = d.length();
  if (len < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const m = A.clone().add(Bv).multiplyScalar(0.5);
  const core = mix(color, "#ffffff", 0.45);
  return (
    <group position={[m.x, m.y, m.z]} quaternion={q}>
      <mesh><cylinderGeometry args={[r, r, len + r, 8]} /><meshBasicMaterial color={core} toneMapped={false} fog={false} /></mesh>
      <mesh><cylinderGeometry args={[r * 2.8, r * 2.8, len + r * 3, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.24 * glow} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
      <mesh><cylinderGeometry args={[r * 6.5, r * 6.5, len + r * 8, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.07 * glow} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
    </group>
  );
};
const Loop: React.FC<{ pts: V3[]; color: string; r?: number; glow?: number; closed?: boolean }> = ({ pts, color, r, glow, closed = true }) => (
  <>{pts.map((p, i) => (i < pts.length - 1 || closed) ? <Seg key={i} a={p} b={pts[(i + 1) % pts.length]} color={color} r={r} glow={glow} /> : null)}</>
);
const Glow: React.FC<{ p: V3; color: string; s: number; o?: number }> = ({ p, color, s, o = 0.5 }) => (
  <group position={p}>
    <mesh scale={s * 0.35}><sphereGeometry args={[1, 14, 14]} /><meshBasicMaterial color={mix(color, "#fff", 0.5)} toneMapped={false} fog={false} /></mesh>
    <mesh scale={s}><sphereGeometry args={[1, 14, 14]} /><meshBasicMaterial color={color} transparent opacity={o * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
  </group>
);
/** a dark solid block with neon edges. edges="all" (12) or "front" (front face + top depth edges) */
const Block: React.FC<{ min: V3; max: V3; color: string; r?: number; glow?: number; fill?: string; edges?: "all" | "front" }> =
  ({ min, max, color, r = 0.02, glow = 1, fill = WALL, edges = "front" }) => {
    const [x0, y0, z0] = min, [x1, y1, z1] = max;
    const f: V3[] = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const bk: V3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
    return (
      <>
        <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]}><boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} />
          <meshStandardMaterial color={fill} roughness={0.7} metalness={0.1} /></mesh>
        <Loop pts={f} color={color} r={r} glow={glow} />
        <Seg a={[x0, y1, z0]} b={[x0, y1, z1]} color={color} r={r} glow={glow} />
        <Seg a={[x1, y1, z0]} b={[x1, y1, z1]} color={color} r={r} glow={glow} />
        {edges === "all" ? <><Loop pts={bk} color={color} r={r} glow={glow} />
          <Seg a={[x0, y0, z0]} b={[x0, y0, z1]} color={color} r={r} glow={glow} />
          <Seg a={[x1, y0, z0]} b={[x1, y0, z1]} color={color} r={r} glow={glow} /></> : null}
      </>
    );
  };
/** room shell: back wall + floor (+ceiling) as dark planes, and the neon outline of the box */
const Room: React.FC<{ x0: number; x1: number; y0: number; y1: number; color: string; glow: number; ceiling?: boolean }> = ({ x0, x1, y0, y1, color, glow, ceiling = true }) => {
  const z0 = -1.5, z1 = 1.5, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
  return (
    <>
      <mesh position={[cx, (y0 + y1) / 2, z0]}><planeGeometry args={[w, h]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
      <mesh position={[cx, y0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, 3]} /><meshStandardMaterial color={FLOOR} roughness={0.85} metalness={0} /></mesh>
      {ceiling ? <mesh position={[cx, y1, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[w, 3]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh> : null}
      <Loop pts={[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]} color={color} glow={glow} r={0.03} />
      <Loop pts={[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]} color={color} glow={glow} r={0.03} />
      {[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y], i) => <Seg key={i} a={[x, y, z0]} b={[x, y, z1]} color={color} glow={glow} r={0.03} />)}
    </>
  );
};

// ---------------- a person, drawn as a neon sign figure ----------------
const Person: React.FC<{ p: V3; th: number; walk?: number; handR?: V3; kR?: number; handL?: V3; kL?: number; hold?: "phone" | "torch" | null; phoneOn?: number }> =
  ({ p, th, walk = 0, handR, kR = 0, handL, kL = 0, hold = null, phoneOn = 0 }) => {
    const fw: V3 = [Math.sin(th), 0, Math.cos(th)], rt: V3 = [Math.cos(th), 0, -Math.sin(th)];
    const at = (side: number, up: number, fwd: number): V3 => [p[0] + rt[0] * side + fw[0] * fwd, p[1] + up, p[2] + rt[2] * side + fw[2] * fwd];
    const sw = Math.sin(walk) * 0.2;
    const hip = 0.92, sh = 1.42;
    const sL = at(-0.2, sh, 0), sR = at(0.2, sh, 0), hL = at(-0.11, hip, 0), hR = at(0.11, hip, 0);
    const reach = (s: V3, def: V3, tgt: V3 | undefined, k: number): V3 => {
      let h = tgt ? lv(def, tgt, k) : def;
      const d = new THREE.Vector3(h[0] - s[0], h[1] - s[1], h[2] - s[2]);
      if (d.length() > 0.7) { d.setLength(0.7); h = [s[0] + d.x, s[1] + d.y, s[2] + d.z]; }
      return h;
    };
    const handRp = reach(sR, at(0.27, hip - 0.02, -sw * 0.7), handR, kR);
    const handLp = reach(sL, at(-0.27, hip - 0.02, sw * 0.7), handL, kL);
    const elbow = (s: V3, h: V3, side: number): V3 => { const m = lv(s, h, 0.5); return [m[0] + rt[0] * side * 0.06, m[1] - 0.07, m[2] + rt[2] * side * 0.06]; };
    const col = PINK, r = 0.024;
    const leg = (side: number, s: number) => {
      const hp = side < 0 ? hL : hR;
      const knee = at(side * 0.12, 0.5, s * 0.5 + 0.03), foot = at(side * 0.12, 0.05, s), toe = at(side * 0.12, 0.05, s + 0.14);
      return <><Seg a={hp} b={knee} color={col} r={r} /><Seg a={knee} b={foot} color={col} r={r} /><Seg a={foot} b={toe} color={col} r={r} /></>;
    };
    const head = at(0, 1.68, 0);
    return (
      <group>
        {leg(-1, sw)}{leg(1, -sw)}
        <Loop pts={[sL, sR, hR, hL]} color={col} r={r} />
        <mesh position={lv(lv(sL, sR, 0.5), lv(hL, hR, 0.5), 0.5)}><boxGeometry args={[0.34, 0.48, 0.16]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
        <Seg a={at(0, sh, 0)} b={at(0, 1.54, 0)} color={col} r={r} />
        <mesh position={head}><sphereGeometry args={[0.13, 18, 18]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
        <mesh position={head}><torusGeometry args={[0.135, r, 8, 28]} /><meshBasicMaterial color={mix(col, "#fff", 0.45)} toneMapped={false} fog={false} /></mesh>
        <mesh position={head}><torusGeometry args={[0.135, r * 3, 8, 28]} /><meshBasicMaterial color={col} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
        {[[sR, handRp, 1], [sL, handLp, -1]].map(([s, h, side], i) => {
          const e = elbow(s as V3, h as V3, side as number);
          return <React.Fragment key={i}><Seg a={s as V3} b={e} color={col} r={r} /><Seg a={e} b={h as V3} color={col} r={r} /></React.Fragment>;
        })}
        {hold === "phone" ? (
          <group position={handLp}>
            <mesh><boxGeometry args={[0.09, 0.16, 0.02]} /><meshStandardMaterial color="#0a0a12" /></mesh>
            <mesh position={[0, 0, 0.012]}><planeGeometry args={[0.075, 0.14]} />
              <meshBasicMaterial color={mix("#222838", GREEN, phoneOn)} toneMapped={false} fog={false} /></mesh>
            {phoneOn > 0.05 ? <Glow p={[0, 0, 0.03]} color={GREEN} s={0.12 + 0.03 * phoneOn} o={phoneOn} /> : null}
          </group>
        ) : null}
        {hold === "torch" ? <mesh position={handLp}><cylinderGeometry args={[0.03, 0.035, 0.18, 10]} /><meshStandardMaterial color="#c9cbd8" metalness={0.6} roughness={0.3} /></mesh> : null}
      </group>
    );
  };

const Suitcase: React.FC<{ x: number; z: number; y?: number; roll: number; lean?: number }> = ({ x, z, y = 0, roll, lean = 0 }) => (
  <group position={[x, y, z]} rotation={[0, 0, lean]}>
    <Block min={[-0.24, 0.07, -0.12]} max={[0.24, 0.62, 0.12]} color={YELLOW} r={0.016} fill="#24203a" edges="all" />
    <Seg a={[0, 0.62, 0.0]} b={[0, 0.92, 0.0]} color={YELLOW} r={0.014} />
    <Seg a={[-0.08, 0.92, 0]} b={[0.08, 0.92, 0]} color={YELLOW} r={0.016} />
    {[-0.17, 0.17].map((wx) => <mesh key={wx} position={[wx, 0.05, 0.12]} rotation={[0, 0, roll]}><torusGeometry args={[0.045, 0.012, 6, 16]} /><meshBasicMaterial color={YELLOW} toneMapped={false} /></mesh>)}
  </group>
);

// ---------------- the story state, frame by frame ----------------
const camKeys: { f: number; x: number; y: number; d: number; p?: number; z?: number; cut?: boolean }[] = [
  { f: 0, x: -0.3, y: 1.55, d: 17.5 }, { f: 150, x: -0.6, y: 1.5, d: 15.8 },
  { f: 195, x: -3.0, y: 1.45, d: 4.4 }, { f: 305, x: -3.1, y: 1.5, d: 3.9 },
  { f: 345, x: 1.9, y: 1.4, d: 8.2 }, { f: 472, x: 1.9, y: 1.35, d: 7.3 },
  { f: 478, x: 3.9, y: 0.42, z: -1.2, d: 2.6, p: -0.12, cut: true }, { f: 622, x: 3.95, y: 0.38, z: -1.2, d: 2.1, p: -0.14 },
  { f: 688, x: 2.6, y: 0.2, d: 6.4, p: -0.5 }, { f: 712, x: 2.4, y: 0.25, d: 6.6, p: -0.5 }, { f: 748, x: 0.9, y: 1.1, z: -0.6, d: 4.6, p: -0.15 },
  { f: 800, x: -0.3, y: 1.5, d: 16.5 }, { f: 826, x: -0.3, y: 1.5, d: 16.5 },
  { f: 862, x: -3.1, y: 1.5, d: 4.2 }, { f: 925, x: -3.1, y: 1.5, d: 3.8 }, { f: 988, x: -0.6, y: 1.2, d: 10.5 },
  { f: 994, x: -1.9, y: -1.7, d: 5.0, cut: true }, { f: 1075, x: -3.5, y: -1.6, d: 4.2 }, { f: 1160, x: -3.6, y: -1.6, d: 3.8 },
  { f: 1198, x: -1.7, y: -2.0, d: 4.0 }, { f: 1295, x: -1.75, y: -2.1, d: 3.5 },
  { f: 1300, x: 3.5, y: 0.75, d: 4.6, cut: true }, { f: 1475, x: 3.6, y: 0.55, d: 3.6 },
  { f: 1480, x: 3.2, y: -1.8, d: 5.4, cut: true }, { f: 1655, x: 3.0, y: -1.7, d: 4.5 },
  { f: 1692, x: 1.0, y: -1.65, d: 4.8 }, { f: 1764, x: 1.0, y: -1.55, d: 4.3 },
  { f: 1765, x: -4.6, y: 1.05, d: 6.6, cut: true }, { f: 1845, x: -5.3, y: 0.95, d: 6.0 },
  { f: 1849, x: -5.0, y: 1.1, d: 7.2, cut: true }, { f: 1856, x: -5.0, y: 1.1, d: 7.2 }, { f: 1975, x: 0.4, y: 1.15, d: 7.6 },
  { f: 2030, x: -0.3, y: 1.5, d: 17 }, { f: TOTAL, x: -0.3, y: 1.5, d: 16 },
];
const camAt = (f: number) => {
  let i = 0;
  while (i < camKeys.length - 1 && camKeys[i + 1].f <= f) i++;
  const a = camKeys[i], b = camKeys[Math.min(i + 1, camKeys.length - 1)];
  const pa = a.p ?? -0.03, pb = b.p ?? -0.03, za = a.z ?? 0, zb = b.z ?? 0;
  if (b === a || b.cut) return { ...a, p: pa, z: za };
  const t = sm(f, a.f, b.f);
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), d: lerp(a.d, b.d, t), p: lerp(pa, pb, t), z: lerp(za, zb, t) };
};

const World: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame;

  // state
  const cold = sm(f, 330, 450) * (1 - sm(f, 770, 812));
  const glowBoost = 1 + 0.7 * sm(f, 930, 975) * (1 - sm(f, 980, 1010)) + 0.4 * sm(f, 1930, 1985);
  const struct = mix(WARM, COLD, cold);
  const frost = (sm(f, 490, 545) - 0.55 * sm(f, 560, 588)) * (1 - sm(f, 770, 800));
  const split = f >= 598 && f < 786;
  const flow = sm(f, 600, 606) * (1 - sm(f, 768, 778));
  const puddle = sm(f, 604, 752) * (1 - sm(f, 770, 805));
  const shake = f >= 598 && f < 616 ? (rnd(f) - 0.5) * 0.12 * (1 - (f - 598) / 18) : 0;

  const cam = camAt(f);
  const yaw = Math.sin(f / 95) * 0.05, pitch = Math.sin(f / 130) * 0.02 - cam.p;

  // thermostat dial angle (0.9 = heat set, toward -2.2 = off)
  const dialA = f < B[5] ? lerp(0.9, -0.7, sm(f, 205, 240)) : lerp(0.9, 0.55, sm(f, 872, 900));
  const dialFlash = f >= 242 && f < 305 ? (Math.floor((f - 242) / 6) % 2 === 0 ? 1 : 0) : 0;
  const blink = (a: number, b: number) => (f >= a && f < b ? 0.5 + 0.5 * Math.sin(((f - a) / (b - a)) * Math.PI * 4 - Math.PI / 2) : 0);
  const thermoBlink = blink(18, 62) + blink(112, 150);
  const valveBlink = blink(64, 110);
  const dialCol = dialFlash ? RED : mix(mix(WARM, "#ffffff", thermoBlink * 0.6), COLD, cold);

  // door on the hall's outside wall (hinge at z=-0.3)
  const doorA = f < 1849 ? 1.35 * sm(f, 1768, 1784) : 1.35 * sm(f, 1851, 1866) * (1 - sm(f, 1945, 1962));

  // person
  let person: React.ReactNode = null;
  const thermo: V3 = [-3.2, 1.5, -1.42];
  if (f < B[2]) {
    const walkT = sm(f, 0, 105);
    const px = lerp(0.9, -3.9, walkT);
    if (f < 105) {
      person = <Person p={[px, 0, 0]} th={-Math.PI / 2} walk={f * 0.32} handR={[px + 0.5, 0.92, 0.3]} kR={1} />;
    } else {
      const t = sm(f, 105, 145);
      person = <Person p={[lerp(-3.9, -2.75, t), 0, lerp(0, -0.85, t)]} th={lerp(-Math.PI / 2, -Math.PI, t)} walk={f < 145 ? f * 0.3 : 0}
        handR={thermo} kR={sm(f, 160, 190) * (1 - sm(f, 290, 310))} />;
    }
  } else if (f >= B[6] && f < B[7]) {
    person = <Person p={[-2.75, 0, -0.85]} th={-Math.PI} handR={thermo} kR={sm(f, 838, 862) * (1 - sm(f, 935, 965))} />;
  } else if (f >= B[7] && f < B[8]) {
    person = <Person p={[-3.35, -3.0, -0.55]} th={-Math.PI} handR={[-4.1, -1.6, -1.03]} kR={sm(f, 1052, 1074)}
      handL={[-3.0, -1.75, -1.0]} kL={1} hold="torch" />;
  } else if (f >= B[8] && f < B[9]) {
    const t = sm(f, 1165, 1197);
    person = <Person p={[lerp(-3.35, -1.05, t), -3.0, lerp(-0.55, -0.78, t)]} th={-Math.PI - Math.sin(t * Math.PI) * 0.9} walk={f < 1197 ? f * 0.32 : 0}
      handR={[-1.62, -1.62, -1.4]} kR={sm(f, 1196, 1210) * (1 - sm(f, 1262, 1280))} />;
  } else if (f >= B[10] && f < B[11]) {
    person = <Person p={[2.2, -3.0, -0.3]} th={-Math.PI} handL={[2.5, -1.55, -0.62]} kL={sm(f, 1582, 1602)} hold="phone" phoneOn={sm(f, 1598, 1612)} />;
  } else if (f >= 1765 && f < B[12]) {
    const px = lerp(-3.3, -6.6, sm(f, 1772, 1846));
    person = <Person p={[px, 0, 0.2]} th={-Math.PI / 2} walk={f * 0.3} handL={[px - 0.04, 1.6, 0.05]} kL={1} hold="phone" phoneOn={1} />;
  } else if (f >= B[12]) {
    const px = lerp(-6.4, 0.6, sm(f, 1856, 1975));
    person = <Person p={[px, 0, 0.0]} th={f < 1980 ? Math.PI / 2 : lerp(Math.PI / 2, 0, sm(f, 1980, 2000))} walk={f < 1975 ? f * 0.3 : 0}
      handL={[px - 0.5, 0.92, 0.32]} kL={1 - sm(f, 1975, 1990)} />;
  }

  // suitcase
  let suitcase: React.ReactNode = null;
  if (f < B[2]) {
    const px = lerp(0.9, -3.9, sm(f, 0, 105));
    suitcase = <Suitcase x={f < 105 ? px + 0.55 : -3.35} z={0.3} roll={-f * 0.4} lean={f < 105 ? -0.15 : 0} />;
  } else if (f >= 784 && f < B[6]) {
    suitcase = <Suitcase x={lerp(-4.2, -3.35, sm(f, 784, 815))} z={0.3} roll={f * 0.4} />;
  } else if (f >= B[12]) {
    const px = lerp(-6.4, 0.6, sm(f, 1856, 1975));
    suitcase = <Suitcase x={px - 0.55} z={0.3} roll={-f * 0.4} lean={f < 1975 ? 0.15 : 0} />;
  }

  // flashlight beam (basement)
  const beamOn = f >= B[7] + 2 && f < B[8] + 10;
  const beamT: V3 = lv([-1.2, -1.1, -1.48], [-4.05, -1.6, -1.48], sm(f, 1000, 1062));
  const beamFrom: V3 = [-3.0, -1.75, -1.0];
  const beam = (() => {
    const A = new THREE.Vector3(...beamFrom), Bv = new THREE.Vector3(...beamT);
    const d = A.clone().sub(Bv); const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const m = A.clone().add(Bv).multiplyScalar(0.5);
    return { len, q, m };
  })();

  const valveSpin = sm(f, 1078, 1140) * Math.PI * 3;
  const tapA = sm(f, 1206, 1220) * 1.2;
  const trickle = sm(f, 1216, 1222) * (1 - sm(f, 1248, 1262));
  const doorsOpen = sm(f, 1338, 1378);
  const warmAir = sm(f, 1375, 1400);
  const xMark = spring({ frame: f - 1548, fps, config: { damping: 10 } }) * (f >= 1548 && f < B[11] ? 1 : 0);
  const flameOut = sm(f, 1698, 1712);
  const flame = (1 - flameOut) * (0.75 + 0.25 * Math.sin(f * 0.9) * Math.sin(f * 0.37)) * (f > 1690 && f < 1712 ? (rnd(f) > 0.5 ? 1 : 0.3) : 1);
  const warn = spring({ frame: f - 1714, fps, config: { damping: 9 } }) * (f >= 1714 && f < 1765 ? 1 : 0);
  const pageFlips = f >= 688 && f < B[5] ? (f - 688) / 9 : 0;

  const lightCol = mix("#ff8a3a", "#3f9dff", cold);
  const g = glowBoost;

  return (
    <group rotation={[pitch, yaw, 0]} position={[0, 0, -cam.d]}>
      <group position={[-cam.x + shake, -cam.y + shake * 0.5, -cam.z]}>
        <pointLight position={[-3, 2.3, 0.8]} color={lightCol} intensity={5 * g} distance={7} />
        <pointLight position={[1.5, 2.3, 0.8]} color={lightCol} intensity={6 * g} distance={8} />
        <pointLight position={[-1, -0.9, 0.8]} color={lightCol} intensity={5 * g} distance={9} />

        {/* outside: snowy ground both sides, earth cut below grade, roof */}
        {[-1, 1].map((s) => <React.Fragment key={s}>
          <mesh position={[s * 10, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[11, 8]} /><meshStandardMaterial color="#2a3152" roughness={0.9} /></mesh>
          <mesh position={[s * 10, -1.75, 1.5]}><planeGeometry args={[11, 3.4]} /><meshStandardMaterial color="#0b0a15" roughness={1} /></mesh>
          <Seg a={[s * 4.5, -0.06, 1.5]} b={[s * 15, -0.06, 1.5]} color="#9fb4ff" r={0.025} glow={0.8} />
        </React.Fragment>)}
        <mesh position={[0, 0, -1.505]}><shapeGeometry args={[new THREE.Shape([new THREE.Vector2(-4.5, 2.8), new THREE.Vector2(4.5, 2.8), new THREE.Vector2(0, 5.0)])]} /><meshStandardMaterial color={WALL} /></mesh>
        <Loop pts={[[-5.1, 2.5, 1.7], [0, 5.05, 1.7], [5.1, 2.5, 1.7]]} color={struct} r={0.04} glow={g} closed={false} />
        <Loop pts={[[-5.1, 2.5, -1.7], [0, 5.05, -1.7], [5.1, 2.5, -1.7]]} color={struct} r={0.03} glow={g * 0.7} closed={false} />
        <Seg a={[0, 5.05, -1.7]} b={[0, 5.05, 1.7]} color={struct} r={0.03} glow={g} />
        <Block min={[2.4, 3.3, -0.6]} max={[2.9, 4.4, -0.1]} color={struct} glow={g} edges="all" />

        {/* rooms */}
        <Room x0={-4.5} x1={-1.5} y0={0} y1={2.8} color={struct} glow={g} />
        <Room x0={-1.5} x1={4.5} y0={0} y1={2.8} color={struct} glow={g} />
        <Room x0={-4.5} x1={4.5} y0={-3.0} y1={-0.3} color={struct} glow={g} ceiling={false} />
        <Block min={[-4.5, -0.3, -1.5]} max={[4.5, 0, 1.5]} color={struct} glow={g * 0.6} r={0.015} fill="#0e0d1d" />

        {/* front hall: door, thermostat, picture, bench with boots */}
        <Loop pts={[[-4.5, 0, -0.32], [-4.5, 2.12, -0.32], [-4.5, 2.12, 0.72], [-4.5, 0, 0.72]]} color={struct} r={0.022} glow={g} closed={false} />
        <group position={[-4.5, 0, -0.3]} rotation={[0, -doorA, 0]}>
          <Block min={[-0.04, 0.02, 0]} max={[0.04, 2.08, 1.0]} color={struct} r={0.016} glow={g} fill="#221d38" edges="all" />
          <mesh position={[0.06, 1.0, 0.85]}><sphereGeometry args={[0.035, 10, 10]} /><meshBasicMaterial color={YELLOW} toneMapped={false} /></mesh>
          <mesh position={[0.07, 1.55, 0.5]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.2, 0.035, 8, 26]} /><meshBasicMaterial color={GREEN} toneMapped={false} /></mesh>
        </group>
        <Block min={[-3.38, 1.28, -1.5]} max={[-3.02, 1.72, -1.44]} color={dialCol} r={0.012} glow={g} fill="#1a1830" />
        <group position={[-3.2, 1.5, -1.43]}>
          <mesh><torusGeometry args={[0.12, 0.012, 8, 32]} /><meshBasicMaterial color={mix(dialCol, "#fff", 0.4)} toneMapped={false} fog={false} /></mesh>
          <mesh><torusGeometry args={[0.12, 0.034, 8, 32]} /><meshBasicMaterial color={dialCol} transparent opacity={0.25 + thermoBlink * 0.4 + dialFlash * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>
          <Seg a={[0, 0, 0.01]} b={[Math.sin(dialA) * 0.1, Math.cos(dialA) * 0.1, 0.01]} color={dialCol} r={0.011} glow={1 + dialFlash} />
          {[0.2, 0.55, 0.9, 1.25, 1.6].map((a) => <Seg key={a} a={[Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0]} b={[Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0]} color={WARM} r={0.007} />)}
          <Seg a={[Math.sin(-2.2) * 0.14, Math.cos(-2.2) * 0.14, 0]} b={[Math.sin(-2.2) * 0.19, Math.cos(-2.2) * 0.19, 0]} color={RED} r={0.009} />
        </group>
        {dialFlash ? <Glow p={[-3.2, 1.5, -1.38]} color={RED} s={0.3} o={0.6} /> : null}
        <Loop pts={[[-2.45, 1.4, -1.48], [-1.8, 1.4, -1.48], [-1.8, 2.0, -1.48], [-2.45, 2.0, -1.48]]} color={PINK} r={0.014} glow={g * 0.8} />
        <Loop pts={[[-2.35, 1.5, -1.48], [-2.1, 1.85, -1.48], [-1.9, 1.6, -1.48]]} color={PINK} r={0.01} glow={g * 0.7} closed={false} />
        <Block min={[-2.65, 0, -1.5]} max={[-1.75, 0.42, -1.1]} color={struct} glow={g * 0.8} r={0.014} />
        {[-2.5, -2.25].map((bx) => <Block key={bx} min={[bx, 0, -1.0]} max={[bx + 0.16, 0.24, -0.72]} color={YELLOW} r={0.01} glow={0.8} fill="#2a2440" />)}
        <Seg a={[-3.0, 2.8, 0.2]} b={[-3.0, 2.55, 0.2]} color={struct} r={0.012} glow={g} />
        <Glow p={[-3.0, 2.5, 0.2]} color={mix("#ffd08a", "#bfe6ff", cold)} s={0.16} o={0.8} />

        {/* kitchen: tree, fridge + calendar, window + thermometer, lamp, counter + sink */}
        <group position={[-0.85, 0, -1.05]}>
          <Seg a={[0, 0, 0]} b={[0, 0.25, 0]} color="#c08850" r={0.02} />
          {[[0.25, 0.55, 0.42], [0.65, 0.95, 0.32], [1.0, 1.35, 0.22]].map(([y0, y1, w], i) => <Loop key={i} pts={[[-w, y0, 0], [w, y0, 0], [0, y1, 0]]} color={GREEN} r={0.018} glow={g} />)}
          {Array.from({ length: 9 }).map((_, i) => <Glow key={i} p={[(rnd(i + 3) - 0.5) * 0.5 * (1 - i / 11), 0.3 + i * 0.11, 0.02]} color={[YELLOW, RED, PINK][i % 3]}
            s={0.035 * (0.6 + 0.4 * Math.sin(f / 6 + i * 2))} o={0.9} />)}
          <Glow p={[0, 1.38, 0]} color={YELLOW} s={0.07} />
        </group>
        <Block min={[-0.1, 0, -1.5]} max={[0.8, 2.0, -0.72]} color={struct} glow={g} edges="all" fill="#1b1a31" />
        <Seg a={[0.68, 1.15, -0.71]} b={[0.68, 1.75, -0.71]} color={struct} r={0.012} glow={g} />
        <Seg a={[-0.1, 1.05, -0.71]} b={[0.8, 1.05, -0.71]} color={struct} r={0.01} glow={g * 0.7} />
        <group position={[0.3, 1.62, -0.7]}>
          {Array.from({ length: 11 }).map((_, i) => {
            const t = Math.min(1, Math.max(0, pageFlips - i));
            if (pageFlips > 0 && t >= 1 && i < Math.floor(pageFlips) - 1) return null;
            return <group key={i} rotation={[-t * Math.PI * 0.95, 0, 0]} position={[0, 0, 0.003 * (11 - i)]}>
              <mesh position={[0, -0.2, 0]}><planeGeometry args={[0.36, 0.38]} /><meshStandardMaterial color="#dfe3f2" side={THREE.DoubleSide} /></mesh>
              <mesh position={[0, -0.05, 0.002]}><planeGeometry args={[0.36, 0.08]} /><meshBasicMaterial color={RED} toneMapped={false} side={THREE.DoubleSide} /></mesh>
              {Array.from({ length: 12 }).map((_, k) => <mesh key={k} position={[-0.12 + (k % 4) * 0.08, -0.15 - Math.floor(k / 4) * 0.08, 0.002]}>
                <planeGeometry args={[0.04, 0.04]} /><meshBasicMaterial color={k === (i * 5) % 12 ? RED : "#7a7f99"} side={THREE.DoubleSide} /></mesh>)}
            </group>;
          })}
        </group>
        <mesh position={[1.6, 1.7, -1.49]}><planeGeometry args={[1.3, 1.1]} /><meshBasicMaterial color={mix("#13234d", "#0a1736", cold)} /></mesh>
        {Array.from({ length: 14 }).map((_, i) => {
          const fy = 2.22 - ((f * (0.012 + rnd(i) * 0.008) + rnd(i + 7) * 1.1) % 1.05);
          return <mesh key={i} position={[0.98 + rnd(i + 2) * 1.24 + Math.sin(f / 20 + i) * 0.03, fy, -1.485]}><circleGeometry args={[0.018 + rnd(i + 5) * 0.012, 8]} /><meshBasicMaterial color="#e8f2ff" /></mesh>;
        })}
        <Loop pts={[[0.95, 1.15, -1.47], [2.25, 1.15, -1.47], [2.25, 2.25, -1.47], [0.95, 2.25, -1.47]]} color={struct} r={0.026} glow={g} />
        <Seg a={[1.6, 1.15, -1.47]} b={[1.6, 2.25, -1.47]} color={struct} r={0.015} glow={g} />
        <Seg a={[0.95, 1.7, -1.47]} b={[2.25, 1.7, -1.47]} color={struct} r={0.015} glow={g} />
        {Array.from({ length: 10 }).map((_, i) => {
          const corner: V3 = [i % 2 ? 2.22 : 0.98, i % 4 < 2 ? 1.18 : 2.22, -1.465];
          const ang = rnd(i + 20) * 1.2 + (i % 2 ? Math.PI * 0.6 : 0) + (i % 4 < 2 ? 0 : -Math.PI * 0.35);
          const len = (0.2 + rnd(i + 30) * 0.35) * cold;
          if (len < 0.01) return null;
          const e: V3 = [corner[0] + Math.cos(ang) * len * (i % 2 ? -1 : 1), corner[1] + Math.sin(ang) * len * (i % 4 < 2 ? 1 : -1), corner[2]];
          return <Seg key={i} a={corner} b={e} color="#e6f6ff" r={0.008} glow={0.9} />;
        })}
        <group position={[2.42, 1.2, -1.46]}>
          <Loop pts={[[-0.04, 0, 0], [0.04, 0, 0], [0.04, 0.95, 0], [-0.04, 0.95, 0]]} color="#c9d4ff" r={0.008} />
          <mesh position={[0, 0.06 + 0.4 * lerp(0.85, 0.12, cold), 0.005]} scale={[1, lerp(0.85, 0.12, cold), 1]}><planeGeometry args={[0.04, 0.8]} />
            <meshBasicMaterial color={mix(RED, COLD, cold)} toneMapped={false} /></mesh>
          <Glow p={[0, 0, 0.01]} color={mix(RED, COLD, cold)} s={0.06} o={1} />
        </group>
        <Seg a={[1.6, 2.8, 0.3]} b={[1.6, 2.45, 0.3]} color={struct} r={0.012} glow={g} />
        <Loop pts={[[1.38, 2.2, 0.3], [1.82, 2.2, 0.3], [1.7, 2.45, 0.3], [1.5, 2.45, 0.3]]} color={struct} r={0.016} glow={g} />
        <Glow p={[1.6, 2.24, 0.3]} color={mix("#ffd08a", "#bfe6ff", cold)} s={0.2} o={0.8} />
        {/* counter + sink cabinet against the outside wall */}
        <Block min={[2.75, 0.88, -1.5]} max={[4.5, 0.96, -0.8]} color={struct} glow={g} r={0.016} fill="#25233d" />
        <mesh position={[3.62, 0.44, -1.5 + 0.01]}><planeGeometry args={[1.74, 0.88]} /><meshStandardMaterial color="#100f20" /></mesh>
        <Seg a={[2.75, 0, -0.84]} b={[2.75, 0.88, -0.84]} color={struct} r={0.016} glow={g} />
        <Seg a={[2.75, 0.02, -0.84]} b={[4.5, 0.02, -0.84]} color={struct} r={0.016} glow={g} />
        <Loop pts={[[3.25, 0.965, -1.38], [4.05, 0.965, -1.38], [4.05, 0.965, -0.95], [3.25, 0.965, -0.95]]} color={struct} r={0.012} glow={g} />
        <Loop pts={[[3.65, 0.96, -1.42], [3.65, 1.32, -1.42], [3.65, 1.32, -1.2]]} color="#c9d4ff" r={0.014} closed={false} />
        {[{ h: 2.77, s: 1, w: 0.85 }, { h: 4.48, s: -1, w: 0.85 }].map((dr, i) => (
          <group key={i} position={[dr.h, 0, -0.83]} rotation={[0, dr.s * -doorsOpen * 1.7, 0]}>
            <mesh position={[dr.s * dr.w / 2, 0.45, 0]}><planeGeometry args={[dr.w - 0.04, 0.8]} />
              <meshStandardMaterial color="#1a1830" transparent opacity={0.12} side={THREE.DoubleSide} /></mesh>
            <Loop pts={[[dr.s * 0.02, 0.05, 0], [dr.s * (dr.w - 0.02), 0.05, 0], [dr.s * (dr.w - 0.02), 0.85, 0], [dr.s * 0.02, 0.85, 0]]} color={struct} r={0.013} glow={g} />
            <Seg a={[dr.s * (dr.w - 0.1), 0.55, 0.03]} b={[dr.s * (dr.w - 0.1), 0.75, 0.03]} color={YELLOW} r={0.012} />
          </group>
        ))}
        {/* the supply pipe under the sink, on the outside wall */}
        {(() => {
          const pc = mix(mix("#ffa868", "#ffffff", Math.max(0, frost)), "#ffffff", 0);
          return <>
            <Seg a={[4.49, 0.35, -1.28]} b={split ? [4.03, 0.35, -1.28] : [3.65, 0.35, -1.28]} color={pc} r={0.045} glow={1.3} />
            {split ? <Seg a={[3.97, 0.35, -1.28]} b={[3.65, 0.35, -1.28]} color={pc} r={0.045} glow={1.3} /> : null}
            <Seg a={[3.65, 0.35, -1.28]} b={[3.65, 0.9, -1.28]} color={pc} r={0.045} glow={1.3} />
            {Array.from({ length: 26 }).map((_, i) => {
              const s = Math.max(0, frost) * spring({ frame: f - 492 - i * 1.4, fps, config: { damping: 9 } }) * (0.028 + rnd(i + 4) * 0.04);
              if (s < 0.002) return null;
              const a = rnd(i) * Math.PI * 2;
              return <mesh key={i} position={[3.7 + rnd(i + 40) * 0.78, 0.35 + Math.sin(a) * 0.04, -1.28 + Math.cos(a) * 0.04]} rotation={[a, i, 0]} scale={s}>
                <octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#f2fbff" toneMapped={false} /></mesh>;
            })}
          </>;
        })()}
        {flow > 0.02 ? Array.from({ length: 34 }).map((_, i) => {
          const life = 18, t = ((f - 600 + i * 5.3) % life) / life;
          const vx = (rnd(i) - 0.5) * 0.5, vz = 0.3 + rnd(i + 3) * 0.9;
          return <mesh key={i} position={[4.0 + vx * t, 0.33 + 0.2 * t - 1.6 * t * t, -1.27 + vz * t]} scale={(0.02 + rnd(i + 1) * 0.02) * flow}>
            <sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial color={WATER} toneMapped={false} /></mesh>;
        }) : null}
        {puddle > 0.01 ? <group position={[3.2, 0.012, -0.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh scale={[puddle * 2.6, puddle * 1.5, 1]}><circleGeometry args={[1, 48]} />
            <meshBasicMaterial color={WATER} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
          <mesh scale={[puddle * 2.6, puddle * 1.5, 1]}><ringGeometry args={[0.97, 1.0, 64]} /><meshBasicMaterial color="#9fd8ff" toneMapped={false} /></mesh>
        </group> : null}
        {warmAir > 0 && f < B[10] ? Array.from({ length: 16 }).map((_, i) => {
          const t = ((f - 1375 + i * 6) % 50) / 50;
          return <Glow key={i} p={[3.0 + rnd(i) * 1.3, 0.15 + rnd(i + 9) * 0.6 + Math.sin(t * 6 + i) * 0.04, lerp(0.2, -1.2, t)]} color={WARM} s={0.05 * warmAir * Math.sin(t * Math.PI)} o={0.9} />;
        }) : null}

        {/* basement: main water line + valve, laundry tub, furnace, boiler */}
        <Loop pts={[[-4.5, -1.6, -1.2], [-3.7, -1.6, -1.2], [-3.7, -0.4, -1.2], [3.7, -0.4, -1.2]]} color={WATER} r={0.03} glow={g} closed={false} />
        <Seg a={[-4.5, -1.6, -1.2]} b={[-5.4, -1.6, -1.2]} color={WATER} r={0.03} glow={0.6} />
        <group position={[-4.1, -1.6, -1.2]} rotation={[valveSpin, 0, 0]}>
          <group rotation={[0, Math.PI / 2, 0]}>
            <mesh><torusGeometry args={[0.17, 0.02, 8, 28]} /><meshBasicMaterial color={mix(GREEN, "#ffffff", 0.4 + valveBlink * 0.5)} toneMapped={false} fog={false} /></mesh>
            <mesh><torusGeometry args={[0.17, 0.055, 8, 28]} /><meshBasicMaterial color={GREEN} transparent opacity={0.22 + valveBlink * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
            {[0, 1, 2].map((k) => <mesh key={k} rotation={[0, 0, (k * Math.PI) / 3]}><boxGeometry args={[0.34, 0.025, 0.025]} /><meshBasicMaterial color={GREEN} toneMapped={false} /></mesh>)}
          </group>
        </group>
        {valveBlink > 0.05 ? <Glow p={[-4.1, -1.6, -1.1]} color={GREEN} s={0.35 * valveBlink} o={0.7} /> : null}
        {beamOn ? <>
          <group position={[beam.m.x, beam.m.y, beam.m.z]} quaternion={beam.q}>
            <mesh><cylinderGeometry args={[0.03, 0.42, beam.len, 20, 1, true]} />
              <meshBasicMaterial color="#fff2c0" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
          </group>
          <mesh position={beamT}><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color="#fff2c0" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        </> : null}
        <Block min={[-2.3, -3.0, -1.5]} max={[-1.3, -2.15, -0.95]} color={struct} glow={g} r={0.016} fill="#1d1b33" />
        <Loop pts={[[-1.8, -1.75, -1.5], [-1.8, -1.75, -1.3], [-1.8, -1.92, -1.3]]} color="#c9d4ff" r={0.014} closed={false} />
        <group position={[-1.62, -1.65, -1.45]} rotation={[0, 0, -tapA]}><Seg a={[0, 0, 0]} b={[0, 0.14, 0]} color={YELLOW} r={0.014} /></group>
        {trickle > 0.02 ? <Seg a={[-1.8, -1.93, -1.3]} b={[-1.8, -2.15, -1.3]} color={WATER} r={0.008 + 0.01 * trickle} glow={trickle} /> : null}
        <Block min={[0.5, -3.0, -1.5]} max={[1.5, -1.3, -0.72]} color={struct} glow={g} r={0.018} fill="#1d1b33" />
        <Loop pts={[[0.8, -1.3, -1.1], [0.8, -0.3, -1.1]]} color={struct} r={0.05} glow={g * 0.6} closed={false} />
        <mesh position={[1.0, -2.45, -0.71]}><planeGeometry args={[0.4, 0.16]} /><meshBasicMaterial color={mix("#1a1022", "#ff8a2a", flame)} toneMapped={false} /></mesh>
        {flame > 0.05 ? <Glow p={[1.0, -2.45, -0.66]} color="#ff7a1a" s={0.25 * flame} o={flame} /> : null}
        {warn > 0.01 ? <group position={[1.0, -0.85, -0.6]} scale={warn}>
          <Loop pts={[[-0.26, -0.2, 0], [0.26, -0.2, 0], [0, 0.25, 0]]} color={YELLOW} r={0.025} glow={1.4} />
          <Seg a={[0, 0.12, 0]} b={[0, -0.04, 0]} color={YELLOW} r={0.022} /><Glow p={[0, -0.12, 0]} color={YELLOW} s={0.05} />
        </group> : null}
        <Block min={[3.0, -3.0, -1.5]} max={[3.95, -1.75, -0.8]} color={struct} glow={g} r={0.018} fill="#211d36" edges="all" />
        <Seg a={[3.2, -1.75, -1.2]} b={[3.2, -0.4, -1.2]} color={WATER} r={0.03} glow={g} />
        <Seg a={[3.75, -1.75, -1.2]} b={[3.75, -0.45, -1.2]} color={WATER} r={0.03} glow={g} />
        <group position={[3.75, -1.15, -1.12]}>
          <mesh><torusGeometry args={[0.1, 0.018, 8, 22]} /><meshBasicMaterial color={RED} toneMapped={false} /></mesh>
          {xMark > 0.01 ? <group position={[0, 0, 0.1]} scale={xMark}>
            <Seg a={[-0.22, -0.22, 0]} b={[0.22, 0.22, 0]} color={RED} r={0.03} glow={1.5} />
            <Seg a={[-0.22, 0.22, 0]} b={[0.22, -0.22, 0]} color={RED} r={0.03} glow={1.5} />
          </group> : null}
        </group>
        {[[2.6, 3.3], [3.4, 3.8]].map(([a, b], i) => <Seg key={i} a={[a, -2.85 + i * 0.1, -0.65]} b={[b, -2.85 + i * 0.1, -0.65]} color={struct} r={0.008} glow={0} />)}

        {/* falling snow outside */}
        {Array.from({ length: 150 }).map((_, i) => {
          const zone = rnd(i + 100);
          const x = zone < 0.4 ? -4.8 - rnd(i + 1) * 8 : zone < 0.8 ? 4.8 + rnd(i + 1) * 8 : (rnd(i + 1) - 0.5) * 22;
          const y0 = zone < 0.8 ? 0 : 5.4;
          const H = zone < 0.8 ? 9 : 6;
          const y = y0 + H - ((f * (0.018 + rnd(i + 2) * 0.02) + rnd(i + 3) * H) % H);
          const z = zone < 0.8 ? -1.4 + rnd(i + 4) * 3.6 : -2 + rnd(i + 4) * 4;
          return <mesh key={i} position={[x + Math.sin(f / 25 + i) * 0.15, y, z]}><sphereGeometry args={[0.03 + rnd(i + 5) * 0.03, 6, 6]} /><meshBasicMaterial color="#eaf3ff" toneMapped={false} /></mesh>;
        })}

        {person}
        {suitcase}
      </group>
    </group>
  );
};

export const AwayForChristmas: React.FC = () => (
  <AbsoluteFill style={{ background: C.deep }}>
    <Stage camera={{ position: [0, 0, 0], fov: 45 }} tint="#070818" keyColor="#4a5290" shadows={false}>
      <World />
    </Stage>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,5,14,.82) 0%, rgba(4,5,14,.55) 22%, rgba(4,5,14,0) 36%)" }} />
    <Caption text="Away for Christmas: heat or water off?" from={B[0]} to={B[1]} size={96} top={170} />
    <Caption text="The heat's the one to leave on" from={B[1]} to={B[2]} size={100} />
    <Caption text="Cold snap. Nobody home." from={B[2]} to={B[3]} size={110} />
    <Caption text="Freeze. Thaw. Split." from={B[3]} to={B[4]} size={120} />
    <Caption text="It runs till you're back" from={B[4]} to={B[5]} size={104} />
    <Caption text="Here's what you do" from={B[5]} to={B[6]} size={110} />
    <Caption n={1} text="Heat stays on" from={B[6]} to={B[7]} size={104} top={150} />
    <Caption n={2} text="Main water off" from={B[7]} to={B[8]} size={104} top={150} />
    <Caption text="Open a low tap" from={B[8]} to={B[9]} size={104} />
    <Caption n={3} text="Open the sink cupboards" from={B[9]} to={B[10]} size={100} top={150} />
    <Caption text="Boiler heat? Ask a pro first" from={B[10]} to={B[11]} size={100} />
    <Caption text="Furnace or gas? Licensed pro only." from={B[11]} to={B[12]} size={96} />
    <Caption text="Warm house. Dry floor." from={B[12]} to={B[13]} size={110} />
    <CommentCard from={B[13]} question="Worst thing you've come home to?" prompt="Tell us below" />
    <Voice name="away" starts={B} />
    {/* sound: one bed (wind outside, a faint neon hum), then only the actions that matter */}
    <Sfx name="away/bed" at={0} volume={0.35} />
    <Sfx name="away/crack" at={596} volume={0.85} />
    <Sfx name="away/water" at={602} volume={0.3} />
    <Sfx name="away/rewind" at={764} volume={0.4} />
    <Sfx name="away/valve" at={1076} volume={0.4} />
    <Sfx name="away/door" at={1849} volume={0.45} />
    <Sfx name="away/chime" at={B[13] + 8} volume={0.4} />
    <Progress />
  </AbsoluteFill>
);
export const awayForChristmasFrames = TOTAL;
