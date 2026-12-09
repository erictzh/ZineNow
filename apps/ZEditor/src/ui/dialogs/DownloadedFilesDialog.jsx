// Project > Downloaded files…: what ZEditor keeps on this device after downloading it (AI models, Chinese fonts) and your automatic backups,
// with sizes and a Delete button for each. Deleting a download only means it is fetched again the next time it is needed.

import { GROUPS, deleteAllDownloads, listDownloads, mbText } from "../../io/downloadedFiles.js";
const { useState, useEffect } = React;

export function DownloadedFilesDialog({ open, onClose }) {
  const [rows, setRows] = useState(null); // null: still reading
  const [busy, setBusy] = useState(null); // id being deleted
  const [sure, setSure] = useState(false); // "Delete all downloads" asks twice
  const reload = async () => setRows(await listDownloads());
  useEffect(() => { if (open) { setRows(null); setSure(false); reload(); } }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);
  if (!open) return null;

  async function remove(row) { setBusy(row.id); try { await row.remove(); } finally { setBusy(null); await reload(); } }
  async function removeAll() {
    if (!sure) { setSure(true); return; }
    setBusy("all"); setSure(false);
    try { await deleteAllDownloads(rows); } finally { setBusy(null); await reload(); }
  }
  const total = (rows || []).reduce((n, r) => n + r.mb, 0);
  const downloads = (rows || []).filter((r) => r.group !== "Backups");

  return (
    <div className="ze-modal-backdrop" onMouseDown={onClose}>
      <div className="ze-modal" role="dialog" aria-label="Downloaded files" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ze-modal-head ze-modal-head--with-close">
          <span>Downloaded files</span>
          <button type="button" className="ze-modal-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>×</button>
        </div>
        <div className="ze-modal-body">
          <p>Files ZEditor downloaded and keeps on this device. Deleting one frees the space; it is simply downloaded again the next time it is needed.</p>
          {rows === null ? <p>Checking…</p> : rows.length === 0 ? (
            <p><strong>Nothing is downloaded.</strong> AI models and Chinese fonts appear here once you download them.</p>
          ) : (
            <>
              <p><strong>About {mbText(total)} in use.</strong></p>
              {GROUPS.map((g) => {
                const list = rows.filter((r) => r.group === g);
                if (!list.length) return null;
                return (
                  <div key={g}>
                    <div className="ze-dl-group">{g}</div>
                    <ul className="ze-backup-list">
                      {list.map((r) => (
                        <li key={r.id}>
                          <div className="ze-backup-text">
                            <strong>{r.name}</strong>
                            <span>{mbText(r.mb)} · {r.note}</span>
                          </div>
                          <button type="button" className="ze-btn" disabled={busy !== null} onClick={() => remove(r)}>{busy === r.id ? "Deleting…" : "Delete"}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </>
          )}
          <div className="ze-modal-actions">
            {downloads.length > 1 && <button type="button" className="ze-btn" disabled={busy !== null} onClick={removeAll}>{sure ? "Sure? Click again (backups stay)" : "Delete all downloads"}</button>}
            <button type="button" className="ze-btn" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
