import { mmToPx, pxToMm, resizedShape } from "../apps/ZEditor/src/model/rect.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
ok(pxToMm(mmToPx(55)) === 55, "55 mm round trip");
ok(pxToMm(mmToPx(12.5)) === 12.5, "12.5 mm round trip");
const r = resizedShape({ x: 0, y: 0, width: 100, height: 100, angle: 0 }, { width: mmToPx(50.5) }, false);
ok(pxToMm(r.width) === 50.5, "typed 50.5 mm stays 50.5 mm: " + pxToMm(r.width));
ok(Math.abs(mmToPx(10) - 10 * 72 / 25.4 * 1.1) < 1e-9, "10 mm in page pixels");
