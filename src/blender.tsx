// Plays a shot rendered by tools/blender/fkit.py from public/blender/<slug>/<shot>/NNN.jpg.
// The drawings run at 12 a second (stop-motion), then the last one holds while the picture keeps pushing in slowly.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const BlenderShot: React.FC<{
  slug: string; shot: string;
  frames: number;              // how many drawings the shot has
  delay?: number;              // video frames to wait on the first drawing
  step?: number;               // video frames per drawing: 2.5 = 12 a second
  loop?: boolean;              // ping-pong instead of holding the last drawing
  push?: [number, number];     // zoom from, to
  origin?: string;             // what the push aims at, such as "50% 40%"
}> = ({ slug, shot, frames, delay = 0, step = 2.5, loop = false, push = [1, 1.06], origin = "50% 45%" }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  let i = Math.max(0, Math.floor((f - delay) / step));
  if (loop && frames > 1) { const p = 2 * (frames - 1); i = i % p; if (i >= frames) i = p - i; }
  i = Math.min(i, frames - 1);
  const scale = interpolate(f, [0, durationInFrames], push, { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#0b0d12" }}>
      <Img src={staticFile(`blender/${slug}/${shot}/${String(i).padStart(3, "0")}.jpg`)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: origin }} />
    </AbsoluteFill>
  );
};
