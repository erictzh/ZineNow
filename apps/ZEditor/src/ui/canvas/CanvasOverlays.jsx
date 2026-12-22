// Small things drawn over the page while editing: the stroke being drawn, the soft-eraser cursor, and the guide/page-number previews.

import { MAIN_SCALE } from "../../constants.js";
import { lineHeads, linePieces, pieceD } from "../../model/lineStyles.js";
import { highlighterPasses, isRealisticInk, strokeCap, smoothPathD, taperedPathD } from "../../model/strokes.js";
import { GuidesOverlay } from "./GuidesOverlay.jsx";

// The pen/highlighter stroke while the mouse is still down.
export function LiveStroke({ drawing, pageSize }) {
  return (
    <svg className="ze-stroke-svg" width={pageSize.width} height={pageSize.height} style={drawing && isRealisticInk(drawing) ? { mixBlendMode: "multiply" } : undefined}>
      {drawing && drawing.tool === "line" && linePieces({ ...drawing.line, points: drawing.points }).map((p, i) => (
        <path key={i} d={pieceD(p)} fill="none" stroke={drawing.color} strokeWidth={p.width} strokeLinecap={p.cap}
          strokeDasharray={p.dasharray ? p.dasharray.join(" ") : undefined} />
      ))}
      {drawing && drawing.tool === "line" && lineHeads({ ...drawing.line, points: drawing.points }).map((h, i) => (
        <path key={"h" + i} d={h.d} fill={h.filled ? (h.color || drawing.color) : "none"} stroke={h.filled ? "none" : (h.color || drawing.color)} strokeWidth={drawing.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {drawing && drawing.tool !== "line" && highlighterPasses(drawing).map((pass, i) => (drawing.taper > 0 ? (
        <path key={i} d={taperedPathD(drawing.points, drawing.width * pass.scale, drawing.taper)} fill={drawing.color} fillOpacity={drawing.tool === "highlighter" ? pass.opacity : 1} stroke="none" />
      ) : (
        <path key={i} d={smoothPathD(drawing.points)} fill="none" stroke={drawing.color} strokeWidth={drawing.width * pass.scale} strokeOpacity={drawing.tool === "highlighter" ? pass.opacity : 1} strokeLinecap={strokeCap(drawing)} strokeLinejoin="round" />
      )))}
    </svg>
  );
}

// The soft eraser's brush circle, with its hard core when partly soft.
// `elRef`: when given, the caller moves the circle itself (style.left / top, display) on every pointer move, so the whole page is not redrawn each time.
export function BrushCursor({ pos, softEraser, elRef }) {
  return (
    <div ref={elRef} className="ze-brush-cursor" style={{ left: pos ? pos.x : 0, top: pos ? pos.y : 0, width: softEraser.size, height: softEraser.size, display: pos ? undefined : "none" }}>
      {softEraser.softness > 0 && softEraser.softness < 100 && (
        <div className="ze-brush-cursor-core" style={{ width: `${100 - softEraser.softness}%`, height: `${100 - softEraser.softness}%` }} />
      )}
    </div>
  );
}

// Page number preview, trim guides and the center guide. Editor-only:
// the page number shows where it will print (the real one is drawn at
// Export); guides are never drawn into Export.
export function PageOverlays({ pageSize, bleedPx, numberSpec, guidesOn, guideFormat, guideMarginXIn, guideMarginYIn, guideBleedIn, centerGuideOn }) {
  if (pageSize.width <= 0) return null;
  return (
    <React.Fragment>
      {numberSpec && (
        <div
          className="ze-page-number"
          style={{
            fontSize: numberSpec.size * MAIN_SCALE,
            color: numberSpec.color,
            [numberSpec.vertical]: numberSpec.marginIn * 72 * MAIN_SCALE,
            ...(numberSpec.horizontal === "center"
              ? { left: 0, right: 0, textAlign: "center" }
              : { [numberSpec.horizontal]: numberSpec.marginIn * 72 * MAIN_SCALE }),
          }}
        >{numberSpec.text}</div>
      )}
      {bleedPx > 0 && (
        // Where the page will be cut: everything outside this dotted line is bleed.
        <svg className="ze-guides-overlay" width={pageSize.width} height={pageSize.height} aria-hidden="true">
          <rect x={bleedPx} y={bleedPx} width={pageSize.width - 2 * bleedPx} height={pageSize.height - 2 * bleedPx} fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.9" />
          <rect x={bleedPx} y={bleedPx} width={pageSize.width - 2 * bleedPx} height={pageSize.height - 2 * bleedPx} fill="none" stroke="#e5322d" strokeDasharray="4 4" strokeWidth="1.5" />
        </svg>
      )}
      {guidesOn && (
        <GuidesOverlay
          width={pageSize.width}
          height={pageSize.height}
          format={guideFormat}
          marginXIn={guideMarginXIn}
          marginYIn={guideMarginYIn}
          bleedIn={guideBleedIn}
        />
      )}
      {centerGuideOn && (
        // The page's vertical middle — where a two-page spread folds.
        <svg className="ze-guides-overlay" width={pageSize.width} height={pageSize.height} aria-hidden="true">
          <line
            x1={pageSize.width / 2} y1={0} x2={pageSize.width / 2} y2={pageSize.height}
            stroke="#1d9bf0" strokeDasharray="6 4" strokeWidth="1.25"
          />
        </svg>
      )}
    </React.Fragment>
  );
}
