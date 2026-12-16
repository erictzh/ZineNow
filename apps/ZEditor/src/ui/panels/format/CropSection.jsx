// The Crop section of the image Format panel: a small preview of the part of the picture that is kept, a status line,
// and buttons that change with the state (Crop picture / Done + Cancel / Edit crop + Reset). Nothing here is a checkbox,
// so nothing can be thrown away by a stray tick. Cancel puts the picture back exactly as it was when cropping began.

import { angleOf } from "../../../model/controls.js";
import { cropResetPatch } from "../../../render/bake.js";
import { PanelSection } from "../../controls/PanelSection.jsx";
const { useRef } = React;

const KEYS = ["x", "y", "width", "height", "cropX", "cropY", "cropW", "cropH"];
const round = (n) => Math.round(n);

// The kept part, in the picture's own pixels (the whole picture when it isn't cropped).
export function cropBox(ann) {
  const nw = ann.naturalWidth || ann.width, nh = ann.naturalHeight || ann.height;
  if (ann.cropW == null) return { x: 0, y: 0, w: nw, h: nh, nw, nh, cropped: false };
  const x = ann.cropX || 0, y = ann.cropY || 0, w = ann.cropW, h = ann.cropH || nh;
  return { x, y, w, h, nw, nh, cropped: Boolean(x || y || w !== nw || h !== nh) };
}

export function CropSection({ ann, patch, cropping, onToggleCrop }) {
  const before = useRef(null); // the picture as it was when cropping began, for Cancel
  const box = cropBox(ann);
  const rotated = Boolean(angleOf(ann));
  const blocked = rotated && !cropping && !box.cropped;
  const start = () => { before.current = Object.fromEntries(KEYS.map((k) => [k, ann[k]])); onToggleCrop(ann.id); };
  const done = () => onToggleCrop(ann.id);
  const cancel = () => { if (before.current) patch(before.current); onToggleCrop(ann.id); };
  const reset = () => patch(cropResetPatch(ann));
  const status = cropping ? "Cropping…" : box.cropped ? "Cropped" : "Whole picture";
  const size = round(box.w) + " × " + round(box.h) + (box.cropped ? " of " + round(box.nw) + " × " + round(box.nh) : "");
  const frame = box.cropped || cropping ? { left: (box.x / box.nw) * 100 + "%", top: (box.y / box.nh) * 100 + "%", width: (box.w / box.nw) * 100 + "%", height: (box.h / box.nh) * 100 + "%" } : null;
  return (
    <PanelSection
      id="image.crop"
      title="Crop"
      defaultOpen
      summary={status}
      hint="While cropping: drag inside the window to reposition the photo, drag a handle to resize the crop (hold Shift to keep its proportions). Set the rotation to 0° to crop."
    >
      <div className="ze-crop-card">
        <div className="ze-crop-mid">
          <div className={"ze-crop-thumb" + (frame ? " is-dim" : "")} style={{ aspectRatio: box.nw + " / " + box.nh }}>
            {ann.src && <img src={ann.src} alt="" draggable={false} />}
            {frame && <i style={frame} />}
          </div>
          <div className="ze-crop-info"><b>{status}</b><small>{size}</small></div>
        </div>
        {blocked && <div className="ze-crop-note">Set the rotation to 0° to crop.</div>}
        <div className="ze-crop-btns">
          {cropping ? (
            <>
              <button type="button" className="ze-format-toggle active" onClick={done}>Done</button>
              <button type="button" className="ze-format-toggle" onClick={cancel}>Cancel</button>
            </>
          ) : box.cropped ? (
            <>
              <button type="button" className="ze-format-toggle" disabled={rotated} onClick={start}>Edit crop</button>
              <button type="button" className="ze-format-toggle" onClick={reset}>Reset</button>
            </>
          ) : (
            <button type="button" className="ze-format-toggle active" disabled={blocked} onClick={start}>Crop picture</button>
          )}
        </div>
      </div>
    </PanelSection>
  );
}
