import { copyPageItems, repairDuplicateIds } from "../apps/ZEditor/src/model/annotations.js";
import { removePagesKeepingStories } from "../apps/ZEditor/src/model/text/threads.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
let n = 100;
const items = [
  { id: 1, type: "image", src: "x", groupId: "g9" },
  { id: 2, type: "rect", groupId: "g9" },
  { id: 3, type: "text", text: "a" },
  { id: 4, type: "text", text: "b", threadFrom: 3 },
  { id: 5, type: "text", text: "c", threadFrom: 77 }, // a frame on another page
];
const copy = copyPageItems(items, () => n++, () => "g" + n++);
ok(copy.every((c) => !items.some((a) => a.id === c.id)), "the copy has only new ids");
ok(new Set(copy.map((c) => c.id)).size === 5, "new ids are all different");
ok(copy[0].groupId === copy[1].groupId && copy[0].groupId !== "g9", "a group stays a group, under a new id");
ok(copy[3].threadFrom === copy[2].id, "a thread inside the page follows to the copy");
ok(copy[4].threadFrom === undefined, "a thread to another page is dropped");
ok(items[0].id === 1 && items[3].threadFrom === 3, "the original is not changed");
// the bug: deleting the copy must leave the original's items
const pages = [{ key: 1, annotations: items }, { key: 2, annotations: copy }];
const after = removePagesKeepingStories(pages, [1]);
ok(after.length === 1 && after[0].annotations.length === 5, "deleting the copy keeps all 5 of the original's items");
// the old behaviour (shared ids) for reference: the original lost its items
const shared = removePagesKeepingStories([{ key: 1, annotations: items }, { key: 2, annotations: items }], [1]);
ok(shared[0].annotations.length === 0, "(sanity) shared ids really did wipe the original");
// repair of an old project
const old = [{ key: 1, annotations: items }, { key: 2, annotations: items.map((a) => ({ ...a })) }, { key: 3, annotations: [{ id: 50, type: "rect" }] }];
const fixed = repairDuplicateIds(old, 200);
ok(fixed.fixed === 5, "five clashing items renumbered");
ok(fixed.pages[0] === old[0] && fixed.pages[2] === old[2], "pages without a clash are returned as they were");
const ids = fixed.pages.flatMap((p) => p.annotations.map((a) => a.id));
ok(new Set(ids).size === ids.length, "every id is unique afterwards");
ok(fixed.pages[1].annotations[3].threadFrom === fixed.pages[1].annotations[2].id, "a thread inside the repaired page follows");
ok(fixed.pages[1].annotations[0].groupId !== "g9" && fixed.pages[0].annotations[0].groupId === "g9", "the later page's group gets a new id");
const again = repairDuplicateIds(fixed.pages, 300);
ok(again.fixed === 0, "repairing twice changes nothing");
console.log("duplicate page: ok");
