// Cards or labels on a sheet (data merge). Pure.
//
// The designed page is a SHEET: its `dataSheet` names a ready-made sheet (GRID_PRESETS in layout.js), and a rectangle marked `sheetCell: true` is the
// first cell. The items whose middle is inside that rectangle are the CARD. Making pages repeats the card in every cell of the sheet, each with the
// next row, so the person designs one card and never copies or places anything. A last sheet that runs short leaves its cells empty.

import { fillItem, remapItems } from "./build.js";
import { showsOnPage } from "./groups.js";

export const sheetCellOf = (annotations) => (annotations || []).find((a) => a.sheetCell && a.type === "rect") || null;

const centerInside = (a, cell) => {
  const w = a.width || 0, h = a.height || 0;
  const cx = a.x + w / 2, cy = a.y + h / 2;
  return cx >= cell.x && cx <= cell.x + cell.width && cy >= cell.y && cy <= cell.y + cell.height;
};

// The card's items (everything but the cell rectangle whose middle is inside it) and the page's other items.
export function splitSheet(annotations) {
  const cell = sheetCellOf(annotations);
  if (!cell) return { cell: null, card: [], others: annotations || [] };
  const card = [], others = [];
  for (const a of annotations) {
    if (a === cell) continue;
    (centerInside(a, cell) ? card : others).push(a);
  }
  return { cell, card, others };
}

// Where each cell of a sheet is from the first, in pixels: [{ dx, dy }] in reading order. `k`: pixels per mm.
export function cellOffsets(preset, k) {
  const out = [];
  for (let row = 0; row < preset.rows; row++) for (let col = 0; col < preset.cols; col++) out.push({ dx: col * (preset.cell.w + preset.gap.x) * k, dy: row * (preset.cell.h + preset.gap.y) * k });
  return out;
}

const moved = (a, dx, dy) => {
  if (a.type === "stroke") return { ...a, points: a.points.map(([px, py]) => [px + dx, py + dy]) };
  return { ...a, x: a.x + dx, y: a.y + dy };
};

// The cell rectangle moved to (x, y) (px) and the card inside it moved with it, so the card stays in its frame.
export function moveFrameWithCard(annotations, x, y) {
  const { cell, card } = splitSheet(annotations);
  if (!cell) return annotations;
  const dx = x - cell.x, dy = y - cell.y;
  if (!dx && !dy) return annotations;
  const inCard = new Set(card);
  return annotations.map((a) => (a === cell ? { ...a, x, y } : inCard.has(a) ? moved(a, dx, dy) : a));
}

// How the cells lie on the page. `preset`: a sheet (layout.js). `gapMm`: null for the sheet's own spacing, or one number for the space between cards
// (both ways): then as many cards fit as there is room for with at least MIN_MARGIN_MM left round the cards (room for cutting marks), and the grid is
// centred on the page. `pageMm`: the trimmed page { w, h }. Returns { cols, rows, pitchX, pitchY, origin } in mm; `origin` is the first card's top-left
// (the sheet's own, or the centred one).
export const MIN_MARGIN_MM = 6;
export function sheetLayout(preset, gapMm, pageMm) {
  if (gapMm === null || gapMm === undefined || gapMm === "") return { cols: preset.cols, rows: preset.rows, pitchX: preset.cell.w + preset.gap.x, pitchY: preset.cell.h + preset.gap.y, origin: { x: preset.origin.x, y: preset.origin.y } };
  const g = Math.max(0, Number(gapMm) || 0);
  const fit = (room, size) => Math.max(1, Math.floor((room - 2 * MIN_MARGIN_MM + g + 1e-6) / (size + g)));
  const cols = fit(pageMm.w, preset.cell.w), rows = fit(pageMm.h, preset.cell.h);
  return {
    cols, rows, pitchX: preset.cell.w + g, pitchY: preset.cell.h + g,
    origin: { x: (pageMm.w - (cols * preset.cell.w + (cols - 1) * g)) / 2, y: (pageMm.h - (rows * preset.cell.h + (rows - 1) * g)) / 2 },
  };
}

// Where each cell is from the first, in pixels, for a layout: [{ dx, dy }] reading order. `k`: pixels per mm.
export function layoutOffsets(layout, k) {
  const out = [];
  for (let row = 0; row < layout.rows; row++) for (let col = 0; col < layout.cols; col++) out.push({ dx: col * layout.pitchX * k, dy: row * layout.pitchY * k });
  return out;
}

// Cutting marks: thin ticks in the page's margins, in line with every edge of every card, so a ruler or guillotine can follow them: above and below
// each vertical cut line, left and right of each horizontal one. Never on a card. A tick is `length` mm long and starts `offset` mm from the cards;
// ticks that would fall off the page are left out. Returns rects in mm: [{ x, y, w, h }] (the first card's frame at originMm, size cell).
export function cutMarkRects(layout, originMm, cell, pageMm, { length = 3, offset = 1.5, thickness = 0.25 } = {}) {
  const left = originMm.x, top = originMm.y;
  const right = left + (layout.cols - 1) * layout.pitchX + cell.w, bottom = top + (layout.rows - 1) * layout.pitchY + cell.h;
  const xs = [], ys = [];
  for (let c = 0; c < layout.cols; c++) for (const x of [left + c * layout.pitchX, left + c * layout.pitchX + cell.w]) if (!xs.some((v) => Math.abs(v - x) < 0.01)) xs.push(x);
  for (let r = 0; r < layout.rows; r++) for (const y of [top + r * layout.pitchY, top + r * layout.pitchY + cell.h]) if (!ys.some((v) => Math.abs(v - y) < 0.01)) ys.push(y);
  const out = [];
  const inPage = (r) => r.x >= -0.01 && r.y >= -0.01 && r.x + r.w <= pageMm.w + 0.01 && r.y + r.h <= pageMm.h + 0.01;
  for (const x of xs) for (const r of [{ x: x - thickness / 2, y: top - offset - length, w: thickness, h: length }, { x: x - thickness / 2, y: bottom + offset, w: thickness, h: length }]) if (inPage(r)) out.push(r);
  for (const y of ys) for (const r of [{ x: left - offset - length, y: y - thickness / 2, w: length, h: thickness }, { x: right + offset, y: y - thickness / 2, w: length, h: thickness }]) if (inPage(r)) out.push(r);
  return out;
}

// One made sheet. `plan`: { slotRecords (one per cell, null where empty), groupRecord, pageInGroup, pagesInGroup, recordsInGroup }. The page's other items
// are filled from the first row (page counters added) and obey Show on; the cards go where the first card item was in the stacking order. With
// `drawOutline` each cell's rectangle stays under its card (for cutting), otherwise it is left out.
export function mergeSheetPage(annotations, plan, { offsets, marks, drawOutline, newId, newGroupId, lang, repeatOthers, findPhoto, makeQr } = {}) {
  const { cell, card, others } = splitSheet(annotations);
  const vars = { ...plan.groupRecord, "page in group": String(plan.pageInGroup), "pages in group": String(plan.pagesInGroup), "records in group": String(plan.recordsInGroup) };
  const missing = [], out = [];
  const place = () => {
    plan.slotRecords.forEach((record, k) => {
      if (!record) return;
      const { dx, dy } = offsets[k] || { dx: 0, dy: 0 };
      const items = drawOutline ? [{ ...cell, sheetCell: undefined, id: cell.id }] : [];
      for (const a of card) {
        const filled = fillItem(a, record, { lang, findPhoto, makeQr });
        for (const f of filled.missing) if (!missing.includes(f)) missing.push(f);
        if (filled.ann) items.push(filled.ann);
      }
      out.push(...remapItems(items.map((a) => moved(a, dx, dy)), newId, newGroupId));
    });
  };
  const firstCardIndex = annotations.findIndex((a) => a === cell || card.includes(a));
  let placed = false;
  annotations.forEach((a, i) => {
    if (a === cell || card.includes(a)) { if (!placed && i >= firstCardIndex) { placed = true; place(); } return; }
    if (!showsOnPage(a.showOn, plan, repeatOthers)) return;
    const filled = fillItem(a, vars, { lang, findPhoto, makeQr });
    for (const f of filled.missing) if (!missing.includes(f)) missing.push(f);
    if (filled.ann) out.push(...remapItems([filled.ann], newId, newGroupId));
  });
  if (!placed) place();
  if (marks && marks.length) out.push(...remapItems(marks, newId, newGroupId)); // cutting marks (items made by sheetMarkItems), on top
  return { annotations: out, missing };
}

// What the page canvas adds to show the whole sheet while you design the first cell: copies of the card (not selectable) in the other cells, filled with
// the next rows. `records[start + k]` goes in cell k.
export function sheetPreviewExtras(annotations, records, start, offsets, baseId, { lang, findPhoto, makeQr, marks } = {}) {
  const { card } = splitSheet(annotations);
  const out = [];
  let id = baseId;
  for (let k = 1; k < offsets.length; k++) {
    const record = records[start + k];
    if (!record) continue;
    for (const a of card) {
      const filled = fillItem(a, record, { lang, findPhoto, makeQr });
      if (filled.ann) out.push({ ...moved(filled.ann, offsets[k].dx, offsets[k].dy), id: id++, locked: true, groupId: undefined, threadFrom: undefined, dataBlock: undefined });
    }
  }
  for (const m of marks || []) out.push({ ...m, id: id++, locked: true });
  return out;
}

// The cutting marks as page items (px): `rects` in mm (cutMarkRects), `k` pixels per mm, `shift` pixels added to x and y (a page's bleed). Black, no
// outline, one thin rectangle each.
export function sheetMarkItems(rects, k, shift = 0) {
  return rects.map((r, i) => ({ id: i + 1, type: "rect", fillType: "solid", fillColor: "#000000", fillAlpha: 100, name: "Cut mark", x: r.x * k + shift, y: r.y * k + shift, width: Math.max(1, r.w * k), height: Math.max(1, r.h * k) }));
}
