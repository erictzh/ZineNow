# Context menu (shared)

A pop-up menu for right-click and long-press, with two looks (a **list** for a mouse, **big buttons** for a finger). Plain React, no app code, so any ZineNow app can use it. Built for ZEditor (`apps/ZEditor/src/ui/contextMenu/`), which is the worked example.

| File | What it is |
|---|---|
| `menuModel.js` | Plain data helpers, no React or DOM: `cleanItems`, `layoutMenu` (the two looks), `placeMenu`, `subMenuSide`, `nextEnabled`. Tested in `tests/contextMenu.test.js`. |
| `menuIcons.js` | Small icon set by name (`copy`, `paste`, `trash`, `folderOpen`, `save`, …). Add icons here. |
| `ContextMenu.jsx` | The pop-up component (`ContextMenu`) and `MenuIcon`. |
| `useContextMenu.jsx` | Keeps one menu open or shut and closes it on outside press, Escape, scroll, resize, blur. |
| `../../styles/contextMenu.css` | The styling; override the `--zn-cm-*` variables to restyle. |

## Using it in another app

1. Link `shared/styles/contextMenu.css` (after `tokens.css`).
2. In a component: `const cm = useContextMenu();` render `{cm.menu}` once, and on a `contextmenu` event call `e.preventDefault(); cm.open(e.clientX, e.clientY, items, { look })`.
3. Build `items` as plain data:

```js
[
  { id: "copy", label: "Copy", icon: "copy", shortcut: "Ctrl+C", quick: true, onSelect: doCopy },
  { separator: true },
  { id: "arrange", label: "Arrange", icon: "arrange", children: [ { label: "Bring to front", onSelect: front } ] },
  { id: "delete", label: "Delete", icon: "trash", danger: true, disabled: nothingSelected, onSelect: del },
]
```

`quick: true` items form the big-button row in the buttons look and are ordinary rows in the list look. Falsy entries are skipped and stray separators removed, so a builder can write `cond && { … }`.

## Where the choices live

The module does not decide which look to use. ZEditor keeps that in the gear's settings (classes on `<html>`, read by `apps/ZEditor/src/ui/contextMenu/menuPrefs.js`), so another app can decide its own way and pass `look: "list" | "buttons"`.
