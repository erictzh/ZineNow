// A QR code as a picture (PNG data URL). The squares come from qrcode-generator (MIT, Kazuhiko Arase), which does the encoding and the error
// correction; this file only DRAWS them: black squares on white with the standard 4-module quiet zone by default, or the look in `style`
// (model/qrStyle.js): the shape of the squares, the three big corner squares, colours, error-correction level and a logo in the middle. Text is
// encoded as UTF-8. Drawn big (16 px a module) so it stays sharp when scaled.

import qrcode from "qrcode-generator";
import { compactStyle, effectiveEc, normalizeStyle } from "../model/qrStyle.js";

qrcode.stringToBytes = (text) => Array.from(new TextEncoder().encode(text));
const cache = new Map();

// ---- logos: a picture is drawn only once it is loaded, so it is loaded first (loadQrLogo) and kept here.
const logos = new Map(); // data URL -> loaded image
export const qrLogoReady = (dataUrl) => !dataUrl || logos.has(dataUrl);
export function loadQrLogo(dataUrl) {
  if (!dataUrl || logos.has(dataUrl)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { logos.set(dataUrl, img); cache.clear(); resolve(true); };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
}

// One square of the code, in the shape asked for. `n`: which of its four sides touch another dark square (up, right, down, left), so rounded
// squares round only the corners that stand free and neighbours still join up.
function drawModule(ctx, shape, x, y, m, n) {
  if (shape === "dots") { ctx.beginPath(); ctx.arc(x + m / 2, y + m / 2, m * 0.5, 0, Math.PI * 2); ctx.fill(); return; }
  if (shape === "diamond") {
    const c = m / 2, r = m * 0.7;
    ctx.beginPath(); ctx.moveTo(x + c, y + c - r); ctx.lineTo(x + c + r, y + c); ctx.lineTo(x + c, y + c + r); ctx.lineTo(x + c - r, y + c); ctx.closePath(); ctx.fill(); return;
  }
  if (shape === "rounded") {
    const r = m * 0.45, free = (a, b) => (!a && !b ? r : 0);
    ctx.beginPath(); ctx.roundRect(x, y, m, m, [free(n.up, n.left), free(n.up, n.right), free(n.down, n.right), free(n.down, n.left)]); ctx.fill(); return;
  }
  ctx.fillRect(x, y, m, m);
}

// One of the three big corner squares: an outer ring (7 modules wide) and an inner block (3 wide), each in its own shape. (x, y): top left.
function drawFinder(ctx, outer, inner, x, y, m) {
  const ring = (inset, radius, shape) => {
    const size = (7 - 2 * inset) * m, left = x + inset * m, top = y + inset * m;
    if (shape === "circle") { ctx.moveTo(left + size, top + size / 2); ctx.arc(left + size / 2, top + size / 2, size / 2, 0, Math.PI * 2); }
    else ctx.roundRect(left, top, size, size, shape === "rounded" ? radius * m : 0);
  };
  ctx.beginPath(); ring(0, 1.9, outer); ring(1, 1.1, outer); ctx.fill("evenodd");
  const cx = x + 3.5 * m, cy = y + 3.5 * m;
  ctx.beginPath();
  if (inner === "dot") ctx.arc(cx, cy, 1.65 * m, 0, Math.PI * 2);
  else ctx.roundRect(x + 2 * m, y + 2 * m, 3 * m, 3 * m, inner === "rounded" ? 0.9 * m : 0);
  ctx.fill();
}

// { src, width, height }, or null when the text is too long for a QR code (at the error-correction level in use).
export function qrDataUrl(text, style, moduleSize = 16) {
  const s = normalizeStyle(style);
  const key = text + "\u0000" + moduleSize + "\u0000" + JSON.stringify(compactStyle(style) || {}) + (s.logo ? "\u0000" + s.logo.length + s.logo.slice(-20) + (logos.has(s.logo) ? "+" : "-") : "");
  if (cache.has(key)) return cache.get(key);
  let result = null;
  try {
    const qr = qrcode(0, effectiveEc(s));
    qr.addData(text, "Byte");
    qr.make();
    const count = qr.getModuleCount(), quiet = 4, m = moduleSize, size = (count + quiet * 2) * m;
    const canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (s.bg !== "transparent") { ctx.fillStyle = s.bg; ctx.fillRect(0, 0, size, size); }
    ctx.fillStyle = s.fg;
    const dark = (r, c) => r >= 0 && c >= 0 && r < count && c < count && qr.isDark(r, c);
    const inFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);
    for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) {
      if (!dark(row, col) || inFinder(row, col)) continue;
      drawModule(ctx, s.shape, (col + quiet) * m, (row + quiet) * m, m, { up: dark(row - 1, col) && !inFinder(row - 1, col), right: dark(row, col + 1) && !inFinder(row, col + 1), down: dark(row + 1, col) && !inFinder(row + 1, col), left: dark(row, col - 1) && !inFinder(row, col - 1) });
    }
    ctx.fillStyle = s.finderColor || s.fg;
    for (const [r, c] of [[0, 0], [0, count - 7], [count - 7, 0]]) drawFinder(ctx, s.finderOuter, s.finderInner, (c + quiet) * m, (r + quiet) * m, m);
    const logo = s.logo ? logos.get(s.logo) : null;
    if (logo) {
      const box = count * m * s.logoSize / 100, plate = box * 1.18, mid = size / 2;
      ctx.fillStyle = s.bg === "transparent" ? "#ffffff" : s.bg;
      ctx.beginPath(); ctx.roundRect(mid - plate / 2, mid - plate / 2, plate, plate, plate * 0.12); ctx.fill();
      const scale = Math.min(box / logo.naturalWidth, box / logo.naturalHeight);
      ctx.drawImage(logo, mid - logo.naturalWidth * scale / 2, mid - logo.naturalHeight * scale / 2, logo.naturalWidth * scale, logo.naturalHeight * scale);
    }
    result = { src: canvas.toDataURL("image/png"), width: size, height: size };
  } catch { result = null; }
  if (cache.size > 500) cache.clear();
  cache.set(key, result);
  return result;
}

// A grey square with "QR", for a QR picture that has no code yet (no text, or text with {{fields}} that only data can fill).
let placeholder = null;
export function qrPlaceholder() {
  if (placeholder) return placeholder;
  const size = 330, canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e3e3e3"; ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#9a9a9a"; ctx.lineWidth = 6; ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.fillStyle = "#777"; ctx.font = "bold 110px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("QR", size / 2, size / 2 + 6);
  placeholder = { src: canvas.toDataURL("image/png"), width: size, height: size };
  return placeholder;
}

// What to store on a picture item that is a QR code of `text` in `style`: the text, the style and the picture to show. Text with {{fields}} (or no
// text) shows the grey placeholder until data is merged; plain text shows its code right away, so a static QR works without any data.
export function qrPatch(text, style) {
  const t = String(text || "");
  const image = !t.trim() || t.includes("{{") ? qrPlaceholder() : qrDataUrl(t.trim(), style) || qrPlaceholder();
  return { qrText: t, qrStyle: compactStyle(style), src: image.src, naturalWidth: image.width, naturalHeight: image.height, cropX: undefined, cropY: undefined, cropW: undefined, cropH: undefined };
}
