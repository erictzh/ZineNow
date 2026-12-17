## Intro

The **Line** tool (**L**) draws a straight line between two points. It has a colour, a thickness and a **style**: **Solid**, **Dashed**, **Dotted** or **Double**, and each style has its own settings. Hold **Shift** while dragging to lock the line to 0°, 45° or 90° (and every other 45° step).

## How to use

- Press **L** (or the line button in the tool bar), then press where the line starts and drag to where it ends. A click without dragging draws nothing.
- Hold **Shift** while you drag: the line snaps to the nearest 45° step and keeps the length you dragged. On a touchscreen use the Shift key on the touch bar.
- The Format panel shows the same settings before drawing (for the next line) and for a selected line:
  - **Color:** swatches or any colour. **Thickness:** 1–40 px.
  - **Line style:**
    - **Solid:** a plain line.
    - **Dashed:** **Dash length** and **Gap**.
    - **Dotted:** **Dot spacing** (round dots).
    - **Double:** **Space between the lines** (two lines with a gap between them).
  - **Line cap:** Round, Flat or Square (not for dotted, whose dots are always round).
- Dash length, gap, dot spacing and the space between double lines are in **multiples of the thickness** (shown with ×), so the pattern keeps its shape when the line gets thicker or thinner.
- A line is a layer called "Line". Select it to change its settings, drag it to move it, and drag the round knob above it to turn it. It exports like any drawing (PNG, JPG, PDF and SVG).
- Not in this version: dragging a line's end points to change its length (draw it again, or turn it), and arrowheads.

## How it works

A line is stored as a pen **stroke** with `tool: "line"` and exactly two points, plus the fields `lineStyle`, `lineCap`, `dash`, `gap`, `dotSpacing` and `doubleGap`. Being a stroke, it already moves, turns, hides, locks and exports like one.

`linePieces` in `model/lineStyles.js` is the one place that turns a line into what is drawn: one straight piece (two for a double line, each offset sideways by half the line's overall width), each with its dash pattern and cap. The page, the live preview while you drag, the picture export and the SVG export all draw those pieces, so they cannot disagree.

- **Dashed:** a round or square cap adds half the thickness to each end of a dash, so the dash is shortened and the gap lengthened by the same amount; what you see is the length you set.
- **Dotted:** a dash of almost no length drawn with round caps is a dot; the gap is the spacing between dot centres.
- **Shift:** `snapLineEnd` rounds the angle from the start point to the nearest multiple of 45° and keeps the dragged length.
- A dashed or dotted line has gaps, so clicking it is done on an invisible solid line over it.

## Code

```js file=apps/ZEditor/src/model/lineStyles.js fn=snapLineEnd
```

## Ends and arrowheads

- **Line ends:** switch between **Start of the line** and **End of the line**, then pick a shape from the grid of small drawings. Four common ones show first (None, Triangle, Open V, Dot); **Show more shapes** adds Stealth, Curved, Diamond, Square, Open circle, Bar, Slash, Crow's foot (three lines, "many" in database diagrams) and Double chevron. Each end keeps its own **Size** (50–400%), an optional own **colour** (untick "Same color as the line") and, for closed shapes, a **Filled** tick (off draws an outline). The base size comes from the thickness, so a thicker line gets a bigger head. Set them before drawing (they apply to the next line) or on a selected line.
- **Move an end:** select a line and drag the round handle at either end. The other end stays where it is. Hold **Shift** to snap to 0°, 45° or 90°. On a touch screen the handles have a larger touch area.
- Arrowheads are drawn in every export (PDF, pictures, SVG).
