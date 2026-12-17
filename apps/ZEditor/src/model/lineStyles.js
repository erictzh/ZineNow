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
// What a line's ends can carry. Sized from the thickness (times the end's own size). [key, label, group ("main" shows in the picker, "more" behind
// Show more), closed (the Filled switch applies: a closed shape can be filled or outlined)]
export const LINE_HEADS = [
  ["none", "None", "main", false], ["arrow", "Triangle", "main", true], ["open", "Open V", "main", false], ["dot", "Dot", "main", true],
  ["stealth", "Stealth", "more", true], ["curved", "Curved", "more", true], ["diamond", "Diamond", "more", true], ["square", "Square", "more", true],
  ["ocircle", "Open circle", "more", false], ["bar", "Bar", "more", false], ["slash", "Slash", "more", false],
  ["crow", "Crow's foot", "more", false], ["chevrons", "Double chevron", "more", false],
];
export const headIsClosed = (kind) => LINE_HEADS.some(([k, , , closed]) => k === kind && closed);
export const HEAD_SIZE_MIN = 0.5, HEAD_SIZE_MAX = 4;
export const STYLE_HAS_CAP = { solid: true, dashed: true, dotted: false, double: true }; // dots are always round

export const LINE_DEFAULTS = { color: "#1a1a1a", width: 3, lineStyle: "solid", lineCap: "round", arrowStart: "none", arrowEnd: "none", arrowStartSize: 1, arrowEndSize: 1, arrowStartColor: "", arrowEndColor: "", arrowStartFilled: true, arrowEndFilled: true, dash: 3, gap: 2, dotSpacing: 2.5, doubleGap: 1 };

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
    arrowStartSize: clamp(s.arrowStartSize, HEAD_SIZE_MIN, HEAD_SIZE_MAX, 1),
    arrowEndSize: clamp(s.arrowEndSize, HEAD_SIZE_MIN, HEAD_SIZE_MAX, 1),
    arrowStartColor: /^#[0-9a-f]{6}$/i.test(s.arrowStartColor || "") ? s.arrowStartColor : "", // "" = the line's colour
    arrowEndColor: /^#[0-9a-f]{6}$/i.test(s.arrowEndColor || "") ? s.arrowEndColor : "",
    arrowStartFilled: s.arrowStartFilled !== false,
    arrowEndFilled: s.arrowEndFilled !== false,
  };
  for (const list of Object.values(LINE_STYLE_OPTIONS)) for (const [field, , min, max, , def] of list) out[field] = clamp(s[field], min, max, def);
  return out;
}

// What a new line stores beyond its points: the tool's defaults as item fields.
export function lineFields(defaults) {
  const s = lineSettings(defaults);
  return { color: s.color, strokeWidth: s.width, lineStyle: s.lineStyle, lineCap: s.lineCap, arrowStart: s.arrowStart, arrowEnd: s.arrowEnd, arrowStartSize: s.arrowStartSize, arrowEndSize: s.arrowEndSize, arrowStartColor: s.arrowStartColor, arrowEndColor: s.arrowEndColor, arrowStartFilled: s.arrowStartFilled, arrowEndFilled: s.arrowEndFilled, dash: s.dash, gap: s.gap, dotSpacing: s.dotSpacing, doubleGap: s.doubleGap };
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

// How far the line stops short of the tip, as a share of the head's length: a pointed head covers the end of the line (otherwise a thick or
// square-capped line would poke out past it); a centred outline shape (circle, diamond, square) keeps the line out of its inside.
function headCut(kind, filled) {
  if (kind === "arrow") return 0.8;
  if (kind === "stealth" || kind === "curved") return 0.6;
  if (kind === "ocircle") return 0.45;
  if (kind === "diamond") return 0.5;
  if (kind === "square") return 0.4;
  if (kind === "dot" && !filled) return 0.45;
  return 0;
}
const endLength = (s, which, length) => Math.min(headLength(s.width) * s[which + "Size"], length);

function shortenedForHeads(points, s) {
  const [a, b] = points;
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length === 0) return [a, b];
  const cut = (which) => {
    const kind = s[which];
    if (kind === "none") return 0;
    const full = headLength(s.width) * s[which + "Size"] * headCut(kind, s[which + "Filled"]);
    return Math.min(full, length / 2);
  };
  const ca = cut("arrowStart"), cb = cut("arrowEnd");
  const ux = dx / length, uy = dy / length;
  return [[a[0] + ux * ca, a[1] + uy * ca], [b[0] - ux * cb, b[1] - uy * cb]];
}

// The arrowheads and markers at a line's ends: [{ d (an SVG path), filled (true: filled shape; false: stroked with the line's thickness), color }].
export function lineHeads(ann) {
  const s = lineSettings(ann);
  const [a, b] = ann.points;
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length === 0) return [];
  const n = (v) => Math.round(v * 100) / 100;
  const pt = (p) => `${n(p[0])},${n(p[1])}`;
  const out = [];
  // `tip` is the end, (ux, uy) points out of the line there, `len` is the head's length along the line.
  const head = (which, tip, ux, uy) => {
    const kind = s[which];
    if (kind === "none") return;
    const len = endLength(s, which, length);
    const color = s[which + "Color"] || s.color;
    const filledOn = s[which + "Filled"];
    const nx = -uy, ny = ux;
    const at = (back, side) => [tip[0] - ux * back + nx * side, tip[1] - uy * back + ny * side]; // back along the line, side across it
    const closed = (pts) => "M " + pts.map(pt).join(" L ") + " Z";
    const push = (d, filled) => out.push({ d, filled, color });
    const hw = len * 0.45;
    if (kind === "arrow") push(closed([tip, at(len, hw), at(len, -hw)]), filledOn);
    else if (kind === "stealth") push(closed([tip, at(len, hw), at(len * 0.62, 0), at(len, -hw)]), filledOn);
    else if (kind === "curved") {
      const b1 = at(len, hw), b2 = at(len, -hw), nt = at(len * 0.68, 0);
      push(`M ${pt(tip)} Q ${pt(at(len * 0.5, hw * 0.35))} ${pt(b1)} Q ${pt(at(len * 0.8, hw * 0.25))} ${pt(nt)} Q ${pt(at(len * 0.8, -hw * 0.25))} ${pt(b2)} Q ${pt(at(len * 0.5, -hw * 0.35))} ${pt(tip)} Z`, filledOn);
    } else if (kind === "diamond") push(closed([at(-len * 0.55, 0), at(0, len * 0.4), at(len * 0.55, 0), at(0, -len * 0.4)]), filledOn);
    else if (kind === "square") { const h = len * 0.4; push(closed([at(h, h), at(h, -h), at(-h, -h), at(-h, h)]), filledOn); }
    else if (kind === "dot" || kind === "ocircle") {
      const r = len * 0.45;
      push(`M ${n(tip[0] - r)},${n(tip[1])} a ${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0 a ${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0 Z`, kind === "dot" && filledOn);
    } else if (kind === "open") {
      const c = Math.cos(Math.PI / 6) * len, sn = Math.sin(Math.PI / 6) * len;
      push(`M ${pt(at(c, sn))} L ${pt(tip)} L ${pt(at(c, -sn))}`, false);
    } else if (kind === "bar") push(`M ${pt(at(0, len * 0.5))} L ${pt(at(0, -len * 0.5))}`, false);
    else if (kind === "slash") push(`M ${pt(at(len * 0.25, len * 0.5))} L ${pt(at(-len * 0.25, -len * 0.5))}`, false);
    else if (kind === "crow") { const base = at(len, 0); push(`M ${pt(base)} L ${pt(at(0, len * 0.5))} M ${pt(base)} L ${pt(tip)} M ${pt(base)} L ${pt(at(0, -len * 0.5))}`, false); }
    else if (kind === "chevrons") {
      const c = Math.cos(Math.PI / 6) * len * 0.7, sn = Math.sin(Math.PI / 6) * len * 0.7, back = len * 0.55;
      const v = (off) => `M ${pt(at(c + off, sn))} L ${pt(at(off, 0))} L ${pt(at(c + off, -sn))}`;
      push(`${v(0)} ${v(back)}`, false);
    }
  };
  head("arrowStart", a, -dx / length, -dy / length);
  head("arrowEnd", b, dx / length, dy / length);
  return out;
}

// The whole thickness a line covers across (a double line is two lines and the space between).
export function lineExtent(ann) {
  const s = lineSettings(ann);
  const base = s.lineStyle === "double" ? s.width * (2 + s.doubleGap) : s.width;
  const size = Math.max(s.arrowStart !== "none" ? s.arrowStartSize : 0, s.arrowEnd !== "none" ? s.arrowEndSize : 0);
  return size > 0 ? Math.max(base, headLength(s.width) * 0.95 * size) : base; // a head is wider than the line
}

export const isLine = (ann) => Boolean(ann) && ann.type === "stroke" && ann.tool === "line";

// An SVG path string for a piece.
export const pieceD = (piece) => `M ${piece.points[0][0]},${piece.points[0][1]} L ${piece.points[1][0]},${piece.points[1][1]}`;
