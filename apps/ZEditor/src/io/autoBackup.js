// Automatic backups of the open project, kept in the browser (IndexedDB) on this device only. They are a safety net for a save that failed or a
// tab that was closed: the newest few copies (model/backupPlan.js). Nothing here is sent anywhere.
// Every call is safe to ignore on failure: a private window or full storage just means no backup.

import { planBackup } from "../model/backupPlan.js";

const DB_NAME = "zeditor-backup";
const STORE = "backups";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run(mode, action) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const result = action(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(result && result.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  }));
}

// What there is, newest first, without the (big) project text: [{ id, savedAt, title, pages, bytes }].
export async function listBackups() {
  try {
    const all = (await run("readonly", (store) => store.getAll())) || [];
    return all.map(({ id, savedAt, title, pages, bytes, selectedIdx }) => ({ id, savedAt, title, pages, bytes, selectedIdx })).sort((a, b) => b.savedAt - a.savedAt);
  } catch { return []; }
}

// Keeps a copy: { json, title, pages (count), selectedIdx }. Replaces the newest one if it is recent, otherwise adds one and drops the oldest.
export async function saveBackup({ json, title, pages, selectedIdx }) {
  if (!json) return false; // never keep an empty backup
  try {
    const plan = planBackup(await listBackups(), Date.now());
    await run("readwrite", (store) => {
      for (const id of plan.dropIds) store.delete(id);
      const entry = { json, title: title || "Untitled", pages, selectedIdx, bytes: json.length, savedAt: Date.now() };
      if (plan.replaceId !== null) entry.id = plan.replaceId;
      return store.put(entry);
    });
    return true;
  } catch { return false; }
}

export async function readBackup(id) {
  try { return (await run("readonly", (store) => store.get(id))) || null; } catch { return null; }
}

export async function clearBackups() {
  try { await run("readwrite", (store) => store.clear()); return true; } catch { return false; }
}
