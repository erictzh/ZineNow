// The Data panel (Basic): connect a spreadsheet, put its columns into text, preview each row, and make one page per row.

import { readWorkbook } from "../../io/xlsxReader.js";
import { RecordExportDialog } from "../dialogs/RecordExportDialog.jsx";
import { CalcColumns } from "./CalcColumns.jsx";
import { SAMPLE_CSV, SAMPLE_NAME } from "../../model/dataMerge/sampleData.js";
import { PanelSection } from "../controls/PanelSection.jsx";
import { SHOW_ON } from "../../model/dataMerge/groups.js";
import { GRID_PRESETS, presetByKey } from "../../model/dataMerge/layout.js";
import { trackPointerDrag } from "../pointer.js";
const { useRef, useState } = React;

// The grid helper (Make a grid of copies, with ready-made sheets) is built but hidden for now: it was confusing. Set to true to bring it back.
const SHOW_GRID_HELPER = false;

// Dragging and resizing work as in the Layers panel. Where the panel was left is kept while the editor is open.
const MIN_WIDTH = 240, MIN_HEIGHT = 200;
const EDGES = [
  { key: "w", left: true }, { key: "e", right: true }, { key: "s", bottom: true },
  { key: "sw", left: true, bottom: true }, { key: "se", right: true, bottom: true },
];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

// A CSV is UTF-8 (what Google Sheets and recent Excel write), or in older files Windows-1252 (accents would show as �): then it is read that way.
function decodeCsv(buffer) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { return new TextDecoder("windows-1252").decode(buffer); }
}

// A section of the panel: the same head and body as the Format panel's sections (title bar that folds the body away, padded body).
function Sec({ id, title, open: defaultOpen, children }) {
  return <PanelSection id={"data." + id} title={title} defaultOpen={defaultOpen}>{children}</PanelSection>;
}

let rememberedPlace = { position: null, size: null };

export function DataPanel({ merge, view, hasPage }) {
  const fileRef = useRef(null), photoRef = useRef(null), photoFilesRef = useRef(null), startPhotoRef = useRef(null);
  // How the data blocks are placed: by hand, flowing down the page, or on a ready-made sheet.
  const tp = merge.templatePage;
  const placement = tp && tp.dataSheet ? "sheet" : merge.flowBlocks ? "flow" : "hand";
  function setPlacement(v) {
    if (v === placement) return;
    if (placement === "flow") merge.setFlowBlocks(false);
    if (v === "hand" && placement === "sheet") merge.chooseSheet("");
    if (v === "flow") { if (placement === "sheet") merge.chooseSheet(""); merge.setFlowBlocks(true); }
    if (v === "sheet") merge.chooseSheet("name-card");
  }
  const [fileOpen, setFileOpen] = useState(false);
  const [tab, setTab] = useState(view.dataAdvanced ? "advanced" : "basic");
  const chooseTab = (t) => { setTab(t); view.setDataAdvanced(t === "advanced"); };
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [hideTemplate, setHideTemplate] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [workbook, setWorkbook] = useState(null); // an Excel file with several sheets, waiting for the person to choose one: { file, sheets, pick }
  const [grid, setGrid] = useState({ cols: 2, rows: 5, gap: 0, preset: "" });
  const panelRef = useRef(null), headRef = useRef(null);
  const [position, setPositionState] = useState(rememberedPlace.position);
  const [size, setSizeState] = useState(rememberedPlace.size);
  const setPosition = (v) => { rememberedPlace.position = v; setPositionState(v); };
  const setSize = (v) => { rememberedPlace.size = v; setSizeState(v); };
  const { parsed, headers, count, idColumn } = merge;
  const qrMatch = /^\{\{(.+)\}\}$/.exec(merge.selected.qrText || "");
  const qrColumn = qrMatch && headers.includes(qrMatch[1]) ? qrMatch[1] : "";
  const from = Number(range.from) || undefined, to = Number(range.to) || undefined;
  const check = merge.usedCheck(from, to);
  const chosenCount = count === 0 ? 0 : merge.plannedPages(from, to).length; // pages that would be made
  const warnNodes = [];
  if (check.missing.length > 0) warnNodes.push(<p key="missing" className="ze-data-warn">The page uses {check.missing.map((f) => "{{" + f + "}}").join(", ")}, but the file has no such column.</p>);
  check.emptyCounts.forEach((e) => warnNodes.push(<p key={"e" + e.field} className="ze-data-warn">{e.count} of the chosen rows have nothing in “{e.field}”.</p>));
  check.pictures.forEach((p) => {
    const t = (check.photoCount === 0 ? "A picture uses “" + p.column + "”, but no photos are chosen yet (Advanced → Pictures)." : "")
      + (check.photoCount > 0 && p.notFound.length > 0 ? p.notFound.length + " photo name" + (p.notFound.length === 1 ? "" : "s") + " in “" + p.column + "” not found: " + p.notFound.slice(0, 3).join(", ") + (p.notFound.length > 3 ? "…" : "") + ". " : "")
      + (check.photoCount > 0 && p.empty > 0 ? p.empty + " row" + (p.empty === 1 ? " has" : "s have") + " no photo name." : "");
    if (t) warnNodes.push(<p key={"p" + p.column} className="ze-data-warn">{t}</p>);
  });
  check.qrs.filter((q) => q.tooLong > 0).forEach((q) => warnNodes.push(<p key={"ql" + q.text} className="ze-data-warn">{q.tooLong} of the chosen rows give a QR code that is too long (more than the code can hold at its error-correction level), so it is left out.</p>));
  check.qrs.filter((q) => q.empty > 0).forEach((q) => warnNodes.push(<p key={"q" + q.text} className="ze-data-warn">{q.text === "" ? "A QR code on the page has no text yet, so it is left out." : q.empty + " of the chosen rows give an empty QR code for “" + q.text + "”, so it is left out."}</p>));
  if (check.used.length === 0 && check.pictures.length === 0 && check.qrs.length === 0 && hasPage) warnNodes.push(<p key="unused" className="ze-data-warn">No field is used on this page yet.</p>);

  async function onFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (/\.xls$/i.test(file.name)) { merge.setMessage("Old .xls files cannot be read here. Open it in Excel or Google Sheets and save it as .xlsx or CSV."); return; }
    if (/\.xlsx$/i.test(file.name)) {
      try {
        merge.setMessage("Reading the workbook…");
        const sheets = await readWorkbook(await file.arrayBuffer());
        if (!sheets.length) { merge.setMessage("That workbook has no rows in its visible sheets."); return; }
        if (sheets.length === 1) merge.connect(file.name, sheets[0].csv); else { merge.setMessage(""); setWorkbook({ file: file.name, sheets, pick: 0 }); }
      } catch (err) { merge.setMessage("Couldn't read that workbook — " + (err && err.message ? err.message : "unknown error")); }
      return;
    }
    merge.connect(file.name, decodeCsv(await file.arrayBuffer()));
  }
  function make() {
    if (merge.earlierCount > 0 && !confirming) { setConfirming(true); return; }
    setConfirming(false);
    merge.createPages({ from, to, hideTemplate });
  }

  // Keeps the title bar on screen so the panel can always be grabbed.
  const inView = (x, y) => ({
    x: Math.max(0, Math.min(x, window.innerWidth - panelRef.current.offsetWidth)),
    y: Math.max(0, Math.min(y, window.innerHeight - headRef.current.offsetHeight)),
  });
  function startDrag(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    const start = panelRef.current.getBoundingClientRect();
    const { clientX, clientY } = e;
    trackPointerDrag((ev) => setPosition(inView(start.left + ev.clientX - clientX, start.top + ev.clientY - clientY)));
  }
  function startResize(e, edge) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const start = panelRef.current.getBoundingClientRect();
    const { clientX, clientY, pointerId } = e;
    const handle = e.currentTarget;
    handle.setPointerCapture(pointerId);
    const move = (ev) => {
      const dx = ev.clientX - clientX, dy = ev.clientY - clientY;
      let left = start.left, width = start.width, height = start.height;
      if (edge.right) width = clamp(start.width + dx, MIN_WIDTH, window.innerWidth - start.left);
      if (edge.left) { width = clamp(start.width - dx, MIN_WIDTH, start.right); left = start.right - width; }
      if (edge.bottom) height = clamp(start.height + dy, MIN_HEIGHT, window.innerHeight - start.top);
      setSize({ width: Math.round(width), height: Math.round(height) });
      setPosition({ x: Math.round(left), y: Math.round(start.top) });
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }

  return (
    <>
    <aside
      className={"ze-data-panel" + (size ? " is-sized" : "")} aria-label="Data merge" ref={panelRef}
      style={{
        ...(position ? { left: position.x, top: position.y } : null),
        ...(size ? { width: size.width, height: Math.min(size.height, window.innerHeight - (position ? position.y : 96)) } : null),
      }}
    >
      <div className="ze-format-panel-head ze-layers-head" ref={headRef} onMouseDown={startDrag}>
        <span>Data</span>
        <span className="ze-layers-head-actions" onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" className="ze-guides-settings-btn" title="Minimize to the bottom right" aria-label="Minimize the Data panel" onMouseDown={(e) => e.stopPropagation()} onClick={() => view.setDataMinimized(true)}>
          <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M5 10h10" />
          </svg>
        </button>
          <button type="button" className="ze-guides-settings-btn" title="Close (remembers its place and size)" aria-label="Close the Data panel" onMouseDown={(e) => e.stopPropagation()} onClick={() => view.setDataPanelOpen(false)}>
            <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </span>
      </div>
      {parsed && (
        <div className="ze-data-pinned">
          <button type="button" className="ze-data-file ze-data-file-btn" aria-expanded={fileOpen} title={view.dataSource.name} onClick={() => setFileOpen(!fileOpen)}>
            <strong>{view.dataSource.name}</strong><span>{count} {count === 1 ? "row" : "rows"} {fileOpen ? "▾" : "▸"}</span>
          </button>
          {fileOpen && <button type="button" className="ze-data-link" onClick={merge.disconnect}>Remove this data</button>}
          <div className="ze-data-stepper">
            <button type="button" className="ze-btn" aria-label="Previous row" disabled={merge.recordNo <= 0} onClick={() => merge.setRecordNo(merge.recordNo - 1)}>◀</button>
            <span>row {merge.recordNo + 1} of {count}</span>
            <button type="button" className="ze-btn" aria-label="Next row" disabled={merge.recordNo >= count - 1} onClick={() => merge.setRecordNo(merge.recordNo + 1)}>▶</button>
          </div>
          <div className="ze-data-tabs" role="tablist">
            {[["preview", "Preview"], ["basic", "Basic"], ["advanced", "Advanced"]].map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={"ze-data-tab" + (tab === k ? " is-active" : "")} onClick={() => chooseTab(k)}>{label}</button>
            ))}
          </div>
        </div>
      )}
      <div className="ze-data-body">
        {!parsed && (
          <div className="ze-data-section">
            {view.dataTemplateColumns.length > 0 && <p className="ze-data-help"><strong>This template needs a CSV with these columns:</strong> {view.dataTemplateColumns.join(", ")}.</p>}
            <p className="ze-data-help"><strong>New to mail merge?</strong> You design one page, put the words that change in it, and ZEditor makes a copy for every row of your spreadsheet.</p>
            <ol className="ze-data-help ze-data-steps">
              <li>Choose your spreadsheet (a CSV or Excel .xlsx file) below.</li>
              <li>Click a column name to put it in a text box on your page, for example the name.</li>
              <li>Step through the rows to preview, then press <strong>Make pages</strong>.</li>
            </ol>
            <p className="ze-data-help">Fill pages from a spreadsheet: one page for each row. Choose a CSV or Excel (.xlsx) file whose first row holds the column names. It stays on your device and its rows are saved inside this project.</p>
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={onFile} />
            <button type="button" className="ze-btn ze-data-wide" onClick={() => fileRef.current && fileRef.current.click()}>Choose spreadsheet…</button>
            <input ref={startPhotoRef} type="file" accept="image/*" multiple webkitdirectory="" directory="" hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.startFromPhotos(files); }} />
            <p className="ze-data-help">No spreadsheet? Just have a folder of pictures, one per card or page?</p>
            <button type="button" className="ze-btn ze-data-wide" onClick={() => startPhotoRef.current && startPhotoRef.current.click()}>Use a folder of photos…</button>
            {workbook && (
              <div className="ze-data-calc-form">
                <p className="ze-data-help"><strong>{workbook.file}</strong> has {workbook.sheets.length} sheets. Which one holds your rows?</p>
                <select value={workbook.pick} onChange={(e) => setWorkbook({ ...workbook, pick: Number(e.target.value) })}>
                  {workbook.sheets.map((sh, i) => <option key={sh.name} value={i}>{sh.name} ({sh.rows} {sh.rows === 1 ? "row" : "rows"})</option>)}
                </select>
                <div className="ze-data-row">
                  <button type="button" className="ze-btn ze-btn-primary" onClick={() => { const sh = workbook.sheets[workbook.pick]; if (merge.connect(workbook.file + " – " + sh.name, sh.csv)) setWorkbook(null); }}>Use this sheet</button>
                  <button type="button" className="ze-btn" onClick={() => setWorkbook(null)}>Cancel</button>
                </div>
              </div>
            )}
            <button type="button" className="ze-data-link" onClick={() => setPasting(!pasting)}>{pasting ? "Hide" : "Or paste the rows here"}</button>
            <button type="button" className="ze-data-link" onClick={() => merge.connect(SAMPLE_NAME, SAMPLE_CSV)}>Or try it with sample data (32 made-up rows)</button>
            {pasting && (
              <>
                <textarea className="ze-data-paste" rows={6} placeholder={"name,city\nAna,Penang\nBen,Ipoh"} value={pasted} onChange={(e) => setPasted(e.target.value)} />
                <button type="button" className="ze-btn ze-data-wide" disabled={!pasted.trim()} onClick={() => { if (merge.connect("pasted data.csv", pasted)) { setPasted(""); setPasting(false); } }}>Use these rows</button>
              </>
            )}
          </div>
        )}
        {parsed && (
          <div role="tabpanel" className="ze-data-tabpanel">
            {tab === "basic" && (
              <>
              <Sec id="columns" title="Columns" open>
              <p className="ze-data-help">{hasPage ? "Click a field to put it in the selected text box, or in a new one." : "Open a page first."}</p>
              <div className="ze-data-chips">
                {headers.map((h) => <button key={h} type="button" className="ze-data-chip" disabled={!hasPage} title={"Insert {{" + h + "}}"} onClick={() => merge.insertField(h)}>{h}</button>)}
              </div>
                          <label className="ze-data-row">Order{" "}
                <select value={view.dataOrder} onChange={(e) => view.setDataOrder(e.target.value)}>
                  <option value="file">As in the file</option>
                  {idColumn && <option value="id-asc">By “{idColumn}”, lowest first</option>}
                  {idColumn && <option value="id-desc">By “{idColumn}”, highest first</option>}
                </select>
              </label>
              {!idColumn && <p className="ze-data-help">To order rows yourself, add a column named id.</p>}
                <p className="ze-data-help">Want name cards, labels, lists, photos or QR codes? Open the <strong>Advanced</strong> tab.</p>
              </Sec>
            <CalcColumns headers={headers} records={merge.records} recordNo={merge.recordNo} defs={view.dataCalc} onAdd={merge.addCalc} onRemove={merge.removeCalc} />
              </>
            )}
            {tab === "preview" && (
              <>
              <label className="ze-data-row ze-data-rowtick"><input type="checkbox" checked={view.dataPreviewOn} onChange={(e) => view.setDataPreviewOn(e.target.checked)} /> Show this row's words on the page</label>
              <div className="ze-data-rowtable">
              <div className="ze-data-rowvalues" aria-label="The chosen row">
                {headers.slice(0, 8).map((h) => <div key={h}><span>{h}</span><strong title={String((merge.records[merge.recordNo] || {})[h] || "")}>{String((merge.records[merge.recordNo] || {})[h] || "") || "\u2014"}</strong></div>)}
                {headers.length > 8 && <div><span>…</span><strong>{headers.length - 8} more columns</strong></div>}
              </div>
              </div>
              <Sec id="check" title="Things to check" open>
                {warnNodes.length === 0 ? <p className="ze-data-help">Nothing to fix: every column the page uses is in the file.</p> : warnNodes}
              </Sec>
              </>
            )}
            {tab === "advanced" && (
              <>
            <Sec id="layout" title="Layout" open>
                <label className="ze-data-row">Place blocks{" "}
                  <select value={placement} disabled={!hasPage} onChange={(e) => setPlacement(e.target.value)}>
                    <option value="hand">One per page, or by hand</option>
                    <option value="flow">Let them flow (directory, list)</option>
                    <option value="sheet">On a sheet of cards or labels</option>
                  </select>
                </label>
                {placement === "sheet" && (
                  <>
                    <p className="ze-data-help">Pick a sheet and design <strong>one data block</strong> inside the dashed frame. Making pages repeats it in every cell, each with the next row, so you never copy or place anything.</p>
                <label className="ze-data-row">Sheet{" "}
                  <select value={merge.templatePage && merge.templatePage.dataSheet ? merge.templatePage.dataSheet : ""} disabled={!hasPage} onChange={(e) => merge.chooseSheet(e.target.value)}>
                    {GRID_PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                  </select>
                </label>
                {merge.sheetMode && (
                  <>
                    <p className="ze-data-help">Label and card sizes are a guide: check them against your own sheet and print one test page on plain paper first.</p>
                    <label className="ze-data-row">Space between blocks (mm){" "}
                      <input className="ze-data-num" type="number" min="0" max="30" step="0.5" placeholder={String(Math.round(Math.max(merge.sheetPreset.gap.x, merge.sheetPreset.gap.y) * 10) / 10)} value={view.dataSheetGap === null ? "" : view.dataSheetGap}
                        onChange={(e) => merge.setSheetGap(e.target.value === "" ? null : Math.max(0, Math.min(30, Number(e.target.value) || 0)))} />
                    </label>
                    <p className="ze-data-help">{view.dataSheetGap === null ? "Empty: the sheet's own spacing." : "As many blocks fit as there is room for (keeping about 6 mm free round them for cutting marks), centred on the page. The dashed frame (with your card in it) moved to the first card's place: move it to line it up with a real sheet."} {merge.sheetPerPage} blocks on each sheet.</p>
                    <label className="ze-data-row"><input type="checkbox" checked={view.dataSheetMarks} onChange={(e) => view.setDataSheetMarks(e.target.checked)} /> Print cutting marks in the margins</label>
                    {view.dataSheetMarks && merge.sheetMarksCount === 0 && <p className="ze-data-warn">There is no room for cutting marks: the blocks leave no margin on this page. Move the frame in, or use a smaller card.</p>}
                    <label className="ze-data-row"><input type="checkbox" checked={view.dataSheetOutline} onChange={(e) => view.setDataSheetOutline(e.target.checked)} /> Print the outline of each block (to help cutting)</label>
                  </>
                )}
                  </>
                )}
                {placement !== "sheet" && <p className="ze-data-help">Design one data block (for example a name and a phone number), select its items and press <strong>Make data block</strong>. Place as many copies on the page as you like by hand: each takes the next record. Or choose <strong>Let them flow</strong> and the app stacks them down the page for you.</p>}
                {placement !== "sheet" && (
                  <button type="button" className="ze-btn ze-data-wide" disabled={!hasPage || merge.selected.count === 0} onClick={() => merge.markDataBlock(!merge.selected.isBlock)}>
                    {merge.selected.isBlock ? "Not a data block" : "Make data block"}
                  </button>
                )}
                {placement !== "sheet" && merge.selected.count === 0 && <p className="ze-data-help">Select the items of one data block first.</p>}
                {placement === "flow" && (
                  <>
                    <button type="button" className="ze-btn ze-data-wide" disabled={!hasPage || !merge.selected.isRect} onClick={() => merge.setListArea(!merge.selected.isListArea)}>
                      {merge.selected.isListArea ? "Not the container" : "Use the selected rectangle as the container (optional)"}
                    </button>
                    <p className="ze-data-help">The container is where the blocks may flow. Without one they fill the page inside a 10 mm margin. Text boxes without a fixed height grow, and what is below them moves down.</p>
                    <label className="ze-data-row">Columns{" "}
                      <select value={view.dataListColumns} onChange={(e) => view.setDataListColumns(Number(e.target.value))}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}</select>
                      {view.dataListColumns > 1 && <> gap (mm) <input className="ze-data-num" type="number" min="0" max="50" step="0.5" value={view.dataListColumnGap} onChange={(e) => view.setDataListColumnGap(Math.max(0, Math.min(50, Number(e.target.value) || 0)))} /></>}
                    </label>
                    <label className="ze-data-row">Space between blocks (mm) <input className="ze-data-num" type="number" min="0" max="50" step="0.5" value={view.dataListGap} onChange={(e) => view.setDataListGap(Math.max(0, Math.min(50, Number(e.target.value) || 0)))} /></label>
                    {merge.listTooWide && <p className="ze-data-warn">The data block is wider than a column, so it would run into the next one. Make it narrower, or use fewer columns.</p>}
                    <button type="button" className="ze-btn ze-data-wide" disabled={!hasPage || merge.selected.count === 0} onClick={() => merge.setListHeading(!merge.selected.isListHeading)}>
                      {merge.selected.isListHeading ? "Not the heading" : "Make heading (optional)"}
                    </button>
                    {merge.listHasHeading && (
                      <>
                        <label className="ze-data-row">New heading when this changes{" "}
                          <select value={headers.includes(view.dataGroupBy) ? view.dataGroupBy : ""} onChange={(e) => view.setDataGroupBy(e.target.value)}>
                            <option value="">Never</option>
                            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </label>
                        <label className="ze-data-row"><input type="checkbox" checked={view.dataListNewPage} onChange={(e) => view.setDataListNewPage(e.target.checked)} /> Start each new heading on a new page</label>
                      </>
                    )}
                    <p className="ze-data-help">{merge.listMode ? "Ready: " + merge.plannedPages(undefined, undefined).length + " page" + (merge.plannedPages(undefined, undefined).length === 1 ? "" : "s") + " for the rows. " : "No data block yet. "}{merge.listHasArea ? "Container: drawn." : "Container: the page inside its margins."}{merge.listHasHeading ? " Heading: set." : ""}</p>
                    {merge.listOverflow && <p className="ze-data-warn">At least one data block is taller than the container, so it gets a page of its own and may run off it. Make the container taller or the block shorter.</p>}
                  </>
                )}
                {SHOW_GRID_HELPER && merge.selected.isBlock && (
                  <div className="ze-data-grid">
                    <div className="ze-data-title">Make a grid of copies</div>
                    <p className="ze-data-help">Copies the selected block into columns and rows. Choose a ready-made sheet (the block moves to its first cell and the copies follow its spacing), or set your own: place the block where the first cell should be, at the size of one cell.</p>
                    <label className="ze-data-row">Sheet{" "}
                      <select value={grid.preset} onChange={(e) => setGrid({ ...grid, preset: e.target.value })}>
                        <option value="">My own</option>
                        {GRID_PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                      </select>
                    </label>
                    {grid.preset ? (
                      <p className="ze-data-help">{presetByKey(grid.preset).cols} columns × {presetByKey(grid.preset).rows} rows, on an {presetByKey(grid.preset).page.toUpperCase()} page. Label sizes are a guide: check them against your sheet.</p>
                    ) : (
                      <>
                        <div className="ze-data-row">
                          Columns <input className="ze-data-num" type="number" min="1" max="12" value={grid.cols} onChange={(e) => setGrid({ ...grid, cols: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} />
                          Rows <input className="ze-data-num" type="number" min="1" max="12" value={grid.rows} onChange={(e) => setGrid({ ...grid, rows: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })} />
                        </div>
                        <div className="ze-data-row">Gap (mm) <input className="ze-data-num" type="number" min="0" max="50" step="0.5" value={grid.gap} onChange={(e) => setGrid({ ...grid, gap: Math.max(0, Number(e.target.value) || 0) })} /></div>
                      </>
                    )}
                    <button type="button" className="ze-btn ze-data-wide" onClick={() => merge.makeGrid({ cols: grid.cols, rows: grid.rows, gapMm: grid.gap, preset: grid.preset })}>
                      {grid.preset ? "Place on the sheet (" + presetByKey(grid.preset).cols * presetByKey(grid.preset).rows + " blocks)" : "Make " + (grid.cols * grid.rows - 1) + " copies"}
                    </button>
                  </div>
                )}
                {placement === "hand" && <p className="ze-data-help">{merge.pageSlotCount === 0 ? "No data blocks on this page" + (merge.slotCount === 0 ? ": one record per page." : ".") : merge.pageSlotCount + " data block" + (merge.pageSlotCount === 1 ? "" : "s") + " on this page: each takes the next record."}</p>}
                {merge.blockMode && (
                  <>
                    <label className="ze-data-row">Group by{" "}
                      <select value={merge.groupBy} onChange={(e) => view.setDataGroupBy(e.target.value)}>
                        <option value="">No grouping</option>
                        {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </label>
                    <p className="ze-data-help">{merge.groupBy ? "Each " + merge.groupBy + " starts on a new page. Fields in non-data items show the group's first row; {{page in group}}, {{pages in group}} and {{records in group}} are available." : "Records fill the blocks page after page."}</p>
                  </>
                )}
                {(merge.blockMode || merge.letterMode) && (
                  <>
                    <div className="ze-data-title">Page designs</div>
                    {!merge.continuationPage ? (
                      <>
                        <p className="ze-data-help">{merge.letterMode ? "Page 2 onward of a long letter can look different (no address block, a taller text box). Add a copy of this page for them, change it, and mark its text box as the long text." : "Pages 2 onward of a group can look different (no title, a different number of blocks). Add a copy of this page for them, then change it."}</p>
                        <button type="button" className="ze-btn ze-data-wide" onClick={merge.addContinuationDesign}>Add continuation design</button>
                      </>
                    ) : (
                      <>
                        <p className="ze-data-help">{merge.letterMode || (merge.onContinuationPage && merge.pageSlotCount === 0) ? (merge.onContinuationPage ? "This page is the continuation design: page 2 onward of each record are made from it." : "Page 1 of each record is made from this page; page 2 onward from the continuation design.") : merge.onContinuationPage ? "This page is the continuation design: pages 2 onward of a group are made from it (" + merge.pageSlotCount + " block" + (merge.pageSlotCount === 1 ? "" : "s") + "). Page 1 of each group uses the page it was copied from (" + merge.slotCount + ")." : "Page 1 of each group is made from this page (" + merge.slotCount + " block" + (merge.slotCount === 1 ? "" : "s") + "); pages 2 onward from the continuation design (" + merge.nextSlotCount + ")."}</p>
                        {!merge.onContinuationPage && <button type="button" className="ze-btn ze-data-wide" onClick={merge.goToContinuationDesign}>Open the continuation design</button>}
                        {merge.onContinuationPage && <button type="button" className="ze-btn ze-data-wide" onClick={merge.removeContinuationDesign}>Not a continuation design</button>}
                      </>
                    )}
                    <label className="ze-data-row"><input type="checkbox" checked={view.dataRepeatOthers} onChange={(e) => view.setDataRepeatOthers(e.target.checked)} /> Repeat non-data items on the other pages</label>
                  </>
                )}
                {merge.selected.count > 0 && !merge.selected.hasBlock && (merge.blockMode || merge.letterMode) && (
                  <label className="ze-data-row">Selected item shows on{" "}
                    <select value={merge.selected.showOn} onChange={(e) => merge.setShowOn(e.target.value)}>
                      {merge.selected.showOn === "" && <option value="">Mixed</option>}
                      {SHOW_ON.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </select>
                  </label>
                )}
              <div className="ze-data-section">
                <div className="ze-data-title">Long letters</div>
                <p className="ze-data-help">For letters: mark the text box that holds the long text. When a record's text is too long for the box, it carries on in a second page, and a third if needed; short ones stay on one page. Give the box a fixed height (draw it with the Text tool).</p>
                <label className="ze-data-row"><input type="checkbox" disabled={!merge.selected.isText} checked={merge.selected.flowText} onChange={(e) => merge.setFlowText(e.target.checked)} /> The selected text box continues on the next page when it is full</label>
                {merge.flowProblem && <p className="ze-data-warn">The long-text box has no fixed height, so it just grows and never fills. Draw it with the Text tool, or set its frame height.</p>}
              </div>
            </Sec>
            <Sec id="pictures" title="Pictures and QR codes">
                <div className="ze-data-title">Photos</div>
                <p className="ze-data-help">Put a different photo on each page or block. Add a column that holds each photo's file name (for example ana.jpg), choose the folder of photos here, then select a picture on your page and choose its column below.</p>
                <input ref={photoRef} type="file" accept="image/*" multiple webkitdirectory="" directory="" hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.addPhotos(files); }} />
                <input ref={photoFilesRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.addPhotos(files); }} />
                <button type="button" className="ze-btn ze-data-wide" onClick={() => photoRef.current && photoRef.current.click()}>Choose photo folder…</button>
                <button type="button" className="ze-data-link" onClick={() => photoFilesRef.current && photoFilesRef.current.click()}>Or choose photo files</button>
                <p className="ze-data-help">{view.dataPhotos.length === 0 ? "No photos chosen yet." : view.dataPhotos.length + " photo" + (view.dataPhotos.length === 1 ? "" : "s") + " kept in this project (shrunk to 1600 px)."}
                  {view.dataPhotos.length > 0 && <>{" "}<button type="button" className="ze-data-link" onClick={() => view.setDataPhotos([])}>Remove all</button></>}</p>
                {view.dataPhotos.length > 0 && (
                  <>
                    <button type="button" className="ze-btn ze-data-wide" onClick={merge.rowsFromPhotos}>Make one row per photo</button>
                    <p className="ze-data-help">No spreadsheet needed: each photo becomes one card, in file-name order. Replaces a connected file.</p>
                  </>
                )}
                {merge.selected.isPicture && !merge.selected.isQr && (
                  <label className="ze-data-row">Selected picture shows the photo named in{" "}
                    <select value={merge.selected.picField} onChange={(e) => merge.setPicField(e.target.value)}>
                      {merge.selected.picField === "\u0000" && <option value={"\u0000"}>Mixed</option>}
                      <option value="">Nothing (an ordinary picture)</option>
                      {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </label>
                )}
                {merge.selected.isPicture && !merge.selected.isQr && merge.selected.picField && merge.selected.picField !== "\u0000" && (
                  <label className="ze-data-row">Photo in the box{" "}
                    <select aria-label="Photo fit" value={merge.selected.picFit} onChange={(e) => merge.setPicFit(e.target.value)}>
                      {merge.selected.picFit === "\u0000" && <option value={"\u0000"}>Mixed</option>}
                      <option value="fill">Fill (crop the overflow)</option>
                      <option value="fit">Fit whole (leave gaps)</option>
                    </select>
                  </label>
                )}
                <div className="ze-data-title" style={{ marginTop: 14 }}>QR codes</div>
                <p className="ze-data-help">A QR code can show a different value on each page, such as a link or a ticket number. Add one, then choose the column it should show.</p>
                <button type="button" className="ze-btn ze-data-wide" disabled={!hasPage} onClick={merge.addQr}>Add QR code</button>
                {merge.selected.isPicture && merge.selected.isQr && (
                  <>
                    <label className="ze-data-row">This QR code shows{" "}
                      <select value={qrColumn} onChange={(e) => e.target.value && merge.setQrText("{{" + e.target.value + "}}")}>
                        <option value="">{merge.selected.qrText ? "Custom text (below)" : "Choose a column…"}</option>
                        {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </label>
                    <label className="ze-data-row">Or text{" "}
                      <textarea className="ze-qr-multiline" rows={2} placeholder="https://example.com/{{id}}" value={merge.selected.qrText} onChange={(e) => merge.setQrText(e.target.value)} />
                    </label>
                    <p className="ze-data-help">Mix words and columns, for example https://example.com/{"{{id}}"}. Each page gets its own code, drawn square and centred in the picture. Print one and scan it before you print many. The Format panel has more kinds (Wi-Fi, contact card, email…).</p>
                  </>
                )}
                {merge.selected.isPicture && !merge.selected.isQr && (
                  <>
                    <label className="ze-data-row">Make the selected picture a QR code of{" "}
                      <textarea className="ze-qr-multiline" rows={2} placeholder="https://example.com/{{id}}" value={merge.selected.qrText} onChange={(e) => merge.setQrText(e.target.value)} />
                    </label>
                  </>
                )}
            </Sec>
              </>
            )}
          </div>
        )}
        {merge.message && <p className="ze-data-note" role="status">{merge.message}</p>}
      </div>
      {parsed && (
        <div className="ze-data-foot">
          <div className="ze-data-row">Make pages for rows{" "}
            <input className="ze-data-num" type="number" min="1" max={count} placeholder="1" aria-label="From row" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
            {" "}to{" "}
            <input className="ze-data-num" type="number" min="1" max={count} placeholder={String(count)} aria-label="To row" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          </div>
          <label className="ze-data-row"><input type="checkbox" checked={hideTemplate} onChange={(e) => setHideTemplate(e.target.checked)} /> Hide the page you designed (skipped when exporting)</label>
          {warnNodes.length > 0 && <button type="button" className="ze-data-link ze-data-warn" onClick={() => chooseTab("preview")}>{warnNodes.length} thing{warnNodes.length === 1 ? "" : "s"} to check: see Preview</button>}
          {merge.earlierCount > 0 && <p className="ze-data-help">{merge.earlierCount} page{merge.earlierCount === 1 ? "" : "s"} made from this page earlier will be replaced.</p>}
          <button type="button" className="ze-btn ze-btn-primary ze-data-wide" disabled={!hasPage || chosenCount < 1 || (check.used.length === 0 && check.pictures.length === 0 && check.qrs.length === 0)} onClick={make}>
            {confirming ? "Replace " + merge.earlierCount + " and make " + chosenCount + " — click to confirm" : "Make " + chosenCount + " page" + (chosenCount === 1 ? "" : "s")}
          </button>
          <button type="button" className="ze-data-link" disabled={merge.exportGroups.length === 0} title={merge.exportGroups.length === 0 ? "Make pages first (data blocks put several records on a page, so they cannot be split by record)" : "One PDF for each record, with all of its pages"} onClick={() => setExportOpen(true)}>Export records (files, zips, print PDFs)…</button>
          {merge.onGeneratedPage && <p className="ze-data-help">This page was made by a merge. Edit the page you designed, then make the pages again.</p>}
        </div>
      )}
      {EDGES.map((edge) => <div key={edge.key} className={"ze-layers-resize ze-layers-resize--" + edge.key} aria-hidden="true" onPointerDown={(e) => startResize(e, edge)} />)}
    </aside>
    <RecordExportDialog open={exportOpen} onClose={() => setExportOpen(false)} merge={merge} view={view} />
    </>
  );
}
