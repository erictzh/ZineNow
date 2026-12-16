// ZEditor's right-click menus: one listener on the window that works out what was clicked (an item on the page, empty page space, a page
// thumbnail, a Layers panel row), selects it the way a click would, and opens the matching menu (menuItems.js) with the shared pop-up
// (shared/js/contextMenu/). A long press on a touch screen sends the same "contextmenu" event, so it opens the same menu.
//
// Left to the browser (its own menu stays): fields and text being edited (spell-check, paste), any pop-up window, the menu itself, and
// everything while the gear's "ZEditor right-click menu" box is unticked (a switch for debugging).

import { useContextMenu } from "../../../../../shared/js/contextMenu/useContextMenu.jsx";
import { withGroupMates } from "../../model/annotations.js";
import { clipTargets } from "../../model/clipping.js";
import { itemMenu, layerMenu, pageSpotMenu, thumbMenu, arrangeSlot } from "./menuItems.js";
import { menuLook, ownMenuEnabled } from "./menuPrefs.js";

const { useEffect, useRef } = React;

const isField = (t) => { const tag = (t && t.tagName) || ""; return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(t && t.isContentEditable); };

// `app`: { doc, selection, edits, pageOps, clipboard, exporter, modalOpen } as App.jsx has them (read fresh at each right-click).
export function useZeditorContextMenu(app) {
  const cm = useContextMenu();
  const appRef = useRef(app);
  appRef.current = app;
  const cmRef = useRef(cm);
  cmRef.current = cm;

  useEffect(() => {
    function onContextMenu(e) {
      const t = e.target;
      if (!(t instanceof Element) || !ownMenuEnabled() || appRef.current.modalOpen) return;
      if (t.closest(".zn-cm") || isField(t)) return;
      const { doc } = appRef.current;
      let built = null;
      const thumb = t.closest("[data-thumb-idx]");
      const layerRow = t.closest("[data-layer-id]");
      const groupRow = t.closest(".ze-layer-group-row");
      const annEl = t.closest(".ze-artboard-zoom [data-ann-id]");
      const board = t.closest(".ze-artboard-zoom");
      if (thumb) built = thumbMenuFor(Number(thumb.getAttribute("data-thumb-idx")));
      else if (groupRow && doc.selectedIdx !== null) {
        // A group's header row: a click selects the whole group; the menu opens once that has reached the state.
        e.preventDefault();
        const x = e.clientX, y = e.clientY;
        groupRow.click();
        requestAnimationFrame(() => requestAnimationFrame(() => cmRef.current.open(x, y, layerMenuFor(groupRow), { look: menuLook() })));
        return;
      }
      else if (layerRow && doc.selectedIdx !== null) built = layerMenuFor(layerRow);
      else if (board && doc.selectedIdx !== null) built = annEl ? itemMenuFor(Number(annEl.getAttribute("data-ann-id"))) : spotMenuFor(e, board);
      if (!built) return;
      e.preventDefault();
      cmRef.current.open(e.clientX, e.clientY, built, { look: menuLook() });
    }
    window.addEventListener("contextmenu", onContextMenu);
    return () => window.removeEventListener("contextmenu", onContextMenu);
  }, []);

  // ---- helpers over the live app state -----------------------------------------------------------------------------------------------
  const page = () => { const { doc } = appRef.current; return doc.selectedIdx === null ? null : doc.pages[doc.selectedIdx]; };
  const anns = () => (page() && page().annotations) || [];
  const selectedIds = () => appRef.current.selection.selectedAnnotationIds();
  const selectedAnns = () => { const ids = selectedIds(); return anns().filter((a) => ids.includes(a.id)); };

  function arrange(kind) {
    const { edits } = appRef.current;
    const topFirst = anns().slice().reverse();
    const ids = withGroupMates(topFirst, selectedIds());
    const rows = topFirst.flatMap((a, row) => (ids.includes(a.id) ? [row] : []));
    const slot = arrangeSlot(kind, rows, topFirst.length);
    if (slot !== null) edits.handleReorderLayers(ids, slot);
  }
  function toggleFlag(flag) {
    const { edits } = appRef.current;
    const list = selectedAnns();
    const on = !list.every((a) => a[flag]); // all already on: switch off, else switch all on
    for (const a of list) if (Boolean(a[flag]) !== on) edits.handleToggleLayerFlag(a, flag);
  }
  function pagePointAt(e, board) {
    const canvas = board.querySelector("canvas") || board;
    const r = canvas.getBoundingClientRect();
    const z = appRef.current.zoomValue();
    return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
  }
  // Clipping masks (model/clipping.js): what the clip entries offer for these layers, and what they do.
  function clipState(list) {
    const ids = list.map((a) => a.id);
    return { canClip: clipTargets(anns(), ids).length > 0, canRelease: list.some((a) => a.clipToBelow) };
  }
  // The actions shared by several menus.
  function common() {
    const { selection, edits, clipboard } = appRef.current;
    return {
      copy: clipboard.copy,
      paste: clipboard.paste,
      duplicate: clipboard.duplicate,
      group: edits.handleGroupSelection,
      ungroup: edits.handleUngroupSelection,
      arrange,
      toggleLock: () => toggleFlag("locked"),
      toggleHide: () => toggleFlag("hidden"),
      deleteItems: edits.handleDeleteAnnotation,
      clip: () => edits.handleSetClip(selectedIds(), true),
      releaseClip: () => edits.handleSetClip(selectedIds(), false),
    };
  }
  function pageActions(idx) {
    const { pageOps, exporter, doc } = appRef.current;
    return {
      insertBlankAfter: () => pageOps.handleInsertBlank(idx + 1),
      duplicatePage: () => pageOps.handleDuplicate(idx),
      rotatePage: () => pageOps.handleRotate(idx),
      toggleHidden: () => pageOps.handleToggleHidden(idx),
      deletePage: () => pageOps.handleDeleteThumbnail(idx),
      downloadPage: exporter && exporter.handleExportImage ? (format) => exporter.handleExportImage(format, idx) : null,
    };
  }

  // ---- the four menus ----------------------------------------------------------------------------------------------------------------
  function itemMenuFor(annId) {
    const { selection, clipboard } = appRef.current;
    if (!selectedIds().includes(annId)) selection.handleSelectAnnotation(annId, false, false);
    const ids = new Set([annId, ...selectedIds()]); // the click may not have reached the state yet: the clicked item counts
    const list = anns().filter((a) => ids.has(a.id));
    const one = list.length === 1 ? list[0] : null;
    const state = {
      count: list.length,
      canGroup: list.length > 1,
      canUngroup: list.some((a) => a.groupId),
      anyLocked: list.some((a) => a.locked),
      canCrop: Boolean(one && one.type === "image"),
      cropping: Boolean(one && selection.croppingAnnId === one.id),
      ...clipState(list),
      canPaste: true, // the real clipboard decides at paste time (a picture or text from elsewhere also works)
    };
    return itemMenu(state, { ...common(), crop: () => one && selection.handleToggleCrop(one.id) });
  }
  function spotMenuFor(e, board) {
    const { doc, selection, edits, clipboard } = appRef.current;
    const at = pagePointAt(e, board);
    const idx = doc.selectedIdx;
    const state = { canPaste: true, hasItems: anns().some((a) => !a.hidden && !a.locked), pageHidden: Boolean(page().hidden), pageCount: doc.pages.length };
    return pageSpotMenu(state, {
      ...pageActions(idx),
      pasteHere: () => clipboard.paste(at),
      addTextHere: () => edits.handleAddText(Math.max(0, Math.round(at.x)), Math.max(0, Math.round(at.y)), 320, 0),
      addPicture: edits.handleImageToolClick,
      selectAll: () => {
        const ids = anns().filter((a) => !a.hidden && !a.locked).map((a) => a.id);
        selection.setSelectedAnnId(ids[0] ?? null);
        selection.setSelectedAnnIds(ids.slice(1));
      },
    });
  }
  function thumbMenuFor(idx) {
    const { doc, selection } = appRef.current;
    if (idx !== doc.selectedIdx && !doc.selectedPageIndices.includes(idx)) selection.handleSelectPage(idx, false);
    const p = doc.pages[idx];
    return thumbMenu({ pageHidden: Boolean(p && p.hidden), pageCount: doc.pages.length }, pageActions(idx));
  }
  function layerMenuFor(row) {
    const { selection } = appRef.current;
    const isGroup = row.classList.contains("ze-layer-group-row");
    const id = isGroup ? null : Number(row.getAttribute("data-layer-id"));
    const ann = isGroup ? null : anns().find((a) => a.id === id);
    if (!isGroup && !ann) return null;
    if (!isGroup && !selectedIds().includes(id) && !ann.hidden && !ann.locked) selection.handleSelectLayer(id, false, false);
    const ids = new Set(isGroup || selectedIds().includes(id) ? selectedIds() : [id]);
    const list = anns().filter((a) => ids.has(a.id));
    return layerMenu(
      { count: list.length, canGroup: list.length > 1, canUngroup: list.some((a) => a.groupId), locked: list.every((a) => a.locked), hidden: list.every((a) => a.hidden), ...clipState(list) },
      { ...common(), rename: () => row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })) },
    );
  }

  return cm.menu;
}
