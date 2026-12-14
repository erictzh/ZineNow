// Google Drive for the ZineNow apps: optional, and only ever used when the person picks "Open from Google Drive" or "Save to Google Drive".
// Nothing here runs at start-up and nothing is sent anywhere until then.
//
// Privacy shape: the app asks for the narrow `drive.file` permission only, so it can see just the files it made itself (kept in one
// folder called "ZineNow"), never the rest of the Drive. The sign-in token is kept in memory only (gone on reload, about an hour long).
// The person makes their own Google Cloud "client ID" (Drive API on, a Web application client, this site's address as an allowed
// redirect) and pastes it in once; it is kept in this browser.
// Sign-in is Google's own pop-up window; it returns to drive-return.html next to the app, which hands the token back and closes.

import { airplaneOn, airplaneNote } from "./airplane.js";

export const DRIVE_CLIENT_KEY = "zinenow.drive.clientId";
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const DRIVE_FOLDER = "ZineNow";
const API = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

// ZineNow's own client ID, built in so Drive is one button. A client ID is not a secret (it only works for the addresses listed with Google);
// "Change client ID" in the Drive window still lets someone use their own.
export const DEFAULT_CLIENT_ID = "725669428992-nm0v46ts5jvij8aeba6lfq8klkfb4d1h.apps.googleusercontent.com";
export function getClientId() { try { return localStorage.getItem(DRIVE_CLIENT_KEY) || DEFAULT_CLIENT_ID; } catch (err) { return DEFAULT_CLIENT_ID; } }
export function setClientId(id) { try { const v = String(id || "").trim(); if (v) localStorage.setItem(DRIVE_CLIENT_KEY, v); else localStorage.removeItem(DRIVE_CLIENT_KEY); } catch (err) { /* blocked storage */ } }
// Where Google sends the person back to: the return page beside the app. This exact address must be listed in the client's redirect URIs.
export function returnAddress(base = location.href) { return new URL("drive-return.html", base).href; }

// The address of Google's sign-in page. Pure, for tests.
export function signInUrl(clientId, redirect, state) {
  const p = new URLSearchParams({ client_id: clientId, redirect_uri: redirect, response_type: "token", scope: DRIVE_SCOPE, include_granted_scopes: "true", prompt: "select_account", state });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + p.toString();
}
// Reads the token out of the return address' "#access_token=…&state=…". Pure, for tests. null if it holds no token.
export function parseReturn(hash) {
  const p = new URLSearchParams(String(hash || "").replace(/^#/, ""));
  if (p.get("error")) return { error: p.get("error") };
  if (!p.get("access_token")) return null;
  return { token: p.get("access_token"), expiresIn: Number(p.get("expires_in")) || 3600, state: p.get("state") || "" };
}

// Have the files on Drive changed since this copy was opened or last saved? `known`: { modifiedTime } kept from then; `remote`: Drive's now.
// "same" (safe to overwrite), "changed" (somebody, maybe this person on the other device, saved since: ask first) or "gone".
export function driveConflict(known, remote) {
  if (!remote) return "gone";
  if (!known || !known.modifiedTime) return "changed";
  return Date.parse(remote.modifiedTime) === Date.parse(known.modifiedTime) ? "same" : "changed";
}

let token = null; // { value, until }
export function signedIn() { return Boolean(token && token.until > Date.now() + 30000); }
export function signOut() { token = null; }

function guard() {
  if (airplaneOn()) throw new Error(airplaneNote() || "Airplane Mode is on. Turn it off in the gear menu to use Google Drive.");
}

// Opens Google's sign-in pop-up (must be called from a click). Resolves once signed in.
export function signIn() {
  guard();
  const id = getClientId();
  if (!id) return Promise.reject(new Error("Paste your Google client ID first."));
  const state = Math.random().toString(36).slice(2);
  const win = window.open(signInUrl(id, returnAddress(), state), "zinenow-drive", "width=480,height=640");
  if (!win) return Promise.reject(new Error("The sign-in window was blocked. Allow pop-ups for this site and try again."));
  return new Promise((resolve, reject) => {
    const done = (fn, v) => { window.removeEventListener("message", on); clearInterval(timer); fn(v); };
    const on = (e) => {
      if (e.origin !== location.origin || !e.data || e.data.type !== "zinenow-drive-token") return;
      const r = parseReturn(e.data.hash);
      if (!r || r.error) return done(reject, new Error(r && r.error === "access_denied" ? "Sign-in was cancelled." : "Google did not sign you in" + (r && r.error ? " (" + r.error + ")" : "") + "."));
      if (r.state !== state) return done(reject, new Error("The sign-in answer did not match. Try again."));
      token = { value: r.token, until: Date.now() + r.expiresIn * 1000 };
      done(resolve);
    };
    window.addEventListener("message", on);
    const timer = setInterval(() => { if (win.closed) done(reject, new Error("Sign-in was cancelled.")); }, 600);
  });
}

async function call(url, init = {}) {
  guard();
  if (!signedIn()) throw new Error("Not signed in to Google.");
  const res = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: "Bearer " + token.value } });
  if (res.status === 401) { token = null; throw new Error("The Google sign-in ran out. Sign in again."); }
  if (!res.ok) {
    let detail = ""; try { detail = (await res.json()).error.message; } catch (err) { /* no detail */ }
    throw new Error("Google Drive said no (" + res.status + (detail ? ": " + detail : "") + ").");
  }
  return res;
}
const q = (s) => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";

// The "ZineNow" folder's id (made the first time).
async function folderId() {
  const found = await (await call(API + "?fields=files(id)&q=" + encodeURIComponent("name = " + q(DRIVE_FOLDER) + " and mimeType = 'application/vnd.google-apps.folder' and trashed = false"))).json();
  if (found.files && found.files.length) return found.files[0].id;
  const made = await (await call(API + "?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: DRIVE_FOLDER, mimeType: "application/vnd.google-apps.folder" }) })).json();
  return made.id;
}

// The project files in the ZineNow folder, newest first: [{ id, name, modifiedTime, size }].
export async function listProjects() {
  const dir = await folderId();
  const r = await (await call(API + "?orderBy=modifiedTime desc&pageSize=100&fields=files(id,name,modifiedTime,size)&q=" + encodeURIComponent(q(dir) + " in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'"))).json();
  return r.files || [];
}
export async function getInfo(id) {
  try { return await (await call(API + "/" + encodeURIComponent(id) + "?fields=id,name,modifiedTime,trashed")).json().then((f) => (f.trashed ? null : f)); }
  catch (err) { if (/\(404/.test(err.message)) return null; throw err; }
}
export async function readProject(id) {
  const info = await getInfo(id);
  if (!info) throw new Error("That file is no longer on Google Drive.");
  const text = await (await call(API + "/" + encodeURIComponent(id) + "?alt=media")).text();
  return { text, info };
}
// Saves `text` as `name`: a new file in the ZineNow folder, or (with `id`) over that file. Returns { id, name, modifiedTime }.
export async function writeProject(name, text, id) {
  const meta = id ? { name } : { name, parents: [await folderId()] };
  const boundary = "zinenow" + Math.random().toString(36).slice(2);
  const body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta)
    + "\r\n--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" + text + "\r\n--" + boundary + "--";
  const url = (id ? UPLOAD + "/" + encodeURIComponent(id) : UPLOAD) + "?uploadType=multipart&fields=id,name,modifiedTime";
  return (await call(url, { method: id ? "PATCH" : "POST", headers: { "Content-Type": "multipart/related; boundary=" + boundary }, body })).json();
}
