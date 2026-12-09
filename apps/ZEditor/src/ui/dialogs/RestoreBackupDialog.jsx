// Project > Restore backup…: the copies ZEditor kept in this browser while you edited (io/autoBackup.js), newest first. Opening one replaces what is open now.

import { agoText, sizeText } from "../../model/backupPlan.js";
const { useEffect } = React;

export function RestoreBackupDialog({ open, backups, hasWork, onRestore, onDeleteAll, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);
  if (!open) return null;
  const now = Date.now();
  return (
    <div className="ze-modal-backdrop" onMouseDown={onClose}>
      <div className="ze-modal" role="dialog" aria-label="Restore backup" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ze-modal-head ze-modal-head--with-close">
          <span>Restore backup</span>
          <button type="button" className="ze-modal-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>×</button>
        </div>
        <div className="ze-modal-body">
          <p>While you edit, ZEditor keeps the last few copies of your project in this browser (on this device only; nothing is sent anywhere). Use one if a save went wrong or a tab was closed.</p>
          {backups.length === 0 ? (
            <p><strong>There are no backups yet.</strong> One is made a few seconds after you stop editing, and just before each Save.</p>
          ) : (
            <ul className="ze-backup-list">
              {backups.map((b) => (
                <li key={b.id}>
                  <div className="ze-backup-text">
                    <strong>{b.title}</strong>
                    <span>{agoText(b.savedAt, now)} · {b.pages} page{b.pages === 1 ? "" : "s"} · {sizeText(b.bytes)}</span>
                  </div>
                  <button type="button" className="ze-btn ze-btn-primary" onClick={() => onRestore(b.id)}>Open</button>
                </li>
              ))}
            </ul>
          )}
          {backups.length > 0 && hasWork && <p><strong>Open</strong> replaces what is open now. Save it first if you want to keep it.</p>}
          <div className="ze-modal-actions">
            {backups.length > 0 && <button type="button" className="ze-btn" onClick={onDeleteAll}>Delete all backups</button>}
            <button type="button" className="ze-btn" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
