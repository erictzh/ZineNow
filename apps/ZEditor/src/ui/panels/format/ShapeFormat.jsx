// Format panel for a selected rectangle or ellipse.

import { ANGLE_CONTROL } from "../../../model/controls.js";
import { isEllipse } from "../../../model/outlines.js";
import { MIN_RECT_SIZE, RECT_FILL_CONTROLS, RECT_MAX_SIZE, mmToPx, pxToMm, resizedShape } from "../../../model/rect.js";
import { StepperNumberInput } from "../../controls/inputs.jsx";
import { ControlList } from "../../controls/ControlList.jsx";
import { PanelSection, resetPatch } from "../../controls/PanelSection.jsx";
import { EffectControls } from "../EffectControls.jsx";
import { TextWrapSection } from "../TextWrapSection.jsx";
import { FormatPanelShell } from "./FormatPanelShell.jsx";
const { useState } = React;

// Width and height as number boxes (type a number, or use the arrows): the top-left corner stays put. "Keep proportions" changes the other side with it.
function SizeFields({ ann, patch }) {
  const [keepRatio, setKeepRatio] = useState(false);
  const set = (change) => patch(resizedShape(ann, change, keepRatio));
  return (
    <div className="ze-format-field">
      <span className="ze-format-label">Size (mm)</span>
      <div className="ze-format-row ze-size-row">
        <label className="ze-size-box"><span>W</span><StepperNumberInput min={pxToMm(MIN_RECT_SIZE)} max={pxToMm(RECT_MAX_SIZE)} step={0.5} decimals={1} value={pxToMm(ann.width)} onChange={(v) => set({ width: mmToPx(v) })} label="Width (mm)" /></label>
        <label className="ze-size-box"><span>H</span><StepperNumberInput min={pxToMm(MIN_RECT_SIZE)} max={pxToMm(RECT_MAX_SIZE)} step={0.5} decimals={1} value={pxToMm(ann.height)} onChange={(v) => set({ height: mmToPx(v) })} label="Height (mm)" /></label>
      </div>
      <label className="ze-qr-inline"><input type="checkbox" checked={keepRatio} onChange={(e) => setKeepRatio(e.target.checked)} /> Keep proportions</label>
    </div>
  );
}

const TRANSFORM_CONTROLS = [ANGLE_CONTROL]; // opacity and blend are in the Layers panel

export function ShapeFormat({ ann, onUpdate, onRasterizeRect }) {
  const patch = (p) => onUpdate(ann.id, p);
  return (
    <FormatPanelShell title={isEllipse(ann) ? "Format — Ellipse" : "Format — Rectangle"}>
      <PanelSection id="rect.fill" title="Fill" defaultOpen onReset={() => patch(resetPatch(RECT_FILL_CONTROLS))}>
        <ControlList controls={RECT_FILL_CONTROLS} source={ann} onPatch={patch} />
      </PanelSection>
      <PanelSection
        id="rect.transform"
        title="Transform"
        defaultOpen
        hint={isEllipse(ann)
          ? "Drag a handle to resize; hold Shift to keep its proportions (a circle stays a circle). Use Stroke for an outline. Opacity and blend are in the Layers panel."
          : "Drag a handle to resize; hold Shift to keep its proportions. Use Rounded for corner radius and Stroke for a border. Opacity and blend are in the Layers panel."}
        onReset={() => patch(resetPatch(TRANSFORM_CONTROLS))}
      >
        <SizeFields ann={ann} patch={patch} />
        <ControlList controls={TRANSFORM_CONTROLS} source={ann} onPatch={patch} />
      </PanelSection>
      <EffectControls ann={ann} onPatch={patch} />
      <TextWrapSection ann={ann} patch={patch} />
      <PanelSection id="rect.rasterize" title="Rasterize" hint="Turns this shape into an image of what it looks like now — gradient, edge shape, stroke and shadow included — so image filters and effects can be applied to it. Undo brings the shape back.">
        <button type="button" className="ze-format-toggle ze-format-toggle-wide" onClick={() => onRasterizeRect(ann)}>
          Rasterize to Image
        </button>
      </PanelSection>
    </FormatPanelShell>
  );
}
