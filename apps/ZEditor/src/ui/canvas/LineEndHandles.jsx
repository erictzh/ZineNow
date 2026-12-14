// A selected line's two end handles: drag one to move that end of the line (the other end stays put). Hold Shift to snap to 0°, 45° or 90°.

import { snapLineEnd } from "../../model/lineStyles.js";
import { dragDeltaFrom, trackPointerDrag } from "../pointer.js";

// The line to give handles to: the only selected item, a line, unlocked and visible, with the Select tool. null otherwise.
export function lineForHandles({ tool, annotations, selectedAnnId, selectedAnnIds, editingAnnId }) {
  if (tool !== "select" || editingAnnId || selectedAnnIds.length > 0) return null;
  const a = annotations.find((x) => x.id === selectedAnnId);
  return a && a.type === "stroke" && a.tool === "line" && !a.hidden && !a.locked ? a : null;
}

export function LineEndHandles({ ann, zoom, onUpdate }) {
  function press(index, e) {
    e.preventDefault();
    e.stopPropagation();
    const original = ann.points, other = original[1 - index];
    const delta = dragDeltaFrom(e, zoom);
    trackPointerDrag((ev) => {
      const { dx, dy } = delta(ev);
      let moved = [original[index][0] + dx, original[index][1] + dy];
      if (ev.shiftKey) moved = snapLineEnd(other, moved);
      onUpdate(ann.id, { points: index === 0 ? [moved, other] : [other, moved] });
    });
  }
  return (
    <React.Fragment>
      {ann.points.map((p, i) => (
        <div key={i} className="ze-line-end" data-line-end={i} title={(i === 0 ? "Start" : "End") + " of the line: drag to move it (hold Shift to snap)"} style={{ left: p[0], top: p[1] }} onMouseDown={(e) => press(i, e)} />
      ))}
    </React.Fragment>
  );
}
