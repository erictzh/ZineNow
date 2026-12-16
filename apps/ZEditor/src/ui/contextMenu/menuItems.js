// What each right-click menu holds, as plain data (the entries described in shared/js/contextMenu/menuModel.js). Each builder takes
// what is true right now (`s`: counts, flags) and what can be done (`a`: the actions), and returns the list. No React and no
// state here, so the menus can be read and tested on their own; useZeditorContextMenu.jsx fills in `s` and `a` from the app.

// Which way an Arrange step moves the selected items: the layers run top first, so "forward" is a smaller row number.
// Returns the slot to give state/useAnnotationEdits.js handleReorderLayers (insert before that row of the top-first list), or null when
// the items are already as far as they go.
export function arrangeSlot(kind, rowsOfSelected, total) {
  if (!rowsOfSelected.length) return null;
  const top = Math.min(...rowsOfSelected), bottom = Math.max(...rowsOfSelected);
  if (kind === "front") return top === 0 ? null : 0;
  if (kind === "back") return bottom === total - 1 ? null : total;
  if (kind === "forward") return top === 0 ? null : top - 1;
  if (kind === "backward") return bottom === total - 1 ? null : bottom + 2;
  return null;
}

const arrangeItems = (a) => [
  { id: "front", label: "Bring to front", icon: "front", onSelect: () => a.arrange("front") },
  { id: "forward", label: "Bring forward", icon: "forward", onSelect: () => a.arrange("forward") },
  { id: "backward", label: "Send backward", icon: "backward", onSelect: () => a.arrange("backward") },
  { id: "back", label: "Send to back", icon: "back", onSelect: () => a.arrange("back") },
];

// Right-click on an item (or the selected items).
// s: { count, canGroup, canUngroup, anyLocked, canCrop, cropping, canPaste, canClip, canRelease }
export function itemMenu(s, a) {
  return [
    { id: "copy", label: "Copy", icon: "copy", shortcut: "Ctrl+C", quick: true, onSelect: a.copy },
    { id: "paste", label: "Paste", icon: "paste", shortcut: "Ctrl+V", quick: true, disabled: !s.canPaste, onSelect: () => a.paste() },
    { id: "duplicate", label: "Duplicate", icon: "duplicate", quick: true, onSelect: a.duplicate },
    { separator: true },
    { id: "arrange", label: "Arrange", icon: "arrange", children: arrangeItems(a) },
    s.canGroup && { id: "group", label: "Group", icon: "group", shortcut: "Ctrl+G", onSelect: a.group },
    s.canUngroup && { id: "ungroup", label: "Ungroup", icon: "ungroup", shortcut: "Ctrl+Shift+G", onSelect: a.ungroup },
    s.canClip && { id: "clip", label: "Clip to layer below", icon: "clip", onSelect: a.clip },
    s.canRelease && { id: "release", label: "Release clipping", icon: "clip", onSelect: a.releaseClip },
    { id: "lock", label: s.anyLocked ? "Unlock position" : "Lock position", icon: s.anyLocked ? "unlock" : "lock", onSelect: a.toggleLock },
    { separator: true },
    s.canCrop && { id: "crop", label: s.cropping ? "Finish cropping" : "Crop picture", icon: "crop", shortcut: "C", onSelect: a.crop },
    { id: "delete", label: s.count > 1 ? "Delete " + s.count + " items" : "Delete", icon: "trash", shortcut: "Del", danger: true, quick: true, onSelect: a.deleteItems },
  ];
}

const pageOptions = (s, a) => [
  { id: "page-blank", label: "Insert blank page after", icon: "page", onSelect: a.insertBlankAfter },
  { id: "page-dup", label: "Duplicate page", icon: "duplicate", onSelect: a.duplicatePage },
  { id: "page-rotate", label: "Rotate page", icon: "rotate", onSelect: a.rotatePage },
  { id: "page-hide", label: s.pageHidden ? "Show this page" : "Hide this page", icon: s.pageHidden ? "eye" : "eyeOff", onSelect: a.toggleHidden },
  { separator: true },
  { id: "page-delete", label: "Delete page", icon: "trash", danger: true, disabled: s.pageCount < 2, onSelect: a.deletePage },
];

// Right-click on empty page space. `a.paste` and `a.addText` already know the spot that was clicked.
// s: { canPaste, hasItems, pageHidden, pageCount }
export function pageSpotMenu(s, a) {
  return [
    { id: "paste", label: "Paste here", icon: "paste", shortcut: "Ctrl+V", quick: true, disabled: !s.canPaste, onSelect: a.pasteHere },
    { separator: true },
    { id: "add-text", label: "Add text here", icon: "text", quick: true, onSelect: a.addTextHere },
    { id: "add-picture", label: "Add picture…", icon: "image", quick: true, onSelect: a.addPicture },
    { separator: true },
    s.hasItems && { id: "select-all", label: "Select all", icon: "selectAll", shortcut: "Ctrl+A", onSelect: a.selectAll },
    { id: "page", label: "Page options", icon: "page", children: pageOptions(s, a) },
  ];
}

// Right-click on a page thumbnail in the Pages panel.
// s: { pageHidden, pageCount }
export function thumbMenu(s, a) {
  return [
    { id: "page-dup", label: "Duplicate page", icon: "duplicate", quick: true, onSelect: a.duplicatePage },
    { id: "page-blank", label: "Insert blank page after", icon: "page", quick: true, onSelect: a.insertBlankAfter },
    { id: "page-hide", label: s.pageHidden ? "Show this page" : "Hide this page", icon: s.pageHidden ? "eye" : "eyeOff", quick: true, onSelect: a.toggleHidden },
    { id: "page-rotate", label: "Rotate page", icon: "rotate", quick: true, onSelect: a.rotatePage },
    { separator: true },
    a.downloadPage && { id: "page-image", label: "Download page as…", icon: "download", children: [
      { id: "dl-png", label: "PNG (see-through)", onSelect: () => a.downloadPage("png") },
      { id: "dl-jpg", label: "JPG (on white)", onSelect: () => a.downloadPage("jpg") },
    ] },
    { separator: true },
    { id: "page-delete", label: "Delete page", icon: "trash", shortcut: "Del", danger: true, disabled: s.pageCount < 2, onSelect: a.deletePage },
  ];
}

// Right-click on a row of the Layers panel.
// s: { count, canGroup, canUngroup, locked, hidden, canClip, canRelease }
export function layerMenu(s, a) {
  return [
    { id: "copy", label: "Copy", icon: "copy", shortcut: "Ctrl+C", quick: true, onSelect: a.copy },
    { id: "duplicate", label: "Duplicate", icon: "duplicate", quick: true, onSelect: a.duplicate },
    { id: "lock", label: s.locked ? "Unlock" : "Lock", icon: s.locked ? "unlock" : "lock", quick: true, onSelect: a.toggleLock },
    { id: "hide", label: s.hidden ? "Show layer" : "Hide layer", icon: s.hidden ? "eye" : "eyeOff", quick: true, onSelect: a.toggleHide },
    { separator: true },
    { id: "rename", label: "Rename", icon: "rename", onSelect: a.rename },
    s.canGroup && { id: "group", label: "Group", icon: "group", shortcut: "Ctrl+G", onSelect: a.group },
    s.canUngroup && { id: "ungroup", label: "Ungroup", icon: "ungroup", shortcut: "Ctrl+Shift+G", onSelect: a.ungroup },
    { id: "arrange", label: "Arrange", icon: "arrange", children: arrangeItems(a) },
    s.canClip && { id: "clip", label: "Clip to layer below", icon: "clip", onSelect: a.clip },
    s.canRelease && { id: "release", label: "Release clipping", icon: "clip", onSelect: a.releaseClip },
    { separator: true },
    { id: "delete", label: s.count > 1 ? "Delete " + s.count + " layers" : "Delete", icon: "trash", shortcut: "Del", danger: true, onSelect: a.deleteItems },
  ];
}
