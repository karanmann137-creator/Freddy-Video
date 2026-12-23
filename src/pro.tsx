// The professional look for every video since 2026-12-22: brand type, calm captions, a real phone frame for the
// website, and a clean closing card. Same jobs as Caption, CommentCard and Progress in kit.tsx, which older videos keep.
import "@fontsource/archivo/latin-700.css";
import "@fontsource/archivo/latin-800.css";
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, clamp } from "./kit";

export const PRO_FONT = "Archivo, sans-serif";
if (typeof document !== "undefined") {
  const h = delayRender("fonts");
  Promise.all(["700 80px Archivo", "800 80px Archivo"].map((f) => document.fonts.load(f))).then(() => continueRender(h), () => continueRender(h));
}
const soft = Easing.bezier(0.22, 1, 0.36, 1);

/** Caption in the top quarter. Wrap one key phrase in *stars* for the brand orange. from/to are frames on the current timeline. */
export const ProCaption: React.FC<{ text: string; from: number; to: number; size?: number; top?: number }> = ({ text, from, to, size = 92, top = 190 }) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  const f = frame - from;
  const out = interpolate(frame, [to - 5, to], [1, 0], clamp);
  let hot = false;
  const words = text.split(" ").map((w) => {
    const start = w.startsWith("*"); if (start) hot = true;
    const mine = hot; if (/\*[.,?!”"]*$/.test(w) && (w.length > 1 || !start)) hot = false;
    return { w: w.replace(/\*/g, ""), hot: mine };
  });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", inset: "0 0 auto 0", height: 760, background: "linear-gradient(rgba(9,13,24,.78), rgba(9,13,24,.5) 45%, rgba(9,13,24,0))" }} />
      <div style={{ position: "absolute", top, left: 80, right: 80, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.24}px` }}>
        {words.map((x, i) => {
          const s = interpolate(f - i * 1.5, [0, 11], [0, 1], { ...clamp, easing: soft });
          return <span key={i} style={{ fontFamily: PRO_FONT, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.022em", color: x.hot ? "#ff8a3c" : "#fff",
            opacity: s, transform: `translateY(${(1 - s) * 26}px)`, display: "inline-block", textShadow: "0 2px 18px rgba(0,0,0,.35)" }}>{x.w}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Slim progress line. */
export const ProProgress: React.FC = () => {
  const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  return <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${(frame / durationInFrames) * 100}%`, background: C.orange }} />;
};

/** Soft brand backdrop for SitePhone, SiteCard and split-screen shots. Pass a picture (such as the shot just before) to blur it behind instead. */
export const Backdrop: React.FC<{ src?: string }> = ({ src }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0d1322", overflow: "hidden" }}>
      {src ? <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(38px) brightness(.55) saturate(1.1)", transform: "scale(1.2)" }} /> : null}
      <AbsoluteFill style={{ background: `radial-gradient(900px 900px at ${62 + Math.sin(f / 70) * 6}% 62%, rgba(234,107,20,${src ? 0.22 : 0.34}), rgba(234,107,20,0) 70%)` }} />
    </AbsoluteFill>
  );
};

/** Small label for any dashboard shot, so invented names and prices never read as real ones. */
const SampleTag: React.FC = () => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, textAlign: "center", fontFamily: PRO_FONT, fontWeight: 700, fontSize: 28, color: "rgba(240,244,255,.7)" }}>Sample data shown</div>
);

/** The real website in a phone. src = public/site/<slug>/<x>.mp4 (site_record.py) or .png (site_shots.py), path under public/.
 *  zoom/focus move the camera into one part of the screen: focus = [x, y] from 0 to 1 on the screen, zoomFrom/zoomTo = frames. */
export const SitePhone: React.FC<{ src: string; startFrom?: number; width?: number; y?: number; tilt?: number; zoom?: number; focus?: [number, number]; zoomFrom?: number; zoomTo?: number; sample?: boolean }> =
  ({ src, startFrom = 0, width = 610, y = 140, tilt = -9, zoom = 1, focus = [0.5, 0.5], zoomFrom = 20, zoomTo = 55, sample = false }) => {
    const f = useCurrentFrame(); const { fps } = useVideoConfig();
    const s = spring({ frame: f, fps, config: { damping: 22, stiffness: 90 } });
    const z = interpolate(f, [zoomFrom, zoomTo], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const k = 1 + (zoom - 1) * z; const h = (width * 844) / 390; const b = width * 0.024;
    const media: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" };
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2600 }}>
        <div style={{ transform: `translateY(${y + (1 - s) * 500}px) translate(${(0.5 - focus[0]) * width * k * z}px, ${(0.5 - focus[1]) * h * k * z}px) scale(${k}) rotateY(${tilt * (1 - z) + Math.sin(f / 45) * 1.2}deg) rotateX(${3 * (1 - z)}deg)`,
          width: width + b * 2, height: h + b * 2, borderRadius: width * 0.135, padding: b, boxSizing: "border-box", background: "linear-gradient(145deg, #4a4f5c, #14161c 30%, #0a0b0f 70%, #3a3e49)",
          boxShadow: "0 60px 130px rgba(0,0,0,.6), 0 12px 34px rgba(0,0,0,.45), inset 0 0 0 2px rgba(255,255,255,.13)" }}>
          <div style={{ width, height: h, borderRadius: width * 0.115, overflow: "hidden", background: "#0f1524" }}>
            {src.endsWith(".mp4") ? <OffthreadVideo muted src={staticFile(src)} startFrom={startFrom} style={media} /> : <Img src={staticFile(src)} style={media} />}
          </div>
        </div>
        {sample ? <SampleTag /> : null}
      </AbsoluteFill>
    );
  };

/** One card cut from the site (site_shots.py name=/ui-lab@TEXT), floating over the scene or a Backdrop. */
export const SiteCard: React.FC<{ src: string; at?: number; width?: number; y?: number; tilt?: number }> = ({ src, at = 0, width = 860, y = 160, tilt = 5 }) => {
  const f = useCurrentFrame() - at; const { fps } = useVideoConfig();
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 20, stiffness: 100 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2200 }}>
      <Img src={staticFile(src)} style={{ width, borderRadius: width * 0.055, opacity: Math.min(1, s * 1.4), boxShadow: "0 50px 110px rgba(0,0,0,.55), 0 0 0 2px rgba(255,255,255,.08)",
        transform: `translateY(${y + (1 - s) * 220 + Math.sin(f / 28) * 5}px) rotateY(${tilt * (1 - s * 0.55)}deg) scale(${0.94 + s * 0.06})` }} />
    </AbsoluteFill>
  );
};

/** Two pictures of the same moment, one above the other, for both sides of a job. Children: exactly two. */
export const Split: React.FC<{ labels: [string, string]; children: [React.ReactNode, React.ReactNode] }> = ({ labels, children }) => {
  const f = useCurrentFrame(); const s = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: soft });
  return (
    <AbsoluteFill style={{ background: "#0d1322" }}>
      {children.map((c, i) => (
        <div key={i} style={{ position: "absolute", left: 0, width: 1080, height: 956, top: i ? 964 : 0, overflow: "hidden", transform: `translateX(${(1 - s) * (i ? 1080 : -1080)}px)` }}>
          <div style={{ position: "absolute", left: 0, top: -482, width: 1080, height: 1920 }}>{c}</div>
          <div style={{ position: "absolute", left: 44, bottom: 40, fontFamily: PRO_FONT, fontWeight: 700, fontSize: 44, color: "#fff", background: "rgba(13,19,34,.82)", padding: "14px 28px", borderRadius: 16 }}>{labels[i]}</div>
        </div>))}
    </AbsoluteFill>
  );
};

/** Closing card with the comment question. Start the jingle after the question is spoken and hold this until it ends. No business name or address. */
export const ProCard: React.FC<{ from: number; question: string; prompt?: string }> = ({ from, question, prompt = "Tell us in the comments" }) => {
  const frame = useCurrentFrame(); if (frame < from) return null;
  const f = frame - from; const s = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: soft }); const p = interpolate(f, [12, 28], [0, 1], { ...clamp, easing: soft });
  return (
    <AbsoluteFill style={{ background: `rgba(13,19,34,${0.8 * s})`, justifyContent: "center", padding: "0 96px" }}>
     <div style={{ transform: `scale(${1 + f * 0.00028})`, transformOrigin: "0 50%" }}>
      <div style={{ width: 120 * s, height: 10, borderRadius: 5, background: C.orange, marginBottom: 48 }} />
      <div style={{ fontFamily: PRO_FONT, fontWeight: 800, fontSize: 112, lineHeight: 1.06, letterSpacing: "-0.028em", color: "#fff", opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>{question}</div>
      <div style={{ fontFamily: PRO_FONT, fontWeight: 700, fontSize: 50, color: "rgba(240,244,255,.72)", marginTop: 48, opacity: p }}>{prompt}</div>
     </div>
    </AbsoluteFill>
  );
};
