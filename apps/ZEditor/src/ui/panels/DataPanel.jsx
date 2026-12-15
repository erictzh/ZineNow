// The Data panel (Basic): connect a spreadsheet, put its columns into text, preview each row, and make one page per row.

import { readWorkbook } from "../../io/xlsxReader.js";
import { RecordExportDialog } from "../dialogs/RecordExportDialog.jsx";
import { CalcColumns } from "./CalcColumns.jsx";
import { Ico, Tile, TileGrid, Sub, StepTabs, Fold } from "./dataBits.jsx";
import { SAMPLE_CSV, SAMPLE_NAME } from "../../model/dataMerge/sampleData.js";
import { SHOW_ON } from "../../model/dataMerge/groups.js";
import { GRID_PRESETS, presetByKey, customCountFor, customOverflows } from "../../model/dataMerge/layout.js";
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

// The goal buttons on the first screen: each only sets starting choices (placement and sheet) and explains itself with its (i).
const GOALS = [
  { key: "one", icon: "page", label: "One per page", info: "One record per page, and you design the page.", example: "Examples: certificates, tickets, one letter each." },
  { key: "sheet", icon: "cards", label: "Cards on a sheet", info: "Several cards per page. Pick the size in step 2: name card (10 on A4), address label (21), invitation (4).", example: "Examples: name cards, labels." },
  { key: "photo", icon: "photo", label: "Photo cards", info: "A sheet of 12 photo cards (3×4, Gallery) with each picture filled to its box.", example: "Example: a folder of photos with captions." },
  { key: "list", icon: "list", label: "A list", info: "The entries flow down the page and carry on to the next.", example: "Examples: directory, price list, schedule." },
  { key: "letters", icon: "letters", label: "Long letters", info: "One record per page, but text that does not fit runs onto a second page.", example: "Example: long personal letters." },
  { key: "custom", icon: "sliders", label: "Customized", info: "No preset. You set everything yourself in the steps.", example: "" },
];
// How each ready-made sheet looks in the Sheet row: its picture and its short name.
const SHEET_LOOK = { "name-card": ["b_name", "Name card"], "gallery-3x4": ["b_gal", "Gallery"], "label-3x7": ["b_lab", "Label 3×7"], "label-2x7": ["b_lab", "Label 2×7"], "invite-a6": ["b_inv", "Invite"] };

let rememberedPlace = { position: null, size: null, goal: "" };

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
  const [step, setStepNow] = useState(0); // 0..3: Data, Layout, Link, Make
  const setStep = (n) => { setStepNow(n); if (merge.message) merge.setMessage(""); }; // a note from the last action does not follow you to another step
  const [goal, setGoalState] = useState(rememberedPlace.goal);
  const [info, setInfo] = useState("");
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [hideTemplate, setHideTemplate] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const setGoal = (g) => { rememberedPlace.goal = g; setGoalState(g); };
  // A goal only sets the starting layout: a sheet, flowing blocks, or one record per page.
  function chooseGoal(g) {
    setGoal(g);
    if (!hasPage) return;
    if (g === "one" || g === "letters") setPlacement("hand");
    else if (g === "sheet") setPlacement("sheet");
    else if (g === "list") setPlacement("flow");
    else if (g === "photo") { if (placement === "flow") merge.setFlowBlocks(false); merge.chooseSheet("gallery-3x4"); }
  }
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
    const t = (check.photoCount === 0 ? "A picture uses “" + p.column + "”, but no photos are chosen yet (step 3)." : "")
      + (check.photoCount > 0 && p.notFound.length > 0 ? p.notFound.length + " photo name" + (p.notFound.length === 1 ? "" : "s") + " in “" + p.column + "” not found: " + p.notFound.slice(0, 3).join(", ") + (p.notFound.length > 3 ? "…" : "") + ". " : "")
      + (check.photoCount > 0 && p.empty > 0 ? p.empty + " row" + (p.empty === 1 ? " has" : "s have") + " no photo name." : "");
    if (t) warnNodes.push(<p key={"p" + p.column} className="ze-data-warn">{t}</p>);
  });
  check.qrs.filter((q) => q.tooLong > 0).forEach((q) => warnNodes.push(<p key={"ql" + q.text} className="ze-data-warn">{q.tooLong} of the chosen rows give a QR code that is too long (more than the code can hold at its error-correction level), so it is left out.</p>));
  check.qrs.filter((q) => q.empty > 0).forEach((q) => warnNodes.push(<p key={"q" + q.text} className="ze-data-warn">{q.text === "" ? "A QR code on the page has no text yet, so it is left out." : q.empty + " of the chosen rows give an empty QR code for “" + q.text + "”, so it is left out."}</p>));
  if (check.used.length === 0 && check.pictures.length === 0 && check.qrs.length === 0 && hasPage) warnNodes.push(<p key="unused" className="ze-data-warn">No field is used on this page yet.</p>);

  const noLink = check.used.length === 0 && check.pictures.length === 0 && check.qrs.length === 0;
  const stepStatus = ["ok", "ok", noLink ? "warn" : "ok", warnNodes.length > 0 || noLink ? "warn" : "ok"];
  const sel = merge.selected;
  const usedHere = (h) => (sel.isText ? sel.textFields.includes(h) : check.used.includes(h));
  const selKind = sel.count === 0 ? "" : sel.isQr ? "QR code" : sel.isPicture ? "Picture" : sel.isText ? "Text" : "Items";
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

  // Edits to the "My own" sheet: a new width or height suggests the count that fits; the count can then be changed by hand.
  function setCustom(key, value) {
    const cs = merge.customSheet;
    if (!cs) return;
    let next = { ...cs, [key]: Number(value) };
    if (key === "w" || key === "h") { const fit = customCountFor(next.w, next.h); next = { ...next, cols: fit.cols || 1, rows: fit.rows || 1 }; }
    merge.chooseSheet("custom", next);
  }
  // Where the data comes from: a spreadsheet, a folder of photos, the sample, or pasted rows. Used on the first screen and in step 1.
  const sources = (
    <>
      <TileGrid cols={2}>
        <Tile icon="sheet" label="Spreadsheet" onClick={() => fileRef.current && fileRef.current.click()} />
        <Tile icon="folderphoto" label="Photo folder" onClick={() => startPhotoRef.current && startPhotoRef.current.click()} />
        {parsed && <Tile icon="flask" label="Sample" title="Sample data (32 made-up rows)" onClick={() => merge.connect(SAMPLE_NAME, SAMPLE_CSV)} />}
        {parsed && <Tile icon="paste" label="Paste" on={pasting} onClick={() => setPasting(!pasting)} />}
      </TileGrid>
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
      {!parsed && <button type="button" className="ze-data-link" onClick={() => setPasting(!pasting)}>{pasting ? "Hide" : "Or paste the rows here"}</button>}
      {!parsed && <button type="button" className="ze-data-link" onClick={() => merge.connect(SAMPLE_NAME, SAMPLE_CSV)}>Or try it with sample data (32 made-up rows)</button>}
      {pasting && (
        <>
          <textarea className="ze-data-paste" rows={6} placeholder={"name,city\nAna,Penang\nBen,Ipoh"} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          <button type="button" className="ze-btn ze-data-wide" disabled={!pasted.trim()} onClick={() => { if (merge.connect("pasted data.csv", pasted)) { setPasted(""); setPasting(false); } }}>Use these rows</button>
        </>
      )}
      <p className="ze-data-help">A CSV or Excel (.xlsx) file whose first row holds the column names. It stays on your device and its rows are saved inside this project.</p>
    </>
  );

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
        <div className="ze-data-pinned ze-dp-pinned">
          <button type="button" className="ze-data-file ze-data-file-btn" aria-expanded={fileOpen} title={view.dataSource.name} onClick={() => setFileOpen(!fileOpen)}>
            <strong>{view.dataSource.name}</strong><span>{count} {count === 1 ? "row" : "rows"} {fileOpen ? "▾" : "▸"}</span>
          </button>
          {fileOpen && <button type="button" className="ze-data-link" onClick={merge.disconnect}>Remove this data</button>}
          <div className="ze-dp-nav">
            <button type="button" className="ze-btn" aria-label="Previous row" disabled={merge.recordNo <= 0} onClick={() => merge.setRecordNo(merge.recordNo - 1)}>◀</button>
            <span>row {merge.recordNo + 1} of {count}</span>
            <button type="button" className="ze-btn" aria-label="Next row" disabled={merge.recordNo >= count - 1} onClick={() => merge.setRecordNo(merge.recordNo + 1)}>▶</button>
          </div>
          <label className="ze-data-row ze-data-rowtick"><input type="checkbox" checked={view.dataPreviewOn} onChange={(e) => view.setDataPreviewOn(e.target.checked)} /> Show this row's words on the page</label>
          <StepTabs step={step} setStep={setStep} status={stepStatus} />
        </div>
      )}
      <div className="ze-data-body">
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={onFile} />
        <input ref={startPhotoRef} type="file" accept="image/*" multiple webkitdirectory="" directory="" hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.startFromPhotos(files); }} />
        <input ref={photoRef} type="file" accept="image/*" multiple webkitdirectory="" directory="" hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.addPhotos(files); }} />
        <input ref={photoFilesRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const files = [...(e.target.files || [])]; e.target.value = ""; if (files.length) merge.addPhotos(files); }} />
        {!parsed && (
          <div className="ze-data-section ze-dp-first">
            {view.dataTemplateColumns.length > 0 && <p className="ze-data-help"><strong>This template needs a CSV with these columns:</strong> {view.dataTemplateColumns.join(", ")}.</p>}
            <p className="ze-dp-q">What are you making?</p>
            <TileGrid>
              {GOALS.map((g) => <Tile key={g.key} icon={g.icon} label={g.label} on={goal === g.key} onClick={() => chooseGoal(g.key)} info onInfo={() => setInfo(info === g.key ? "" : g.key)} infoOpen={info === g.key} />)}
            </TileGrid>
            {info && <div className="ze-dp-pop" role="note"><strong>{GOALS.find((g) => g.key === info).label}</strong>{GOALS.find((g) => g.key === info).info}<em>{GOALS.find((g) => g.key === info).example}</em></div>}
            <p className="ze-data-help">Picking one only sets sensible starting choices. You can change everything afterwards.{!hasPage && " Open a page first to use the choices."}</p>
            <Sub>Your data</Sub>
            {sources}
          </div>
        )}
        {parsed && (
          <div role="tabpanel" className="ze-data-tabpanel ze-dp-pad">
            {step === 0 && (
              <>
                {sources}
                <Sub>Order</Sub>
                <TileGrid>
                  <Tile icon="folder" label="As in file" on={view.dataOrder === "file"} onClick={() => view.setDataOrder("file")} />
                  {idColumn && <Tile icon="az" label="Lowest first" sub={"by “" + idColumn + "”"} on={view.dataOrder === "id-asc"} onClick={() => view.setDataOrder("id-asc")} />}
                  {idColumn && <Tile icon="down" label="Highest first" sub={"by “" + idColumn + "”"} on={view.dataOrder === "id-desc"} onClick={() => view.setDataOrder("id-desc")} />}
                </TileGrid>
                {!idColumn && <p className="ze-data-help">To order rows yourself, add a column named id.</p>}
                <Sub>Photos</Sub>
                <TileGrid cols={2}>
                  <Tile icon="folderphoto" label="Choose photo folder" onClick={() => photoRef.current && photoRef.current.click()} />
                  {view.dataPhotos.length > 0 && <Tile icon="sheet" label="Make one row per photo" onClick={merge.rowsFromPhotos} />}
                </TileGrid>
                <button type="button" className="ze-data-link" onClick={() => photoFilesRef.current && photoFilesRef.current.click()}>Or choose photo files</button>
                <p className="ze-data-help">{view.dataPhotos.length === 0 ? "No photos chosen yet. Put a different photo on each page or block: add a column that holds each photo's file name (for example ana.jpg), choose the folder here, then link a picture in step 3." : view.dataPhotos.length + " photo" + (view.dataPhotos.length === 1 ? "" : "s") + " kept in this project (shrunk to 1600 px)."}
                  {view.dataPhotos.length > 0 && <>{" "}<button type="button" className="ze-data-link" onClick={() => view.setDataPhotos([])}>Remove all</button></>}</p>
                {view.dataPhotos.length > 0 && <p className="ze-data-help">“Make one row per photo”: no spreadsheet needed, each photo becomes one card, in file-name order. It replaces a connected file.</p>}
                <Fold title="More: Calculated columns">
                  <CalcColumns headers={headers} records={merge.records} recordNo={merge.recordNo} defs={view.dataCalc} onAdd={merge.addCalc} onRemove={merge.removeCalc} />
                </Fold>
              </>
            )}
            {step === 1 && (
              <>
                <TileGrid>
                  <Tile icon="one" label="One per page" on={placement === "hand"} disabled={!hasPage} onClick={() => setPlacement("hand")} />
                  <Tile icon="flow" label="Flow" on={placement === "flow"} disabled={!hasPage} onClick={() => setPlacement("flow")} />
                  <Tile icon="cards" label="Cards" on={placement === "sheet"} disabled={!hasPage} onClick={() => setPlacement("sheet")} />
                </TileGrid>
                <p className="ze-data-help">{placement === "hand" ? "One record per page, or place copies of a data block by hand: each takes the next record." : placement === "flow" ? "The data blocks stack down the page, with a new page when one does not fit (directory, list)." : "Several cards or labels on each sheet."}</p>
                {placement === "sheet" && (
                  <>
                    <Sub>Sheet</Sub>
                    <TileGrid>
                      {GRID_PRESETS.map((p) => <Tile key={p.key} icon={SHEET_LOOK[p.key] ? SHEET_LOOK[p.key][0] : "b_own"} size={50} label={SHEET_LOOK[p.key] ? SHEET_LOOK[p.key][1] : p.label} sub={p.cols * p.rows + " per page"} title={p.label} on={merge.templatePage && merge.templatePage.dataSheet === p.key} disabled={!hasPage} onClick={() => merge.chooseSheet(p.key)} />)}
                      <Tile icon="b_own" size={50} label="My own" sub="your size" on={Boolean(merge.customSheet)} disabled={!hasPage} onClick={() => !merge.customSheet && merge.chooseSheet("custom")} />
                    </TileGrid>
                    {merge.customSheet && (
                      <>
                        <Sub>My own</Sub>
                        <TileGrid cols={2}>
                          <Tile icon="auto" label="Set size and count" on />
                          <Tile icon="copy" label="I place them" sub="no sheet" title="Leave the sheet and place the data blocks yourself" onClick={() => setPlacement("hand")} />
                        </TileGrid>
                        <div className="ze-dp-fields">
                          {[["w", "Card width (mm)"], ["h", "Height (mm)"], ["cols", "Across"], ["rows", "Down"]].map(([k, label]) => (
                            <label key={k + merge.customSheet[k]}>{label}
                              <input type="number" min="1" step={k === "w" || k === "h" ? "0.5" : "1"} defaultValue={merge.customSheet[k]} aria-label={label}
                                onBlur={(e) => setCustom(k, e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
                            </label>
                          ))}
                        </div>
                        <p className="ze-data-help">{merge.customSheet.cols * merge.customSheet.rows} per A4 page. Changing the width or height suggests how many fit; you can change the count.</p>
                        {customOverflows(merge.customSheet) && <p className="ze-data-warn">That many cards do not fit on an A4 page. Make them smaller or use fewer.</p>}
                      </>
                    )}
                    <p className="ze-data-help">Design <strong>one data block</strong> inside the dashed frame. Making pages repeats it in every cell, each with the next row, so you never copy or place anything.</p>
                    {merge.sheetMode && (
                      <>
                        <p className="ze-data-help">Label and card sizes are a guide: check them against your own sheet and print one test page on plain paper first.</p>
                        <label className="ze-data-row">Space between blocks (mm){" "}
                          <input className="ze-data-num" type="number" min="0" max="30" step="0.5" placeholder={String(Math.round(Math.max(merge.sheetPreset.gap.x, merge.sheetPreset.gap.y) * 10) / 10)} value={view.dataSheetGap === null ? "" : view.dataSheetGap}
                            onChange={(e) => merge.setSheetGap(e.target.value === "" ? null : Math.max(0, Math.min(30, Number(e.target.value) || 0)))} />
                        </label>
                        <p className="ze-data-help">{view.dataSheetGap === null ? "Empty: the sheet's own spacing." : "As many blocks fit as there is room for (keeping about 6 mm free round them for cutting marks), centred on the page. The dashed frame (with your card in it) moved to the first card's place: move it to line it up with a real sheet."} {merge.sheetPerPage} blocks on each sheet.</p>
                        <Sub>Print</Sub>
                        <TileGrid cols={2}>
                          <Tile icon="cut" label="Cut marks" title="Print cutting marks in the margins" on={view.dataSheetMarks} onClick={() => view.setDataSheetMarks(!view.dataSheetMarks)} />
                          <Tile icon="frame" label="Outlines" title="Print the outline of each block (to help cutting)" on={view.dataSheetOutline} onClick={() => view.setDataSheetOutline(!view.dataSheetOutline)} />
                        </TileGrid>
                        {view.dataSheetMarks && merge.sheetMarksCount === 0 && <p className="ze-data-warn">There is no room for cutting marks: the blocks leave no margin on this page. Move the frame in, or use a smaller card.</p>}
                      </>
                    )}
                  </>
                )}
                {placement !== "sheet" && <p className="ze-data-help">Design one data block, select its items and press <strong>Make data block</strong>.</p>}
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
                {placement === "hand" && <p className="ze-data-help">{merge.pageSlotCount === 0 ? "No data blocks on this page" + (merge.slotCount === 0 ? ": one record per page." : ".") : merge.pageSlotCount + " data block" + (merge.pageSlotCount === 1 ? "" : "s") + " on this page: each takes the next record."}</p>}
                <Fold title="More layout options: grouping, continuation pages, long letters" open={goal === "letters" || merge.blockMode || merge.letterMode}>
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
                  <div className="ze-data-title">Long letters</div>
                  <p className="ze-data-help">For letters: mark the text box that holds the long text. When a record's text is too long for the box, it carries on in a second page, and a third if needed; short ones stay on one page. Give the box a fixed height (draw it with the Text tool).</p>
                  <label className="ze-data-row"><input type="checkbox" disabled={!merge.selected.isText} checked={merge.selected.flowText} onChange={(e) => merge.setFlowText(e.target.checked)} /> The selected text box continues on the next page when it is full</label>
                  {merge.flowProblem && <p className="ze-data-warn">The long-text box has no fixed height, so it just grows and never fills. Draw it with the Text tool, or set its frame height.</p>}
                </Fold>
              </>
            )}
            {step === 2 && (
              <>
                <Sub>Selected on the page</Sub>
                <div className="ze-dp-sel"><Ico name={selKind === "Picture" || selKind === "QR code" ? (selKind === "QR code" ? "qr" : "photo") : "text"} size={18} /><span>{selKind || "Nothing"}</span><em>{selKind ? "click another to switch" : "click an item on the page"}</em></div>
                {(selKind === "Text" || !selKind || selKind === "Items") && (
                  <>
                    <Sub>{selKind === "Text" ? "Put a column in it" : "Columns"}</Sub>
                    <p className="ze-data-help">{hasPage ? (selKind === "Text" ? "Click a column to put it in the selected text box." : "Click a column to put it in a new text box on the page.") : "Open a page first."}</p>
                    <div className="ze-data-chips">
                      {headers.map((h) => <button key={h} type="button" className={"ze-data-chip" + (usedHere(h) ? " is-used" : "")} disabled={!hasPage} title={"Insert {{" + h + "}}"} onClick={() => merge.insertField(h)}>{usedHere(h) ? "✓ " : ""}{h}</button>)}
                    </div>
                    <p className="ze-data-help">{selKind === "Text" ? "✓ = already in this text." : "✓ = used on this page."}</p>
                  </>
                )}
                {selKind === "Picture" && (
                  <>
                    <Sub>It shows the photo named in</Sub>
                    <div className="ze-data-chips">
                      <button type="button" className={"ze-data-chip" + (merge.selected.picField === "" ? " is-used" : "")} onClick={() => merge.setPicField("")}>none</button>
                      {headers.map((h) => <button key={h} type="button" className={"ze-data-chip" + (merge.selected.picField === h ? " is-used" : "")} onClick={() => merge.setPicField(h)}>{h}</button>)}
                    </div>
                    {merge.selected.picField && merge.selected.picField !== "\u0000" && (
                      <>
                        <Sub>Photo in the box</Sub>
                        <TileGrid cols={2}>
                          <Tile icon="fill" label="Fill" sub="crop the overflow" on={merge.selected.picFit === "fill"} onClick={() => merge.setPicFit("fill")} />
                          <Tile icon="fit" label="Fit whole" sub="leave gaps" on={merge.selected.picFit === "fit"} onClick={() => merge.setPicFit("fit")} />
                        </TileGrid>
                      </>
                    )}
                    <Fold title="More: make this picture a QR code">
                      <label className="ze-data-row">Make the selected picture a QR code of{" "}
                        <textarea className="ze-qr-multiline" rows={2} placeholder="https://example.com/{{id}}" value={merge.selected.qrText} onChange={(e) => merge.setQrText(e.target.value)} />
                      </label>
                    </Fold>
                  </>
                )}
                {selKind === "QR code" && (
                  <>
                    <Sub>This QR code shows</Sub>
                    <label className="ze-data-row">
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
                <Sub>Not on the page yet?</Sub>
                <TileGrid>
                  <Tile icon="text" label="+ Text" disabled={!hasPage} onClick={merge.addText} />
                  <Tile icon="photo" label="+ Picture" disabled={!hasPage} onClick={merge.addPicture} />
                  <Tile icon="qr" label="+ QR code" disabled={!hasPage} onClick={merge.addQr} />
                </TileGrid>
                <p className="ze-data-help">Add an item, then select it and choose its column above. A QR code can show a different value on each page, such as a link or a ticket number.</p>
              </>
            )}
            {step === 3 && (
              <>
                <Sub>Check</Sub>
                {warnNodes.length === 0 ? <p className="ze-dp-ok">✓ Nothing to fix: every column the page uses is in the file.</p> : warnNodes}
                <Sub>Which rows</Sub>
                <div className="ze-data-row">Make pages for rows{" "}
                  <input className="ze-data-num" type="number" min="1" max={count} placeholder="1" aria-label="From row" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
                  {" "}to{" "}
                  <input className="ze-data-num" type="number" min="1" max={count} placeholder={String(count)} aria-label="To row" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
                </div>
                <Sub>After</Sub>
                <TileGrid cols={2}>
                  <Tile icon="eyeoff" label="Hide design page" title="Hide the page you designed (skipped when exporting)" on={hideTemplate} onClick={() => setHideTemplate(!hideTemplate)} />
                  <Tile icon="export" label="Export records" title={merge.exportGroups.length === 0 ? "Make pages first (data blocks put several records on a page, so they cannot be split by record)" : "One PDF for each record, with all of its pages"} disabled={merge.exportGroups.length === 0} onClick={() => setExportOpen(true)} />
                </TileGrid>
                <p className="ze-data-help">Export records makes files, zips or print PDFs, one per record, after the pages are made.</p>
                <Fold title="This row's values">
                  <div className="ze-data-rowvalues" aria-label="The chosen row">
                    {headers.slice(0, 8).map((h) => <div key={h}><span>{h}</span><strong title={String((merge.records[merge.recordNo] || {})[h] || "")}>{String((merge.records[merge.recordNo] || {})[h] || "") || "—"}</strong></div>)}
                    {headers.length > 8 && <div><span>…</span><strong>{headers.length - 8} more columns</strong></div>}
                  </div>
                </Fold>
              </>
            )}
          </div>
        )}
        {merge.message && <p className="ze-data-note" role="status">{merge.message}</p>}
      </div>
      {parsed && (
        <div className="ze-data-foot">
          {warnNodes.length > 0 && step !== 3 && <button type="button" className="ze-data-link ze-data-warn" onClick={() => setStep(3)}>⚠ {warnNodes.length} thing{warnNodes.length === 1 ? "" : "s"} to check: see step 4</button>}
          {merge.earlierCount > 0 && <p className="ze-data-help">{merge.earlierCount} page{merge.earlierCount === 1 ? "" : "s"} made from this page earlier will be replaced.</p>}
          <button type="button" className="ze-btn ze-btn-primary ze-data-wide ze-dp-make" disabled={!hasPage || chosenCount < 1 || (check.used.length === 0 && check.pictures.length === 0 && check.qrs.length === 0)} onClick={make}>
            <Ico name="play" size={18} />{confirming ? "Replace " + merge.earlierCount + " and make " + chosenCount + " — click to confirm" : "Make " + chosenCount + " page" + (chosenCount === 1 ? "" : "s")}
          </button>
          {merge.onGeneratedPage && <p className="ze-data-help">This page was made by a merge. Edit the page you designed, then make the pages again.</p>}
        </div>
      )}
      {EDGES.map((edge) => <div key={edge.key} className={"ze-layers-resize ze-layers-resize--" + edge.key} aria-hidden="true" onPointerDown={(e) => startResize(e, edge)} />)}
    </aside>
    <RecordExportDialog open={exportOpen} onClose={() => setExportOpen(false)} merge={merge} view={view} />
    </>
  );
}
