// Item bounds and rotation that depend on measured text size.

import { bboxOf } from "../model/annotations.js";
import { angleOf } from "../model/controls.js";
import { rotatePoint } from "../model/geometry.js";
import { lineExtent } from "../model/lineStyles.js";
import { HIGHLIGHTER_DEFAULTS, PEN_DEFAULTS, strokeHitTest } from "../model/strokes.js";
import { measureTextBox } from "./textLayout.js";

// The page area an item covers (x, y, width, height), allowing for its
// own rotation. Used to find the middle of a selection.
export function annotationBounds(ann) {
  if (ann.type === "stroke") {
    const box = bboxOf(ann);
    const pad = (ann.tool === "line" ? lineExtent(ann) : (ann.strokeWidth || (ann.tool === "highlighter" ? HIGHLIGHTER_DEFAULTS.width : PEN_DEFAULTS.width))) / 2;
    return { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
  }
  const size = ann.type === "text" ? measureTextBox(ann) : ann;
  const centerX = ann.x + size.width / 2, centerY = ann.y + size.height / 2;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const [rx, ry] = rotatePoint(sx * size.width / 2, sy * size.height / 2, angleOf(ann));
    return [centerX + rx, centerY + ry];
  });
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}

// Whether the page point {x, y} is on the item: inside its (turned) box, or near a stroke.
export function hitsItem(ann, point) {
  if (ann.type === "stroke") return strokeHitTest([point.x, point.y], ann);
  const size = ann.type === "text" ? measureTextBox(ann) : ann;
  const [lx, ly] = rotatePoint(point.x - (ann.x + size.width / 2), point.y - (ann.y + size.height / 2), -angleOf(ann));
  return Math.abs(lx) <= size.width / 2 && Math.abs(ly) <= size.height / 2;
}

// An item turned `degrees` about the page point (cx, cy). A stroke has no
// angle of its own, so its points are moved; a box keeps its shape, turns
// about its own centre and swings that centre around (cx, cy).
export function rotatedAnnotation(ann, degrees, cx, cy) {
  if (ann.type === "stroke") {
    return { ...ann, points: ann.points.map(([px, py]) => { const [rx, ry] = rotatePoint(px - cx, py - cy, degrees); return [cx + rx, cy + ry]; }) };
  }
  const size = ann.type === "text" ? measureTextBox(ann) : ann;
  const [rx, ry] = rotatePoint(ann.x + size.width / 2 - cx, ann.y + size.height / 2 - cy, degrees);
  return { ...ann, x: cx + rx - size.width / 2, y: cy + ry - size.height / 2, angle: (((angleOf(ann) + degrees) % 360) + 360) % 360 };
}

// An item scaled by (sx, sy) about the page point (ax, ay), as when the handles of a multi-item selection are dragged.
// Positions scale exactly. A box (picture, shape) is stretched along the page's axes when it sits square on the page (0, 90, 180 or 270 degrees);
// a tilted one, text sizes, and a stroke's thickness scale by the same amount in both directions (the geometric mean), so nothing is sheared.
export function scaledAnnotation(ann, sx, sy, ax, ay) {
  const k = Math.sqrt(Math.abs(sx * sy));
  if (ann.type === "stroke") {
    const out = { ...ann, points: ann.points.map(([px, py]) => [ax + (px - ax) * sx, ay + (py - ay) * sy]) };
    if (ann.strokeWidth) out.strokeWidth = Math.max(0.5, ann.strokeWidth * k);
    return out;
  }
  const size = ann.type === "text" ? measureTextBox(ann) : ann;
  const cx = ax + (ann.x + size.width / 2 - ax) * sx, cy = ay + (ann.y + size.height / 2 - ay) * sy;
  const angle = ((angleOf(ann) % 360) + 360) % 360;
  const square = angle % 90 < 0.01 || angle % 90 > 89.99;
  const sideways = square && Math.round(angle / 90) % 2 === 1;
  const fx = square ? (sideways ? sy : sx) : k, fy = square ? (sideways ? sx : sy) : k;
  if (ann.type === "text") {
    const w = size.width * k, h = size.height * k;
    const out = { ...ann, x: cx - w / 2, y: cy - h / 2, fontSize: Math.max(6, Math.round((ann.fontSize || 16) * k * 10) / 10) };
    if (ann.width) out.width = ann.width * (square && !sideways ? sx : k);
    if (ann.frameHeight) out.frameHeight = Math.max(1, ann.frameHeight * k);
    return out;
  }
  const w = Math.max(2, ann.width * fx), h = Math.max(2, ann.height * fy);
  return { ...ann, x: cx - w / 2, y: cy - h / 2, width: w, height: h };
}
