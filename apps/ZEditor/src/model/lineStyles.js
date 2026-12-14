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
// What a line's ends can carry: nothing, a filled arrowhead, an open (V) arrowhead, or a dot. Sized from the thickness.
export const LINE_HEADS = [["none", "None"], ["arrow", "Arrow"], ["open", "Open arrow"], ["dot", "Dot"]];
export const STYLE_HAS_CAP = { solid: true, dashed: true, dotted: false, double: true }; // dots are always round

export const LINE_DEFAULTS = { color: "#1a1a1a", width: 3, lineStyle: "solid", lineCap: "round", arrowStart: "none", arrowEnd: "none", dash: 3, gap: 2, dotSpacing: 2.5, doubleGap: 1 };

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
    arrowStart: pick(s.arrowStart, LINE_HEADS, "none"),
    arrowEnd: pick(s.arrowEnd, LINE_HEADS, "none"),
  };
  for (const list of Object.values(LINE_STYLE_OPTIONS)) for (const [field, , min, max, , def] of list) out[field] = clamp(s[field], min, max, def);
  return out;
}

// What a new line stores beyond its points: the tool's defaults as item fields.
export function lineFields(defaults) {
  const s = lineSettings(defaults);
  return { color: s.color, strokeWidth: s.width, lineStyle: s.lineStyle, lineCap: s.lineCap, arrowStart: s.arrowStart, arrowEnd: s.arrowEnd, dash: s.dash, gap: s.gap, dotSpacing: s.dotSpacing, doubleGap: s.doubleGap };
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
  const w = s.width;
  const [a, b] = shortenedForHeads(ann.points, s);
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

// Size of an arrowhead or dot: its length along the line.
export const headLength = (width) => 3.5 * width + 6;

// A filled arrowhead covers the end of the line, so the line stops short of the tip (otherwise a thick or square-capped line would poke out past it).
function shortenedForHeads(points, s) {
  const [a, b] = points;
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length === 0) return [a, b];
  const cut = headLength(s.width) * 0.8;
  const ca = s.arrowStart === "arrow" ? Math.min(cut, length / 2) : 0, cb = s.arrowEnd === "arrow" ? Math.min(cut, length / 2) : 0;
  const ux = dx / length, uy = dy / length;
  return [[a[0] + ux * ca, a[1] + uy * ca], [b[0] - ux * cb, b[1] - uy * cb]];
}

// The arrowheads and dots at a line's ends: [{ d (an SVG path), filled (true: filled shape; false: stroked with the line's thickness) }].
export function lineHeads(ann) {
  const s = lineSettings(ann);
  const [a, b] = ann.points;
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length === 0) return [];
  const len = Math.min(headLength(s.width), length);
  const n = (v) => Math.round(v * 100) / 100;
  const out = [];
  // `tip` is the end, (ux, uy) points out of the line there.
  const head = (kind, tip, ux, uy) => {
    const nx = -uy, ny = ux;
    if (kind === "arrow") {
      const hw = len * 0.45, bx = tip[0] - ux * len, by = tip[1] - uy * len;
      out.push({ filled: true, d: `M ${n(tip[0])},${n(tip[1])} L ${n(bx + nx * hw)},${n(by + ny * hw)} L ${n(bx - nx * hw)},${n(by - ny * hw)} Z` });
    } else if (kind === "open") {
      const c = Math.cos(Math.PI / 6) * len, sn = Math.sin(Math.PI / 6) * len;
      const p1 = [tip[0] - ux * c + nx * sn, tip[1] - uy * c + ny * sn], p2 = [tip[0] - ux * c - nx * sn, tip[1] - uy * c - ny * sn];
      out.push({ filled: false, d: `M ${n(p1[0])},${n(p1[1])} L ${n(tip[0])},${n(tip[1])} L ${n(p2[0])},${n(p2[1])}` });
    } else if (kind === "dot") {
      const r = len * 0.45;
      out.push({ filled: true, d: `M ${n(tip[0] - r)},${n(tip[1])} a ${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0 a ${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0 Z` });
    }
  };
  head(s.arrowStart, a, -dx / length, -dy / length);
  head(s.arrowEnd, b, dx / length, dy / length);
  return out;
}

// The whole thickness a line covers across (a double line is two lines and the space between them).
export function lineExtent(ann) {
  const s = lineSettings(ann);
  const base = s.lineStyle === "double" ? s.width * (2 + s.doubleGap) : s.width;
  return s.arrowStart !== "none" || s.arrowEnd !== "none" ? Math.max(base, headLength(s.width) * 0.95) : base; // an arrowhead is wider than the line
}

export const isLine = (ann) => Boolean(ann) && ann.type === "stroke" && ann.tool === "line";

// An SVG path string for a piece.
export const pieceD = (piece) => `M ${piece.points[0][0]},${piece.points[0][1]} L ${piece.points[1][0]},${piece.points[1][1]}`;
