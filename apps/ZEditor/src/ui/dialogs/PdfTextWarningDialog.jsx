// Shown before Export PDF / Send to ZineArranger when some text would be a picture, not selectable text.

export function PdfTextWarningDialog({ warning, onCancel }) {
  if (!warning) return null;
  return (
    <div className="ze-modal-backdrop" onMouseDown={onCancel}>
      <div className="ze-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ze-modal-head">Some text won't be selectable</div>
        <div className="ze-modal-body">
          <p className="ze-format-hint" style={{ margin: 0 }}>{warning.message}</p>
          <p className="ze-format-hint" style={{ margin: "8px 0 0" }}>It will look the same, but can't be highlighted or copied in the PDF.</p>
        </div>
        <div className="ze-modal-actions">
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="button" className="btn-solid" onClick={warning.proceed}>Export anyway</button>
        </div>
      </div>
    </div>
  );
}
