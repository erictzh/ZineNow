# Data panel: every control now, and where it would go

Nothing is removed. "Now" is how the panel is laid out today (tabs: Preview / Basic / Advanced, with the Make pages bar at the bottom).
"Proposed" is a four-step layout: **1 Data → 2 Layout → 3 Link fields → 4 Make pages**. Steps stay open and clickable in any order.
"More" means a folded section inside that step (one extra click, never hidden by a condition).

Marks: **(cond)** = today it only appears under a condition (something selected, a mode chosen). In the proposal, conditional controls
stay conditional but a short line always says what is missing ("Select a picture on the page to link it").

## First screen (no data yet)

| Control | Now | Proposed |
|---|---|---|
| Needs-these-columns note (from a template) | First screen, only if the template has it (cond) | Step 1, same note |
| "New to mail merge?" help + 3 steps | First screen | Replaced by the step list itself |
| Choose spreadsheet… (CSV / .xlsx) | First screen | Step 1 |
| Excel workbook sheet picker + Use this sheet / Cancel | First screen, after picking a workbook (cond) | Step 1, same |
| Use a folder of photos… | First screen | Step 1 |
| Or paste the rows here (+ textarea, Use these rows) | First screen | Step 1 |
| Or try it with sample data | First screen | Step 1 |

## Always visible once data is loaded

| Control | Now | Proposed |
|---|---|---|
| File name + row count, click to open | Pinned header | Step 1 header (same) |
| Remove this data | Under the file name (cond: file name opened) | Step 1 |
| Row stepper ◀ row N of M ▶ | Pinned header | Stays pinned (used in every step) |
| Tabs Preview / Basic / Advanced | Pinned header | Replaced by the step list; Preview content moves to step 4 |

## Basic tab

| Control | Now | Proposed |
|---|---|---|
| Column chips (click to insert {{field}} in the selected or a new text box) | Basic → Columns | Step 3 "Link fields", top |
| Order (As in file / By id lowest / highest) | Basic → Columns | Step 1 (it is about the data) |
| "To order rows yourself, add a column named id" hint | Basic → Columns (cond: no id column) | Step 1, beside Order |
| Calculated columns: + New column, Kind, Name, Add column / Cancel, list with Remove | Basic → CalcColumns | Step 1, **More** ("Calculated columns") |
| Calculated-column kinds: numbering (start at, digits), join (First/Then/Between), initials (letters, which), case style, before/after text, add/subtract number, date part | inside the form above | unchanged inside the form |

## Preview tab

| Control | Now | Proposed |
|---|---|---|
| Show this row's words on the page (checkbox) | Preview | Pinned next to the row stepper (it belongs with stepping rows) |
| The chosen row's values (first 8 columns + "N more") | Preview | Step 4, "Check" block (and still visible while stepping) |
| Things to check (the list of warnings) | Preview → Things to check | Step 4, and each warning shown **at the Make button** as its own line (no more "1 thing to check: see Preview" link) |

## Advanced tab: Layout

| Control | Now | Proposed |
|---|---|---|
| Place blocks: One per page or by hand / Let them flow / On a sheet | Advanced → Layout | Step 2, first choice |
| Make data block / Not a data block (+ "select the items first" hint) | Layout (cond: not on a sheet) | Step 2 |
| Data-block help text and "N data blocks on this page" count | Layout | Step 2 |
| **Sheet:** Sheet picker (name card, gallery, labels, invitation) | Layout (cond: sheet) | Step 2 |
| Space between blocks (mm) + the "N blocks on each sheet" line | Layout (cond: sheet) | Step 2 |
| Print cutting marks in the margins (+ "no room" warning) | Layout (cond: sheet) | Step 2 |
| Print the outline of each block | Layout (cond: sheet) | Step 2 |
| Label/card sizes are a guide note | Layout (cond: sheet) | Step 2 |
| **Flow:** Use the selected rectangle as the container / Not the container | Layout (cond: flow) | Step 2 |
| Columns (1–4) + gap (mm) | Layout (cond: flow) | Step 2 |
| Space between blocks (mm) | Layout (cond: flow) | Step 2 |
| Make heading / Not the heading | Layout (cond: flow) | Step 2 |
| New heading when this changes (column) | Layout (cond: flow + a heading) | Step 2 |
| Start each new heading on a new page | Layout (cond: flow + a heading) | Step 2 |
| "Ready: N pages… Container… Heading…" summary, too-wide and overflow warnings | Layout (cond: flow) | Step 2 |
| Make a grid of copies (sheet or own columns × rows, gap, Place/Make copies) | **Built but hidden** (`SHOW_GRID_HELPER = false`) | Stays hidden unless you want it back |
| Group by (column) + its help text | Layout (cond: data blocks by hand) | Step 2, **More** |
| Page designs: Add continuation design / Open it / Not a continuation design | Layout (cond: blocks or letters) | Step 2, **More** |
| Repeat non-data items on the other pages | Layout (cond: blocks or letters) | Step 2, **More** |
| Selected item shows on (every page / first / …) | Layout (cond: item selected, blocks or letters) | Step 3 (it is about one item) |
| Long letters: "The selected text box continues on the next page" + no-fixed-height warning | Layout, bottom | Step 2, **More** ("Long letters") |

## Advanced tab: Pictures and QR codes

| Control | Now | Proposed |
|---|---|---|
| Choose photo folder… / Or choose photo files | Pictures (collapsed by default) | Step 1 (the photos are data), same buttons |
| "N photos kept…" + Remove all | Pictures | Step 1 |
| Make one row per photo | Pictures (cond: photos chosen) | Step 1 |
| Selected picture shows the photo named in [column] | Pictures (cond: a picture is selected) | Step 3, with an always-on line "Select a picture on the page to link it" |
| Photo in the box: Fill / Fit whole | Pictures (cond: picture linked) | Step 3 |
| Add QR code | Pictures | Step 3 |
| This QR code shows [column] / Or text | Pictures (cond: QR selected) | Step 3 |
| Make the selected picture a QR code of [text] | Pictures (cond: ordinary picture selected) | Step 3, **More** |

## Bottom bar (always visible)

| Control | Now | Proposed |
|---|---|---|
| Make pages for rows [from] to [to] | Bottom bar | Step 4 |
| Hide the page you designed | Bottom bar | Step 4 |
| "N things to check: see Preview" link | Bottom bar | Replaced by the warnings listed in Step 4 |
| "N pages made earlier will be replaced" | Bottom bar (cond) | Step 4 |
| Make N pages (+ click-to-confirm when replacing) | Bottom bar | Step 4 |
| Export records (files, zips, print PDFs)… (opens its own dialog) | Bottom bar | Step 4. The dialog is not changed (its controls: type, file name, records per zip, save as zips / folder / share, records per PDF, print PDFs, start at part) |
| "This page was made by a merge…" note | Bottom bar (cond) | Step 4 |

## Panel frame (not touched)

Drag by the title bar, resize from edges, minimise, close, remembers its place and size. The status message line below the body stays.

## What changes in behaviour (besides where things sit)

1. The tabs go; the four steps replace them. Each step can be opened at any time.
2. Conditional controls get a one-line "what's missing" message instead of silently not appearing.
3. The "Make pages" button's reason for being disabled is written beside it.
4. Nothing is deleted; the hidden grid helper stays hidden.

## Open questions for you

- Is **Order** better in Step 1 (data) as proposed, or stay beside the column chips?
- Should **Calculated columns** be visible in Step 1, or folded under More as proposed?
- The "What are you making?" goal chooser on the first screen: build it now, or later?
