// Rectangle/ellipse settings, fill controls and default sizes.

import { BLEND_CONTROL, OPACITY_CONTROL } from "./controls.js";

// A rectangle's fill is solid, or a two-colour gradient. Each colour has
// its own opacity, so a gradient can fade out to nothing; the plain
// Opacity control below still fades the whole rectangle as one piece.
const isGradientFill = (v) => v.fillType !== "solid";
export const RECT_CONTROLS = [
  {
    kind: "select", prop: "fillType", label: "Fill", fallback: "solid",
    options: [{ key: "solid", label: "Solid" }, { key: "linear", label: "Linear gradient" }, { key: "radial", label: "Radial gradient" }],
  },
  { kind: "color", prop: "fillColor", label: "Fill color", fallback: "#1a1a1a" },
  { kind: "slider", prop: "fillAlpha", label: "Fill opacity (%)", min: 0, max: 100, fallback: 100 },
  { kind: "color", prop: "gradientColor", label: "Gradient color", fallback: "#ffe066", showIf: isGradientFill },
  { kind: "slider", prop: "gradientAlpha", label: "Gradient opacity (%)", min: 0, max: 100, fallback: 100, showIf: isGradientFill },
  { kind: "slider", prop: "gradientAngle", label: "Angle (°)", min: 0, max: 360, fallback: 90, showIf: (v) => v.fillType === "linear" },
  { kind: "slider", prop: "gradientStart", label: "Start (%)", min: 0, max: 100, fallback: 0, showIf: isGradientFill },
  { kind: "slider", prop: "gradientEnd", label: "End (%)", min: 0, max: 100, fallback: 100, showIf: isGradientFill },
  OPACITY_CONTROL,
  BLEND_CONTROL,
];
// What Rasterize to Image clears: the fill. Opacity and blend carry over to the image.
export const RECT_FILL_PROPS = RECT_CONTROLS.map((c) => c.prop).filter((p) => p !== OPACITY_CONTROL.prop && p !== BLEND_CONTROL.prop);
// The Format panel shows the fill apart from opacity/blend.
export const RECT_FILL_CONTROLS = RECT_CONTROLS.filter((c) => RECT_FILL_PROPS.includes(c.prop));
import { MAIN_SCALE } from "../constants.js";

// Page pixels per millimetre (a page point is 1/72 in, drawn at MAIN_SCALE) and back; sizes are shown to 0.1 mm.
export const PX_PER_MM = (72 / 25.4) * MAIN_SCALE;
export const pxToMm = (px) => Math.round((px / PX_PER_MM) * 10) / 10;
export const mmToPx = (mm) => mm * PX_PER_MM;

export const MIN_RECT_SIZE = 2; // small enough to use a rectangle as a thin rule
export const DEFAULT_RECT_SIZE = { width: 160, height: 110 }; // for a click without a drag

// The shape resized to `width` x `height` (px) by typing the numbers: its top-left corner stays where it is on the page (also when the shape is
// turned: the turned corner stays put), the size is kept between MIN_RECT_SIZE and RECT_MAX_SIZE, and `keepRatio` changes the other side to keep
// the proportions. Returns { x, y, width, height }.
export const RECT_MAX_SIZE = 5000;
export function resizedShape(ann, change, keepRatio) {
  const clamp = (v) => Math.min(RECT_MAX_SIZE, Math.max(MIN_RECT_SIZE, Math.round(v * 100) / 100));
  let width = ann.width, height = ann.height;
  if (change.width !== undefined) { width = clamp(change.width); if (keepRatio && ann.width > 0) height = clamp(ann.height * width / ann.width); }
  else if (change.height !== undefined) { height = clamp(change.height); if (keepRatio && ann.height > 0) width = clamp(ann.width * height / ann.height); }
  const radians = ((ann.angle || 0) * Math.PI) / 180, cos = Math.cos(radians), sin = Math.sin(radians);
  const corner = (w, h, cx, cy) => [cx + (-w / 2) * cos - (-h / 2) * sin, cy + (-w / 2) * sin + (-h / 2) * cos]; // the top-left corner, turned about the centre
  const [px, py] = corner(ann.width, ann.height, ann.x + ann.width / 2, ann.y + ann.height / 2);
  // the new centre that puts the new corner back at (px, py)
  const [ox, oy] = corner(width, height, 0, 0);
  const cx = px - ox, cy = py - oy;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}
