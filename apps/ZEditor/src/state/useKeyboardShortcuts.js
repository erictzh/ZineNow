// Keyboard shortcuts and pasting images from the clipboard (the list shown to users is ui/dialogs/shortcuts.js).

import { translatedAnnotation } from "../model/annotations.js";
import { angleOf } from "../model/controls.js";
import { standaloneCopy } from "../model/text/threads.js";
import { resolvePageText } from "../render/pageText.js";

const { useRef, useEffect } = React;

// The marker the editor puts on the real clipboard when items are copied: readable text, plus a token that matches the editor's own slot.
const MARKER = "ZEditor items";
const newToken = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isItemsMarker = (text) => typeof text === "string" && text.startsWith(MARKER);
const markerText = (count, token) => MARKER + " (" + count + (count === 1 ? " item" : " items") + ") #" + token;

// `app` is the editor's current state and handlers. It's read through a
// ref, so the listeners are attached once yet always act on this render's
// values — no stale state (e.g. Ctrl+S saving old settings).
export function useKeyboardShortcuts(app) {
  const appRef = useRef(app);
  appRef.current = app;
  // The items last copied inside the editor: { token, items }. A plain ref, not state, since copying shouldn't trigger a re-render. The real clipboard
  // holds a short text marker carrying the same token, so a paste can tell "my own items" from "something copied elsewhere since".
  const clipboardRef = useRef(null);

  // Copies the selected items (and the rest of any group one of them belongs to) into the editor's own slot. Returns how many.
  function copyItems() {
    const { doc, selection } = appRef.current;
    if (doc.selectedIdx === null || selection.selectedAnnId === null) return 0;
    // A frame of a threaded story copies as a box of its own: its look and the words it shows.
    const views = resolvePageText(doc.pages[doc.selectedIdx].annotations || []);
    const ids = selection.selectedAnnotationIds();
    const groups = new Set(views.filter((a) => ids.includes(a.id) && a.groupId).map((a) => a.groupId));
    const chosen = views.filter((a) => ids.includes(a.id) || (a.groupId && groups.has(a.groupId))).map((a) => (a.type === "text" ? standaloneCopy(a) : a));
    if (!chosen.length) return 0;
    clipboardRef.current = { token: newToken(), items: JSON.parse(JSON.stringify(chosen)), fromPage: doc.selectedIdx, pastes: {} };
    return chosen.length;
  }
  // Pastes the editor's own items. On the page they were copied from they step 20 px further each time (so copies never hide each other); on another
  // page the first paste lands in the same spot. A stroke's whole point list shifts together. Copied groups stay groups (new ones).
  // `at` ({ x, y } in page px): put the top-left corner of what was copied there (the context menu's "Paste here") instead of stepping.
  function pasteItems(at) {
    const { doc, selection, edits } = appRef.current;
    if (!clipboardRef.current || doc.selectedIdx === null) return false;
    const clip0 = clipboardRef.current;
    const done = clip0.pastes[doc.selectedIdx] || 0;
    let dx, dy;
    if (at) {
      const corners = clip0.items.map((c) => (c.points && c.points.length ? { x: Math.min(...c.points.map((p) => p[0])), y: Math.min(...c.points.map((p) => p[1])) } : { x: c.x || 0, y: c.y || 0 }));
      dx = at.x - Math.min(...corners.map((c) => c.x));
      dy = at.y - Math.min(...corners.map((c) => c.y));
    } else {
      clip0.pastes[doc.selectedIdx] = done + 1;
      dx = dy = doc.selectedIdx === clip0.fromPage ? 20 * (done + 1) : 20 * done;
    }
    const newGroups = new Map();
    const copies = clip0.items.map((clip) => {
      const copy = { ...translatedAnnotation(clip, dx, dy), id: doc.nextAnnIdRef.current++ };
      if (clip.groupId) {
        if (!newGroups.has(clip.groupId)) newGroups.set(clip.groupId, "g" + doc.nextAnnIdRef.current++);
        copy.groupId = newGroups.get(clip.groupId);
      } else copy.groupId = undefined;
      return copy;
    });
    edits.updateAnnotationsFor(doc.selectedIdx, (anns) => [...anns, ...copies]);
    selection.setSelectedAnnId(copies[0].id);
    selection.setSelectedAnnIds(copies.slice(1).map((c) => c.id));
    return true;
  }
  // Plain text from elsewhere becomes a new text box.
  function addTextBox(text, at) {
    const { doc, selection, edits } = appRef.current;
    if (doc.selectedIdx === null) return;
    const id = doc.nextAnnIdRef.current;
    edits.handleAddText(at ? at.x : 60, at ? at.y : 60, 320, 0);
    edits.handleUpdateAnnotation(id, { text: text.slice(0, 5000) });
    selection.setEditingAnnId(null);
    selection.setTool("select");
  }
  // What a paste brings, decided by what is on the REAL clipboard: a picture, else the editor's own items (its marker), else plain text.
  function routePaste({ file, text, at }) {
    const { doc, edits, status } = appRef.current;
    if (doc.selectedIdx === null) return;
    if (file) { edits.addImageAnnotationFromFile(file, doc.selectedIdx); return; }
    if (isItemsMarker(text)) {
      if (clipboardRef.current && text.includes("#" + clipboardRef.current.token)) pasteItems(at);
      else if (status) status.setNotice("Those items were copied in another window or tab, so they can't be pasted here. Copy them again in this one.");
      return;
    }
    if (text && text.trim()) addTextBox(text, at);
  }
  // The Paste button for touch screens: reads the clipboard itself (the browser may ask once to allow it).
  async function pasteFromButton(at) {
    const { status } = appRef.current;
    if (at && at.nativeEvent) at = null; // called as a button's click handler: no spot
    const place = at && Number.isFinite(at.x) ? at : undefined;
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) throw new Error("no clipboard access");
      let file = null, text = "";
      for (const item of await navigator.clipboard.read()) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType && !file) file = new File([await item.getType(imageType)], "pasted." + imageType.split("/")[1].replace("jpeg", "jpg"), { type: imageType });
        if (!text && item.types.includes("text/plain")) text = await (await item.getType("text/plain")).text();
      }
      routePaste({ file, text, at: place });
    } catch {
      if (pasteItems(place)) { if (status) status.setNotice("Couldn't read the clipboard, so this pasted the last items copied here. Allow clipboard access when asked to paste pictures."); }
      else if (status) status.setNotice("Couldn't read the clipboard. Allow it when asked, or press Ctrl+V with a keyboard.");
    }
  }
  function duplicateSelection() { if (copyItems()) pasteItems(); } // does not touch the real clipboard

  useEffect(() => {
    function handleKeyDown(e) {
      const { doc, history, selection, edits, pageOps, project, marquee, modalOpen, zoom } = appRef.current;
      const { pages, selectedIdx, selectedPageIndices, setSelectedIdx, setSelectedPageIndices, nextAnnIdRef } = doc;
      const { selectedAnnId, selectedAnnIds, setSelectedAnnId, selectTool } = selection;
      // Save works even mid-typing in a field; the browser's own "Save
      // page" dialog is always suppressed.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!modalOpen) project.handleSaveProject({ saveAs: e.shiftKey });
        return;
      }
      // The browser's zoom keys zoom the page instead of the whole window (which would scale the panels and rulers
      // too): Ctrl + / Ctrl - step in and out, Ctrl 0 goes to 100%. Works while typing in a field as well; only
      // while a page is open and no pop-up is showing, otherwise the browser's own zoom is left alone.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !modalOpen && selectedIdx !== null) {
        const dir = e.key === "+" || e.key === "=" || e.code === "NumpadAdd" ? 1 : e.key === "-" || e.key === "_" || e.code === "NumpadSubtract" ? -1 : e.key === "0" || e.code === "Numpad0" ? 0 : null;
        if (dir !== null) {
          e.preventDefault();
          if (dir === 0) zoom.zoomReset(); else zoom.zoomStep(dir);
          return;
        }
      }
      const tag = (e.target && e.target.tagName) || "";
      // A slider, tick box or radio button that still has focus (after dragging the eraser's size, say) has no text to undo, so Ctrl+Z / Ctrl+Y
      // must reach the document's own undo, not be swallowed by the field.
      const nonText = tag === "INPUT" && /^(range|checkbox|radio|button|color)$/i.test(e.target.type || "");
      if (nonText && !modalOpen && (e.ctrlKey || e.metaKey) && !e.altKey && ["z", "y"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        if (e.key.toLowerCase() === "z" && !e.shiftKey) history.handleUndo(); else history.handleRedo();
        return;
      }
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return; // let native undo/typing run inside text fields
      if (modalOpen) return; // a modal is up — its own buttons handle input
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod) {
        if (key === "z" && !e.shiftKey) { e.preventDefault(); history.handleUndo(); return; }
        if ((key === "z" && e.shiftKey) || key === "y") { e.preventDefault(); history.handleRedo(); return; }
        if (key === "r") { e.preventDefault(); if (selectedIdx !== null) pageOps.handleRotate(selectedIdx); return; }
        if (key === "j") { e.preventDefault(); marquee.makeLayer(e.shiftKey ? "cut" : "copy"); return; } // Layer via Copy / Layer via Cut, from the Marquee
        if (key === "g" && e.altKey) { // Ctrl+Alt+G: clipping mask on/off for the selected layers (as in Photoshop)
          e.preventDefault();
          if (selectedAnnId !== null) edits.handleClipSelection();
          return;
        }
        if (key === "g") { e.preventDefault(); if (e.shiftKey) edits.handleUngroupSelection(); else edits.handleGroupSelection(); return; }
        // Ctrl+C and Ctrl+V are not handled here: the browser's own copy and paste events (below) do them, so the real clipboard decides what a paste brings.
        return; // any other Ctrl/Cmd combo — leave the browser's own default alone
      }

      // Enter while cropping a picture applies the crop (it is already shown live; this leaves crop mode).
      if (key === "enter" && selection.croppingAnnId !== null) {
        e.preventDefault();
        selection.handleToggleCrop(selection.croppingAnnId);
        return;
      }
      // Delete and Backspace both delete the selected layer(s). With no layer selected Delete removes the page (or the selected pages); Backspace
      // does not (it is too easy to hit by accident).
      if (key === "delete" || key === "backspace") {
        e.preventDefault();
        if (selection.tool === "marquee") return; // the selected layer is only the marquee's target: Delete must not remove it
        if (selectedAnnId !== null) edits.handleDeleteAnnotation();
        else if (key === "delete" && selectedIdx !== null) {
          if (selectedPageIndices.length > 0) pageOps.handleDeleteSelectedPages();
          else pageOps.handleDelete(selectedIdx);
        }
        return;
      }
      const nudge = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key];
      if (nudge && selectedAnnId !== null) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const ids = [selectedAnnId, ...selectedAnnIds];
        edits.handleMoveAnnotations((pages[selectedIdx].annotations || []).filter((a) => ids.includes(a.id)), nudge[0] * step, nudge[1] * step);
        return;
      }
      if (key === "v") { selectTool("select"); return; }
      if (key === "t") { selectTool("text"); return; }
      if (key === "i") { edits.handleImageToolClick(); return; }
      if (key === "r") { selectTool("rect"); return; }
      if (key === "e") { selectTool("ellipse"); return; }
      if (key === "h") { selectTool("highlighter"); return; }
      if (key === "l") { selectTool("line"); return; }
      if (key === "m") { selectTool("marquee"); return; }
      if (key === "u") { selectTool("measure"); return; } // "ukur"
      if (key === "c") {
        // Crop on/off for the selected image: the same as the Format panel's Crop switch, which is
        // unavailable on a rotated image (unless it is already cropping).
        const img = selectedIdx === null || selectedAnnIds.length > 0 ? null : (pages[selectedIdx].annotations || []).find((a) => a.id === selectedAnnId && a.type === "image");
        if (img && (selection.croppingAnnId === img.id || !angleOf(img))) selection.handleToggleCrop(img.id);
        return;
      }
      if (key === "d") { selectTool("pen"); return; } // "Draw" in the UI — see the tool bar
      if (key === "arrowup") { e.preventDefault(); setSelectedPageIndices([]); setSelectedIdx((cur) => (cur === null ? cur : Math.max(0, cur - 1))); return; }
      if (key === "arrowdown") { e.preventDefault(); setSelectedPageIndices([]); setSelectedIdx((cur) => (cur === null ? cur : Math.min(pages.length - 1, cur + 1))); return; }
    }

    // Copy and paste use the browser's own events, so the real clipboard is the single source: whatever was copied last (items in the editor, a
    // screenshot, a picture from a web page, some text) is what a paste brings. Copying items writes a short marker text onto the clipboard.
    const inField = (e) => { const t = e.target, tag = (t && t.tagName) || ""; return tag === "INPUT" || tag === "TEXTAREA" || Boolean(t && t.isContentEditable); };
    function handleCopy(e) {
      const { modalOpen } = appRef.current;
      if (inField(e) || modalOpen) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return; // text selected in a panel: the browser copies that
      const n = copyItems();
      if (!n) return;
      e.preventDefault();
      e.clipboardData.setData("text/plain", markerText(n, clipboardRef.current.token));
    }
    function handlePaste(e) {
      const { doc, modalOpen } = appRef.current;
      if (inField(e) || modalOpen || doc.selectedIdx === null) return;
      const cd = e.clipboardData;
      if (!cd) return;
      const imageItem = Array.from(cd.items || []).find((item) => item.type && item.type.startsWith("image/"));
      const text = cd.getData("text/plain");
      if (!imageItem && !(text && text.trim())) return;
      e.preventDefault();
      routePaste({ file: imageItem ? imageItem.getAsFile() : null, text });
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("copy", handleCopy);
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("copy", handleCopy);
      window.removeEventListener("paste", handlePaste);
    };
  }, []);
  return {
    copy: () => { if (!document.execCommand("copy")) copyItems(); },
    paste: pasteFromButton, // (at?) at = { x, y } in page px: the top-left of what is pasted goes there
    duplicate: duplicateSelection,
    hasCopied: () => Boolean(clipboardRef.current), // items were copied inside the editor (the real clipboard may hold something newer)
  };
}
