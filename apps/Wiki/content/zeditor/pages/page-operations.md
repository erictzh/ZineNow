## Intro

Page operations are what you can do to whole pages: **rotate**, **delete**, **reorder** and **add a blank page**. They live in the page sidebar, and every one of them is a single undo step.

## How to use

- **Rotate:** the ⟳ button on a thumbnail, or **Ctrl+R**, turns the page 90° clockwise. Each press adds another quarter turn.
- **Delete:** the bin button on a thumbnail, or **Delete** while no item is selected.
- **Three-dots menu** (top right of each thumbnail): **Duplicate page** puts an exact copy right after the page and selects it (a page made by a data merge becomes an ordinary page). Every item on the copy gets its own id (`copyPageItems`), so the two pages are fully independent: deleting or editing one never touches the other. A text thread that runs only inside the page follows to the copy; a thread to a frame on another page is not copied. Projects saved by older versions, where a copy shared ids with its original, are repaired when opened (`repairDuplicateIds`); **Download PNG** (transparent background) and **Download JPG** save that page as a picture, whichever page is open.
- **Reorder:** drag a thumbnail up or down. See [Page sidebar](zeditor/workspace/page-sidebar).
- **Add a blank page:** hover the gap between thumbnails and click the **+**. The new page takes the size of the first loaded PDF page (or a default of 420 × 594 pt).
- **Several pages at once:** select them first: **Shift+click** takes in every page from the last one you clicked to this one (a range); **Ctrl+click** (Cmd on Mac) adds or takes out one page at a time; Shift+click on a page that is already selected also takes it out. On a touchscreen use the Shift key on the touch bar. Rotate, delete and drag then act on the whole selection. Dragging a page that is not in the selection moves just that page.
- **Insert PDF:** brings another PDF's pages into the zine (see [Insert PDF](zeditor/images/insert-pdf)).

## How it works

### Which pages does an action touch?

If the page you act on is part of a multi-selection, the action applies to **all** selected pages; otherwise to that one page. One tiny function, `pagesActedOn`, decides this for every operation, so the rule is the same everywhere.

### Rotation is a property

Rotating does not change any pixels. It stores `rotation` (0, 90, 180 or 270) on the page: `(rotation + 90) % 360`. The thumbnail is redrawn with that rotation, and the editor and the PDF export apply the same rotation when they draw the page. The modulo (`%`) wraps 270 + 90 back to 0.

### Delete and the selection index

Pages are an array and the selection is an **index** into it, so deleting a page changes what an index means. If you delete the selected page, nothing is selected; if you delete a page before it, the selection index moves down by one so it still points at the same page.

### Reordering: "move a block to a slot"

`orderAfterMove` takes the indices being moved and the slot to insert them before. It splits the list into the **block** (the moving pages, in their original document order, not the order you selected them in) and the **rest**, counts how many of the rest sit before the slot, and splices the block in there. If the result is the same order as before it returns `null`, so a drop where nothing changes makes no undo step. After the move, the selected indices are renumbered through a lookup table (old index to new index).

### Immutable arrays

Every operation builds a new array (`slice`, `filter`, `map`) rather than editing the old one. Pages that did not change keep their object identity, so their thumbnails are not redrawn.

## Code

Below is the real code, copied from the repository when the wiki is built. The grey numbers are the file's own **line numbers**; the header of each block names the file and the lines. A **function** is a named, reusable recipe: it takes inputs (its **parameters**), does some work, and gives back a result with `return`.

### Which pages does an action touch?

```js file=apps/ZEditor/src/state/useSelection.js fn=pagesActedOn
```

**The Logic:** `selectedPageIndices` holds the extra pages picked with Shift+click, `selectedIdx` the main one. `inMultiSelection` is true when there is a multi-selection **and** the page you acted on belongs to it (`&&` = and, `||` = or). The `? :` then returns either the whole selection (`[selectedIdx, ...selectedPageIndices]`, an array built with the **spread** `...`, which unpacks a list into another list) or just `[idx]`.

**Worked example.** Pages 2 and 4 are Shift-selected, and page 2 is the main one (`selectedIdx = 2`, `selectedPageIndices = [4]`).
- You press ⟳ on page 4: it is in the selection, so `pagesActedOn(4)` returns `[2, 4]`. Both turn.
- You press ⟳ on page 3: it is not in the selection, so the function returns `[3]`. Only page 3 turns.

### Rotating

```js file=apps/ZEditor/src/state/usePageOps.js fn=handleRotate
```

**The Logic:**
- `async`/`await`: redrawing a PDF page's thumbnail is slow, so the function waits for it. A `for...of` loop handles each acted-on page in turn.
- `(target.rotation + 90) % 360`: add a quarter turn, and `%` (the **remainder** after dividing by 360) wraps 360 back to 0.
- A blank page's thumbnail is drawn immediately; a PDF page's needs `await renderPdfThumb(...)`. The results are collected in a `Map` keyed by page key.
- `recordUndoCheckpoint()` saves the *before* state for Undo. Then `setPages((prev) => prev.map(...))` replaces only the changed pages: `{ ...p, ...updates }` makes a new page object with the new rotation and thumbnail on top of the old fields.

**Worked example.** A page is at `rotation = 270` and you press ⟳. `(270 + 90) % 360 = 360 % 360 = 0`: it wraps back to upright. From 0 the four presses give 90, 180, 270, 0.

### Inserting a blank page

```js file=apps/ZEditor/src/state/usePageOps.js fn=handleInsertBlank
```

**The Logic:** `pageSizeRef.current || DEFAULT_PAGE_SIZE` uses the size of the first loaded PDF page, or a default. The new page is an **object literal**; its `key` comes from a counter (`nextKeyRef.current++`), so it is unique. `prev.slice()` copies the list, `next.splice(atIndex, 0, newPage)` inserts at that position (removing 0 items), and the copy is returned: the old list is never edited. Finally the new page becomes the selected one.

### Deleting

```js file=apps/ZEditor/src/state/usePageOps.js fn=handleDelete
```

**The Logic:** `prev.filter((_, i) => i !== idx)` keeps every page except number `idx` (`_` is a conventional name for a parameter we ignore). The selection is an *index*, so it must be fixed up: deleting the selected page selects nothing; deleting an earlier page shifts it down by one so it still points at the same page.

**Worked example.** There are 4 pages (A, B, C, D) and page C is selected (`prevSel = 2`).
- Delete A (`idx = 0`): `0 < 2`, so the selection becomes 1. The list is now B, C, D and index 1 is still C.
- Delete C itself (`idx = 2`): `idx === prevSel`, so the selection becomes `null`.
- Delete D (`idx = 3`): it comes after the selection, so it stays 2.

### Reordering

```js file=apps/ZEditor/src/state/usePageOps.js fn=handleReorder
```

```js file=apps/ZEditor/src/model/annotations.js fn=orderAfterMove
```

**The Logic:**
- `orderAfterMove` is the pure maths: `Array.from({ length: count }, (_, i) => i)` makes the list 0, 1, 2 … count−1. `moving` is a `Set` (a collection with fast "is this in it?" tests via `.has`). `block` are the moved indices, `rest` all the others, both in their original order. `insertAt` counts how many of the rest come before the target slot.
- `[...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)]` builds the new order: the first part of the rest, the block, then the remaining rest. `.every(...)` returns `null` if nothing moved, so a pointless drop makes no undo step.
- In `handleReorder`, `newIdxOf` is a **lookup table** from old position to new position (`forEach` fills it). `newOrder.map((oldIdx) => prev[oldIdx])` rebuilds the page list, and the selected indices are translated through the table so the same pages stay selected.

**Worked example.** There are 5 pages, numbered 0 to 4.
- *Move page 3 before slot 1* (`orderAfterMove(5, [3], 1)`): `block = [3]`, `rest = [0, 1, 2, 4]`. `insertAt` counts the rest items below slot 1: only 0, so 1. The new order is `[0] + [3] + [1, 2, 4]` = **`[0, 3, 1, 2, 4]`**.
- *Move pages 1 and 3 to the end* (slot 5): `block = [1, 3]`, `rest = [0, 2, 4]`, `insertAt = 3`, so **`[0, 2, 4, 1, 3]`**: the moved pages keep their document order (1 before 3), however you selected them.
- *Move page 2 before slot 2*: `rest = [0, 1, 3, 4]`, `insertAt = 2`, and the order is `[0, 1, 2, 3, 4]`, the same as before, so the function returns `null` and no undo step is made.
- `newIdxOf` then maps old to new. After `[0, 3, 1, 2, 4]`, old page 3 is at 1, so a selection that was on 3 is now on 1.
