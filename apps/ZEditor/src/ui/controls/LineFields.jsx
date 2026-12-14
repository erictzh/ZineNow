// The Line tool's settings: colour, thickness, style (solid, dashed, dotted, double) and the chosen style's own settings. Used for the tool's
// defaults (the next line) and for a selected line, so both look and work the same; `onChange` gets what changed, in the names of
// model/lineStyles.js (`width` is the thickness).

import { LINE_CAPS, LINE_HEADS, LINE_COLOR_SWATCHES, LINE_STYLES, LINE_STYLE_OPTIONS, LINE_WIDTH_MAX, LINE_WIDTH_MIN, STYLE_HAS_CAP, lineSettings } from "../../model/lineStyles.js";
import { CustomColorInput } from "./inputs.jsx";

const unit = (v) => (Math.round(v * 10) / 10).toString();

export function LineFields({ value, onChange }) {
  const s = lineSettings(value);
  const options = LINE_STYLE_OPTIONS[s.lineStyle];
  const slider = (field, label, min, max, step, current, suffix) => (
    <div className="ze-format-field" key={field}>
      <span className="ze-format-label">{label} ({unit(current)}{suffix})</span>
      <input type="range" className="ze-format-slider" min={min} max={max} step={step} value={current} aria-label={label} onChange={(e) => onChange({ [field]: Number(e.target.value) })} />
    </div>
  );
  return (
    <React.Fragment>
      <div className="ze-format-field">
        <span className="ze-format-label">Color</span>
        <div className="ze-format-row ze-format-swatches">
          {LINE_COLOR_SWATCHES.map((c) => (
            <button key={c} type="button" className={"ze-format-swatch" + (s.color === c ? " active" : "")} style={{ backgroundColor: c }} title={c} onClick={() => onChange({ color: c })} />
          ))}
          <CustomColorInput value={s.color} onChange={(c) => onChange({ color: c })} />
        </div>
      </div>
      {slider("width", "Thickness", LINE_WIDTH_MIN, LINE_WIDTH_MAX, 0.5, s.width, "px")}
      <div className="ze-format-field">
        <span className="ze-format-label">Line style</span>
        <div className="ze-seg-tabs" role="group" aria-label="Line style">
          {LINE_STYLES.map(([key, label]) => (
            <button key={key} type="button" className={"ze-seg-tab" + (s.lineStyle === key ? " active" : "")} aria-pressed={s.lineStyle === key} onClick={() => onChange({ lineStyle: key })}>{label}</button>
          ))}
        </div>
      </div>
      {options.map(([field, label, min, max, step]) => slider(field, label, min, max, step, s[field], "×"))}
      {STYLE_HAS_CAP[s.lineStyle] && (
        <div className="ze-format-field">
          <span className="ze-format-label">Ends</span>
          <div className="ze-seg-tabs" role="group" aria-label="Line ends">
            {LINE_CAPS.map(([key, label]) => (
              <button key={key} type="button" className={"ze-seg-tab" + (s.lineCap === key ? " active" : "")} aria-pressed={s.lineCap === key} onClick={() => onChange({ lineCap: key })}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {[["arrowStart", "Start of the line"], ["arrowEnd", "End of the line"]].map(([field, label]) => (
        <div className="ze-format-field" key={field}>
          <span className="ze-format-label">{label}</span>
          <div className="ze-seg-tabs" role="group" aria-label={label}>
            {LINE_HEADS.map(([key, text]) => (
              <button key={key} type="button" className={"ze-seg-tab" + (s[field] === key ? " active" : "")} aria-pressed={s[field] === key} onClick={() => onChange({ [field]: key })}>{text}</button>
            ))}
          </div>
        </div>
      ))}
      {s.lineStyle !== "solid" && <span className="ze-format-hint">The "×" settings are in multiples of the thickness, so the pattern keeps its shape when the line is thicker or thinner.</span>}
    </React.Fragment>
  );
}
