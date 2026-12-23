// The artboard: shows the page at its zoom with its items on top, and routes mouse presses for each tool.

import { MAIN_SCALE } from "../../constants.js";
import { withGroupMates } from "../../model/annotations.js";
import { clipBaseIndex, isClipped } from "../../model/clipping.js";
import { angleOf, blendOf } from "../../model/controls.js";
import { dragBox } from "../../model/geometry.js";
import { DEFAULT_RECT_SIZE } from "../../model/rect.js";
import { constrainTo45, snapToGuides } from "../../model/rulers.js";
import { bleedPt } from "../../model/bleed.js";
import { snapBox } from "../../model/snapTargets.js";
import { snapStore } from "./snapStore.js";
import { lineFields, snapLineEnd } from "../../model/lineStyles.js";
import { strokeHitTest } from "../../model/strokes.js";
import { withTouchModifier } from "../touchInput.js";
import { hitsItem } from "../../render/itemGeometry.js";
import { resolvePageText } from "../../render/pageText.js";
import { onWrapShapesChange } from "../../render/wrapShapes.js";
import { DRAG_THRESHOLD, dragDeltaFrom, trackPointerDrag } from "../pointer.js";
import { AnnotationItem } from "./AnnotationItem.jsx";
import { ClipWrap } from "./ClipWrap.jsx";
import { MeasureOverlay } from "./MeasureOverlay.jsx";
import { ThreadLinks } from "./ThreadLinks.jsx";
import { BrushCursor, LiveStroke, PageOverlays } from "./CanvasOverlays.jsx";
import { LineEndHandles, lineForHandles } from "./LineEndHandles.jsx";
import { SelectionTurnKnob, selectionTurnFor } from "./SelectionTurn.jsx";
import { magicEraseAt } from "./magicEraseGesture.js";
import { MarqueeOverlay } from "./MarqueeOverlay.jsx";
import { pressPolygon, startBrushStroke, startMarqueeDraw } from "./marqueeGesture.js";
import { brushWithStroke } from "../../model/marquee.js";
import { startSoftEraseGesture, topImageAt } from "./softEraseGesture.js";
import { usePageBackground } from "./usePageBackground.js";
import { centerArtboard } from "../../state/useZoom.js";
import { canvasGrowShift } from "../../state/useCanvasGrow.js";
import { ZOOM_PERCENT } from "../../constants.js";

const SNAP_PX = 6; // screen px: how close an edge must come to a ruler guide to snap onto it

const { useState, useRef, useEffect, useLayoutEffect } = React;

export function ComposeCanvas({
  pdfDocsRef, page, guidesOn, guideFormat, guideMarginXIn, guideMarginYIn, guideBleedIn, centerGuideOn, tool,
  pageFilter, onionGhostSrc, onionSkinOpacity, pageNumberSpec: numberSpec,
  penColor, penWidth, penTaper, highlighterColor, highlighterWidth, highlighterTaper, highlighterInk, lineDefaults,
  annotations, selectedAnnId, selectedAnnIds, editingAnnId, croppingAnnId, priorityAnnId,
  onSelectAnnotation, onSelectAnnotations, onMoveAnnotations, onRotateAnnotations, onScaleAnnotations, onAddText, onAddRect, onAddStroke, onUpdateAnnotation, onEraseStroke, onToggleCrop,
  onStartTextEdit, onFinishTextEdit, onLinkNextFrame, onUnlinkNextFrame, snapGuides, snapItems,
  eraserMode, softEraser, onEraseImagePixels, magicPreview, onMagicClick,
  marquee, marqueeShape, marqueeBrush, marqueeHidden, onMarqueeChange,
  zoom, rulerUnit, viewKey, mergePreview,
}) {
  const { canvasRef, canvasSize } = usePageBackground(page, pdfDocsRef, pageFilter);
  const layerRef = useRef(null);
  const artboardRef = useRef(null);
  // The outer canvas round the page (styles/layout.css) is as big as the view shows at the lowest zoom, in page
  // terms, so everything seen there stays reachable by scrolling when zoomed in. It needs the page's size, the zoom
  // and the lowest zoom; set on the wrapper (this layout effect runs before useZoom's, which scrolls after a zoom).
  useLayoutEffect(() => {
    const wrapper = artboardRef.current && artboardRef.current.parentElement;
    if (!wrapper) return;
    wrapper.style.setProperty("--ze-board-w", canvasSize.width + "px");
    wrapper.style.setProperty("--ze-board-h", canvasSize.height + "px");
    wrapper.style.setProperty("--ze-board-zoom", String(zoom));
    wrapper.style.setProperty("--ze-min-zoom", String(ZOOM_PERCENT.min / 100));
  }, [zoom, canvasSize.width, canvasSize.height]);
  // Centre the page in the view when it opens, and again once its real size is known (the background renders after
  // the page is picked), and when a document is created or opened (viewKey, with the zoom back at 100%). Not on zoom:
  // useZoom keeps its own anchor. After the sizes above, never before: centring
  // measures where the page sits, which depends on them.
  // A no-paper page that has just grown left/up (state/useCanvasGrow.js): its items were shifted and the page got bigger
  // on that side, so scroll by the same amount and the view stays where it was. Runs before the centring below,
  // which it keeps from re-centring this once.
  const skipCenterRef = useRef(false);
  useLayoutEffect(() => {
    const g = canvasGrowShift.pending;
    const pane = artboardRef.current && artboardRef.current.closest(".preview-pane");
    if (!g || !page || g.key !== page.key || !pane) return;
    canvasGrowShift.pending = null;
    skipCenterRef.current = true;
    const r = artboardRef.current.getBoundingClientRect();
    pane.scrollLeft += r.left - g.left + g.sx * g.zoom;
    pane.scrollTop += r.top - g.top + g.sy * g.zoom;
  }, [canvasSize.width, canvasSize.height]);
  useLayoutEffect(() => {
    if (skipCenterRef.current) { skipCenterRef.current = false; return; }
    centerArtboard(artboardRef.current);
  }, [page && page.key, canvasSize.width, canvasSize.height, viewKey]);
  // An image's wrap shape is read in the background; redraw once it's ready.
  const [, setWrapTick] = useState(0);
  useEffect(() => onWrapShapesChange(() => setWrapTick((t) => t + 1)), []);
  const [snapHits, setSnapHits] = useState(null); // { x, y } lines (page px) an item being moved or resized has snapped onto
  const [dragRect, setDragRect] = useState(null); // the box being dragged out on empty page
  const drawingRef = useRef(null); // in-progress stroke points while the mouse is down
  const brushElRef = useRef(null); // soft eraser's on-page cursor circle, moved directly (see the effect below), not through state
  const [polygonHover, setPolygonHover] = useState(null); // Marquee polygon being drawn: { x, y, shift } of the pointer, for the line that follows it
  const [brushLive, setBrushLive] = useState(null); // Marquee brush stroke being painted: { erase, size, points }
  const [brushHover, setBrushHover] = useState(null); // where the pointer is (page px), for the brush-size ring
  const brushing = tool === "marquee" && marqueeShape === "brush";
  const drawingPolygon = tool === "marquee" && Boolean(marquee) && marquee.kind === "polygon" && !marquee.closed;
  // With layers selected, the eraser only works on them; with none selected it works on every layer.
  const eraserTargets = tool === "eraser" && [selectedAnnId, ...selectedAnnIds].some((id) => id !== null) ? new Set([selectedAnnId, ...selectedAnnIds]) : null;
  const eraserAnnotations = eraserTargets ? annotations.filter((a) => eraserTargets.has(a.id)) : annotations;
  const softErasing = tool === "eraser" && eraserMode === "soft";
  const magicErasing = tool === "eraser" && eraserMode === "magic";
  const [, setDrawTick] = useState(0); // bumped on every drawing mousemove to force a repaint
  const [measure, setMeasure] = useState(null); // Measure tool: { a, b, pending } in page px; `pending` = waiting for the second click
  const measureGesture = useRef(null); // the press now being tracked (a stale release must not act)
  const measuring = tool === "measure";
  // A measurement belongs to the page and tool it was made on.
  const pageKey = page && page.key;
  useEffect(() => setMeasure(null), [measuring, pageKey]);
  // Soft eraser: Shift+click an image to aim the brush at it alone (until Shift+click again on it,
  // or on anything else, or the tool, mode or page changes).
  const [eraseTargetId, setEraseTargetId] = useState(null);
  useEffect(() => setEraseTargetId(null), [softErasing, pageKey]);
  const eraseTarget = eraseTargetId !== null && annotations.some((a) => a.id === eraseTargetId && a.type === "image" && !a.hidden && !a.locked) ? eraseTargetId : null;

  function overlayPoint(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom };
  }

  // Ruler guides (ui/canvas/Rulers.jsx), as page px, for snapping onto.
  function guideLinesPx() {
    return snapGuides && snapGuides.length ? {
      x: snapGuides.filter((g) => g.axis === "x").map((g) => g.pos * MAIN_SCALE),
      y: snapGuides.filter((g) => g.axis === "y").map((g) => g.pos * MAIN_SCALE),
    } : null;
  }

  // Everything an item snaps onto (when Snap is on): the page's edges and middle, ruler guides, and the edges and middles of
  // the other visible items. Taken at the start of a drag; `exclude` are the ids being moved or resized.
  function snapLinesFor(exclude) {
    if (!snapItems) return null;
    const lines = { x: [0, canvasSize.width / 2, canvasSize.width], y: [0, canvasSize.height / 2, canvasSize.height] };
    const g = guideLinesPx();
    if (g) { lines.x.push(...g.x); lines.y.push(...g.y); }
    const layer = layerRef.current.getBoundingClientRect();
    for (const el of layerRef.current.querySelectorAll("[data-ann-id]")) {
      if (exclude.includes(Number(el.dataset.annId))) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const x0 = (r.left - layer.left) / zoom, x1 = (r.right - layer.left) / zoom, y0 = (r.top - layer.top) / zoom, y1 = (r.bottom - layer.top) / zoom;
      lines.x.push(x0, (x0 + x1) / 2, x1); lines.y.push(y0, (y0 + y1) / 2, y1);
    }
    return lines;
  }
  snapStore.collect = snapItems && page ? (exclude) => snapLinesFor(exclude) : null;
  snapStore.threshold = SNAP_PX / zoom;
  snapStore.report = setSnapHits;

  // The point a measurement lands on: under the pointer, pulled onto a close ruler guide (Alt
  // for none), or with Shift onto the nearest 45° line from `from`.
  function measurePoint(ev, from) {
    let p = overlayPoint(ev);
    const lines = guideLinesPx();
    if (lines && !ev.altKey) {
      const snap = snapToGuides({ x0: p.x, y0: p.y, x1: p.x, y1: p.y }, lines, SNAP_PX / zoom);
      p = { x: p.x + snap.dx, y: p.y + snap.dy };
    }
    return ev.shiftKey && from ? constrainTo45(from, p) : p;
  }

  // Measure tool, one click at a time: the 1st click sets point a, the 2nd sets point b (the line
  // and distance appear), the 3rd clears it all, the 4th sets a again, and so on. Pressing and
  // dragging from a to b works too. Once a line is shown, either end can be dragged to adjust.
  function startMeasure(e) {
    e.preventDefault();
    measureGesture.current = null; // so an earlier click's release can't act on this one
    if (measure && measure.pending) { // the 2nd click
      setMeasure({ ...measure, b: measurePoint(e, measure.a), pending: false });
      return;
    }
    if (measure) { // the 3rd click
      setMeasure(null);
      return;
    }
    const a = measurePoint(e, null);
    const gesture = (measureGesture.current = {});
    let moved = false;
    setMeasure({ a, b: a, pending: false });
    trackPointerDrag((ev) => {
      if (measureGesture.current !== gesture) return;
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) <= DRAG_THRESHOLD) return;
      moved = true;
      setMeasure({ a, b: measurePoint(ev, a), pending: false });
    }, () => {
      // A plain click (no drag) fixes point a; the next click fixes point b.
      if (!moved && measureGesture.current === gesture) setMeasure({ a, b: a, pending: true });
    });
  }

  function dragMeasureEnd(e, which) {
    e.preventDefault();
    e.stopPropagation();
    const other = which === "a" ? "b" : "a";
    trackPointerDrag((ev) => {
      setMeasure((m) => (m ? { ...m, pending: false, [which]: measurePoint(ev, m[other]) } : m));
    });
  }

  const latestMouseDown = useRef(null);
  function handleOverlayMouseDown(e) {
    if (!page) return;
    if (measuring) {
      startMeasure(e);
      return;
    }
    if (tool === "marquee" && marqueeHidden) return; // the marked area is hidden (Marquee panel): do not start a new one by accident
    if (tool === "marquee") { // draws the marquee; the selected layer (the one "Selected layer" works on) stays selected
      if (brushing) {
        const brush = marqueeBrush || { size: 24, erase: false };
        startBrushStroke(e, { toPagePoint: overlayPoint, size: brush.size, erase: brush.erase, onLive: setBrushLive, onCommit: (stroke) => onMarqueeChange((cur) => brushWithStroke(cur, stroke)) });
      } else if (marqueeShape === "polygon") pressPolygon(e, { toPagePoint: overlayPoint, zoom, region: marquee, onChange: onMarqueeChange });
      else startMarqueeDraw(e, { toPagePoint: overlayPoint, zoom, onChange: onMarqueeChange });
      return;
    }
    if (tool === "pen" || tool === "highlighter") {
      startDrawing(e);
      return;
    }
    if (tool === "line") {
      startLine(e);
      return;
    }
    if (softErasing && e.shiftKey) { // choose (or let go of) the image the brush is aimed at; no erasing
      e.preventDefault();
      const hit = topImageAt(eraserAnnotations, overlayPoint(e));
      setEraseTargetId(hit && hit.id !== eraseTarget ? hit.id : null);
      return;
    }
    if (softErasing) {
      startSoftEraseGesture(e, { annotations: eraserAnnotations, softEraser, layerEl: layerRef.current, toPagePoint: overlayPoint, onEraseImagePixels, onlyId: eraseTarget });
      return;
    }
    if (magicErasing) {
      magicEraseAt(e, { annotations: eraserAnnotations, toPagePoint: overlayPoint, onMagicClick });
      return;
    }
    if (tool === "eraser") {
      startStrokeErase(e);
      return;
    }
    // Move, Text or Rectangle tool, pressing empty page (the other tools
    // returned above). A click that ends a text edit does only that.
    e.preventDefault();
    if (editingAnnId !== null) {
      onFinishTextEdit();
      onSelectAnnotation(null);
      return;
    }
    const additive = e.shiftKey;
    if (!additive) onSelectAnnotation(null);
    const start = overlayPoint(e);
    // Rectangle/Ellipse: Shift keeps the box square (a circle), checked live as
    // Shift goes down or up mid-drag, not only when the pointer moves.
    const shape = tool === "rect" || tool === "ellipse";
    let rect = null, lastPoint = null;
    const layout = (shift) => {
      if (!lastPoint) return;
      rect = dragBox(start, lastPoint, shape && shift, false);
      setDragRect(rect);
    };
    const onKey = (ev) => { if (ev.key === "Shift") layout(ev.shiftKey); };
    if (shape) { window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKey); }
    trackPointerDrag((ev) => {
      const p = overlayPoint(ev);
      if (!rect && Math.hypot(p.x - start.x, p.y - start.y) * zoom <= DRAG_THRESHOLD) return;
      lastPoint = p;
      layout(ev.shiftKey);
    }, () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      setDragRect(null);
      if (tool === "text") {
        // A click makes a text box that fits its text; a drag sets its width and, when it is more than a line tall, its height too.
        if (rect) onAddText(rect.x, rect.y, Math.max(40, rect.width), rect.height);
        else onAddText(start.x, start.y);
      } else if (tool === "rect" || tool === "ellipse") {
        onAddRect(rect || {
          ...DEFAULT_RECT_SIZE,
          x: start.x - DEFAULT_RECT_SIZE.width / 2,
          y: start.y - DEFAULT_RECT_SIZE.height / 2,
        });
      } else if (rect) {
        onSelectAnnotations(annotationIdsTouching(rect), additive);
      }
    });
  }

  latestMouseDown.current = handleOverlayMouseDown;
  // The grey outer canvas round the page works like the page for every tool: a press on empty outer canvas
  // (the pane itself or its padding wrapper, not an item, not the scrollbar) goes to the same handler, with
  // coordinates measured from the page, so a shape, text box, stroke, marquee or measure can start or run off the page.
  useEffect(() => {
    const pane = artboardRef.current && artboardRef.current.closest(".preview-pane");
    if (!pane) return undefined;
    const onDown = (e) => {
      if (e.button !== 0 || e.defaultPrevented) return;
      if (!(e.target === pane || (e.target.classList && e.target.classList.contains("preview-canvas-wrapper")))) return;
      const box = pane.getBoundingClientRect();
      if (e.clientX >= box.left + pane.clientLeft + pane.clientWidth || e.clientY >= box.top + pane.clientTop + pane.clientHeight) return; // scrollbar
      if (latestMouseDown.current) latestMouseDown.current(e);
    };
    pane.addEventListener("mousedown", onDown);
    return () => pane.removeEventListener("mousedown", onDown);
  }, [Boolean(page)]);
  // The soft eraser's circle follows the pointer over the page and the grey canvas round it (the page is not redrawn for it).
  useEffect(() => {
    const pane = artboardRef.current && artboardRef.current.closest(".preview-pane");
    if (!pane || !softErasing) return undefined;
    const move = (e) => {
      const el = brushElRef.current;
      if (!el || !canvasRef.current) return;
      const p = overlayPoint(e);
      el.style.left = p.x + "px"; el.style.top = p.y + "px"; el.style.display = "";
    };
    const hide = () => { if (brushElRef.current) brushElRef.current.style.display = "none"; };
    pane.addEventListener("mousemove", move);
    pane.addEventListener("mouseleave", hide);
    return () => { pane.removeEventListener("mousemove", move); pane.removeEventListener("mouseleave", hide); };
  }, [softErasing, Boolean(page), zoom]);
  // the same cursor out there as on the page
  const paneCursor = tool === "text" ? "text" : (tool === "pen" || tool === "highlighter" || tool === "rect" || tool === "ellipse" || tool === "marquee" || measuring) ? "crosshair" : "";
  useEffect(() => {
    const pane = artboardRef.current && artboardRef.current.closest(".preview-pane");
    if (!pane) return undefined;
    pane.style.cursor = paneCursor;
    return () => { pane.style.cursor = ""; };
  }, [paneCursor, Boolean(page)]);

  // Pen/highlighter: collect points while the mouse is down, add the stroke on release.
  function startDrawing(e) {
    const start = overlayPoint(e);
    const color = tool === "highlighter" ? highlighterColor : penColor;
    const width = tool === "highlighter" ? highlighterWidth : penWidth;
    const taper = tool === "highlighter" ? highlighterTaper : penTaper;
    const ink = tool === "highlighter" ? { realistic: Boolean(highlighterInk && highlighterInk.realistic), tip: highlighterInk && highlighterInk.tip === "round" ? "round" : "square" } : {};
    drawingRef.current = { tool, color, width, taper, ...ink, points: [[start.x, start.y]] };
    setDrawTick((t) => t + 1);
    // Highlighter: while Shift is held (or the touch bar's Shift is on) the stroke is a straight line from where the Shift began to the pointer,
    // snapped to flat, upright or 45° when it is within a few degrees of that. Letting go of Shift goes back to drawing freehand from the pointer.
    const committed = [[start.x, start.y]];
    trackPointerDrag((ev) => {
      const p = overlayPoint(ev);
      if (tool === "highlighter" && (ev.shiftKey || withTouchModifier("shift", ev))) {
        const from = committed[committed.length - 1], raw = [p.x, p.y];
        const snapped = snapLineEnd(from, raw, 45);
        const ax = raw[0] - from[0], ay = raw[1] - from[1], bx = snapped[0] - from[0], by = snapped[1] - from[1];
        const near = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) < (4 * Math.PI) / 180; // within 4° of a snap direction
        drawingRef.current.points = [...committed, near ? snapped : raw];
      } else {
        committed.push([p.x, p.y]);
        drawingRef.current.points = committed.slice();
      }
      setDrawTick((t) => t + 1);
    }, () => {
      if (drawingRef.current && drawingRef.current.points.length > 1) {
        onAddStroke({
          tool: drawingRef.current.tool,
          points: drawingRef.current.points,
          color: drawingRef.current.color,
          strokeWidth: drawingRef.current.width,
          taper: drawingRef.current.taper,
          ...(drawingRef.current.tool === "highlighter" ? { realistic: drawingRef.current.realistic, tip: drawingRef.current.tip } : {}),
        });
      }
      drawingRef.current = null;
      setDrawTick((t) => t + 1);
    });
  }

  // The Line tool: press where the line starts, drag to where it ends. Holding Shift locks it to 0, 45 or 90 degrees (and so on).
  function startLine(e) {
    const start = overlayPoint(e);
    const fields = lineFields(lineDefaults);
    const startPt = [start.x, start.y];
    const endFor = (ev) => { const p = overlayPoint(ev); const raw = [p.x, p.y]; return ev.shiftKey || withTouchModifier("shift", ev) ? snapLineEnd(startPt, raw, 45) : raw; };
    drawingRef.current = { tool: "line", color: fields.color, width: fields.strokeWidth, line: fields, points: [startPt, startPt] };
    setDrawTick((t) => t + 1);
    trackPointerDrag((ev) => {
      drawingRef.current.points = [startPt, endFor(ev)];
      setDrawTick((t) => t + 1);
    }, (ev) => {
      const end = ev && ev.clientX !== undefined ? endFor(ev) : drawingRef.current.points[1];
      if (Math.hypot(end[0] - startPt[0], end[1] - startPt[1]) >= 3) onAddStroke({ tool: "line", points: [startPt, end], ...fields });
      drawingRef.current = null;
      setDrawTick((t) => t + 1);
    });
  }

  // Stroke eraser: removes every unlocked, visible stroke the pointer passes over.
  function startStrokeErase(e) {
    const erasedIds = new Set();
    const tryErase = (pt) => {
      eraserAnnotations.forEach((a) => {
        if (a.type === "stroke" && !a.hidden && !a.locked && !erasedIds.has(a.id) && strokeHitTest(pt, a)) {
          erasedIds.add(a.id);
          onEraseStroke(a.id);
        }
      });
    };
    let last = [overlayPoint(e).x, overlayPoint(e).y];
    tryErase(last);
    trackPointerDrag((ev) => {
      const p = overlayPoint(ev);
      // Every few pixels along the way from the last position, not only where the pointer was reported: a quick swipe reports points far apart,
      // and a thin stroke between two of them would be skipped.
      const dist = Math.hypot(p.x - last[0], p.y - last[1]), steps = Math.max(1, Math.ceil(dist / 4));
      for (let i = 1; i <= steps; i++) tryErase([last[0] + (p.x - last[0]) * i / steps, last[1] + (p.y - last[1]) * i / steps]);
      last = [p.x, p.y];
    });
  }

  // Measured from what's on screen, so every item type uses its true
  // drawn shape without each needing its own size calculation.
  function annotationIdsTouching(rect) {
    const page = canvasRef.current.getBoundingClientRect();
    const left = page.left + rect.x * zoom, top = page.top + rect.y * zoom;
    const right = left + rect.width * zoom, bottom = top + rect.height * zoom;
    return [...layerRef.current.querySelectorAll("[data-ann-id]")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.left < right && box.right > left && box.top < bottom && box.bottom > top;
      })
      .map((el) => Number(el.dataset.annId))
      .filter((id) => !annotations.find((a) => a.id === id).locked);
  }

  // The on-page box (page px) around the given items, from where they're drawn.
  function itemsBox(ids) {
    const layer = layerRef.current.getBoundingClientRect();
    let box = null;
    for (const id of ids) {
      const el = layerRef.current.querySelector(`[data-ann-id="${id}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const b = { x0: (r.left - layer.left) / zoom, y0: (r.top - layer.top) / zoom, x1: (r.right - layer.left) / zoom, y1: (r.bottom - layer.top) / zoom };
      box = box ? { x0: Math.min(box.x0, b.x0), y0: Math.min(box.y0, b.y0), x1: Math.max(box.x1, b.x1), y1: Math.max(box.y1, b.y1) } : b;
    }
    return box;
  }

  // The shared press on any item: select it, then drag to move the
  // whole selection. `onPlainClick` runs if the press never became a drag.
  const pressCountRef = useRef({ id: null, time: 0, x: 0, y: 0, n: 0 });
  function pressAnnotation(e, ann, onPlainClick) {
    e.preventDefault();
    e.stopPropagation();
    // Three quick presses on a picture open its crop (as the C key does); Enter, or C again, applies it. Counted here by time and place, not by the
    // browser's click count, which a touch screen does not give. A turned picture can't be cropped.
    const now = Date.now(), last = pressCountRef.current;
    const again = last.id === ann.id && now - last.time < 500 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 10;
    pressCountRef.current = { id: ann.id, time: now, x: e.clientX, y: e.clientY, n: again ? last.n + 1 : 1 };
    if (ann.type === "image" && pressCountRef.current.n >= 3 && tool === "select" && croppingAnnId !== ann.id && !angleOf(ann) && !ann.locked) {
      pressCountRef.current = { id: null, time: 0, x: 0, y: 0, n: 0 };
      onSelectAnnotation(ann.id, false, true); // just this picture, even if it is in a group
      onToggleCrop(ann.id);
      return;
    }
    // A layer picked in the Layers panel keeps priority: pressing where it lies, under another layer, works
    // on it (drags it) instead of selecting the one on top. Ctrl/Cmd + press picks the top layer as usual.
    if (priorityAnnId !== null && ann.id !== priorityAnnId && !e.ctrlKey && !e.metaKey) {
      const chosen = annotations.find((a) => a.id === priorityAnnId);
      if (chosen && !chosen.hidden && !chosen.locked && hitsItem(chosen, overlayPoint(e))) { ann = chosen; onPlainClick = undefined; }
    }
    if (editingAnnId !== null && editingAnnId !== ann.id) onFinishTextEdit();
    const current = [selectedAnnId, ...selectedAnnIds].filter((id) => id !== null);
    const wasSelected = current.includes(ann.id);
    // Alt + click takes one member out of its group.
    const single = e.altKey && !e.shiftKey && Boolean(ann.groupId);
    if (single) onSelectAnnotation(ann.id, false, true);
    else if (!wasSelected) onSelectAnnotation(ann.id, e.shiftKey);
    // Shift on an item that's already selected: a drag moves the selection (the touch bar's Shift
    // stays on, so a finger couldn't move a selection otherwise); only a tap without dragging takes
    // it out of the selection, at the end of the press below.
    const shiftDeselect = e.shiftKey && wasSelected && !single;
    const mates = withGroupMates(annotations, [ann.id]);
    const movingIds = single ? [ann.id] : wasSelected ? current : e.shiftKey ? [...current, ...mates] : mates;
    const originals = annotations.filter((a) => movingIds.includes(a.id));
    const dragDelta = dragDeltaFrom(e, zoom);
    // Ruler guides (ui/canvas/Rulers.jsx): the moved items' edges and middle snap onto them.
    const snapLines = snapLinesFor(movingIds);
    const startBox = snapLines ? itemsBox(movingIds) : null;
    let moved = false;
    trackPointerDrag((ev) => {
      let { dx, dy } = dragDelta(ev);
      if (!moved && Math.hypot(dx, dy) * zoom > DRAG_THRESHOLD) moved = true;
      if (moved && startBox && !ev.altKey) { // Alt moves freely
        const snap = snapBox({ x0: startBox.x0 + dx, y0: startBox.y0 + dy, x1: startBox.x1 + dx, y1: startBox.y1 + dy }, snapLines, SNAP_PX / zoom);
        dx += snap.dx; dy += snap.dy;
        setSnapHits(snap.x !== null || snap.y !== null ? { x: snap.x, y: snap.y } : null);
      } else if (moved) setSnapHits(null);
      if (moved) onMoveAnnotations(originals, dx, dy);
    }, () => {
      setSnapHits(null);
      if (moved) return;
      if (shiftDeselect) { onSelectAnnotation(ann.id, true); return; } // Shift + tap: out of the selection
      // Clicking one member of a group, without dragging, narrows to it.
      if (wasSelected && !e.shiftKey && !single && current.length > 1) onSelectAnnotation(ann.id, false, true);
      if (onPlainClick) onPlainClick();
    });
  }

  if (!page) {
    return (
      <div className="preview-empty">
        No pages yet — load a PDF or start a new document to get started.
      </div>
    );
  }

  const withPreview = magicPreview ? annotations.map((a) => (a.id === magicPreview.annId ? { ...a, src: magicPreview.src } : a)) : annotations;
  // Data merge preview: text with {{column}} shows the chosen row's values (not while that box is being typed in).
  const pageViews = resolvePageText(mergePreview ? mergePreview(withPreview, editingAnnId) : withPreview);
  // A text box being typed in shows its handles too (from the moment it's made), so it can be resized right away.
  const showHandlesFor = (a) => (tool === "select" || a.id === editingAnnId) && a.id === selectedAnnId && selectedAnnIds.length === 0;
  const selectionTurn = selectionTurnFor({ tool, annotations, selectedAnnId, selectedAnnIds, editingAnnId });
  const cursorClass =
    tool === "text" ? "ze-tool-text" :
    (tool === "pen" || tool === "highlighter" || tool === "rect" || tool === "ellipse" || tool === "marquee" || measuring) ? "ze-tool-draw" :
    softErasing || magicErasing ? "ze-tool-soft-erase" : // both work on image pixels: crosshair over everything
    tool === "eraser" ? "ze-tool-erase" : "";

  // The page is scaled visually; this outer box takes up the scaled
  // size, which is what gives the pane something to scroll.
  return (
    <div className="ze-artboard-zoom" ref={artboardRef} style={{ width: canvasSize.width * zoom, height: canvasSize.height * zoom }}>
    <div className={"ze-page ze-page--rendered" + (page.isCanvas ? " ze-page--canvas" : "")} style={{ transform: zoom === 1 ? undefined : `scale(${zoom})`, "--ze-zoom": zoom }}>
      <canvas ref={canvasRef} />
      {onionGhostSrc && (
        <img className="ze-onion-ghost" src={onionGhostSrc} alt="" style={{ opacity: onionSkinOpacity }} />
      )}
      <div
        ref={layerRef}
        className={"ze-annotation-layer " + cursorClass}
        style={{ width: canvasSize.width, height: canvasSize.height }}
        onMouseDown={handleOverlayMouseDown}
        onMouseMove={brushing ? (e) => setBrushHover(overlayPoint(e)) : drawingPolygon ? (e) => setPolygonHover({ ...overlayPoint(e), shift: e.shiftKey }) : undefined}
        onMouseLeave={brushing ? () => setBrushHover(null) : drawingPolygon ? () => setPolygonHover(null) : undefined}
      >
        {/* While the magic eraser has a preview open, that image is drawn from it
            instead of from the document, which stays untouched until Apply. */}
        {snapHits && (
          <React.Fragment>
            {snapHits.x !== null && <div className="ze-snap-line ze-snap-line-x" style={{ left: snapHits.x, width: 1 / zoom }} />}
            {snapHits.y !== null && <div className="ze-snap-line ze-snap-line-y" style={{ top: snapHits.y, height: 1 / zoom }} />}
          </React.Fragment>
        )}
        {/* Text is laid out for the whole page (threaded stories, text wrap: render/pageText.js). */}
        {pageViews.map((a, index) => {
          if (a.hidden) return null;
          const itemProps = {
            tool, zoom, pageSize: canvasSize, pageFilter,
            isSelected: a.id === selectedAnnId || selectedAnnIds.includes(a.id),
            showHandles: showHandlesFor(a),
            isEditing: a.id === editingAnnId,
            isCropping: a.id === croppingAnnId,
            isEraseTarget: a.id === eraseTarget,
            onPress: pressAnnotation,
            onUpdate: onUpdateAnnotation,
            onToggleCrop,
            onStartTextEdit,
            onFinishTextEdit,
            onLinkNextFrame: onLinkNextFrame,
          };
          // A clipped layer shows only where the layer below has pixels (ui/canvas/ClipWrap.jsx): a copy of
          // it is drawn inside the mask, and the real item sits above it with its picture hidden (the
          // .ze-clip-ghost rules in styles/compose.css) so it can still be pressed, dragged and held by its
          // handles outside the mask. While it is being cropped or typed in it is drawn plainly.
          const drawnPlain = a.id === croppingAnnId || a.id === editingAnnId;
          const baseIndex = isClipped(a) && !drawnPlain ? clipBaseIndex(pageViews, index) : -1;
          if (baseIndex < 0) return <AnnotationItem key={a.id} ann={a} {...itemProps} />;
          if (pageViews[baseIndex].hidden) return null; // it goes with the layer it is clipped to
          return (
            <React.Fragment key={a.id}>
              <ClipWrap base={pageViews[baseIndex]} pageSize={canvasSize} pageFilter={pageFilter} blend={blendOf(a)}>
                <AnnotationItem ann={{ ...a, blend: undefined }} {...itemProps} showHandles={false} isSelected={false} isEditing={false} isCropping={false} isEraseTarget={false} />
              </ClipWrap>
              <div className="ze-clip-ghost"><AnnotationItem ann={a} {...itemProps} /></div>
            </React.Fragment>
          );
        })}
        <ThreadLinks views={pageViews} pageSize={canvasSize} selectedIds={[selectedAnnId, ...selectedAnnIds]} zoom={zoom} onUnlink={onUnlinkNextFrame} />
        <LiveStroke drawing={drawingRef.current} pageSize={canvasSize} />
        {selectionTurn && (
          <SelectionTurnKnob turn={selectionTurn} zoom={zoom} toPagePoint={overlayPoint} onRotateAnnotations={onRotateAnnotations} onScaleAnnotations={onScaleAnnotations} />
        )}
        {(() => { const line = lineForHandles({ tool, annotations: pageViews, selectedAnnId, selectedAnnIds, editingAnnId }); return line ? <LineEndHandles ann={line} zoom={zoom} onUpdate={onUpdateAnnotation} /> : null; })()}
        {measuring && measure && <MeasureOverlay measure={measure} pageSize={canvasSize} zoom={zoom} unit={rulerUnit} onHandleDown={dragMeasureEnd} />}
        {softErasing && <BrushCursor elRef={brushElRef} softEraser={softEraser} />}
        {tool === "marquee" && !marqueeHidden && (marquee || brushLive) && <MarqueeOverlay region={marquee} zoom={zoom} pageSize={canvasSize} hover={polygonHover} toPagePoint={overlayPoint} onChange={onMarqueeChange} brushLive={brushLive} />}
        {brushing && !marqueeHidden && brushHover && !brushLive && <BrushCursor pos={brushHover} softEraser={{ size: (marqueeBrush && marqueeBrush.size) || 24, softness: 0 }} />}
        {dragRect && (
          <div className="ze-drag-rect" style={{ left: dragRect.x, top: dragRect.y, width: dragRect.width, height: dragRect.height, borderRadius: tool === "ellipse" ? "50%" : undefined }} />
        )}
      </div>
      <PageOverlays
        pageSize={canvasSize}
        bleedPx={bleedPt(page) * MAIN_SCALE}
        numberSpec={page.isCanvas ? null : numberSpec}
        guidesOn={guidesOn && !page.isCanvas}
        guideFormat={guideFormat}
        guideMarginXIn={guideMarginXIn}
        guideMarginYIn={guideMarginYIn}
        guideBleedIn={guideBleedIn}
        centerGuideOn={centerGuideOn && !page.isCanvas}
      />
    </div>
    </div>
  );
}
