// Project > Open from / Save to Google Drive…: optional, and nothing goes to Google until a button in here is pressed.
// Steps: paste your own Google client ID once, sign in (Google's own pop-up), then pick a file to open or a name to save under.
// Only the "ZineNow" folder on your Drive is used (the narrow drive.file permission: other files can't be seen).

import { getClientId, listProjects, returnAddress, setClientId, signIn, signedIn } from "../../../../../shared/js/googleDrive.js";
import { airplaneOn } from "../../../../../shared/js/airplane.js";
import { titleToFileName } from "../../model/documentTitle.js";
const { useState, useEffect } = React;

export function DriveDialog({ mode, onClose, project, title }) {
  const [clientId, setId] = useState("");
  const [editingId, setEditingId] = useState(false);
  const [rows, setRows] = useState(null); // null: not read yet
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!mode) return;
    setId(getClientId()); setEditingId(!getClientId()); setRows(null); setError(null); setConflict(false); setBusy(false);
    setName(project.driveFile ? project.driveFile.name : titleToFileName(title, ".znow"));
  }, [mode]);
  useEffect(() => {
    if (!mode) return undefined;
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [mode]);
  if (!mode) return null;

  const run = async (fn) => { setBusy(true); setError(null); try { await fn(); } catch (err) { setError(err.message || String(err)); } finally { setBusy(false); tick((n) => n + 1); } };
  const connect = () => run(async () => { setClientId(clientId); setEditingId(false); await signIn(); if (mode === "open") setRows(await listProjects()); });
  const refresh = () => run(async () => setRows(await listProjects()));
  const open = (row) => run(async () => { if (await project.openFromDrive(row)) onClose(); });
  const save = (how) => run(async () => {
    const r = await project.saveToDrive(name.trim() || titleToFileName(title, ".znow"), how);
    if (r === "saved") onClose(); else if (r === "changed") setConflict(true);
  });
  const isIn = signedIn();
  if (isIn && mode === "open" && rows === null && !busy && !error) refresh();

  return (
    <div className="ze-modal-backdrop" onMouseDown={onClose}>
      <div className="ze-modal" role="dialog" aria-label="Google Drive" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ze-modal-head ze-modal-head--with-close">
          <span>{mode === "open" ? "Open from Google Drive" : "Save to Google Drive"}</span>
          <button type="button" className="ze-modal-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>×</button>
        </div>
        <div className="ze-modal-body">
          {airplaneOn() ? <p><strong>Airplane Mode is on.</strong> Turn it off in the gear menu to use Google Drive.</p> : (
            <>
              <p>Optional. Only the <strong>ZineNow</strong> folder on your Drive is used; ZEditor cannot see your other files. Nothing is sent to Google until you press a button here.</p>
              {editingId ? (
                <>
                  <p>Paste a Google client ID (it stays in this browser; leave it empty to use the built-in one). To make your own, in Google Cloud: turn on the Drive API, then create an OAuth client of type <em>Web application</em> and add this as an allowed redirect address:</p>
                  <p><code>{returnAddress()}</code></p>
                  <input type="text" className="ze-input" style={{ width: "100%" }} placeholder="1234-abcd.apps.googleusercontent.com" value={clientId} onChange={(e) => setId(e.target.value)} />
                  <p><button type="button" className="ze-btn" disabled={busy} onClick={connect}>{busy ? "Waiting for Google…" : "Sign in with Google"}</button></p>
                </>
              ) : !isIn ? (
                <p>
                  <button type="button" className="ze-btn" disabled={busy} onClick={connect}>{busy ? "Waiting for Google…" : "Sign in with Google"}</button>{" "}
                  <button type="button" className="ze-btn" disabled={busy} onClick={() => setEditingId(true)}>Change client ID</button>
                </p>
              ) : mode === "open" ? (
                rows === null ? <p>Reading your ZineNow folder…</p> : rows.length === 0 ? <p><strong>The ZineNow folder is empty.</strong> Use Save to Google Drive first.</p> : (
                  <ul className="ze-backup-list">
                    {rows.map((r) => (
                      <li key={r.id}>
                        <div className="ze-backup-text"><strong>{r.name}</strong><span>saved {new Date(r.modifiedTime).toLocaleString()}</span></div>
                        <button type="button" className="ze-btn" disabled={busy} onClick={() => open(r)}>Open</button>
                      </li>
                    ))}
                  </ul>
                )
              ) : conflict ? (
                <>
                  <p><strong>This file changed on Google Drive</strong> since you opened or saved it here (maybe from another device). What now?</p>
                  <p>
                    <button type="button" className="ze-btn" disabled={busy} onClick={() => save("overwrite")}>Overwrite it</button>{" "}
                    <button type="button" className="ze-btn" disabled={busy} onClick={() => save("copy")}>Save as a copy</button>{" "}
                    <button type="button" className="ze-btn" disabled={busy} onClick={onClose}>Cancel</button>
                  </p>
                </>
              ) : (
                <>
                  <p>File name on Drive:</p>
                  <input type="text" className="ze-input" style={{ width: "100%" }} value={name} onChange={(e) => setName(e.target.value)} />
                  {project.driveFile ? <p>This project came from (or was last saved to) <strong>{project.driveFile.name}</strong> on Drive; saving goes back to it.</p> : null}
                  <p><button type="button" className="ze-btn" disabled={busy} onClick={() => save("auto")}>{busy ? "Saving…" : "Save"}</button>{" "}
                    {project.driveFile ? <button type="button" className="ze-btn" disabled={busy} onClick={() => save("copy")}>Save as a new file</button> : null}</p>
                  <p><small>System fonts are not put inside the Drive copy.</small></p>
                </>
              )}
              {error ? <p role="alert" style={{ color: "#b00020" }}>{error}</p> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
