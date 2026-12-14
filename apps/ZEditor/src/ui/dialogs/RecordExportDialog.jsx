// Data panel: Export each record as its own PDF. The file name pattern uses {{fields}}; the files go into a zip, or (Chrome and Edge) into a folder.

import { shareAvailable } from "../../../../../shared/js/share.js";
const { useEffect } = React;

export function RecordExportDialog({ open, onClose, merge, view }) {
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);
  if (!open) return null;
  const pages = merge.exportGroups.reduce((n, g) => n + g.pageIndices.length, 0);
  const canFolder = typeof window.showDirectoryPicker === "function";
  return (
    <div className="ze-modal-backdrop" onMouseDown={onClose}>
      <div className="ze-modal" role="dialog" aria-label="Export each record" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ze-modal-head ze-modal-head--with-close">
          <span>Export each record</span>
          <button type="button" className="ze-modal-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>×</button>
        </div>
        <div className="ze-modal-body">
          <p>{merge.exportGroups.length} record{merge.exportGroups.length === 1 ? "" : "s"}, {pages} page{pages === 1 ? "" : "s"}. Big jobs are made and saved a part at a time, so they stay light on memory.</p>

          <div className="ze-dl-group">One file for each record</div>
          <label className="ze-data-row">Type{" "}
            <select value={merge.exportFormat} disabled={merge.exporting} onChange={(e) => merge.setExportFormat(e.target.value)}>
              <option value="pdf">PDF</option>
              <option value="png">PNG picture (transparent paper)</option>
              <option value="jpg">JPG picture</option>
            </select>
          </label>
          <label className="ze-data-row">File name{" "}
            <input type="text" value={view.dataExportPattern} placeholder={merge.exportPattern} disabled={merge.exporting} onChange={(e) => view.setDataExportPattern(e.target.value)} />
          </label>
          <p className="ze-data-help">Put {"{{column}}"} where a value goes, for example {"{{id}} {{last name}}"}. Change it any time; names that come out the same get a number. A record with several pages gets p1, p2… in picture types. The first files would be called:</p>
          <ul className="ze-data-help">{merge.exportNames.slice(0, 3).map((n, i) => <li key={i}>{n.replace(/\.pdf$/i, merge.exportFormat === "pdf" ? ".pdf" : merge.exportFormat === "png" ? ".png" : ".jpg")}</li>)}{merge.exportNames.length > 3 && <li>…</li>}</ul>
          <label className="ze-data-row">Records per zip{" "}
            <input type="number" min="1" value={merge.perZip} disabled={merge.exporting} onChange={(e) => merge.setPerZip(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <div className="ze-modal-actions">
            <button type="button" className="ze-btn ze-btn-primary" disabled={merge.exporting} onClick={() => merge.exportRecords("zip")}>Save as zips</button>
            {canFolder && <button type="button" className="ze-btn" disabled={merge.exporting} onClick={() => merge.exportRecords("folder")}>Save to a folder…</button>}
            {shareAvailable() && <button type="button" className="ze-btn" disabled={merge.exporting} onClick={() => merge.exportRecords("share")}>Share zips…</button>}
          </div>

          <div className="ze-dl-group">Print PDFs</div>
          <label className="ze-data-row">Records per PDF{" "}
            <input type="number" min="1" value={merge.perPrint} disabled={merge.exporting} onChange={(e) => merge.setPerPrint(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <p className="ze-data-help">{merge.exportGroups.length} records make {Math.ceil(merge.exportGroups.length / Math.max(1, merge.perPrint))} print PDF{Math.ceil(merge.exportGroups.length / Math.max(1, merge.perPrint)) === 1 ? "" : "s"}, saved one after another (the browser may ask to allow several downloads).</p>
          <div className="ze-modal-actions">
            <button type="button" className="ze-btn ze-btn-primary" disabled={merge.exporting} onClick={() => merge.exportPrint("download")}>Make print PDFs</button>
            {canFolder && <button type="button" className="ze-btn" disabled={merge.exporting} onClick={() => merge.exportPrint("folder")}>Save to a folder…</button>}
            {shareAvailable() && <button type="button" className="ze-btn" disabled={merge.exporting} onClick={() => merge.exportPrint("share")}>Share print PDFs…</button>}
          </div>

          <label className="ze-data-row">Start at part{" "}
            <input type="number" min="1" value={merge.startPart} placeholder="1" disabled={merge.exporting} onChange={(e) => merge.setStartPart(e.target.value)} />
          </label>
          <p className="ze-data-help">To carry on after a stop, or a crash, put the part number you stopped at (it applies to the zips or the print PDFs, whichever you run). Leave empty to start from the first.</p>
          {merge.spaceWarning && (
            <div role="alert">
              <p className="ze-data-note">{merge.spaceWarning.text}</p>
              <div className="ze-modal-actions">
                <button type="button" className="ze-btn" onClick={merge.closeSpaceWarning}>Cancel</button>
                <button type="button" className="ze-btn ze-btn-primary" onClick={merge.spaceWarning.go}>Continue anyway</button>
              </div>
            </div>
          )}
          {merge.exporting && <div className="ze-modal-actions"><button type="button" className="ze-btn" onClick={merge.cancelExport}>Stop</button></div>}
          {!canFolder && <p className="ze-data-help">Saving into a folder needs Chrome or Edge on a computer; here, the zips and downloads are the way.</p>}
          {merge.message && <p className="ze-data-note" role="status">{merge.message}</p>}
        </div>
      </div>
    </div>
  );
}
