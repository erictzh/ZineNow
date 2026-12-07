# ZineNow: AI-assisted design — proposal

Status: **proposal, nothing built yet.** Written for discussion; every number marked "estimate" is a guess to be replaced by measurements.
Facts about today's code were checked in `apps/ZEditor/src`; everything else is a plan.

---

## 1. Goal

Let a person describe a design in words and get a **real, editable `.znow` file** (not a flat picture), and let them ask for changes to a design they already have ("make the title bigger", "add a QR to each card", "set this up for my spreadsheet").

What makes this different from image generators: the result is pages and items the user can keep editing by hand in ZEditor. What makes it different from Adobe, Affinity and Scribus: it runs in a browser, needs no install, and works with any AI service the user chooses.

### Not goals
- Generating pictures or illustrations. The AI places shapes, text, QR codes and the user's own images.
- Running a model inside the browser (too heavy for now) or a ZineNow server. Users bring their own key.
- Replacing the editor's buttons. The AI is another way to change the same document.

---

## 2. Principles

1. **The AI never edits the file directly.** It asks for named actions; the app validates and applies them.
2. **One definition per action.** A single object holds the name, description, parameters, example and code. The tool list, the manual, the validation and the test are all generated from it.
3. **Pure code, no screen.** The AI layer takes a document and returns a document. It has no React, no selection, no tool settings.
4. **Errors the AI can read.** A bad request returns a plain sentence ("Page 5 doesn't exist; the document has 3 pages") so the model can correct itself.
5. **Reversible.** One AI session is one undo step.
6. **Off by default, private by default.** Behind the existing "Experimental AI features" switch; the API key stays in the browser and never enters a file.
7. **Provider-neutral.** The user enters address, key and model name; presets fill them in.
8. **Grow from real need.** New actions are added when a real test request needs them.

---

## 3. How it works (behind the scenes)

```
 user request ─┐
 manual        ├──► AI service ──► tool call(s) ──► app checks + applies ──► new document
 tool list     │         ▲                                   │
 doc summary  ─┘         └──── result or error ◄─────────────┘   (loop until done or limit)
```

1. The app builds a message: the request, a **manual** (what ZineNow is, units, rules), the **tool list**, and a compact **summary** of the current document.
2. The model answers with one or more tool calls, e.g. `add_text {page: 1, ...}`.
3. The app finds the action, **validates** the parameters, runs it on the document, and sends the result (or error) back.
4. The loop repeats until the model says it is finished, or a **limit** is hit (steps, tokens, cost).
5. The finished document replaces the current one as **one undo step**; React redraws it as if the user had edited it by hand.

The model knows nothing about ZEditor in advance. Everything it knows comes from the manual, the tool list and the summary, sent with every request.

---

## 4. What exists in the code today (findings)

- **Document shape.** A document is a list of pages. Each page has `width`/`height` in **pt** (bleed included), `bleedMm`, `annotations` (the items), and flags such as `hidden`, `rotation`, `isBlank`.
- **Item types.** `text`, `rect` (an ellipse is a `rect` with `shape: "ellipse"`), `image` (a QR code is an `image` with `qrText` and `qrStyle`), `stroke` (freehand). Items have a numeric `id` from a counter; grouped items share a `groupId`; text can link to styles; data merge adds markers (`dataBlock`, `listEntry`, `sheetCell`, `qrText` with `{{fields}}` ...).
- **Units.** Item positions and sizes are in **screen px at `MAIN_SCALE = 1.1` px per pt**. Helpers `ptToPx` / `pxToPt` exist in `model/text/textLook.js`; mm helpers are in `model/bleed.js` and `model/pageSize.js`. The AI layer will speak **mm** and convert.
- **Editing code.** Actions live in React hooks (`state/useAnnotationEdits.js`, `usePageOps.js`). They depend on the selected page, tool defaults and "typing mode". They cannot be called by an AI as they are.
- **Pure code already available** under `model/`: page size and presets (`pageSize.js`), rectangle fill controls (`rect.js`), QR content and style (`qrTypes.js`, `qrStyle.js`, `io/qrImage.js`), page layouts (`pageLayouts.js`), data merge (`dataMerge/`), colour (`color.js`). These are reused directly.
- **Undo** works on snapshots of the whole page list (`state/useHistory.js`), so a whole AI session can be one step.
- **Size.** About 24,000 lines of source; the built app is about 1.3 MB.

Things not yet checked (to confirm when phase 1 starts): the exact list of available fonts, the text-item properties the Format panel writes, how stroke items are stored, and how a fresh item id is allocated outside the hook.

---

## 5. Phase 1 — Foundation (no model, no visible change)

**Goal:** prove that a program can build a valid, editable design through a clean interface, and make the editor better in the process.

### 5.1 Conventions the AI layer uses
- **Units:** millimetres for position and size, points for font size, `#rrggbb` colours, degrees for rotation.
- **Origin:** top-left of the page's trimmed area (not the bleed edge).
- **Pages:** numbered from 1 (people and models count that way).
- **Items:** referred to by `id`, as shown in the document summary.
- **Results:** every action returns `{ ok: true, doc, id?, note? }` or `{ ok: false, error }`.
- **Defaults:** anything not given takes a sensible default (a named font, black text, 12 pt), so the model can be brief.

### 5.2 The 12 actions

| # | Action | Does | Parameters (`?` = optional) | Notes / checks |
|---|---|---|---|---|
| 1 | `add_page` | Insert a blank page. | `at?` (position, default end), `width?`, `height?` (mm), `like?` (copy size from page n) | Default size = the document's current size; keeps bleed. |
| 2 | `delete_page` | Remove a page. | `page` | Refuses to remove the last page. |
| 3 | `move_page` | Reorder a page. | `page`, `to` | Positions are 1-based. |
| 4 | `set_page_size` | Change paper size. | `page?` (default all), `width`, `height` (mm, trimmed), `bleed?` (mm) | Uses `resizedPage`; items keep their places (not a scale). Limits 20 to 1200 mm. |
| 5 | `add_text` | Add a text box. | `page`, `x`, `y`, `width`, `text`, `size?`, `font?`, `color?`, `bold?`, `italic?`, `align?`, `height?` | Unknown font → error listing available fonts. Supports `{{field}}` text. |
| 6 | `add_shape` | Add a rectangle or ellipse. | `page`, `x`, `y`, `width`, `height`, `shape?` (`rect`/`ellipse`), `fill?`, `opacity?`, `gradient?` (`{color, angle}`) | Maps to fill props (`fillType`, `fillColor`, `fillAlpha`, `gradient*`). |
| 7 | `add_image` | Place a picture the user supplied. | `page`, `x`, `y`, `width`, `height?`, `source` (name of an attached image) | The AI never invents images; `source` must be one the user attached. Keeps aspect ratio when `height` is omitted. |
| 8 | `add_qr` | Add a QR code. | `page`, `x`, `y`, `size`, `text` or `type` + fields, `look?` (`classic`/`rounded`/`dots`/`soft`), `color?`, `logo?` | Uses `qrPatch`; warns when the text is too long for the error-correction level. |
| 9 | `edit_item` | Change properties of an item. | `id`, plus any of: `text`, `size`, `font`, `color`, `bold`, `italic`, `align`, `fill`, `opacity`, `rotation`, `qr_text`, `look` | Only properties valid for that item's type; others return an error naming the valid ones. |
| 10 | `move_item` | Place, resize, rotate, order. | `id`, any of: `x`, `y`, `width`, `height`, `rotation`, `to_page`, `order` (`front`/`back`/`forward`/`backward`) | `align` helpers (`left`, `center`, `right`, `top`, `middle`, `bottom` relative to the page) can be added when a test request needs them. |
| 11 | `delete_item` | Remove an item. | `id` | Removing one item of a group leaves the rest grouped. |
| 12 | `group_items` | Group or ungroup. | `ids`, or `ungroup: id` | A group needs at least two items. |

Reserved for later, added only when real test requests need them: `duplicate_item`, `duplicate_page`, `hide_page`, `set_text_style`, `draw_line`, `set_background`, `align_items`.

Data merge actions (mark a data block, set the container, choose the layout mode, add a QR from a column) are **phase 4** and are not part of the 12.

### 5.3 Shared item builders
Today `handleAddText` builds the item inline, mixing it with selection and typing mode. Phase 1 extracts the "what an item contains" part into plain functions (`makeTextItem`, `makeRectItem`, `makeQrItem`, `makeImageItem`) in `model/agent/items/`. The editor's handlers call them (their behaviour does not change); the AI actions call them too. Defaults for a new item then live in one place.

Example of the shape (a sketch, not built):

```js
// model/agent/actions/addText.js
export const addText = {
  name: "add_text",
  description: "Add a text box to a page.",
  params: { page: "page number, from 1", x: "mm from the left", y: "mm from the top",
            width: "mm", text: "the words to show", size: "pt, default 12", color: "e.g. #222222" },
  example: { page: 1, x: 20, y: 20, width: 100, text: "Plant Zine", size: 48 },
  run(doc, p) {
    const page = doc.pages[p.page - 1];
    if (!page) return { ok: false, error: `Page ${p.page} doesn't exist (the document has ${doc.pages.length}).` };
    if (!p.text) return { ok: false, error: "Give the text to show." };
    const item = makeTextItem(nextId(doc), { x: mmToPx(p.x), y: mmToPx(p.y), width: mmToPx(p.width),
      text: p.text, fontSize: p.size ?? 12, color: p.color ?? "#000000" });
    return { ok: true, doc: withItem(doc, p.page - 1, item), id: item.id };
  },
};
```

### 5.4 Document summary (`describeDocument`)
A compact text, not the raw JSON. Roughly:

```
Document: 3 pages, A6 portrait (105 x 148 mm), bleed 3 mm.
Page 1 (visible)
  #4 text   x20 y20 w100 h22   "Plant Zine"   Inter 48pt bold #222222
  #5 shape  x0 y0 w105 h148    rect fill #f4efe6
  #6 qr     x78 y118 s20       "example.org"  classic
  flags: #4 overlaps #5 (fine, #5 is behind); no problems
Page 2 ...
```

Each item has its id, type, position, size and key properties. Long text is cut with a character count. Overlaps, off-page items and hidden pages are flagged. A `scope` option sends only the pages being edited, to keep requests small.

### 5.5 Design checks (`checkDesign`)
Plain rules, no AI, each returning `{ id, page, rule, message }`:

| Rule | Check |
|---|---|
| `outside-page` | Item extends beyond the trimmed page (unless intentionally bleeding to the edge). |
| `margin` | Text closer to the trim edge than the safe margin (default 5 mm). |
| `overflow` | Text taller than its box. |
| `contrast` | Text colour against what is behind it below a ratio (reuses the contrast code from `qrStyle.js`). |
| `overlap` | Two text items overlapping. |
| `tiny-text` | Below a minimum size for print (default 6 pt). |
| `qr-size` | QR smaller than a readable size (default 15 mm). |
| `qr-length` | QR text over the byte limit for its level. |
| `unfilled` | `{{field}}` with no matching column. |
| `empty` | Text or image item with nothing in it. |

Thresholds are settings, not hard-coded. The same checks can later feed the editor's own "things to check" list.

### 5.6 Registry, tool list and manual
`registry.js` lists all actions and checks. From it we generate:
- the **tool list** in the formats providers expect (JSON schema),
- the **manual** (`MANUAL.md` built by `manual.js`): a fixed intro (what ZineNow is, units, the rules for data blocks and `{{fields}}`) plus one generated section per action.

### 5.7 Hand-test script
`tools/agent-demo.mjs` runs a written list of actions on a blank document and writes a `.znow` that opens in ZEditor. This is "the AI without an AI": it proves the output opens, edits and saves normally before any model is involved.

### 5.8 Tests
- **Per action:** runs its own `example`, plus failing cases (bad page, bad colour, unknown font).
- **Summary:** snapshot test on a known document.
- **Checks:** one passing and one failing case per rule.
- **Parity:** the button's item and the action's item are identical for the same input.
- **Round trip:** generated `.znow` saves, reopens and saves again unchanged.
- **Registry contract:** every action has a description, an example and a test, or the test run fails.

### 5.9 Code layout
```
model/agent/
  items/        makeTextItem, makeRectItem, makeQrItem, makeImageItem   (shared with the editor)
  actions/      one file per action
  checks/       one file per rule
  describe.js   document → summary
  registry.js   all actions and checks
  manual.js     builds the manual
tools/agent-demo.mjs
tests/agent*.test.js
```
All of it is plain JavaScript with no React.

### 5.10 Done when
A written action list produces a clean multi-page design that opens, edits and saves normally; all tests pass; `npm run build` is unchanged for users (apart from the extracted builders); estimated size added to the app is under about 60 KB.

**Risks:** unit mix-ups (mm, pt, px) and id allocation outside the hook; touching old handlers when extracting builders (covered by the parity test). **Effort (estimate):** several days.

---

## 6. Phase 2 — Editing assistant

**Goal:** a user types a small request and the design changes.

### 6.1 Settings
- Fields: **address**, **key**, **model name**; presets for DeepSeek, Gemini, OpenRouter, Anthropic, OpenAI and "local" (an address such as Ollama's).
- "Test connection" sends a tiny request and reports the result (working, bad key, blocked by the browser, no vision).
- The key lives in browser local storage under its own key, never inside a `.znow` file, an export or a log. A "forget key" button clears it.
- A short, plain "how to get a key" guide per preset.

### 6.2 Provider layer (own folder)
One small interface: `send(messages, tools) → { text, toolCalls, usage }`. Two implementations:
- **OpenAI-style** format (covers DeepSeek, OpenRouter, Gemini's compatible endpoint, OpenAI and local models).
- **Anthropic** format (needs its browser-access header).

A provider that blocks browser calls gets a clear message and the suggestion to use OpenRouter. Provider details change over time, so this folder is the only place that knows them.

### 6.3 The loop
- Builds the message (request, manual, tools, summary), runs each tool call through the registry, returns results or errors, and repeats.
- **Limits:** maximum steps (default 30), maximum tokens, and a stop button. Hitting a limit keeps what was done and says so.
- **Selection awareness:** the request includes which item ids are selected, so "make this bigger" works.
- **One undo step** for the whole session; **Undo all** in the panel.

### 6.4 Panel
Chat box, a plain list of what the AI did ("Added text #7", "Moved #4"), error messages in ordinary words, an estimated cost from the token counts the provider returns, and the privacy note ("your request and a summary of this design are sent to <provider>").

### 6.5 Done when
About 10 small edits on a real design work on at least two models, with no corrupted files and a working undo. **Risks:** a provider blocking browsers; weak models misusing tools. **Effort (estimate):** about a week.

---

## 7. Phase 3 — From scratch

**Goal:** "make an 8-page zine about plants" gives a usable editable starting design.

- **Plan first.** The model writes a short plan (pages, content per page, colours, fonts) and shows it; the user can accept or change it before anything is built.
- **Bigger tools** to cut steps and cost: `add_items` (several items on a page in one call) and `build_page` (a whole page in one call). They call the same small actions inside.
- **Checks in the loop.** After building, `checkDesign` results go back to the model to fix, up to a few rounds.
- **Vision step (models that accept images only).** A page is rendered to a picture and sent back so the model can fix visible problems. Without vision, the checks do the work.
- **Assets.** Shapes, text and colours by default; the user may attach images the model can place. No image generation.
- **Starting formats.** A small set of known layouts (name card, poster, flyer, folded zine) with correct sizes and margins in the manual.

**Done when:** about 10 prompts (name card, poster, 8-page zine, flyer, and so on) give designs that pass the checks, with a measured cost per design recorded. **Risk:** layout quality on cheap models is the biggest unknown. **Effort (estimate):** one to two weeks, mostly tuning.

---

## 8. Phase 4 — Data merge help

**Goal:** "set this up for my spreadsheet" ends in a working merge.

- **Data tools:** read the loaded file's column names and a few rows; mark a data block and its container; place `{{field}}` text; choose the layout (sheet, list, blocks); add a QR from a column; set grouping and page designs.
- **Privacy:** only column names and a small sample of rows go to the model, and the panel says so.
- **Checks:** unfilled fields, text too long for its block, QR over the limit, data blocks that don't fit the container.
- **Manual:** worked examples of the unusual concepts (data block, container, heading, Place blocks), since models have never seen them.

**Done when:** the sample name-card and list cases are set up from one request and produce correct pages. **Effort (estimate):** several days to a week.

---

## 9. Phase 5 — Polish

- **Test set:** a fixed list of requests run against several models, with saved scores (checks passed, steps used, tokens, cost, manual fixes needed), so quality can be compared after any change.
- **Recommended models** and a "how to get a key" guide in the wiki.
- **Safety:** a cost warning, a step limit, a stop button; clear handling of bad key, rate limit, offline and blocked-by-browser.
- **Docs:** wiki page, HANDOFF notes, the privacy text.
- **Maintenance:** the parity test in the normal test run; a checklist line "does the AI need this feature?" for every new editor feature.

---

## 10. Providers and cost (to verify before phase 2)

Prices below are **unverified, from third-party pages**; check each provider's own page before choosing defaults.

| Model | Input / output per million tokens (reported) |
|---|---|
| DeepSeek V4 Flash | $0.14 / $0.28 (one source: $0.30 / $1.20 at peak) |
| DeepSeek V4 Pro | $1.74 / $3.48 |
| Gemini 2.5 Flash-Lite | $0.10 / $0.40 |
| GPT-5.4 Mini | $0.75 / $4.50 |
| Claude Haiku 4.5 | $1 / $5 |

**Estimate per request** (assumes about 30,000 tokens in for a small edit, about 350,000 in and 10,000 out for an 8-page design at 40 steps): small edit under 1 cent to about 3 cents; full design about 5 cents (DeepSeek, Gemini) to about 40 cents (Haiku, less with caching). Bigger tools (section 7) could cut this about four times.

**To verify:** whether DeepSeek allows calls from a browser page (sources disagree); whether its regular models accept images (a separate vision model is mentioned, marked experimental); that the other providers accept direct browser calls with the headers we plan to send.

---

## 11. Security and privacy

- The key stays in local storage; it is never written to a `.znow` file, an export, the console or the wiki.
- The app only calls the address the user entered; nothing is sent to ZineNow.
- Request text, the document summary and (phase 4) a sample of data rows go to the chosen provider. This is shown before first use and in the panel.
- Model output is untrusted: only registered actions run, parameters are validated, and values (such as `text`) are treated as data. Text from imported data or documents is never treated as instructions.
- The AI cannot read or write files other than the open document.

---

## 12. Risks and unknowns

| Risk | Mitigation |
|---|---|
| Cheap models misuse tools or lay out badly | Phase 1 hand-test first; test set in phase 5; recommend models by measured results |
| Provider blocks browser calls | OpenRouter as relay; test before recommending |
| Key setup is hard for beginners | Plain guide, presets, "test connection" |
| Code drift (button vs action) | Shared item builders; parity test |
| Manual falls behind the editor | Generated manual; contract test; checklist line |
| Provider formats and prices change | Isolated provider folder; prices shown as estimates |
| Cost surprises | Step limit, cost estimate, stop button |
| Privacy concerns | Off by default; notice; samples only |

---

## 13. Maintenance rules

1. One file defines an action; never hand-edit the manual or tool list.
2. Every new action comes with a description, an example and a test (the contract test enforces it).
3. New editor features get the checklist line "does the AI need this?".
4. Item defaults live only in the shared builders.
5. Only the provider folder knows provider details.
6. Re-run the phase 5 test set after any change to the manual, tools or provider layer.

---

## 14. Decisions needed

1. Approve **phase 1** as the first step (no user-visible change).
2. Keep the AI layer **beside** the editor's buttons (my recommendation) rather than rewriting the buttons to use it.
3. Confirm the **12 actions** above, or change the list.
4. Decide the **default provider presets** after the browser tests.
5. Decide where the AI panel sits in the interface (phase 2).
