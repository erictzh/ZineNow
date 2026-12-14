// Format panels for the Line tool: the settings for the next line (nothing selected), and a selected line's own settings.

import { LineFields } from "../../controls/LineFields.jsx";
import { PanelSection } from "../../controls/PanelSection.jsx";
import { FormatPanelShell } from "./FormatPanelShell.jsx";

export function LineToolPanel({ toolDefaults }) {
  const { lineDefaults, setLineDefaults } = toolDefaults;
  return (
    <FormatPanelShell title="Line">
      <span className="ze-sec-intro">Drag on the page to draw a line. Hold Shift to snap it to 0°, 45° or 90°. These settings apply to the next line.</span>
      <PanelSection id="line.basic" title="Line" defaultOpen>
        <LineFields value={lineDefaults} onChange={(change) => setLineDefaults((cur) => ({ ...cur, ...change }))} />
      </PanelSection>
    </FormatPanelShell>
  );
}

export function LineFormat({ ann, onUpdate }) {
  // The item stores the thickness as `strokeWidth`, the tool's defaults as `width`.
  const change = (patch) => { const { width, ...rest } = patch; onUpdate(ann.id, width !== undefined ? { ...rest, strokeWidth: width } : rest); };
  return (
    <FormatPanelShell title="Format — Line">
      <PanelSection id="line.basic" title="Line" defaultOpen hint="Drag a line's round end handle to move that end (hold Shift to snap to 0°, 45°, 90°). Drag the round knob above the line to turn it. Opacity and blend are in the Layers panel.">
        <LineFields value={ann} onChange={change} />
      </PanelSection>
    </FormatPanelShell>
  );
}
