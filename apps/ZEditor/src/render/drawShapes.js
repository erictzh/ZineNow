// Draws pen/highlighter strokes and rectangles/ellipses on a canvas.

import { isLine, lineHeads, linePieces } from "../model/lineStyles.js";
import { HIGHLIGHTER_DEFAULTS, PEN_DEFAULTS, highlighterPasses, strokeCap, smoothPathD, taperedPathD } from "../model/strokes.js";
import { drawBoxWithEffects } from "./boxEffects.js";
import { paintRectFill } from "./gradients.js";

// A Line tool item: each piece (one line, or two for a double line) with its dash pattern and cap.
function drawLineOnCanvas(ctx, ann, scaleFactor) {
  const color = ann.color || "#1a1a1a";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  for (const piece of linePieces(ann)) {
    const [a, b] = piece.points;
    ctx.lineWidth = piece.width * scaleFactor;
    ctx.lineCap = piece.cap;
    ctx.setLineDash(piece.dasharray ? piece.dasharray.map((v) => v * scaleFactor) : []);
    ctx.beginPath();
    ctx.moveTo(a[0] * scaleFactor, a[1] * scaleFactor);
    ctx.lineTo(b[0] * scaleFactor, b[1] * scaleFactor);
    ctx.stroke();
  }
  // Arrowheads and dots at the ends (their paths are in page units: drawn scaled).
  const width = (ann.strokeWidth || 3) * scaleFactor;
  ctx.setLineDash([]);
  ctx.lineCap = "round";
  ctx.lineWidth = width;
  ctx.fillStyle = color;
  for (const h of lineHeads(ann)) {
    ctx.save();
    ctx.scale(scaleFactor, scaleFactor);
    const path = new Path2D(h.d);
    if (h.filled) { ctx.fillStyle = h.color || color; ctx.fill(path); }
    else { ctx.strokeStyle = h.color || color; ctx.lineJoin = "round"; ctx.lineWidth = width / scaleFactor; ctx.stroke(path); }
    ctx.restore();
  }
  ctx.restore();
}

export function drawStrokeOnCanvas(ctx, ann, scaleFactor) {
  if (isLine(ann)) { drawLineOnCanvas(ctx, ann, scaleFactor); return; }
  const isHi = ann.tool === "highlighter";
  const color = ann.color || (isHi ? HIGHLIGHTER_DEFAULTS.color : PEN_DEFAULTS.color);
  const width = (ann.strokeWidth || (isHi ? HIGHLIGHTER_DEFAULTS.width : PEN_DEFAULTS.width)) * scaleFactor;
  const taper = ann.taper || 0;
  const pts = ann.points.map((p) => [p[0] * scaleFactor, p[1] * scaleFactor]);
  ctx.save();
  // A realistic highlighter is a few passes (one stroke now); the blend (multiply) is applied around the whole item by the caller.
  for (const pass of highlighterPasses(ann)) {
    ctx.globalAlpha = isHi ? pass.opacity : 1;
    if (taper > 0) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(taperedPathD(pts, width * pass.scale, taper)));
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * pass.scale;
      ctx.lineCap = strokeCap(ann);
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(smoothPathD(pts)));
    }
  }
  ctx.restore();
}

export function drawRectOnCanvas(ctx, ann, scaleFactor) {
  drawBoxWithEffects(ctx, ann, scaleFactor, (target) => paintRectFill(target, ann));
}
