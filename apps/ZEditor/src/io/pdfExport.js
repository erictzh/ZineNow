// Builds the finished PDF: every page rendered at export resolution and placed as an image, with text that can be real text written on top of it.

import { bleedPt, cropMarkLines } from "../model/bleed.js";
import { outputScale } from "../constants.js";
import { DEFAULT_PAGE_FILTER } from "../model/pageFilters.js";
import { pageNumberSpec } from "../model/pageNumbers.js";
import { visibleIndices } from "../model/pageVisibility.js";
import { renderPageToCanvas } from "../render/pageRender.js";
import { resolvePageText } from "../render/pageText.js";
import { measureTextBox } from "../render/textLayout.js";
import { prepareWrapShapes } from "../render/wrapShapes.js";
import { canvasToArrayBuffer } from "./fileSave.js";
import { createVectorTextExporter } from "./vectorText.js";
import { ensureFontsForPages } from "./onDemandFonts.js";

const CROP_PAD = 18; // pt of sheet round a page with crop marks

// Shared by "Export PDF" and "Send to ZineArranger" — both need the
// exact same rendered bytes, just handed off differently afterward.
// `onReport(message)` is told, once the PDF is built, how much text went in as real text.
// `options`: { bleed: keep the bleed of pages that have one (default on; off trims them to the cut size),
// cropMarks: draw crop marks round pages that keep their bleed, dpi: pixels per inch of the page pictures (default 200) }.
export async function buildExportPdfBytes(pages, pdfDocsRef, pageNumbers, onReport, options = {}) {
  const keepBleed = options.bleed !== false;
  const outDoc = await PDFLib.PDFDocument.create();
  const vectorText = createVectorTextExporter(outDoc);
  await ensureFontsForPages(pages); // Chinese fonts download first, so the page pictures draw with them
  await prepareWrapShapes(pages); // images that wrap text by their shape need their outline read first
  const cappedPages = []; // pages drawn at a lower resolution than asked for, being too big to draw whole at it
  const overflowPages = []; // preflight: pages with a text frame whose text doesn't all fit
  // Hidden pages are skipped, and the page numbers count only the pages that are exported.
  const order = visibleIndices(pages);
  for (let slot = 0; slot < order.length; slot++) {
    const pageIdx = order[slot];
    // Threaded stories and text wrap are worked out for the whole page first (render/pageText.js).
    const page = { ...pages[pageIdx], annotations: resolvePageText(pages[pageIdx].annotations || [], pages) };
    const annotations = page.annotations;
    if (annotations.some((a) => a.type === "text" && !a.hidden && a.storyNextId == null && measureTextBox(a).overflow)) overflowPages.push(slot + 1);
    // Text boxes that can be real text are left out of the page picture and written on top of it.
    const vectorIds = await vectorText.plan(annotations);
    const picturePage = vectorIds.size ? { ...page, annotations: annotations.filter((a) => !vectorIds.has(a.id)) } : page;
    const scale = outputScale(options.dpi, page.width, page.height); // the page's size already includes its bleed
    if (scale < outputScale(options.dpi, 0, 0) - 1e-6) cappedPages.push(slot + 1);
    const canvas = await renderPageToCanvas(picturePage, pdfDocsRef, scale, page.filter || DEFAULT_PAGE_FILTER, pageNumberSpec(pageNumbers, slot, order.length));
    const pngBytes = await canvasToArrayBuffer(canvas);
    const pngImage = await outDoc.embedPng(pngBytes);
    const pageWidthPts = canvas.width / scale;
    const pageHeightPts = canvas.height / scale;
    const b = bleedPt(pages[pageIdx]);
    const trimW = pageWidthPts - 2 * b, trimH = pageHeightPts - 2 * b;
    const pad = b > 0 && keepBleed && options.cropMarks ? CROP_PAD : 0; // room round the page for the crop marks
    const outPage = outDoc.addPage(b > 0 && !keepBleed ? [trimW, trimH] : [pageWidthPts + 2 * pad, pageHeightPts + 2 * pad]);
    // Drawn in the whole page's coordinates; the sheet is moved so the page sits where it should (trimmed: the bleed falls off the sheet).
    if (b > 0 && !keepBleed) outPage.translateContent(-b, -b);
    else if (pad) outPage.translateContent(pad, pad);
    outPage.drawImage(pngImage, { x: 0, y: 0, width: pageWidthPts, height: pageHeightPts });
    if (b > 0 && keepBleed) {
      outPage.setBleedBox(pad, pad, pageWidthPts, pageHeightPts);
      outPage.setTrimBox(pad + b, pad + b, trimW, trimH);
      if (pad) for (const [x1, y1, x2, y2] of cropMarkLines(trimW, trimH, b, 0)) outPage.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.35, color: PDFLib.rgb(0, 0, 0) });
    }
    for (const ann of annotations) {
      if (vectorIds.has(ann.id)) await vectorText.draw(outPage, ann, pageHeightPts, scale);
    }
  }
  if (onReport) {
    const overflow = overflowPages.length ? `Overset text: a text frame on page ${overflowPages.join(", ")} has more text than fits (the rest is not in the PDF).` : "";
    const capped = cappedPages.length ? `Page ${cappedPages.join(", ")} was drawn at a lower resolution than ${options.dpi} dpi: it is too big for the browser to draw at that.` : "";
    onReport([vectorText.describe(), overflow, capped].filter(Boolean).join(" "));
  }
  return outDoc.save();
}

// A dry run of the text part of Export: which text boxes would go in as real text and which would stay pictures.
// Returns the same sentence the export reports afterwards, or null when everything is real text (or there is no text).
export async function previewPdfText(pages) {
  const outDoc = await PDFLib.PDFDocument.create();
  const vectorText = createVectorTextExporter(outDoc);
  await prepareWrapShapes(pages);
  for (const pageIdx of visibleIndices(pages)) {
    await vectorText.plan(resolvePageText(pages[pageIdx].annotations || [], pages));
  }
  return vectorText.counts.picture ? vectorText.describe() : null;
}
