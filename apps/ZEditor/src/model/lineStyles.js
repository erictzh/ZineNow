// The Line tool: a straight line with a colour, a thickness and a style (solid, dashed, dotted, double), each style with its own settings.
// Pure. A line is a pen "stroke" item with `tool: "line"` and two points, so it moves, turns, hides, locks and exports like any stroke; these
// fields say how it is drawn: `lineStyle`, `lineCap`, `dash`, `gap`, `dotSpacing`, `doubleGap`. Lengths of dashes, gaps, dots and the double
// gap are in multiples of the thickness, so changing the thickness keeps the pattern in proportion.
//
// `linePieces` is the one place that turns a line into what is drawn (one or two straight strokes with their dash pattern and cap); the
// page, the live preview, the picture and SVG exports all draw those pieces.

import { PEN_COLOR_SWATCHES } from "./strokes.js";

export const LINE_STYLES = [["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"], ["double", "Double"]];
export const LINE_CAPS = [["round", "Round"], ["flat", "Flat"], ["square", "Square"]];
export const LINE_COLOR_SWATCHES = PEN_COLOR_SWATCHES;
export const LINE_WIDTH_MIN = 1, LINE_WIDTH_MAX = 40;

// Each style's own settings: [field, label, min, max, step, default]
export const LINE_STYLE_OPTIONS = {
  solid: [],
  dashed: [["dash", "Dash length", 1, 12, 0.5, 3], ["gap", "Gap", 0.5, 12, 0.5, 2]],
  dotted: [["dotSpacing", "Dot spacing", 1.5, 8, 0.5, 2.5]],
  double: [["doubleGap", "Space between the lines", 0.3, 4, 0.1, 1]],
};
export const STYLE_HAS_CAP = { solid: true, dashed: true, dotted: false, double: true }; // dots are always round

export const LINE_DEFAULTS = { color: "#1a1a1a", width: 3, lineStyle: "solid", lineCap: "round", dash: 3, gap: 2, dotSpacing: 2.5, doubleGap: 1 };

const clamp = (v, lo, hi, fallback) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback; };
const pick = (v, list, fallback) => (list.some(([k]) => k === v) ? v : fallback);

// Complete, valid settings from whatever is stored on a line (or in the tool's defaults): missing or odd values take the default.
export function lineSettings(src) {
  const s = src || {};
  const out = {
    color: /^#[0-9a-f]{6}$/i.test(s.color || "") ? s.color : LINE_DEFAULTS.color,
    width: clamp(s.strokeWidth !== undefined ? s.strokeWidth : s.width, LINE_WIDTH_MIN, LINE_WIDTH_MAX, LINE_DEFAULTS.width),
    lineStyle: pick(s.lineStyle, LINE_STYLES, LINE_DEFAULTS.lineStyle),
    lineCap: pick(s.lineCap, LINE_CAPS, LINE_DEFAULTS.lineCap),
  };
  for (const list of Object.values(LINE_STYLE_OPTIONS)) for (const [field, , min, max, , def] of list) out[field] = clamp(s[field], min, max, def);
  return out;
}

// What a new line stores beyond its points: the tool's defaults as item fields.
export function lineFields(defaults) {
  const s = lineSettings(defaults);
  return { color: s.color, strokeWidth: s.width, lineStyle: s.lineStyle, lineCap: s.lineCap, dash: s.dash, gap: s.gap, dotSpacing: s.dotSpacing, doubleGap: s.doubleGap };
}

// `end` moved so the line from `start` points along the nearest multiple of `step` degrees (Shift: 45, so horizontal, vertical or diagonal),
// keeping its length. Points are [x, y].
export function snapLineEnd(start, end, step = 45) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (length === 0) return [end[0], end[1]];
  const unit = (step * Math.PI) / 180;
  const angle = Math.round(Math.atan2(dy, dx) / unit) * unit;
  return [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length];
}

// The line as the thing to draw: [{ points, width, dasharray (array or null), cap ("butt" | "round" | "square") }]. One piece, or two for double.
export function linePieces(ann) {
  const s = lineSettings(ann);
  const [a, b] = ann.points;
  const w = s.width;
  const cap = s.lineStyle === "dotted" ? "round" : s.lineCap === "flat" ? "butt" : s.lineCap;
  const base = { width: w, cap };
  if (s.lineStyle === "dashed") {
    // A round or square cap adds half the thickness to each end of a dash: take that off the dash, and add it to the gap, so the dash and gap you
    // set are what you see.
    const grow = cap === "butt" ? 0 : w;
    return [{ ...base, points: [a, b], dasharray: [Math.max(0.01, s.dash * w - grow), s.gap * w + grow] }];
  }
  if (s.lineStyle === "dotted") return [{ ...base, points: [a, b], dasharray: [0.01, s.dotSpacing * w] }]; // a near-zero dash with a round cap is a dot
  if (s.lineStyle === "double") {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length, ny = dx / length, off = (w * (1 + s.doubleGap)) / 2;
    return [1, -1].map((side) => ({ ...base, points: [[a[0] + nx * off * side, a[1] + ny * off * side], [b[0] + nx * off * side, b[1] + ny * off * side]], dasharray: null }));
  }
  return [{ ...base, points: [a, b], dasharray: null }];
}

// The whole thickness a line covers across (a double line is two lines and the space between them).
export function lineExtent(ann) {
  const s = lineSettings(ann);
  return s.lineStyle === "double" ? s.width * (2 + s.doubleGap) : s.width;
}

export const isLine = (ann) => Boolean(ann) && ann.type === "stroke" && ann.tool === "line";

// An SVG path string for a piece.
export const pieceD = (piece) => `M ${piece.points[0][0]},${piece.points[0][1]} L ${piece.points[1][0]},${piece.points[1][1]}`;
