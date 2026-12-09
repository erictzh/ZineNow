// Page Guide settings: the trim format, the padding (margin) inside it, and the bleed outside it. Typed in mm.

import { GUIDE_FORMAT_PRESETS, inchesToMm, mmToInches } from "../../model/guides.js";
import { NumberBox } from "../../../../../shared/js/NumberBox.jsx";

// ---- Guides settings — format, padding and bleed for the trim guides. The values are kept in inches (as the presets are); the boxes show mm.
export function GuidesSettings({ format, onFormatChange, marginXIn, onMarginXChange, marginYIn, onMarginYChange, bleedIn, onBleedChange }) {
  const mmField = (label, hint, inches, onChange, max) => (
    <label className="ze-format-field" title={hint}>
      <span className="ze-format-label">{label}</span>
      <NumberBox
        className="ze-format-number" min="0" max={max} step="1" aria-label={label}
        value={inchesToMm(inches)}
        onChange={(e) => onChange(mmToInches(Math.min(max, Math.max(0, Number(e.target.value) || 0))))}
      />
    </label>
  );
  return (
    <React.Fragment>
      <div className="ze-format-field">
        <span className="ze-format-label">Format</span>
        <select className="ze-format-select" value={format} onChange={(e) => onFormatChange(e.target.value)}>
          {GUIDE_FORMAT_PRESETS.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>
      </div>
      {mmField("Horizontal padding (mm)", "The space inside the trim, at the left and right", marginXIn, onMarginXChange, 100)}
      {mmField("Vertical padding (mm)", "The space inside the trim, at the top and bottom", marginYIn, onMarginYChange, 100)}
      {mmField("Bleed (mm)", "How far outside the trim the bleed line sits", bleedIn, onBleedChange, 25)}
      <span className="ze-format-hint">
        Horizontal padding is the space at the left and right, vertical padding the space at the top and bottom. The trim is centered on the page; the padding sits inside it, the bleed outside. Pick "Match Page Size" if the page is already trimmed to its final size.
      </span>
    </React.Fragment>
  );
}
