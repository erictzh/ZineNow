// The Line's ends: a Start/End switch, a grid of small drawings of each shape (the common ones first, the rest behind "Show more"), and the
// chosen end's size, colour and filled/outline. Each end keeps its own settings. `value` and `onChange` are as in LineFields.

import { HEAD_SIZE_MAX, HEAD_SIZE_MIN, LINE_HEADS, headIsClosed, lineHeads, linePieces, lineSettings } from "../../model/lineStyles.js";
import { CustomColorInput } from "./inputs.jsx";

// A small drawing of a shape at the end of a line (made by the same code that draws it on the page).
function HeadPreview({ kind }) {
  const ann = { type: "stroke", tool: "line", points: [[3, 12], [53, 12]], strokeWidth: 2, color: "#000", arrowEnd: kind };
  return (
    <svg className="ze-end-pv" viewBox="0 0 64 24" width="52" height="20" aria-hidden="true">
      {linePieces(ann).map((p, i) => <path key={i} d={`M ${p.points[0]} L ${p.points[1]}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />)}
      {lineHeads(ann).map((h, i) => <path key={"h" + i} d={h.d} fill={h.filled ? "currentColor" : "none"} stroke={h.filled ? "none" : "currentColor"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}

export function LineEndsPicker({ value, onChange }) {
  const s = lineSettings(value);
  const [which, setWhich] = React.useState("arrowEnd");
  const [more, setMore] = React.useState(false);
  const kind = s[which];
  const inMore = LINE_HEADS.some(([k, , group]) => k === kind && group === "more");
  const showMore = more || inMore;
  const cells = LINE_HEADS.filter(([, , group]) => group === "main" || showMore);
  const color = s[which + "Color"], size = s[which + "Size"];
  return (
    <div className="ze-format-field">
      <span className="ze-format-label">Line ends</span>
      <div className="ze-seg-tabs" role="group" aria-label="Which end">
        {[["arrowStart", "Start of the line"], ["arrowEnd", "End of the line"]].map(([key, label]) => (
          <button key={key} type="button" className={"ze-seg-tab" + (which === key ? " active" : "")} aria-pressed={which === key} onClick={() => setWhich(key)}>{label}</button>
        ))}
      </div>
      <div className="ze-end-grid" role="group" aria-label="Shape">
        {cells.map(([key, label]) => (
          <button key={key} type="button" className={"ze-end-cell" + (kind === key ? " active" : "")} aria-pressed={kind === key} title={label} onClick={() => onChange({ [which]: key })}>
            <HeadPreview kind={key} />
            <span>{label}</span>
          </button>
        ))}
      </div>
      {!inMore && <button type="button" className="ze-end-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Show fewer" : "Show more shapes"}</button>}
      {kind !== "none" && (
        <React.Fragment>
          <div className="ze-format-field">
            <span className="ze-format-label">Size ({Math.round(size * 100)}%)</span>
            <input type="range" className="ze-format-slider" min={HEAD_SIZE_MIN} max={HEAD_SIZE_MAX} step={0.05} value={size} aria-label="Size of the end" onChange={(e) => onChange({ [which + "Size"]: Number(e.target.value) })} />
          </div>
          <div className="ze-format-row ze-end-color">
            <label className="ze-format-check">
              <input type="checkbox" checked={!color} onChange={(e) => onChange({ [which + "Color"]: e.target.checked ? "" : s.color })} /> <span>Same color as the line</span>
            </label>
            {color && <CustomColorInput value={color} onChange={(c) => onChange({ [which + "Color"]: c })} />}
          </div>
          {headIsClosed(kind) && (
            <label className="ze-format-check">
              <input type="checkbox" checked={s[which + "Filled"]} onChange={(e) => onChange({ [which + "Filled"]: e.target.checked })} /> <span>Filled</span>
            </label>
          )}
        </React.Fragment>
      )}
    </div>
  );
}
