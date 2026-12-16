## Intro

Right-click (or long-press with a finger) and ZEditor opens its own menu, with only what makes sense for the thing you clicked. There are four menus: on an **item**, on **empty page space**, on a **page thumbnail**, and on a **row of the Layers panel**. The menu has two looks, a **list** and **big buttons**, and you choose which one a mouse gets and which one a finger gets.

## How to use

- **On an item:** Copy, Paste, Duplicate, Arrange (Bring to front, Bring forward, Send backward, Send to back), Group or Ungroup, Clip to layer below (or Release clipping when it is clipped; hidden when there is no layer below to clip to), Lock position, Crop picture (pictures only) and Delete. Right-click an item that is not selected and it is selected first; right-click inside a selection and the whole selection stays.
- **On empty page space:** **Paste here** puts what you copied exactly where you clicked (no 20 px step), **Add text here** starts a text box at that spot, plus Add picture, Select all and Page options.
- **On a page thumbnail:** Duplicate page, Insert blank page after, Hide or Show, Rotate, Download as PNG or JPG, Delete page.
- **On a Layers row** (or a group's row): Copy, Duplicate, Lock, Hide, Rename, Group, Arrange, Delete.
- **Keys:** Up and Down move through the menu, Enter picks, Right opens a sub-menu, Left closes it, Esc closes the menu.
- Fields and text you are typing keep the browser's own menu (spell-check, paste).
- **Settings** (the gear at the bottom left, "Right-click menu"): **Look with a mouse** (List or Big buttons, default List), **Look with a finger or pen** (default Big buttons), and a **ZEditor right-click menu** box. Untick that box to get the browser's own menu back everywhere, for debugging.

## How it works

### One listener decides

A single `contextmenu` listener on the window works out what was clicked from the page itself: an element with `data-ann-id` inside the page is an item, `data-thumb-idx` is a thumbnail, `data-layer-id` or a group row is a Layers row, and anything else inside the page is empty space. It selects the clicked thing the way a click would, builds that menu and opens it. A long press on a touch screen sends the same event, so the same code answers it.

### Menus are plain data

Each menu is a list of entries (`{ label, icon, shortcut, onSelect, children, quick }`) built by small functions in `menuItems.js` from two things: what is true now (how many items, are any locked) and what can be done (the actions the app already has). The pop-up itself knows nothing about ZEditor, so it lives in `shared/js/contextMenu/` and any ZineNow app can use it.

### Two looks from the same list

Entries marked `quick` (Copy, Paste, Duplicate, Delete) become the big-button row in the **buttons** look; in the **list** look they are ordinary rows in place. A sub-menu flies out beside its row in the list look and replaces the list, with a Back row, in the buttons look. The look is read from classes on `<html>` set by the gear, each time a menu opens, so a change applies at once.

### Where the pop-up goes

It is measured after it is drawn and moved back inside the window if it would stick out, and it closes on a press anywhere else, Escape, scrolling, resizing or the window losing focus.
