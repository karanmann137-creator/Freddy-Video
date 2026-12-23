// The two walkthroughs on the website's home page and sign-up pages (1920x1080, 25 s and 31 s).
// Picture: the real site and dashboards filmed on an invented job (tools/howitworks/rec.py). Sound: the original narration and music, untouched.
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

if (typeof document !== "undefined") {
  const h = delayRender("fonts");
  Promise.all(["400 90px 'Bebas Neue'", "400 30px 'DM Sans'", "500 30px 'DM Sans'"].map((f) => document.fonts.load(f))).then(() => continueRender(h), () => continueRender(h));
}
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const soft = Easing.bezier(0.22, 1, 0.36, 1);
const S = (n: string) => staticFile(`site/howitworks/${n}`);
const OR = "#ea6b14";
type Shot = { clip: string; at: number; from?: number; kick: string; head: string; sub: string; zoom?: number; focus?: string; sample?: boolean };
const PW = 1190, PH = 918;

const Panel: React.FC<{ s: Shot; len: number }> = ({ s, len }) => {
  const f = useCurrentFrame();
  const inn = interpolate(f, [-1, 7], [0, 1], { ...cl, easing: soft });
  const z = interpolate(f, [0, len], [1, s.zoom ?? 1.04], { ...cl, easing: Easing.inOut(Easing.quad) });
  return (
    <div style={{ position: "absolute", left: 670, top: 81, width: PW, height: PH, borderRadius: 26, overflow: "hidden", opacity: inn, transform: `translateY(${(1 - inn) * 22}px)`,
      boxShadow: "0 40px 90px rgba(0,0,0,.55), 0 0 0 1.5px rgba(255,255,255,.13)", background: "#1a2236" }}>
      <OffthreadVideo src={S(`${s.clip}.mp4`)} startFrom={s.from ?? 0} muted style={{ width: PW, height: PH, objectFit: "cover", transform: `scale(${z})`, transformOrigin: s.focus ?? "50% 50%" }} />
    </div>
  );
};
const Words: React.FC<{ s: Shot; i: number; n: number }> = ({ s, i, n }) => {
  const f = useCurrentFrame();
  const a = (d: number) => { const v = interpolate(f - d, [-5, 6], [0, 1], { ...cl, easing: soft }); return { opacity: v, transform: `translateY(${(1 - v) * 18}px)` }; };
  return (
    <div style={{ position: "absolute", left: 84, top: 0, width: 530, height: 1080, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: 38, letterSpacing: ".07em", color: OR, ...a(0) }}>{s.kick}</div>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: 104, lineHeight: 0.98, color: "#fff", margin: "14px 0 26px", ...a(2) }}>{s.head}</div>
      <div style={{ fontFamily: "'DM Sans'", fontSize: 34, lineHeight: 1.4, color: "#c3cbdd", ...a(4) }}>{s.sub}</div>
      <div style={{ display: "flex", gap: 9, marginTop: 44 }}>{Array.from({ length: n }, (_, k) => <div key={k} style={{ height: 7, width: k === i ? 42 : 18, borderRadius: 9, background: k <= i ? OR : "rgba(255,255,255,.18)" }} />)}</div>
    </div>
  );
};
const Bg: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill style={{ background: `radial-gradient(1100px 800px at ${66 + Math.sin(f / 90) * 5}% 30%, rgba(234,107,20,.2), rgba(234,107,20,0) 70%), linear-gradient(#141c30, #0e1525)` }} />; };

/** Before and after of one room, wiped across. */
const Wipe: React.FC<{ room: string; len: number; label: string }> = ({ room, len, label }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [len * 0.22, len * 0.72], [0, 100], { ...cl, easing: Easing.inOut(Easing.cubic) });
  const img: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.03 + f / len * 0.03})` };
  const tag = (t: string, side: "left" | "right", o: number): React.ReactElement => <div style={{ position: "absolute", bottom: 56, [side]: 64, opacity: o, fontFamily: "'Bebas Neue'", fontSize: 54, letterSpacing: ".05em", color: "#fff", background: "rgba(14,21,37,.82)", padding: "8px 26px 2px", borderRadius: 12 }}>{t}</div>;
  return (
    <AbsoluteFill style={{ background: "#0e1525" }}>
      <Img src={S(`${room}-before.jpg`)} style={img} />
      <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${100 - x}% 0 0)` }}><Img src={S(`${room}-after.jpg`)} style={img} /></div>
      {x > 0 && x < 100 ? <div style={{ position: "absolute", top: 0, bottom: 0, left: `${x}%`, width: 6, marginLeft: -3, background: "#fff" }} /> : null}
      <AbsoluteFill style={{ background: "linear-gradient(rgba(14,21,37,.72), rgba(14,21,37,0) 30%)" }} />
      <div style={{ position: "absolute", top: 58, left: 64, fontFamily: "'Bebas Neue'", fontSize: 84, color: "#fff" }}>{label}</div>
      {tag("After", "left", x > 20 ? 1 : 0)}{tag("Before", "right", x < 80 ? 1 : 0)}
    </AbsoluteFill>
  );
};
const End: React.FC<{ line: string }> = ({ line }) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const v = interpolate(f, [0, 12], [0, 1], { ...cl, easing: soft });
  return (
    <AbsoluteFill><Bg />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: v * interpolate(f, [durationInFrames - 1, durationInFrames], [1, 1], cl), transform: `scale(${0.97 + v * 0.03})` }}>
        <Img src={S("logo.svg")} style={{ width: 190, height: 190 }} />
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 150, lineHeight: 1, color: OR, letterSpacing: ".02em", marginTop: 8 }}>FREDDYFIXIT</div>
        <div style={{ fontFamily: "'DM Sans'", fontWeight: 500, fontSize: 48, color: "#fff", marginTop: 18 }}>{line}</div>
        <div style={{ fontFamily: "'DM Sans'", fontSize: 36, color: "#c3cbdd", marginTop: 40 }}>Questions? <span style={{ color: OR, fontWeight: 500 }}>hello@freddyfixit.ca</span></div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Film: React.FC<{ shots: Shot[]; stop: number; wipe: number; room: string; wipeLabel: string; total: number; line: string; audio: string }> = (p) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill><Bg />
      {p.shots.map((s, i) => { const len = (p.shots[i + 1]?.at ?? p.stop) - s.at; return <React.Fragment key={s.clip}><Sequence from={s.at} durationInFrames={len}><Words s={s} i={i} n={p.shots.length} /></Sequence>
        {/* stays up a few frames under the next one, so a cut never shows an empty screen */}
        <Sequence from={s.at} durationInFrames={i < p.shots.length - 1 ? len + 9 : len}><Panel s={s} len={len} /></Sequence></React.Fragment>; })}
      {f < p.stop && p.shots.some((s, i) => s.sample && f >= s.at && f < (p.shots[i + 1]?.at ?? p.stop)) ? <div style={{ position: "absolute", right: 64, bottom: 30, fontFamily: "'DM Sans'", fontSize: 23, color: "rgba(195,203,221,.75)" }}>Sample job shown</div> : null}
      <Sequence from={p.stop} durationInFrames={p.wipe - p.stop}><Wipe room={p.room} len={p.wipe - p.stop} label={p.wipeLabel} /></Sequence>
      <Sequence from={p.wipe} durationInFrames={p.total - p.wipe}><End line={p.line} /></Sequence>
      <Audio src={S(p.audio)} />
    </AbsoluteFill>
  );
};

// "at" frames follow the narrator's lines
export const howClientFrames = 760, howProFrames = 931;
export const HowClient: React.FC = () => <Film total={howClientFrames} stop={572} wipe={664} room="kitchen" wipeLabel="See what changed" line="Post your job for free." audio="client-original.m4a" shots={[
  { clip: "c1-home", at: 0, from: 8, kick: "Post a job", head: "It takes about a minute", sub: "Free to post. No obligation.", focus: "50% 55%" },
  { clip: "c2-describe", at: 82, kick: "Tell us", head: "Describe what's broken", sub: "Plain English is fine.", focus: "50% 25%", zoom: 1.08 },
  { clip: "c3-photo", at: 118, kick: "Show us", head: "Add a photo", sub: "Pros price what they can see.", focus: "50% 80%", zoom: 1.08 },
  { clip: "c4-area", at: 145, kick: "Your area", head: "Say where it is", sub: "Only the pro you choose gets your full address.", focus: "50% 50%" },
  { clip: "c5-estimates", at: 200, kick: "Your dashboard", head: "Real estimates come in", sub: "From local pros, side by side.", sample: true },
  { clip: "c6-chat", at: 280, kick: "Before you book", head: "Ask them anything", sub: "Chat with a pro before you decide.", focus: "50% 85%", zoom: 1.1, sample: true },
  { clip: "c7-choose", at: 346, kick: "Your call", head: "Choose your pro", sub: "The choice is yours.", sample: true },
  { clip: "c8-deposit", at: 402, from: 22, kick: "Book it", head: "40% deposit", sub: "Held safely until you confirm the work is done.", focus: "50% 20%", zoom: 1.08, sample: true },
  { clip: "c9-confirm", at: 474, from: 14, kick: "When it's finished", head: "Check the photos, then confirm", sub: "Your pro is paid after you confirm.", sample: true },
]} />;
export const HowPro: React.FC = () => <Film total={howProFrames} stop={814} wipe={872} room="bathroom" wipeLabel="Your work, on the record" line="No lead fees. No monthly fees." audio="contractor-original.m4a" shots={[
  { clip: "p1-basics", at: 0, kick: "For contractors", head: "Sign up in minutes", sub: "Five short steps." },
  { clip: "p2-trades", at: 88, kick: "Your trade", head: "Pick what you do", sub: "This is how we match you to jobs.", sample: true },
  { clip: "p3-creds", at: 197, kick: "Your papers", head: "Add your credentials", sub: "Licence, insurance and WCB.", focus: "50% 80%", zoom: 1.08 },
  { clip: "p4-area", at: 240, kick: "Your area", head: "Set where you work", sub: "Choose the areas you'll travel to." },
  { clip: "p5-payouts", at: 279, from: 9, kick: "Before you bid", head: "Turn on payouts", sub: "So you're ready to get paid.", focus: "50% 45%", sample: true },
  { clip: "p6-bid", at: 352, from: 20, kick: "Bidding", head: "Quote a real number", sub: "Or ask to see the space first.", sample: true },
  { clip: "p7-agreement", at: 404, kick: "When you win", head: "Send the agreement", sub: "Use ours or upload your own.", sample: true },
  { clip: "p8-photos", at: 512, kick: "On the job", head: "Before and after photos", sub: "Both are needed to mark the job complete.", sample: true },
  { clip: "p9-feed", at: 634, from: 10, kick: "Getting work", head: "No lead fees", sub: "Seeing and bidding on jobs is free.", sample: true },
  { clip: "p10-earn", at: 673, kick: "Getting paid", head: "You keep 93%", sub: "Deposited about a week after the work is finished.", focus: "50% 25%", zoom: 1.06, sample: true },
]} />;
