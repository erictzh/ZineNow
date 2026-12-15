import { dataSlots, mergeGroupPage, planPages } from "../apps/ZEditor/src/model/dataMerge/groups.js";
import { makePhotoFinder } from "../apps/ZEditor/src/model/dataMerge/build.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
// four hand-placed cards (2 x 2): each a border rectangle + a picture linked to "photo"; each its own group
let id = 1;
const card = (x, y, g) => [
  { id: id++, type: "rect", x, y, width: 100, height: 100, groupId: g, dataBlock: true },
  { id: id++, type: "image", x: x + 5, y: y + 5, width: 90, height: 90, picField: "photo", picFit: "fit", groupId: g, dataBlock: true, src: "x", naturalWidth: 10, naturalHeight: 10 },
];
const anns = [...card(300, 300, "g4"), ...card(0, 0, "g1"), ...card(300, 0, "g2"), ...card(0, 300, "g3")]; // stacking order is not reading order
const photos = Array.from({ length: 6 }, (_, i) => ({ name: "p" + (i + 1) + ".jpg", src: "s" + (i + 1), width: 200, height: 100 }));
const records = photos.map((p) => ({ photo: p.name }));
ok(dataSlots(anns).length === 4, "four blocks");
const plans = planPages(records, { slotCount: 4, nextSlotCount: 4, groupBy: "" });
ok(plans.length === 2, "6 records on 4 cards = 2 pages, got " + plans.length);
let n = 1;
const opts = { newId: () => 1000 + n++, newGroupId: () => "ng" + n++, lang: "en", repeatOthers: false, findPhoto: makePhotoFinder(photos) };
const p1 = mergeGroupPage(anns, plans[0], opts).annotations.filter((a) => a.type === "image");
// reading order: top-left, top-right, bottom-left, bottom-right take records 1..4
const bySpot = (x, y) => p1.find((a) => a.x >= x && a.x < x + 100 && a.y >= y && a.y < y + 100);
ok(bySpot(0, 0).src === "s1" && bySpot(300, 0).src === "s2" && bySpot(0, 300).src === "s3" && bySpot(300, 300).src === "s4", "photos run left to right, top to bottom");
ok(bySpot(0, 0).height === 45 && bySpot(0, 0).width === 90, "fit whole inside the block's picture box");
const page2 = mergeGroupPage(anns, plans[1], opts).annotations;
ok(page2.filter((a) => a.type === "image").length === 2 && page2.filter((a) => a.type === "rect").length === 2, "last page: only the 2 cards that have a photo (empty cards left out, borders too)");
