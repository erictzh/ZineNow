// The plain-data side of the context menu (shared/js/contextMenu/): no React, no DOM, so it can be tested on its own.
//
// A menu is a list of entries:
//   { id, label, icon, shortcut, detail, disabled, danger, quick, onSelect, children }   an item
//   { separator: true }                                                                  a line between groups
//   { heading: "Text" }                                                                  a small grey title
// `icon` is a name from menuIcons.js. `children` is a list of entries: the item opens a sub-menu instead of running.
// `quick: true` marks an item for the big-button row of the "buttons" look (used for touch); the "list" look just shows it in its place.
// Anything falsy in the list is skipped, so a builder can write `cond && { ... }`.

// Drops falsy entries, then removes separators that would sit first, last or twice in a row (and headings with nothing under them),
// so a builder never has to care which groups ended up empty. Sub-menus are cleaned too.
export function cleanItems(items) {
  const out = [];
  for (const raw of items || []) {
    if (!raw) continue;
    const entry = raw.children ? { ...raw, children: cleanItems(raw.children) } : raw;
    if (entry.children && entry.children.length === 0) continue; // a sub-menu with nothing in it is not shown
    const last = out[out.length - 1];
    if (entry.separator && (!last || last.separator || last.heading)) continue;
    if (entry.heading && last && last.heading) out.pop();
    out.push(entry);
  }
  while (out.length && (out[out.length - 1].separator || out[out.length - 1].heading)) out.pop();
  return out;
}

// The big-button look: `quick` items (those without a sub-menu) go in the top row, everything else stays a list under it.
// The list look has no top row. Returns { quick, rest }, both already cleaned.
export function layoutMenu(items, look) {
  const all = cleanItems(items);
  if (look !== "buttons") return { quick: [], rest: all };
  const quick = all.filter((i) => i.quick && !i.children);
  return { quick, rest: cleanItems(all.filter((i) => !(i.quick && !i.children))) };
}

// Where a menu of this size goes when it is opened at the pointer (x, y): at the pointer, moved back inside the window if it would stick out.
export function placeMenu({ x, y, width, height, viewW, viewH, margin = 6 }) {
  const left = Math.max(margin, Math.min(x, viewW - width - margin));
  const top = Math.max(margin, Math.min(y, viewH - height - margin));
  return { left, top };
}

// Which side a sub-menu opens on: to the right of its parent unless that would leave the window, then to the left.
export function subMenuSide({ parentRight, parentLeft, subWidth, viewW, margin = 6 }) {
  return parentRight + subWidth + margin <= viewW || parentLeft - subWidth - margin < 0 ? "right" : "left";
}

// The next enabled item when arrow keys move through a list: `from` is the current index (-1 = none), `dir` is 1 or -1. Wraps around.
export function nextEnabled(items, from, dir) {
  const n = items.length;
  for (let step = 1; step <= n; step++) {
    const i = (((from + dir * step) % n) + n) % n;
    if (items[i] && !items[i].disabled) return i;
  }
  return -1;
}
