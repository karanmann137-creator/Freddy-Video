// "Calls aren't jobs." — pro-tip for tradespeople, clay. One place: a Calgary home garage workshop at winter dusk
// (bench, calendar, corkboard, the open door onto the van). Three callers are shown as messages on his phone, never voiced.
// Pictures come from tools/blender/scenes/adsbill.py (public/blender/adsbill/<shot>/NNN.jpg).
// Voice lengths (frames): 127 135 128 115 73 173 96 139 158 64
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx, VoiceClip, clamp } from "../kit";
import { Backdrop, ProCaption, ProCard, ProProgress, SitePhone } from "../pro";

/** Like BlenderShot, but each drawing dissolves into the next so the stop-motion drawings glide instead of stepping (the first cut stepped at 5 pictures a second). */
const SmoothShot: React.FC<{ shot: string; frames: number; step?: number; delay?: number; push?: [number, number]; origin?: string }> =
  ({ shot, frames, step = 2.5, delay = 0, push = [1, 1.06], origin = "50% 45%" }) => {
    const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
    const p = Math.min(frames - 1, Math.max(0, (f - delay) / step));
    const i0 = Math.floor(p), i1 = Math.min(frames - 1, i0 + 1), k = p - i0; const a = k * k * (3 - 2 * k);
    const scale = interpolate(f, [0, durationInFrames], push, clamp);
    const src = (i: number) => staticFile(`blender/adsbill/${shot}/${String(i).padStart(3, "0")}.jpg`);
    const st: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: origin };
    return (
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#0b0d12" }}>
        <Img src={src(i0)} style={st} />
        {i1 !== i0 && a > 0.001 ? <Img src={src(i1)} style={{ ...st, opacity: a }} /> : null}
      </AbsoluteFill>
    );
  };

const V = [4, 146, 296, 439, 569, 657, 845, 961, 1115, 1303];
const JINGLE = V[9] + 64 + 10;
export const adsBillFrames = JINGLE + 108 + 12;
const JINGLE_NAME = "jingle/warm-man";

// [shot, drawings, from, to, step, extras]
const SHOTS: { s: string; n: number; a: number; b: number; step?: number; delay?: number; push?: [number, number]; origin?: string; down?: number }[] = [
  // fixed-camera drawings; every push or pull is a smooth scale done here, never a camera move baked between drawings
  { s: "hook", n: 12, a: 0, b: 70, step: 4, push: [1, 1.14], origin: "42% 40%" },
  { s: "estab", n: 6, a: 70, b: 146, step: 8, push: [1, 1.08] },
  { s: "board", n: 10, a: 146, b: 225, step: 5, push: [1, 1.4], origin: "68% 50%" },
  { s: "van", n: 1, a: 225, b: 296, push: [1, 1.18], origin: "62% 58%" },
  { s: "boost", n: 8, a: 296, b: 365, step: 6, push: [1, 1.08], down: 120 },
  { s: "lookup", n: 6, a: 365, b: 439, step: 8, push: [1, 1.1], down: 120 },
  { s: "buzz", n: 12, a: 439, b: 569, step: 6, delay: 50, push: [1, 1.08] },
  { s: "note1", n: 8, a: 569, b: 657, step: 8, push: [1.2, 1.55], origin: "36% 52%" },
  { s: "th1", n: 1, a: 657, b: 705, push: [1, 1.12] },
  { s: "th2", n: 1, a: 705, b: 752, push: [1, 1.12] },
  { s: "th3", n: 1, a: 752, b: 790, push: [1, 1.12] },
  { s: "kitchen", n: 6, a: 790, b: 845, step: 7, push: [1, 1.1] },
  { s: "react", n: 5, a: 845, b: 880, step: 9, push: [1, 1.06], down: 150 },
  { s: "note2", n: 7, a: 880, b: 925, step: 7, push: [1.2, 1.55], origin: "36% 52%" },
  { s: "pullout", n: 1, a: 925, b: 990, push: [1.8, 1.0], origin: "30% 72%" },
  { s: "pick", n: 10, a: 990, b: 1040, step: 5, push: [1, 1.05], down: 90 },
  { s: "smile", n: 4, a: 1105, b: 1130, step: 7, push: [1, 1.04], down: 60 },
  { s: "stick", n: 8, a: 1130, b: 1215, step: 8, push: [1, 1.06], down: 110 },
  { s: "out", n: 1, a: 1215, b: 1303, push: [1.9, 1.0], origin: "66% 48%" },
];

const CAPS: [string, number, number][] = [
  ["Calgary trades: January's still *blank.*", 4, 140],
  ["Truck payment's tomorrow too.", 146, 290],
  ["One more boost. Will it fill *January?*", 296, 430],
  ["Ten minutes later: it *buzzes.*", 439, 560],
  ["Three calls. Any of them *jobs?*", 569, 650],
  ["Wrong number. Too far. “I'll get back to you.”", 657, 840],
  ["Calls: 3. *Booked: 0.*", 845, 955],
  ["Jobs in his trade. He *picks.*", 1000, 1110],
  ["Calls aren't jobs. Count what got *booked.*", 1115, 1298],
];

export const AdsBill: React.FC = () => {
  const f = useCurrentFrame();
  const bedVol = interpolate(f, [0, 20, JINGLE - 10, JINGLE + 20], [0, 0.22, 0.22, 0.05], clamp);
  return (
    <AbsoluteFill style={{ background: "#0b0d12" }}>
      {SHOTS.map((x) => (
        <Sequence key={x.s} from={x.a} durationInFrames={x.b - x.a}>
          <AbsoluteFill style={x.down ? { transform: `translateY(${x.down}px) scale(1.14)`, transformOrigin: "50% 40%" } : undefined}>
            <SmoothShot shot={x.s} frames={x.n} step={x.step} delay={x.delay ?? 0} push={x.push} origin={x.origin} />
          </AbsoluteFill>
        </Sequence>
      ))}
      {/* the real site, in a phone, over the blurred garage */}
      <Sequence from={1040} durationInFrames={65}>
        <Backdrop src="blender/adsbill/pick/009.jpg" />
        <SitePhone src="site/adsbill/jobs.mp4" y={250} width={600} tilt={-7} sample />
      </Sequence>
      {CAPS.map(([t, a, b]) => <ProCaption key={a} text={t} from={a} to={b} />)}
      <ProProgress />
      <ProCard from={V[9] - 8} question="Worst call your ad ever got you?" prompt="Tell us in the comments" />

      {/* voice: one narrator, never another character */}
      {V.map((s, i) => <VoiceClip key={i} name="adsbill" n={i + 1} at={s} />)}

      {/* sound: one room tone, and a sound only on the actions that matter */}
      <Audio src={staticFile("sfx/adsbill/garage.wav")} volume={bedVol} />
      <Sfx name="adsbill/page" at={16} volume={0.45} />
      <Sfx name="adsbill/page" at={171} volume={0.3} />
      <Sfx name="adsbill/tap" at={323} volume={0.4} />
      <Sfx name="adsbill/buzz" at={489} volume={0.5} />
      <Sfx name="adsbill/buzz" at={501} volume={0.5} />
      <Sfx name="adsbill/buzz" at={513} volume={0.55} />
      <Sfx name="adsbill/pen" at={601} volume={0.4} />
      <Sfx name="adsbill/drop" at={846} volume={0.5} />
      <Sfx name="adsbill/pen" at={901} volume={0.4} />
      <Sfx name="adsbill/chime" at={1040} volume={0.35} />
      <Sfx name="adsbill/stick" at={1178} volume={0.45} />
      <Sfx name={JINGLE_NAME} at={JINGLE} volume={0.7} />
    </AbsoluteFill>
  );
};
