// Freddy Fix It graphic post layout (owner 2026-12-07: bright, poppy, big type).
// Bold colour background, sticker kicker, huge headline with highlighted words,
// body points as white cards with number badges. Fonts: Archivo Black + Archivo (see render_card.mjs).
// Highlight: words wrapped in *stars* in the headline; otherwise the last one or two words.
// Palette: card.palette ("orange" | "yellow" | "navy" | "blue"), otherwise picked from the headline.

const NAVY = "#14182B", ORANGE = "#FF6A13", YELLOW = "#FFD43B", WHITE = "#FFFFFF";
export const PALETTES = {
  orange: { bg: ORANGE, ink: NAVY, hlBg: YELLOW, hlInk: NAVY, sticker: NAVY, stickerInk: YELLOW, badge: NAVY, badgeInk: YELLOW, blob: YELLOW, url: NAVY, urlInk: WHITE },
  yellow: { bg: YELLOW, ink: NAVY, hlBg: ORANGE, hlInk: WHITE, sticker: ORANGE, stickerInk: WHITE, badge: ORANGE, badgeInk: WHITE, blob: ORANGE, url: NAVY, urlInk: YELLOW },
  navy: { bg: "#1B2457", ink: WHITE, hlBg: YELLOW, hlInk: NAVY, sticker: ORANGE, stickerInk: WHITE, badge: ORANGE, badgeInk: WHITE, blob: "#3D5AFE", url: YELLOW, urlInk: NAVY },
  blue: { bg: "#2B5BFF", ink: WHITE, hlBg: YELLOW, hlInk: NAVY, sticker: YELLOW, stickerInk: NAVY, badge: ORANGE, badgeInk: WHITE, blob: "#7FA2FF", url: ORANGE, urlInk: WHITE }
};
const ORDER = ["orange", "navy", "yellow", "blue"];

const el = (type, style, children) => ({ type, props: { style: { display: "flex", ...style }, children } });
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Greedy line count. measure(text, fontName, size) returns a width in px (real font metrics,
// passed in by render_card.mjs); without it, fall back to an average glyph width.
function lineCount(text, size, width, font, measure, cw) {
  const m = (t) => (measure ? measure(t, font, size) : t.length * size * cw);
  const space = m(" ");
  let lines = 1, cur = 0;
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const wl = m(w);
    if (cur && cur + space + wl > width) { lines++; cur = wl; } else cur += (cur ? space : 0) + wl;
  }
  return lines;
}

function headlineWords(raw) {
  const starred = /\*[^*]+\*/.test(raw);
  const words = [];
  for (const part of raw.split(/(\*[^*]+\*)/).filter(Boolean)) {
    const hl = starred && part.startsWith("*");
    for (const w of part.replace(/\*/g, "").split(/\s+/).filter(Boolean)) words.push({ w, hl });
  }
  if (!starred && words.length > 2) {
    const tail = words.slice(-2).map((x) => x.w).join(" ");
    const n = tail.length <= 16 ? 2 : 1;
    words.slice(-n).forEach((x) => (x.hl = true));
  }
  return words;
}

export function cardElement(c, story = false, measure = null) {
  const W = 1080, H = story ? 1920 : 1350, PADX = 72, PADT = story ? 300 : 70, PADB = story ? 280 : 64;
  const name = PALETTES[c.palette] ? c.palette : ORDER[hash(c.headline + c.kicker) % ORDER.length];
  const P = PALETTES[name];
  const words = headlineWords(c.headline);
  const plain = words.map((x) => x.w).join(" ");
  let lines = c.body.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 5);
  const intro = lines.length > 2 && lines[0].endsWith(":") ? lines.shift() : null;
  const numbered = lines.length > 1;

  // Fit headline + body into the space between the sticker and the footer.
  const inner = W - PADX * 2;
  const avail = H - PADT - PADB - 80 /* sticker */ - 84 /* footer */ - 24;
  const cardText = inner - 60 - (numbered ? 92 : 0);
  // Body text size comes first (it is what people read), then the biggest headline that still fits.
  // Highlighted words carry ~28px of extra padding each, so the headline is measured a little narrower.
  let hSize = 84, bSize = 34;
  fit: for (let bs = 60; bs >= 34; bs -= 2) {
    for (let hs = 150; hs >= Math.max(84, Math.round(bs * 1.45)); hs -= 4) {
      const hH = lineCount(plain, hs, inner - 40, "Archivo Black", measure, 0.66) * hs * 1.12;
      const iH = intro ? lineCount(intro, bs, inner, "Archivo", measure, 0.53) * bs * 1.22 + 16 : 0;
      const bH = lines.reduce((t, l) => t + lineCount(l, bs, cardText, "Archivo", measure, 0.53) * bs * 1.22 + 40 + 14, 0);
      if (hH + 36 + iH + bH <= avail) { hSize = hs; bSize = bs; break fit; }
    }
  }

  const blobs = [
    el("div", { position: "absolute", width: 620, height: 620, borderRadius: 310, background: P.blob, opacity: 0.35, top: -230, right: -210 }),
    el("div", { position: "absolute", width: 300, height: 300, borderRadius: 150, border: `28px solid ${P.blob}`, opacity: 0.4, bottom: 150, left: -150 })
  ];

  const sticker = el("div", { alignSelf: "flex-start", transform: "rotate(-3deg)", background: P.sticker, color: P.stickerInk, fontFamily: "Archivo Black", fontSize: 34, letterSpacing: 2, padding: "14px 28px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,.18)" },
    c.kicker.toUpperCase().slice(0, 34));

  const headline = el("div", { flexWrap: "wrap", marginTop: 34, fontFamily: "Archivo Black", fontSize: hSize, lineHeight: 1.04, letterSpacing: -1.5, color: P.ink },
    words.map(({ w, hl }) => hl
      ? el("div", { background: P.hlBg, color: P.hlInk, padding: "0 14px", margin: "4px 14px 4px -4px", borderRadius: 14, transform: "rotate(-1.5deg)" }, w)
      : el("div", { marginRight: hSize * 0.24 }, w)));

  const introEl = intro ? el("div", { fontFamily: "Archivo", fontWeight: 700, fontSize: bSize, lineHeight: 1.22, color: P.ink, marginBottom: 16 }, intro) : null;
  const body = el("div", { flexDirection: "column", marginTop: 36 }, [introEl, ...lines.map((t, i) =>
    el("div", { alignItems: "center", background: WHITE, color: NAVY, borderRadius: 26, padding: "20px 28px", marginBottom: 14, boxShadow: "0 8px 0 rgba(0,0,0,.16)" }, [
      numbered ? el("div", { width: 64, height: 64, borderRadius: 32, background: P.badge, color: P.badgeInk, fontFamily: "Archivo Black", fontSize: 36, alignItems: "center", justifyContent: "center", marginRight: 24, flexShrink: 0 }, String(i + 1)) : null,
      el("div", { flex: 1, fontFamily: "Archivo", fontWeight: 700, fontSize: bSize, lineHeight: 1.22 }, t)
    ]))]);

  const footer = el("div", { justifyContent: "space-between", alignItems: "center" }, [
    el("div", { fontFamily: "Archivo Black", fontSize: 48, color: P.ink }, "Freddy Fix It"),
    el("div", { background: P.url, color: P.urlInk, fontFamily: "Archivo Black", fontSize: 32, padding: "14px 26px", borderRadius: 40 }, "freddyfixit.ca")
  ]);

  return el("div", { position: "relative", width: "100%", height: "100%", background: P.bg, overflow: "hidden" }, [
    ...blobs,
    el("div", { position: "absolute", top: 0, left: 0, width: W, height: H, flexDirection: "column", justifyContent: "space-between", padding: `${PADT}px ${PADX}px ${PADB}px` }, [
      el("div", { flexDirection: "column" }, [sticker, headline, body]),
      footer
    ])
  ]);
}
