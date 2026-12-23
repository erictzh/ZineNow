// Document-wide view settings: rulers and ruler guides, guides, center guide, page numbers, onion skin, and the Layers panel.

import { DEFAULT_OUTPUT_DPI, EXPORT_DPI_CHOICES } from "../constants.js";
import { DEFAULT_GUIDE_COLOR, GUIDE_COLORS, normalizeGuides } from "../model/guideSet.js";
import { DEFAULT_GUIDE_BLEED_IN, DEFAULT_GUIDE_MARGIN_IN } from "../model/guides.js";
import { DEFAULT_LAYOUT_SETTINGS, normalizeLayoutSettings } from "../model/pageLayouts.js";
import { DEFAULT_PAGE_NUMBERS } from "../model/pageNumbers.js";
import { DEFAULT_RULER_UNIT } from "../model/rulers.js";

const { useState } = React;

export function useViewSettings() {
  const [guidesOn, setGuidesOn] = useState(false);
  const [centerGuideOn, setCenterGuideOn] = useState(false);
  const [guideFormat, setGuideFormat] = useState("match");
  // The Page Guide margin: horizontal (left and right) and vertical (top and bottom), kept in inches (typed in mm).
  const [guideMarginXIn, setGuideMarginXIn] = useState(DEFAULT_GUIDE_MARGIN_IN);
  const [guideMarginYIn, setGuideMarginYIn] = useState(DEFAULT_GUIDE_MARGIN_IN);
  const [guideBleedIn, setGuideBleedIn] = useState(DEFAULT_GUIDE_BLEED_IN);
  const [pageNumbers, setPageNumbers] = useState(DEFAULT_PAGE_NUMBERS);
  const [onionSkinOn, setOnionSkinOn] = useState(false);
  const [onionSkinOpacity, setOnionSkinOpacity] = useState(0.3);
  const [layersOpen, setLayersOpen] = useState(true);
  // Rulers along the canvas, and the guides dragged out of them (model/rulers.js).
  const [rulersOn, setRulersOn] = useState(true);
  const [rulerUnit, setRulerUnit] = useState(DEFAULT_RULER_UNIT);
  const [rulerGuides, setRulerGuides] = useState([]); // the global guides (every page); page guides live on their page
  const [guideColor, setGuideColor] = useState(DEFAULT_GUIDE_COLOR); // the colour of the next guide drawn (the last one chosen)
  const [snapToGuidesOn, setSnapToGuidesOn] = useState(true);
  const [guidesLocked, setGuidesLocked] = useState(false); // frozen: guides can't be dragged, removed or added
  // Page > Layout: the sizes every ready-made layout uses (model/pageLayouts.js), for this file only; saved with the project.
  const [layoutSettings, setLayoutSettings] = useState(DEFAULT_LAYOUT_SETTINGS);
  // Export PDF with the bleed (on) or trimmed to the cut size (off), and crop marks (only with bleed). Saved with the project.
  const [exportBleed, setExportBleed] = useState(true);
  const [exportCropMarks, setExportCropMarks] = useState(false);
  const [exportDpi, setExportDpi] = useState(DEFAULT_OUTPUT_DPI); // pixels per inch of an exported PDF or picture; saved with the project
  const [svgOutlineText, setSvgOutlineText] = useState(true); // SVG export: letters as outlines (no fonts needed to open it in Illustrator)
  const [layersPosition, setLayersPosition] = useState(null);
  const [layersSize, setLayersSize] = useState(null); // { width, height } once its edges are dragged
  // Project > Embed Fonts…: save the system fonts the text uses inside the file (ON by default: a project saved before this existed gets them on its next save,
  // unless the box is unticked), and the face keys left out of that. Saved with the project.
  const [embedFonts, setEmbedFonts] = useState(true);
  const [embedFontsSkip, setEmbedFontsSkip] = useState([]);
  // Data merge (Data button): the spreadsheet file kept inside the project ({ name, text } or null), the order of its rows ("file", "id-asc", "id-desc"),
  // whether the page shows the chosen row's values, and whether the Data panel is open. Saved with the project (except the panel being open).
  const [dataSource, setDataSource] = useState(null);
  const [dataOrder, setDataOrder] = useState("file");
  const [dataPreviewOn, setDataPreviewOn] = useState(true);
  const [dataPanelOpen, setDataPanelOpen] = useState(false);
  // Advanced data merge (data blocks, Group by): off until switched on; the choice is remembered in this browser, not in the project.
  const [dataAdvanced, setDataAdvancedState] = useState(() => { try { return localStorage.getItem("zeditor.dataAdvanced") === "1"; } catch { return false; } });
  const setDataAdvanced = (on) => { setDataAdvancedState(on); try { localStorage.setItem("zeditor.dataAdvanced", on ? "1" : "0"); } catch { /* not remembered */ } };
  const [dataTemplateColumns, setDataTemplateColumns] = useState([]); // columns the opened data template expects (shown in the Data panel until data is connected; not saved)
  const [dataCalc, setDataCalc] = useState([]); // calculated columns ([{ name, kind, ... }], model/dataMerge/calc.js); saved with the project
  const [dataExportPattern, setDataExportPattern] = useState(""); // file name pattern for Export each record as a PDF ("" = the first column); saved with the project
  const [dataSheetGap, setDataSheetGap] = useState(null); // mm between the cards of a sheet (null = the sheet's own spacing); saved with the project
  const [dataSheetMarks, setDataSheetMarks] = useState(true); // cutting marks in the margins of a made sheet; saved with the project
  const [dataSheetOutline, setDataSheetOutline] = useState(false); // print each card's outline (for cutting) when a sheet is made; saved with the project
  const [dataListColumns, setDataListColumns] = useState(1); // columns of a flowing list (1 to 4); saved with the project
  const [dataListColumnGap, setDataListColumnGap] = useState(6); // mm between those columns
  const [dataListNewPage, setDataListNewPage] = useState(false); // each group of a flowing list starts on a new page
  const [dataListGap, setDataListGap] = useState(3); // mm between the entries of a flowing list; saved with the project
  const [dataPhotos, setDataPhotos] = useState([]); // the photo folder for picture fields: [{ name, src, width, height }]; saved with the project
  const [dataGroupBy, setDataGroupBy] = useState(""); // the column the records are grouped by ("" = none); saved with the project
  const [dataRepeatOthers, setDataRepeatOthers] = useState(true); // non-data items repeat on every page of a group; saved with the project
  // Minimized (– button): the panel folds to a small bar at the bottom right; closed (× button) hides it. Neither is saved with the project.
  const [dataMinimized, setDataMinimized] = useState(false);
  const [layersMinimized, setLayersMinimized] = useState(false);

  // The part of these settings a saved project carries.
  function settingsForSave() {
    return {
      guidesOn, guideFormat, guideMarginXIn, guideMarginYIn, guideBleedIn, centerGuideOn,
      onionSkinOn, onionSkinOpacity, pageNumbers,
      rulersOn, rulerUnit, rulerGuides, guideColor, snapToGuidesOn, guidesLocked,
      embedFonts, embedFontsSkip, layoutSettings, exportBleed, exportCropMarks, exportDpi, svgOutlineText, dataSource, dataOrder, dataPreviewOn, dataGroupBy, dataRepeatOthers, dataPhotos, dataCalc, dataExportPattern, dataListGap, dataListColumns, dataListColumnGap, dataListNewPage, dataSheetOutline, dataSheetGap, dataSheetMarks,
    };
  }

  // Restores settings from an opened project; ones it doesn't mention stay as they are.
  function applySavedSettings(s) {
    if (s.guidesOn !== undefined) setGuidesOn(s.guidesOn);
    if (s.centerGuideOn !== undefined) setCenterGuideOn(s.centerGuideOn);
    if (s.guideFormat !== undefined) setGuideFormat(s.guideFormat);
    // A project saved before the margin had two sides has one value for both.
    if (s.guideMarginXIn !== undefined) setGuideMarginXIn(s.guideMarginXIn); else if (s.guideMarginIn !== undefined) setGuideMarginXIn(s.guideMarginIn);
    if (s.guideMarginYIn !== undefined) setGuideMarginYIn(s.guideMarginYIn); else if (s.guideMarginIn !== undefined) setGuideMarginYIn(s.guideMarginIn);
    if (s.guideBleedIn !== undefined) setGuideBleedIn(s.guideBleedIn);
    if (s.onionSkinOn !== undefined) setOnionSkinOn(s.onionSkinOn);
    if (s.onionSkinOpacity !== undefined) setOnionSkinOpacity(s.onionSkinOpacity);
    setPageNumbers({ ...DEFAULT_PAGE_NUMBERS, ...(s.pageNumbers || {}) });
    if (s.rulersOn !== undefined) setRulersOn(s.rulersOn);
    if (s.rulerUnit !== undefined) setRulerUnit(s.rulerUnit);
    if (s.snapToGuidesOn !== undefined) setSnapToGuidesOn(s.snapToGuidesOn);
    setGuidesLocked(s.guidesLocked === true);
    setExportBleed(s.exportBleed !== false);
    setExportCropMarks(s.exportCropMarks === true);
    setExportDpi(EXPORT_DPI_CHOICES.includes(s.exportDpi) ? s.exportDpi : DEFAULT_OUTPUT_DPI);
    setSvgOutlineText(s.svgOutlineText !== false);
    setLayoutSettings(normalizeLayoutSettings(s.layoutSettings)); // older files: the app's defaults
    setEmbedFonts(s.embedFonts !== false); // a project that says nothing (older files) gets the default: on
    setEmbedFontsSkip(Array.isArray(s.embedFontsSkip) ? s.embedFontsSkip.filter((k) => typeof k === "string") : []);
    setDataSource(s.dataSource && typeof s.dataSource.text === "string" ? { name: String(s.dataSource.name || "data.csv"), text: s.dataSource.text } : null);
    setDataOrder(["file", "id-asc", "id-desc"].includes(s.dataOrder) ? s.dataOrder : "file");
    setDataPreviewOn(s.dataPreviewOn !== false);
    setDataGroupBy(typeof s.dataGroupBy === "string" ? s.dataGroupBy : "");
    setDataRepeatOthers(s.dataRepeatOthers !== false);
    setDataListColumns(Number.isFinite(s.dataListColumns) ? Math.max(1, Math.min(4, Math.round(s.dataListColumns))) : 1);
    setDataListColumnGap(Number.isFinite(s.dataListColumnGap) ? Math.max(0, Math.min(50, s.dataListColumnGap)) : 6);
    setDataListNewPage(s.dataListNewPage === true);
    setDataSheetOutline(s.dataSheetOutline === true);
    setDataSheetGap(Number.isFinite(s.dataSheetGap) ? Math.max(0, Math.min(30, s.dataSheetGap)) : null);
    setDataSheetMarks(s.dataSheetMarks !== false);
    setDataListGap(Number.isFinite(s.dataListGap) ? Math.max(0, Math.min(50, s.dataListGap)) : 3);
    setDataExportPattern(typeof s.dataExportPattern === "string" ? s.dataExportPattern : "");
    setDataCalc(Array.isArray(s.dataCalc) ? s.dataCalc.filter((d) => d && typeof d.name === "string" && typeof d.kind === "string") : []);
    setDataPhotos(Array.isArray(s.dataPhotos) ? s.dataPhotos.filter((p) => p && typeof p.name === "string" && typeof p.src === "string" && p.width > 0 && p.height > 0) : []);
    setRulerGuides(normalizeGuides(s.rulerGuides)); // older files: guides without a colour get the default
    setGuideColor(GUIDE_COLORS.some((c) => c.key === s.guideColor) ? s.guideColor : DEFAULT_GUIDE_COLOR);
  }

  return {
    guidesOn, setGuidesOn, centerGuideOn, setCenterGuideOn, guideFormat, setGuideFormat,
    guideMarginXIn, setGuideMarginXIn, guideMarginYIn, setGuideMarginYIn, guideBleedIn, setGuideBleedIn, exportBleed, setExportBleed, exportCropMarks, setExportCropMarks, exportDpi, setExportDpi, svgOutlineText, setSvgOutlineText,
    pageNumbers, setPageNumbers, onionSkinOn, setOnionSkinOn, onionSkinOpacity, setOnionSkinOpacity,
    layersOpen, setLayersOpen, layersPosition, setLayersPosition, layersSize, setLayersSize,
    rulersOn, setRulersOn, rulerUnit, setRulerUnit, rulerGuides, setRulerGuides, guideColor, setGuideColor, snapToGuidesOn, setSnapToGuidesOn, guidesLocked, setGuidesLocked,
    embedFonts, setEmbedFonts, embedFontsSkip, setEmbedFontsSkip, layoutSettings, setLayoutSettings,
    dataSource, setDataSource, dataOrder, setDataOrder, dataPreviewOn, setDataPreviewOn, dataPanelOpen, setDataPanelOpen, dataAdvanced, setDataAdvanced, dataGroupBy, setDataGroupBy, dataRepeatOthers, setDataRepeatOthers, dataPhotos, setDataPhotos, dataCalc, setDataCalc, dataExportPattern, setDataExportPattern, dataListGap, setDataListGap, dataListColumns, setDataListColumns, dataListColumnGap, setDataListColumnGap, dataListNewPage, setDataListNewPage, dataSheetOutline, setDataSheetOutline, dataSheetGap, setDataSheetGap, dataSheetMarks, setDataSheetMarks, dataTemplateColumns, setDataTemplateColumns, dataMinimized, setDataMinimized, layersMinimized, setLayersMinimized,
    settingsForSave, applySavedSettings,
  };
}
