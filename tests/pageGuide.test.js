// The Page Guide's padding: separate horizontal and vertical values (model/guides.js, model/pageLayouts.js innerBox), typed in mm.
import { inchesToMm, mmToInches } from "../apps/ZEditor/src/model/guides.js";
import { innerBox, DEFAULT_LAYOUT_SETTINGS } from "../apps/ZEditor/src/model/pageLayouts.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };
const near = (a, b) => Math.abs(a - b) < 1e-6;

ok(inchesToMm(1) === 25.4 && inchesToMm(0.25) === 6.4 && near(mmToInches(25.4), 1) && inchesToMm(mmToInches(10)) === 10 && inchesToMm(mmToInches(20)) === 20, "mm and inches convert both ways (10 mm and 20 mm come back as typed)");

// 10 mm left and right, 20 mm top and bottom, on a 400 x 600 px page; 1 inch = 100 px here to keep the sums plain
const guide = { on: true, format: "match", marginXIn: mmToInches(10), marginYIn: mmToInches(20), pxPerInch: 100 };
const b = innerBox(400, 600, DEFAULT_LAYOUT_SETTINGS, guide);
ok(near(b.x, 10 / 25.4 * 100) && near(b.y, 20 / 25.4 * 100) && near(b.w, 400 - 2 * 10 / 25.4 * 100) && near(b.h, 600 - 2 * 20 / 25.4 * 100), "the room inside has the horizontal padding left and right and the vertical padding top and bottom");
const onlyY = innerBox(400, 600, DEFAULT_LAYOUT_SETTINGS, { ...guide, marginXIn: 0 });
ok(onlyY.x === 0 && near(onlyY.y, 20 / 25.4 * 100) && onlyY.w === 400, "a vertical padding alone leaves the sides free");
const none = innerBox(400, 600, DEFAULT_LAYOUT_SETTINGS, { ...guide, marginXIn: 0, marginYIn: 0 });
const pct = 400 * DEFAULT_LAYOUT_SETTINGS.marginPct / 100;
ok(near(none.x, pct) && near(none.y, pct), "with no padding the layout's own margin is used");
const off = innerBox(400, 600, DEFAULT_LAYOUT_SETTINGS, { ...guide, on: false });
ok(near(off.x, pct), "with the guide off the layout's own margin is used");
const tooBig = innerBox(400, 600, DEFAULT_LAYOUT_SETTINGS, { ...guide, marginXIn: 3, marginYIn: 0.1 });
ok(near(tooBig.x, pct), "padding that leaves no room falls back to the layout's margin");

if (fails) { console.log(fails + " failed"); process.exit(1); }
