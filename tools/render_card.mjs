// Draws a Freddy Fix It graphic to a PNG, offline.
// node tools/render_card.mjs card.json out/feed.png [story]
// card.json = {"kicker": "...", "headline": "... *highlight* ...", "body": "line\nline", "palette": "orange|navy" (optional)}
import fs from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { ImageResponse } = await import("@vercel/og");
const { cardElement } = await import("./card-layout.mjs");
const font = (pkg, file) => fs.readFileSync(require.resolve(`${pkg}/files/${file}`));
const fonts = [
  { name: "Archivo Black", data: font("@fontsource/archivo-black", "archivo-black-latin-400-normal.woff"), weight: 400, style: "normal" },
  { name: "Archivo", data: font("@fontsource/archivo", "archivo-latin-700-normal.woff"), weight: 700, style: "normal" }
];
// Real glyph widths so the layout can pick the biggest text that fits.
const opentype = (await import("opentype.js")).default;
const parsed = Object.fromEntries(fonts.map((f) => [f.name, opentype.parse(f.data.buffer.slice(f.data.byteOffset, f.data.byteOffset + f.data.byteLength))]));
const measure = (text, name, size) => {
  const f = parsed[name];
  let w = 0;
  for (const ch of text) w += f.charToGlyph(ch).advanceWidth || 0;
  return (w * size) / f.unitsPerEm;
};
const [, , inFile, outFile, fmt] = process.argv;
const card = JSON.parse(fs.readFileSync(inFile, "utf8"));
// Alternate orange / navy post to post: posts go out Mon, Wed, Fri (3 a week, an odd number),
// so counting post slots (week * 3 + slot) flips the colour on every post, across weeks too.
if (!card.palette) {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Edmonton" }));
  const week = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 3) / 7);
  const slot = { 1: 0, 3: 1, 5: 2 }[d.getDay()];
  if (slot !== undefined) card.palette = (week * 3 + slot) % 2 ? "navy" : "orange";
}
const story = fmt === "story";
const r = new ImageResponse(cardElement(card, story, measure), { width: 1080, height: story ? 1920 : 1350, fonts });
fs.writeFileSync(outFile, Buffer.from(await r.arrayBuffer()));
console.log("wrote", outFile);
