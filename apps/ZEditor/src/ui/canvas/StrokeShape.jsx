// One pen or highlighter stroke on the page.

import { bboxOf } from "../../model/annotations.js";
import { isLine, lineHeads, linePieces, pieceD } from "../../model/lineStyles.js";
import { HIGHLIGHTER_DEFAULTS, PEN_DEFAULTS, highlighterPasses, strokeCap, smoothPathD, taperedPathD } from "../../model/strokes.js";

// ---- One freehand stroke (pen or highlighter) -----------------------
// Rendered as a smoothed SVG path; a dashed bounding box appears around
// it when selected. The stroke itself only captures clicks in Select
// tool (pointer-events toggle below) so it doesn't intercept
// drawing/text clicks meant for the page background.
export function StrokeShape({ ann, tool, isSelected, onPress }) {
  const isHi = ann.tool === "highlighter";
  const color = ann.color || (isHi ? HIGHLIGHTER_DEFAULTS.color : PEN_DEFAULTS.color);
  const width = ann.strokeWidth || (isHi ? HIGHLIGHTER_DEFAULTS.width : PEN_DEFAULTS.width);
  const taper = ann.taper || 0;
  const box = bboxOf(ann);
  const handleMouseDown = (e) => { if (tool === "select") onPress(e, ann); };
  const pickable = tool === "select" && !ann.locked;
  const selectCursor = { cursor: pickable ? "move" : "default" };
  const line = isLine(ann);
  return (
    <React.Fragment>
      {line && (
        <React.Fragment>
          {linePieces(ann).map((p, i) => (
            <path key={i} d={pieceD(p)} fill="none" stroke={color} strokeWidth={p.width} strokeLinecap={p.cap} strokeDasharray={p.dasharray ? p.dasharray.join(" ") : undefined} style={{ pointerEvents: "none" }} />
          ))}
          {lineHeads(ann).map((h, i) => (
            <path key={"h" + i} d={h.d} fill={h.filled ? (h.color || color) : "none"} stroke={h.filled ? "none" : (h.color || color)} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: "none" }} />
          ))}
          {/* A dotted or dashed line has gaps, so an invisible solid line over it is what is clicked. */}
          <path data-ann-id={ann.id} d={pieceD({ points: ann.points })} fill="none" stroke="transparent" strokeWidth={Math.max(width, 12)} strokeLinecap="round"
            style={{ pointerEvents: pickable ? "stroke" : "none", ...selectCursor }} onMouseDown={handleMouseDown} />
        </React.Fragment>
      )}
      {!line && highlighterPasses(ann).map((pass, i, all) => {
        const main = i === all.length - 1; // the last pass is the stroke itself; the ones before it are the soft glow, which is not clickable
        const hit = main ? { "data-ann-id": ann.id, onMouseDown: handleMouseDown, style: { pointerEvents: pickable ? (taper > 0 ? "fill" : "stroke") : "none", ...selectCursor } } : { style: { pointerEvents: "none" } };
        return taper > 0 ? (
          <path key={i} d={taperedPathD(ann.points, width * pass.scale, taper)} fill={color} fillOpacity={isHi ? pass.opacity : 1} stroke="none" {...hit} />
        ) : (
          <path key={i} d={smoothPathD(ann.points)} fill="none" stroke={color} strokeWidth={width * pass.scale} strokeOpacity={isHi ? pass.opacity : 1} strokeLinecap={strokeCap(ann)} strokeLinejoin="round" {...hit} />
        );
      })}
      {isSelected && (
        <rect
          x={box.x - 6} y={box.y - 6}
          width={box.width + 12} height={box.height + 12}
          fill="none" stroke="#dd531a" strokeDasharray="4 3" strokeWidth="1.5"
          pointerEvents="none"
        />
      )}
    </React.Fragment>
  );
}
