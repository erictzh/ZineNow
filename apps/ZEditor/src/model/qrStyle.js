// How a QR code looks (the QR section's Style): the shape of its squares, the three big corner squares, the colours, the error-correction level and an
// optional logo in the middle. Pure. A QR item stores `qrStyle` (only what differs from the classic look); none at all is the classic black square code.
//
// The code's content never changes with the style: only how each square is drawn. The more a style departs from black squares on white, the less
// reliably phones read it, so `styleWarnings` says what to check, and the panel keeps every choice to one that decodes (checked with a software decoder;
// a real phone and a real print are still worth one test).

export const MODULE_SHAPES = [["square", "Square"], ["rounded", "Rounded"], ["dots", "Dots"], ["diamond", "Diamond"]];
export const FINDER_OUTER = [["square", "Square"], ["rounded", "Rounded"], ["circle", "Circle"]];
export const FINDER_INNER = [["square", "Square"], ["rounded", "Rounded"], ["dot", "Dot"]];

// Error correction: how much of a code may be damaged or covered and still be read, and the most bytes it can then hold.
export const EC_LEVELS = [
  { key: "L", label: "L: about 7% can be damaged", max: 2953 },
  { key: "M", label: "M: about 15% (usual)", max: 2331 },
  { key: "Q", label: "Q: about 25%", max: 1663 },
  { key: "H", label: "H: about 30%", max: 1273 },
];

export const CLASSIC = { shape: "square", fg: "#000000", bg: "#ffffff", ec: "M", finderOuter: "square", finderInner: "square", finderColor: "", logo: "", logoSize: 20 };

// Ready-made looks: each is a set of the options below.
export const QR_PRESETS = [
  { key: "classic", label: "Classic", style: {} },
  { key: "rounded", label: "Rounded", style: { shape: "rounded", finderOuter: "rounded", finderInner: "rounded" } },
  { key: "dots", label: "Dots", style: { shape: "dots", finderOuter: "circle", finderInner: "dot" } },
  { key: "soft", label: "Soft", style: { shape: "rounded", finderOuter: "rounded", finderInner: "dot", fg: "#1f2a44", finderColor: "#b3400f" } },
];

const HEX = /^#[0-9a-f]{6}$/i;
const pick = (value, list, fallback) => (list.some(([key]) => key === value) ? value : fallback);

// A complete style from whatever is stored (anything missing or wrong takes the classic value).
export function normalizeStyle(style) {
  const s = style || {};
  return {
    shape: pick(s.shape, MODULE_SHAPES, CLASSIC.shape),
    fg: HEX.test(s.fg || "") ? s.fg.toLowerCase() : CLASSIC.fg,
    bg: s.bg === "transparent" ? "transparent" : HEX.test(s.bg || "") ? s.bg.toLowerCase() : CLASSIC.bg,
    ec: EC_LEVELS.some((l) => l.key === s.ec) ? s.ec : CLASSIC.ec,
    finderOuter: pick(s.finderOuter, FINDER_OUTER, CLASSIC.finderOuter),
    finderInner: pick(s.finderInner, FINDER_INNER, CLASSIC.finderInner),
    finderColor: HEX.test(s.finderColor || "") ? s.finderColor.toLowerCase() : "",
    logo: typeof s.logo === "string" && s.logo.startsWith("data:image/") ? s.logo : "",
    logoSize: Math.max(10, Math.min(25, Number(s.logoSize) || CLASSIC.logoSize)),
  };
}

// Only what differs from the classic look (what is saved), or undefined for the classic look.
export function compactStyle(style) {
  const full = normalizeStyle(style), out = {};
  for (const key of Object.keys(CLASSIC)) if (key !== "logoSize" && full[key] !== CLASSIC[key]) out[key] = full[key];
  if (full.logo && full.logoSize !== CLASSIC.logoSize) out.logoSize = full.logoSize;
  return Object.keys(out).length ? out : undefined;
}

// A logo covers part of the code, so it needs a high level (Q or H) to still be read.
export function effectiveEc(style) {
  const s = normalizeStyle(style);
  return s.logo && s.ec !== "Q" && s.ec !== "H" ? "H" : s.ec;
}
export const maxBytesFor = (style) => EC_LEVELS.find((l) => l.key === effectiveEc(style)).max;

// ---- colour contrast (WCAG): 1 (none) to 21 (black on white)
const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export const contrastRatio = (a, b) => { const la = luminance(a), lb = luminance(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

// What to look out for with this style: [{ key, text }].
export function styleWarnings(style) {
  const s = normalizeStyle(style), out = [];
  const back = s.bg === "transparent" ? "#ffffff" : s.bg;
  for (const [key, color] of [["fg", s.fg], ["finder", s.finderColor || s.fg]]) {
    if (luminance(color) > luminance(back)) out.push({ key: key + "-inverted", text: "The " + (key === "fg" ? "code" : "corner squares") + " are lighter than the background. Many phones cannot read a light code on a dark background: keep it dark on light." });
    else if (contrastRatio(color, back) < 4) out.push({ key: key + "-contrast", text: "The " + (key === "fg" ? "code" : "corner squares") + " and the background are too close in brightness to scan reliably. Use a darker code or a lighter background." });
  }
  if (s.bg === "transparent") out.push({ key: "transparent", text: "With a transparent background the code is only as readable as what is behind it: put it on a plain light area." });
  if (s.logo && s.ec !== effectiveEc(s)) out.push({ key: "logo-ec", text: "A logo needs error correction Q or H, so H is used." });
  return out;
}
