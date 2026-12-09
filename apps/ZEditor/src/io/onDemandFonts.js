// Chinese (Simplified) fonts that are too big to ship with the app: each downloads the first time it is
// used, is registered with the browser (so the editor and the export canvas can draw it) and its file is
// kept for the PDF export (real text). The files are subsets: the ~7,700 characters of GB2312
// (everyday Simplified Chinese) plus Latin letters, digits and CJK punctuation. A rarer character falls
// back to the system font on screen, and keeps that text a picture in the PDF.

export const ON_DEMAND_FONTS = [
  { family: "Noto Sans SC", zh: "思源黑体", file: "NotoSansSC", weights: [400, 700], mb: 4.7, note: "clean sans-serif" },
  { family: "Noto Serif SC", zh: "思源宋体", file: "NotoSerifSC", weights: [400, 700], mb: 6.5, note: "Song/Ming-style serif" },
  { family: "LXGW WenKai", zh: "霞鹜文楷", file: "LXGWWenKai", weights: [400], mb: 3.5, note: "calligraphic Kai style" },
  { family: "Ma Shan Zheng", zh: "马善政", file: "MaShanZheng", weights: [400], mb: 5.5, note: "brush handwriting" },
];

const byName = new Map(ON_DEMAND_FONTS.map((f) => [f.family.toLowerCase(), f]));
const bytes = new Map();    // "family|400" -> ArrayBuffer
const loading = new Map();  // family -> Promise<boolean>
const ready = new Set();
const faces = new Map();    // family -> FontFace[] added to the page (so Delete can take them out again)
export const FONT_CACHE = "zinenow-zeditor-fonts"; // the downloaded files live in the Cache API, like the AI models, so they can be listed and deleted
const faceUrl = (def, w) => `fonts-cjk/${def.file}-${w}-normal.ttf`;

// One font file: from the saved copy if there is one, otherwise downloaded (and saved). Works without the Cache API too (nothing is kept).
async function faceData(url) {
  let cache = null;
  try { cache = await caches.open(FONT_CACHE); const hit = await cache.match(url); if (hit) return await hit.arrayBuffer(); } catch (err) { cache = null; }
  const res = await fetch(url);
  if (!res.ok) throw new Error("download failed");
  if (cache) { try { await cache.put(url, res.clone()); } catch (err) { /* storage full: still usable this session */ } }
  return res.arrayBuffer();
}    // families fully downloaded and registered

export const isOnDemandFont = (family) => byName.has((family || "").toLowerCase());
export const isOnDemandReady = (family) => ready.has((family || "").toLowerCase());

// The face a box needs: bold uses the 700 file when the family has one, otherwise the regular file doesn't stand in (so bold stays a picture).
function weightFor(def, bold) { return def.weights.includes(bold ? 700 : 400) ? (bold ? 700 : 400) : null; }

// Downloads and registers every face of the family. Resolves true when it is usable, false if the download failed.
export function ensureOnDemandFont(family) {
  const def = byName.get((family || "").toLowerCase());
  if (!def) return Promise.resolve(true);
  const key = def.family.toLowerCase();
  if (ready.has(key)) return Promise.resolve(true);
  if (!loading.has(key)) {
    loading.set(key, (async () => {
      try {
        for (const w of def.weights) {
          const data = await faceData(faceUrl(def, w));
          const face = new FontFace(def.family, data.slice(0), { weight: String(w), style: "normal" });
          await face.load();
          document.fonts.add(face);
          if (!faces.has(key)) faces.set(key, []);
          faces.get(key).push(face);
          bytes.set(`${key}|${w}`, data);
        }
        ready.add(key);
        return true;
      } catch (err) {
        return false;
      } finally {
        loading.delete(key);
      }
    })());
  }
  return loading.get(key);
}

// The font file for the PDF export (downloads the family first if needed), or null.
export async function onDemandBytes(family, bold, italic) {
  const def = byName.get((family || "").toLowerCase());
  if (!def || italic) return null;
  const w = weightFor(def, bold);
  if (w === null || !(await ensureOnDemandFont(family))) return null;
  return bytes.get(`${def.family.toLowerCase()}|${w}`) || null;
}

// Downloads the on-demand fonts the given pages use (text boxes), so they draw correctly. Returns the families that failed.
export async function ensureFontsForPages(pages) {
  const used = new Set();
  for (const p of pages || []) for (const a of p.annotations || []) {
    if (a.type === "text" && isOnDemandFont(a.fontFamily)) used.add(a.fontFamily);
    for (const r of a.colorRuns || []) if (r.fontFamily && isOnDemandFont(r.fontFamily)) used.add(r.fontFamily);
  }
  const failed = [];
  for (const f of used) if (!(await ensureOnDemandFont(f))) failed.push(f);
  return failed;
}

// Which Chinese fonts are saved on this device: [{ family, zh, mb, note, saved }].
export async function onDemandStatus() {
  let cache = null;
  try { cache = await caches.open(FONT_CACHE); } catch (err) { /* no Cache API: nothing is kept between visits */ }
  const out = [];
  for (const def of ON_DEMAND_FONTS) {
    let saved = false;
    if (cache) { saved = true; for (const w of def.weights) if (!(await cache.match(faceUrl(def, w)))) saved = false; }
    out.push({ family: def.family, zh: def.zh, mb: def.mb, note: def.note, saved: saved || ready.has(def.family.toLowerCase()) && !cache });
  }
  return out;
}

// Deletes a downloaded Chinese font from this device (every cache that may hold it, including the offline copy the app's service worker keeps).
// Text already using it falls back to a system Chinese font until it is downloaded again (picking the font or opening/exporting the project does that).
export async function deleteOnDemandFont(family) {
  const def = byName.get((family || "").toLowerCase());
  if (!def) return;
  const key = def.family.toLowerCase();
  for (const face of faces.get(key) || []) document.fonts.delete(face);
  faces.delete(key);
  ready.delete(key);
  for (const w of def.weights) bytes.delete(`${key}|${w}`);
  try {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) if (req.url.includes(`/fonts-cjk/${def.file}-`)) await cache.delete(req);
    }
  } catch (err) { /* nothing more to delete */ }
}
