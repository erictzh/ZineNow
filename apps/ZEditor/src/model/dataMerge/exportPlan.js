// Planning big record exports: split the records into parts (so a tablet never holds them all in memory) and name the files.
// `perPart` is how many records go in one zip or one print PDF.

// [[0..perPart-1], [perPart..], ...] for `count` records.
export function partRanges(count, perPart) {
  const size = Math.max(1, Math.floor(perPart) || 1);
  const parts = [];
  for (let from = 0; from < count; from += size) parts.push({ from, to: Math.min(count, from + size) });
  return parts;
}

// "Receipts - zip 03 of 20.zip": the part number is padded so the files sort in order.
export function partFileName(title, kind, part, total, ext) {
  const pad = String(total).length;
  return `${title} - ${kind} ${String(part).padStart(pad, "0")} of ${total}${ext}`;
}

// A record's file name for a picture format: the name without .pdf, plus " p2" for later pages when it has several, plus the extension.
export function pictureNames(pdfName, pageCount, ext) {
  const stem = pdfName.replace(/\.pdf$/i, "");
  if (pageCount <= 1) return [stem + ext];
  return Array.from({ length: pageCount }, (_, i) => `${stem} p${i + 1}${ext}`);
}

// The part to start from, clamped into 1..total (a "start at part" box that holds nonsense starts at 1).
export function startPartOf(value, total) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 && n <= total ? n : 1;
}

// A rough time left, in words, from how long `done` of `total` units took so far. null until there is something to go on.
export function timeLeftText(done, total, elapsedMs) {
  if (done < 2 || elapsedMs <= 0 || done >= total) return null;
  const sec = Math.round((elapsedMs / done) * (total - done) / 1000);
  if (sec < 90) return "about " + Math.max(10, Math.round(sec / 10) * 10) + " s left";
  return "about " + Math.round(sec / 60) + " min left";
}
