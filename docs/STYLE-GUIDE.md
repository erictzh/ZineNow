# ZineNow style guide

How the apps look, behave and talk. It describes what is built **today** (2026-11-30); when you change one of
these things, change this page too. Code locations are in `code like this`. The look is shared by every app through
`shared/styles/`; ZEditor adds its own in `apps/ZEditor/styles/`.

The on-screen interface theme is never used for print output. A zine or PDF stays print-accurate whatever the theme.

---

## 1. Colours, type and shape

All colours come from `shared/styles/tokens.css`. Never write a colour value in an app's CSS if a token fits.

| Token | Value | Use |
|---|---|---|
| `--ui-bg` | `#171312` | Panels, page background |
| `--ui-bg-alt`, `--ui-bg-card` | dark, slightly lighter | Cards, buttons |
| `--ui-border` | `#3f3634` | Every divider and outline |
| `--ui-fg` | `#e9e9ee` | Main text |
| `--ui-fg-muted` | `#9a9ca6` | Help text, labels, inactive tabs |
| `--ui-accent` | `#dd531a` (orange) | The active thing, the main button, links |
| `--ui-accent-hover` | `#bf6836` | Hover on accent |
| `--ui-radius` | 10px | Dialogs and cards (buttons use 6px) |

- **Warnings** are amber (`#e0a040`), used for "you should look at this". Red is only for errors that block something.
- **Font:** the system font (`--ui-font`); code and numbers that must line up use `--ui-mono`.
- **Sizes:** panel text 13px; help text and small labels 12px; buttons 12px; section titles 12px semi-bold.
- **One accent.** The accent colour marks "this is on / this is chosen / press this". Do not use it for decoration.
- **Dark only.** There is no light theme.

## 2. Buttons

(`shared/styles/buttons.css`; `ze-btn` is only a marker class, it has no style of its own)

- **Normal buttons are hollow:** dark card background, a thin border, muted text; brighter on hover.
- **One primary action per screen** is filled with the accent gradient (`btn-solid`): Export, Create, Insert.
  *Known gap:* the Data panel's **Make pages** button is `ze-btn ze-btn-primary`, which has no filled style, so it looks like a normal button. It should be `btn-solid`.
- **Links** (small underlined accent text, `ze-data-link`) are for secondary, rarely used actions: "Remove this data", "Export each record as a PDF…". They are not for the main path.
- **Icon buttons** in panel title bars (minimise, close) are small (12px icons, `ze-guides-settings-btn`).
- **A disabled button says why.** Put a short reason next to it ("Select the items of one data block first"). Never leave a greyed button unexplained.
- **A button's label says what it does**, in the form "Make data block", "Add QR code", "Use the selected rectangle as the container". A label never names an internal idea the person has not met.

### Choose-one and on/off

- **Choose one of several** (alignment, tool, orientation): the chosen button is a **hollow box with an accent border**, no fill (class `is-choice` next to `active`).
- **On/off** (Bold, a panel's toggle): stays filled.
- **Switches** (`toggle.css`): for a setting that stays on until switched off, in menus. **Checkboxes** are for "also do this" options inside a panel.
- **Segmented tabs** (`ze-seg-tabs`): neutral grey chips on a dark track, for switching between two or three modes of one tool. No accent colour.

## 3. Tabs

(`shared/styles/tabs.css`; the Data panel's own tabs in `data.css`)

- A row of equal-width tabs with an **accent underline** on the active one; inactive tabs are muted.
- The tab row is the **head**; what is under it is the **body** (`role="tabpanel"`), and the body has room above and below.
- Order tabs by use, most used first or in the order of the work. Name them with one plain word (Preview, Basic, Advanced).
- The tab you leave open is remembered where it makes sense (the Data panel keeps its tab in the browser).
- Keep what you need on every tab **pinned above the tabs** (the Data panel's row stepper), not repeated inside them.

## 4. Panels

### Sections: head and body

Every group of controls in the Format panel and the Data panel is a **section** (`ui/controls/PanelSection.jsx`: `ze-sec`, `ze-sec-head`, `ze-sec-body`):

- **Head:** a title row (min 40px), an optional checkbox that switches the feature on, a caret, an optional "?" tooltip, an optional summary of the current value and an optional reset button.
- **Body:** the controls, in a padded box. In the Data panel the body padding is `1px 12px 16px`.
- A section **folds** under its head, and **remembers** whether it was open (by its `id`).
- An unchecked section stays collapsed, so only what is in use takes room.
- An orange **star** on a title marks an **essential** section: the ones a beginner starts with (listed in `ESSENTIAL_SECTIONS`).
- Beginners should see only the essential sections open. Rare things go in a folded section or a tab named **Advanced**.

### Floating panels (Layers, Data)

- A title bar with the same styling in both (Layers is the reference): the name on the left; **minimise** (–) and **close** (×) on the right.
- **Minimise** folds the panel to a small title bar in a row at the **bottom right** (`PanelDock`); clicking it opens the panel again where it was.
- **Close** hides the panel and **remembers its place and size** until it is opened again from the tool bar.
- Panels are **dragged by the title bar** and **resized from the edges and corners**; the title bar is always kept on screen.
- **Default size:** the Data panel is 320px wide and 80% of the window high (never off-screen).
- **Pinned parts:** the top (file, stepper, tabs) and the bottom (the main action) stay in place; only the middle scrolls.
- A panel opens from a **tool bar button** next to the Layers button, with an icon that shows what it is (the Data button, the QR button).

### Where a setting goes

- A setting about **one item** (a text box, a picture) goes in that item's **Format panel**.
- A setting about **the whole job** (the data, how pages are made) goes in the **panel for that job** (Data).
- Do not put the same setting in two places. If a second place must point to it, use one line of help text.

## 5. Help text, warnings and empty states

- **Help text** is short, muted, 12px. One or two sentences, under the thing it explains. Long explanations go in the **wiki**, not the panel.
- **A "?" tooltip** carries the longer hint for a section.
- **Say the next step.** An empty panel tells the person what to do first ("Choose your spreadsheet", "Open a page first").
- **Warnings** (amber) sit **next to where you fix them**, say what is wrong and what to do ("The page uses {{city}}, but the file has no such column."). A panel that shows many problems collects them in one place (the Data panel's **Preview → Things to check**) and puts a one-line count where the action is ("2 things to check: see Preview").
- **Never fail silently.** If something is left out (an empty QR code, a missing photo), say so.
- **Confirm only what destroys work**, and put the confirmation on the button that does it ("Replace 3 and make 32: click to confirm").

## 6. Words

The app talks to people who may never have used a mail merge or a layout tool.

1. **Use everyday words.** Prefer a word the person already knows over a new term. If you must introduce a term, use it the same way everywhere and define it once, in the panel, in plain words.
2. **One word for one thing.** Never use two names for the same thing, and never one name for two things. (We removed "group" from the Data panel's wording because it meant both a Ctrl+G group and a group of records.)
3. **Words used in the Data panel** (keep these):
   - **record**: one row of the data (shown to people as a row of their file).
   - **data block**: the design of one record, shown by a group of items.
   - **container**: the box the blocks may flow in (optional).
   - **heading**: a title shown when a column's value changes.
   - **Place blocks**: By hand, Let them flow, On a sheet of cards or labels.
   - **continuation design**: the look of pages 2 onward.
4. **Words not to bring back:** "list entry", "list area", "group heading", "group by" (use "New heading when this changes"), "non-data item", "slot".
5. **Name features by what they make or do**, not by how they work inside: "Make a list", not "flow list engine".
6. **Buttons start with a verb** ("Add", "Make", "Use", "Remove"). Menu items and section titles are short nouns ("Layout", "Pictures and QR codes").
7. **Say what a limit is.** Be honest about what a feature cannot do, in the help text or the wiki, not by hiding it.
8. **Names in the interface match the wiki.** When you rename something, rename it in `apps/Wiki/content` and `HANDOFF.md` too.

## 7. Touch and small screens

(`apps/ZEditor/styles/touch.css`, `responsive.css`, `ui/touchInput.js`)

- Every control must work with a **finger and a pen**, not only a mouse. While the last press was a finger (`data-ze-input="touch"`), handles and targets grow (the hit area grows more than the look).
- Touch targets are at least **44px** wide where there is room.
- On the canvas, **one finger edits and two fingers scroll**.
- Panels must stay usable on a tablet: pinned footers stay reachable, and long content scrolls inside the panel.
- **Everything works offline** and from `file://`; nothing in the interface may need the internet.

## 8. Behaviours people notice

- **Undo for every change** to pages (an undo checkpoint before the change).
- **Preview and export use the same drawing code**, so what you see is what you get.
- **Remember what a person set up** (panel place and size, open tabs and sections, whether Advanced was open), in the browser or the project file as fits: things about the machine in the browser, things about the document in the `.znow` file.
- **Do not make people redo work.** A setting that is turned off keeps its values; an item turned back into a plain item keeps its look.
- **A change must be checked in a real browser** before it is called done, and the build number shown at the top left (`build xxxxxxx`) tells which version a device is running.

## 9. Changing this guide

- Change this file in the same commit as the change it describes.
- Colours and shared button/tab styles are changed in `shared/styles/`, not in an app.
- If a rule here and the code disagree, the code is wrong or the guide is: decide which, and fix the other.
