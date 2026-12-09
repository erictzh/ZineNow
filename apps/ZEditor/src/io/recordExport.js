// Exporting every record of a data merge as its own file (a PDF, PNG or JPG), and as print PDFs of many records each.
// Both work part by part (model/dataMerge/exportPlan.js): a part is built, saved and let go before the next begins, so memory
// stays flat however many records there are. The caller gives the drawing and saving functions, so this stays free of React.

import { partFileName, partRanges, pictureNames, startPartOf, timeLeftText } from "../model/dataMerge/exportPlan.js";
import { makeZip } from "./zipWriter.js";

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// One file per record. `groups`: [{ pageIndices }]; `names`: the PDF names (record names), `format`: "pdf" | "png" | "jpg".
// `target`: "zip" (a zip per `perZip` records) or "folder" (files written straight into `folder`, a directory handle).
// `io`: { pdfFor(group) -> bytes, imageFor(pageIdx, format) -> Blob, saveZip(bytes, fileName) -> "cancelled" | other, writeToFolder(folder, name, blob), say(text), cancelled() }.
// Resolves { made, stoppedAtPart, total }: `stoppedAtPart` is the part to start again from when it was stopped.
export async function exportRecordFiles({ groups, names, format, target, folder, perZip, startPart, title, io }) {
  const ext = format === "pdf" ? ".pdf" : format === "png" ? ".png" : ".jpg";
  const parts = target === "zip" ? partRanges(groups.length, perZip) : [{ from: 0, to: groups.length }];
  const first = target === "zip" ? startPartOf(startPart, parts.length) : 1;
  const started = Date.now();
  let made = 0;
  for (let p = first - 1; p < parts.length; p++) {
    const files = [];
    for (let i = parts[p].from; i < parts[p].to; i++) {
      if (io.cancelled()) return { made, stoppedAtPart: target === "zip" ? p + 1 : null, total: parts.length };
      const left = timeLeftText(made, groups.length - parts[first - 1].from, Date.now() - started);
      io.say(`Record ${i + 1} of ${groups.length}` + (parts.length > 1 ? ` (part ${p + 1} of ${parts.length})` : "") + (left ? " · " + left : "") + "…");
      const out = [];
      if (format === "pdf") out.push({ name: names[i], data: new Uint8Array(await io.pdfFor(groups[i])) });
      else {
        const pics = pictureNames(names[i], groups[i].pageIndices.length, ext);
        for (let k = 0; k < pics.length; k++) out.push({ name: pics[k], data: new Uint8Array(await (await io.imageFor(groups[i].pageIndices[k], format)).arrayBuffer()) });
      }
      for (const f of out) {
        if (target === "folder") await io.writeToFolder(folder, f.name, new Blob([f.data]));
        else files.push(f);
      }
      made++;
    }
    if (target === "zip") {
      io.say(`Saving part ${p + 1} of ${parts.length}…`);
      const saved = await io.saveZip(makeZip(files), partFileName(title, "records", p + 1, parts.length, ".zip"));
      if (saved === "cancelled") return { made, stoppedAtPart: p + 1, total: parts.length };
      files.length = 0;
      await pause(300); // lets the browser finish one download before the next
    }
  }
  return { made, stoppedAtPart: null, total: parts.length };
}

// Print PDFs: `perFile` records (all their pages) per PDF, saved one after another.
// `io`: { pdfForPages(pageIndices) -> bytes, saveFile(bytes, fileName) -> "cancelled" | other, say(text), cancelled() }. `folder`: optional directory handle.
export async function exportPrintPdfs({ groups, perFile, startPart, title, folder, io }) {
  const parts = partRanges(groups.length, perFile);
  const first = startPartOf(startPart, parts.length);
  let made = 0;
  for (let p = first - 1; p < parts.length; p++) {
    if (io.cancelled()) return { made, stoppedAtPart: p + 1, total: parts.length };
    io.say(`Building print PDF ${p + 1} of ${parts.length} (records ${parts[p].from + 1}–${parts[p].to})…`);
    const pageIndices = groups.slice(parts[p].from, parts[p].to).flatMap((g) => g.pageIndices);
    const bytes = await io.pdfForPages(pageIndices);
    const saved = await io.saveFile(bytes, partFileName(title, "print", p + 1, parts.length, ".pdf"), folder);
    if (saved === "cancelled") return { made, stoppedAtPart: p + 1, total: parts.length };
    made++;
    await pause(300);
  }
  return { made, stoppedAtPart: null, total: parts.length };
}
