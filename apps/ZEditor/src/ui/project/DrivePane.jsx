// The Google Drive part of the Project panel (Open and Save sections): optional, and nothing goes to Google until a button in here is pressed.
// Steps: paste your own Google client ID once (or use the built-in one), sign in (Google's own pop-up), then pick a file to open or a name to
// save under. Only the "ZineNow" folder on the person's Drive is used (the narrow drive.file permission: other files can't be seen).
// `mode`: "open" lists the files; "save" asks for a name. `onDone` runs after a file was opened or saved (the panel closes).

import { getClientId, listProjects, returnAddress, setClientId, signIn, signedIn } from "../../../../../shared/js/googleDrive.js";
import { airplaneOn } from "../../../../../shared/js/airplane.js";
import { titleToFileName } from "../../model/documentTitle.js";
const { useState, useEffect } = React;

export function DrivePane({ mode, project, title, onDone }) {
  const [clientId, setId] = useState("");
  const [editingId, setEditingId] = useState(false);
  const [rows, setRows] = useState(null); // null: not read yet
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    setId(getClientId()); setEditingId(!getClientId()); setRows(null); setError(null); setConflict(false); setBusy(false);
    setName(project.driveFile ? project.driveFile.name : titleToFileName(title, ".znow"));
  }, [mode]);

  if (airplaneOn()) return <p className="zn-spd-note"><strong>Airplane Mode is on.</strong> Turn it off in the gear menu to use Google Drive.</p>;

  const run = async (fn) => { setBusy(true); setError(null); try { await fn(); } catch (err) { setError(err.message || String(err)); } finally { setBusy(false); tick((n) => n + 1); } };
  const connect = () => run(async () => { setClientId(clientId); setEditingId(false); await signIn(); if (mode === "open") setRows(await listProjects()); });
  const refresh = () => run(async () => setRows(await listProjects()));
  const open = (row) => run(async () => { if (await project.openFromDrive(row)) onDone(); });
  const save = (how) => run(async () => {
    const r = await project.saveToDrive(name.trim() || titleToFileName(title, ".znow"), how);
    if (r === "saved") onDone(); else if (r === "changed") setConflict(true);
  });
  const isIn = signedIn();
  if (isIn && mode === "open" && rows === null && !busy && !error) refresh();

  return (
    <div className="ze-drive-pane">
      <p className="zn-spd-note" style={{ marginTop: 0 }}>Optional. Only the <strong>ZineNow</strong> folder on your Drive is used; ZEditor cannot see your other files. Nothing is sent to Google until you press a button here.</p>
      {editingId ? (
        <>
          <p className="zn-spd-note">Paste a Google client ID (it stays in this browser; leave it empty to use the built-in one). To make your own, in Google Cloud: turn on the Drive API, then create an OAuth client of type <em>Web application</em> and add this as an allowed redirect address:</p>
          <p className="zn-spd-note"><code>{returnAddress()}</code></p>
          <input type="text" className="ze-input" style={{ width: "100%" }} placeholder="1234-abcd.apps.googleusercontent.com" value={clientId} onChange={(e) => setId(e.target.value)} />
          <p><button type="button" className="ze-btn" disabled={busy} onClick={connect}>{busy ? "Waiting for Google…" : "Sign in with Google"}</button></p>
        </>
      ) : !isIn ? (
        <p>
          <button type="button" className="ze-btn" disabled={busy} onClick={connect}>{busy ? "Waiting for Google…" : "Sign in with Google"}</button>{" "}
          <button type="button" className="ze-btn" disabled={busy} onClick={() => setEditingId(true)}>Change client ID</button>
        </p>
      ) : mode === "open" ? (
        rows === null ? <p className="zn-spd-note">Reading your ZineNow folder…</p> : rows.length === 0 ? <p className="zn-spd-note"><strong>The ZineNow folder is empty.</strong> Use Save to Google Drive first.</p> : (
          <ul className="ze-recent-list">
            {rows.map((r) => (
              <li key={r.id}>
                <span className="ze-recent-name">{r.name}</span>
                <span className="ze-recent-meta">saved {new Date(r.modifiedTime).toLocaleString()}</span>
                <button type="button" className="ze-btn" disabled={busy} onClick={() => open(r)}>Open</button>
              </li>
            ))}
          </ul>
        )
      ) : conflict ? (
        <>
          <p className="zn-spd-note"><strong>This file changed on Google Drive</strong> since you opened or saved it here (maybe from another device). What now?</p>
          <p>
            <button type="button" className="ze-btn" disabled={busy} onClick={() => save("overwrite")}>Overwrite it</button>{" "}
            <button type="button" className="ze-btn" disabled={busy} onClick={() => save("copy")}>Save as a copy</button>{" "}
            <button type="button" className="ze-btn" disabled={busy} onClick={() => setConflict(false)}>Cancel</button>
          </p>
        </>
      ) : (
        <>
          <p className="zn-spd-note">File name on Drive:</p>
          <input type="text" className="ze-input" style={{ width: "100%", maxWidth: 460 }} value={name} onChange={(e) => setName(e.target.value)} />
          {project.driveFile ? <p className="zn-spd-note">This project came from (or was last saved to) <strong>{project.driveFile.name}</strong> on Drive; saving goes back to it.</p> : null}
          <p><button type="button" className="ze-btn" disabled={busy} onClick={() => save("auto")}>{busy ? "Saving…" : "Save"}</button>{" "}
            {project.driveFile ? <button type="button" className="ze-btn" disabled={busy} onClick={() => save("copy")}>Save as a new file</button> : null}</p>
          <p className="zn-spd-note">System fonts are not put inside the Drive copy.</p>
        </>
      )}
      {error ? <p role="alert" style={{ color: "#ff8a7a" }}>{error}</p> : null}
    </div>
  );
}
