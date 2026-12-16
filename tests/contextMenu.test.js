// The context menu's plain-data side: cleaning a menu, the two looks, placing it in the window, arrow-key stepping,
// Arrange steps, and what each ZEditor menu holds.
import { cleanItems, layoutMenu, placeMenu, subMenuSide, nextEnabled } from "../shared/js/contextMenu/menuModel.js";
import { MENU_ICONS } from "../shared/js/contextMenu/menuIcons.js";
import { arrangeSlot, itemMenu, pageSpotMenu, thumbMenu, layerMenu } from "../apps/ZEditor/src/ui/contextMenu/menuItems.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const ids = (l) => l.map((i) => (i.separator ? "-" : i.heading ? "#" + i.heading : i.id)).join(" ");

// cleaning: falsy dropped, edge and double separators gone, empty sub-menus gone
ok(ids(cleanItems([{ separator: true }, { id: "a" }, false, { separator: true }, { separator: true }, { id: "b" }, { separator: true }])) === "a - b", "clean separators");
ok(ids(cleanItems([{ id: "a" }, { id: "s", children: [false, { separator: true }] }])) === "a", "empty sub-menu dropped");
ok(ids(cleanItems([{ heading: "X" }, { heading: "Y" }, { id: "a" }, { heading: "Z" }])) === "#Y a", "headings: a lone one is kept only with items under it");

// looks
const sample = [{ id: "c", quick: true }, { id: "p", quick: true }, { separator: true }, { id: "arr", quick: true, children: [{ id: "x" }] }, { id: "d" }];
ok(layoutMenu(sample, "list").quick.length === 0 && ids(layoutMenu(sample, "list").rest) === "c p - arr d", "list look keeps order");
const b = layoutMenu(sample, "buttons");
ok(ids(b.quick) === "c p" && ids(b.rest) === "arr d", "buttons look: quick row then the rest (a sub-menu item is never a quick button)");

// placing
const at = placeMenu({ x: 900, y: 700, width: 200, height: 300, viewW: 1000, viewH: 800 });
ok(at.left === 794 && at.top === 494, "moved back inside the window, got " + JSON.stringify(at));
ok(placeMenu({ x: 10, y: 10, width: 200, height: 300, viewW: 1000, viewH: 800 }).left === 10, "left alone when it fits");
ok(subMenuSide({ parentRight: 300, parentLeft: 100, subWidth: 200, viewW: 1000 }) === "right" && subMenuSide({ parentRight: 900, parentLeft: 700, subWidth: 200, viewW: 1000 }) === "left", "sub-menu side");

// arrow keys skip disabled items and wrap
const row3 = [{}, { disabled: true }, {}];
ok(nextEnabled(row3, 0, 1) === 2 && nextEnabled(row3, 2, 1) === 0 && nextEnabled(row3, 0, -1) === 2, "arrow stepping");
ok(nextEnabled([{ disabled: true }], -1, 1) === -1, "nothing enabled");

// Arrange: rows run top first
ok(arrangeSlot("front", [2], 5) === 0 && arrangeSlot("front", [0], 5) === null, "bring to front");
ok(arrangeSlot("back", [2], 5) === 5 && arrangeSlot("back", [4], 5) === null, "send to back");
ok(arrangeSlot("forward", [2], 5) === 1 && arrangeSlot("forward", [0, 1], 5) === null, "bring forward");
ok(arrangeSlot("backward", [2], 5) === 4 && arrangeSlot("backward", [3, 4], 5) === null, "send backward");

// the menus: every icon they name exists, and the entries make sense
const act = new Proxy({}, { get: () => () => {} });
const all = [
  itemMenu({ count: 1, canGroup: false, canUngroup: false, anyLocked: false, canCrop: true, cropping: false, canPaste: true }, act),
  itemMenu({ count: 3, canGroup: true, canUngroup: true, anyLocked: true, canCrop: false, cropping: false, canPaste: false }, act),
  pageSpotMenu({ canPaste: true, hasItems: true, pageHidden: false, pageCount: 2 }, act),
  thumbMenu({ pageHidden: true, pageCount: 1 }, act),
  layerMenu({ count: 2, canGroup: true, canUngroup: false, locked: false, hidden: true }, act),
];
const walk = (l, f) => l.forEach((i) => { if (i && !i.separator && !i.heading) { f(i); if (i.children) walk(i.children, f); } });
for (const m of all) walk(m, (i) => ok(!i.icon || MENU_ICONS[i.icon], "unknown icon " + i.icon));
const one = ids(cleanItems(all[0]));
ok(one === "copy paste duplicate - arrange lock - crop delete", "single picture: " + one);
const many = ids(cleanItems(all[1]));
ok(many.includes("group ungroup lock") && !many.includes("crop") && cleanItems(all[1]).find((i) => i.id === "delete").label === "Delete 3 items", "several items: " + many);
ok(cleanItems(all[1]).find((i) => i.id === "lock").label === "Unlock position" && cleanItems(all[1]).find((i) => i.id === "paste").disabled, "unlock label, paste off");
ok(cleanItems(all[3]).find((i) => i.id === "page-delete").disabled && cleanItems(all[3]).find((i) => i.id === "page-hide").label === "Show this page", "thumbnail: the last page can't be deleted; hidden page offers Show");
ok(cleanItems(all[4]).find((i) => i.id === "hide").label === "Show layer", "layer menu");
// both looks always get a quick row for item menus
ok(layoutMenu(all[0], "buttons").quick.map((i) => i.id).join() === "copy,paste,duplicate,delete", "touch row: copy, paste, duplicate, delete");
console.log("all passed");

// clipping entries show only when they apply
{
  const has = (m, id) => m.some((e) => e && e.id === id);
  const base = { count: 1, canGroup: false, canUngroup: false, anyLocked: false, locked: false, hidden: false };
  ok(!has(itemMenu({ ...base }, {}), "clip"), "no clip entry when it cannot apply");
  ok(has(itemMenu({ ...base, canClip: true }, {}), "clip"), "item menu offers Clip to layer below");
  ok(has(itemMenu({ ...base, canRelease: true }, {}), "release"), "item menu offers Release clipping");
  ok(has(layerMenu({ ...base, canClip: true }, {}), "clip"), "layer menu offers Clip to layer below");
}
