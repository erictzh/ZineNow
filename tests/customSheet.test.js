// "My own" sheet: the size and count the person gives, centred on A4, and the count suggested for a card size.
import { customPreset, customCountFor, customOverflows } from "../apps/ZEditor/src/model/dataMerge/layout.js";
import { sheetLayout } from "../apps/ZEditor/src/model/dataMerge/sheet.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const p = customPreset({ w: 50, h: 40, cols: 4, rows: 5 });
ok(p.cols * p.rows === 20 && p.cell.w === 50 && p.cell.h === 40, "20 cards of 50 x 40");
ok(Math.abs(p.origin.x - 5) < 1e-9 && Math.abs(p.origin.y - 48.5) < 1e-9, "centred on A4");
ok(!customOverflows({ w: 50, h: 40, cols: 4, rows: 5 }) && customOverflows({ w: 50, h: 40, cols: 5, rows: 5 }), "overflow check");
const fit = customCountFor(50, 40);
ok(fit.cols === 3 && fit.rows === 6, "suggested count for 50 x 40 is 3 x 6 with a 10 mm margin, got " + fit.cols + "x" + fit.rows);
const geo = sheetLayout(p, null, { w: 210, h: 297 });
ok(geo.cols === 4 && geo.rows === 5 && geo.pitchX === 50 && geo.pitchY === 40, "sheet layout uses the grid as given");
ok(customPreset({ w: "x", h: -3, cols: 0, rows: "a" }).cols === 1, "nonsense values fall back");
console.log("all passed");
