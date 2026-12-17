## Intro

**Page Guide** draws the lines a printer cares about on top of your page: the **trim** (where the paper will be cut), the **padding** (the safe area inside it, with its own horizontal and vertical size) and the **bleed** (the extra area outside it that gets cut off). A separate **center guide** marks the middle of the page, for covers and two-page spreads. They are editor-only: they never print or export.

## How to use

- **Page → Page guide:** the switch at the top shows or hides the lines; below it you set:
  - **Format:** Match Page Size, Half Letter, Digest, A5, A6, Quarter Letter, US Letter or A4. The trim box is drawn this size, centred on the page.
  - **Horizontal padding (mm):** how far inside the trim the safe area sits at the **left and right** (default 6.4 mm).
  - **Vertical padding (mm):** how far inside the trim it sits at the **top and bottom** (default 6.4 mm). For example 10 mm horizontal and 20 mm vertical.
  - **Bleed (mm):** how far outside the trim the bleed line sits (default 3.2 mm).
  - Projects saved with the old single margin open with that value for both.
- **Match Page Size** means the page is already trimmed to its final size, so no separate trim line is drawn (the page edge is the trim).
- The **center guide** has its own button in the toolbar (it says "Show a guide down the middle of the page" when you hover it). It draws a dashed line down the middle of the page, and is hidden on "No paper" pages.

> **Tip** For a zine printed on a bigger sheet and cut down, choose the cut-down size as the Format and make the page a bit larger than it: you see exactly where the cut falls and how much bleed you have.

## How it works

### Real geometry, in inches

The presets are stored in **inches**; the page is in **points** (72 to the inch). The overlay converts with `px = inches × 72 × MAIN_SCALE`, the same unit the items live in, so the lines sit on the physical page whatever its size or rotation. A4 as a preset is `210 / 25.4` by `297 / 25.4` inches.

### Three nested rectangles

The trim rectangle is the preset size (clamped to the page: it cannot be bigger than the page), centred: `trimX = (width − trimW) / 2`. The padding rectangle is the trim shrunk by the horizontal padding on the left and right and by the vertical padding on the top and bottom (two values, `marginXIn` and `marginYIn`, kept in inches and typed in mm), drawn only if either is above zero and there is room left. The bleed rectangle is the trim *grown* by the bleed on each side. Dashes distinguish them: bleed is a faint dotted orange, trim a white dashed line, margin an orange dashed line.

### What bleed is for

A cutter is never exact, and a hair of white paper at the edge looks like a mistake. **Bleed** means extending background colour or pictures past the trim, so a slightly off cut still lands on ink. **Padding** (the margin) is the opposite: text near the trim risks being cut, so text stays inside it.

### Editor only

The guides are an SVG laid over the page. The exporter never draws it, which is why guides never show in a PDF or image.

## Code

Below is the real code, copied from the repository when the wiki is built. The grey numbers are the file's own **line numbers**; the header of each block names the file and the lines. A **function** is a named, reusable recipe: it takes inputs (its **parameters**), does some work, and gives back a result with `return`.

### The preset list

```js file=apps/ZEditor/src/model/guides.js fn=mmText,sized
```

**The Logic:** `sized` is a function that builds one preset object. `({ ... })` with round brackets around the braces is how an arrow function **returns an object** directly. `label` is a **template literal**: text in backticks where `${...}` inserts a value, so you get "A5 (148mm × 210mm)". `mmText` multiplies inches by 254, rounds, and divides by 10: that is inches × 25.4 mm, rounded to one decimal.

### The overlay

```js file=apps/ZEditor/src/ui/canvas/GuidesOverlay.jsx fn=GuidesOverlay
```

**The Logic:**
- `GUIDE_FORMAT_PRESETS.find(...)` picks the chosen preset, with the first ("Match Page Size") as a fallback (`||`).
- `toPx` converts inches to editor pixels: inches × 72 points × `MAIN_SCALE`. This is the same unit the page and items use, so the rectangles land exactly where the real sizes are.
- `Math.min(width, toPx(preset.widthIn))` stops the trim box being bigger than the page. `(width - trimW) / 2` centres it: half the spare room on each side.
- `showTrim = preset.key !== "match"`: for "Match Page Size" the page edge already is the trim, so no extra line is drawn. `showMargin` is only true if a padding is above zero **and** leaves room (`marginW > 0 && marginH > 0`).
- The `return` is **SVG**, the web's vector-drawing format, as JSX: one `<rect>` per box. The bleed box is the trim grown by `bleedPx` on every side (`x = trimX - bleedPx`, width plus twice the bleed); the margin box is the trim shrunk. `strokeDasharray="5 3"` draws a dashed line (5 px on, 3 off); `fill="none"` leaves the inside see-through.
- `{showBleed && (<rect ... />)}` is how JSX shows something *only if* a condition holds.

**Worked example.** A4 page (595.28 × 841.89 pt) with the **A5** format, margin 0.25 in, bleed 0.125 in.
1. The page is `595.28 × 1.1 = 654.8` by `841.89 × 1.1 = 926.1` editor pixels.
2. A5 is `148 / 25.4 = 5.83` in by `210 / 25.4 = 8.27` in. `toPx(5.83) = 5.83 × 72 × 1.1 = 461.5` px wide and `toPx(8.27) = 654.8` px tall. Both fit in the page, so `Math.min` keeps them.
3. Centring: `trimX = (654.8 − 461.5) / 2 = 96.7`, `trimY = (926.1 − 654.8) / 2 = 135.6`.
4. Margin: `0.25 in = 19.8 px`, so the margin box starts at (116.5, 155.4) and is `461.5 − 39.6 = 421.9` wide. Bleed: `0.125 in = 9.9 px`, so the bleed box starts at (86.8, 125.7) and is `461.5 + 19.8 = 481.3` wide. Three rectangles, one inside the next.
5. If you choose a format *bigger* than the page, e.g. A3 on A5, `Math.min` clamps the trim box to the page's size.

### The centre guide

```js file=apps/ZEditor/src/ui/canvas/CanvasOverlays.jsx
        <svg className="ze-guides-overlay" width={pageSize.width} height={pageSize.height} aria-hidden="true">
          <line
            x1={pageSize.width / 2} y1={0} x2={pageSize.width / 2} y2={pageSize.height}
            stroke="#1d9bf0" strokeDasharray="6 4" strokeWidth="1.25"
          />
        </svg>
```

**The Logic:** a `<line>` from the top middle (`x1 = width / 2, y1 = 0`) to the bottom middle (`x2` the same, `y2 = height`): a vertical line down the middle, in blue, dashed. `aria-hidden` tells screen readers to ignore it, since it is only decoration.
