// The Line tool (model/lineStyles.js) and typing a shape's width and height (model/rect.js resizedShape).
import { LINE_DEFAULTS, lineExtent, lineFields, linePieces, lineSettings, snapLineEnd } from "../apps/ZEditor/src/model/lineStyles.js";
import { resizedShape } from "../apps/ZEditor/src/model/rect.js";
import { strokeHitTest } from "../apps/ZEditor/src/model/strokes.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };
const near = (a, b) => Math.abs(a - b) < 1e-6;

// ---- Shift: 45 degree steps, keeping the length
let e = snapLineEnd([0, 0], [100, 12]);
ok(near(e[0], Math.hypot(100, 12)) && near(e[1], 0), "a nearly flat line snaps flat and keeps its length");
e = snapLineEnd([10, 10], [60, 58]);
ok(near(e[0] - 10, e[1] - 10) && near(Math.hypot(e[0] - 10, e[1] - 10), Math.hypot(50, 48)), "a nearly diagonal line snaps to 45 degrees");
e = snapLineEnd([0, 0], [-3, -90]);
ok(near(e[0], 0) && near(e[1], -Math.hypot(3, 90)), "a nearly upright line snaps upright (also upwards)");
ok(snapLineEnd([5, 5], [5, 5])[0] === 5, "a line of no length stays put");

// ---- settings
const s = lineSettings({ color: "nope", strokeWidth: 999, lineStyle: "wavy", dash: -4 });
ok(s.color === LINE_DEFAULTS.color && s.width === 40 && s.lineStyle === "solid" && s.dash === 1, "odd or missing values take a safe value");
ok(lineSettings({ width: 6 }).width === 6 && lineSettings({ strokeWidth: 8, width: 2 }).width === 8, "the thickness is read from strokeWidth (an item) or width (the tool's defaults)");
const f = lineFields({ ...LINE_DEFAULTS, lineStyle: "dashed", width: 5 });
ok(f.strokeWidth === 5 && f.lineStyle === "dashed" && f.color === LINE_DEFAULTS.color, "a new line stores the tool's defaults as item fields");

// ---- what is drawn
const base = { points: [[0, 0], [100, 0]], strokeWidth: 4, color: "#000000" };
let pieces = linePieces({ ...base, lineStyle: "solid" });
ok(pieces.length === 1 && pieces[0].dasharray === null && pieces[0].cap === "round", "solid: one line, round ends by default");
pieces = linePieces({ ...base, lineStyle: "solid", lineCap: "flat" });
ok(pieces[0].cap === "butt", "flat ends");
pieces = linePieces({ ...base, lineStyle: "dashed", lineCap: "flat", dash: 3, gap: 2 });
ok(near(pieces[0].dasharray[0], 12) && near(pieces[0].dasharray[1], 8), "dashed with flat ends: dash and gap are multiples of the thickness");
pieces = linePieces({ ...base, lineStyle: "dashed", lineCap: "round", dash: 3, gap: 2 });
ok(near(pieces[0].dasharray[0], 8) && near(pieces[0].dasharray[1], 12) && near(pieces[0].dasharray[0] + 4, 12), "round ends add to a dash, so the dash is shortened and the gap lengthened to look as set");
pieces = linePieces({ ...base, lineStyle: "dotted", lineCap: "flat", dotSpacing: 2.5 });
ok(pieces[0].cap === "round" && near(pieces[0].dasharray[1], 10) && pieces[0].dasharray[0] < 0.1, "dotted: always round dots, spaced by the setting");
pieces = linePieces({ ...base, lineStyle: "double", doubleGap: 1 });
ok(pieces.length === 2 && near(pieces[0].points[0][1], 4) && near(pieces[1].points[0][1], -4) && pieces[0].points[1][0] === 100, "double: two parallel lines on each side of the line, a thickness apart per the gap setting");
const diag = linePieces({ points: [[0, 0], [10, 10]], strokeWidth: 2, lineStyle: "double", doubleGap: 2 });
const gapBetween = Math.hypot(diag[0].points[0][0] - diag[1].points[0][0], diag[0].points[0][1] - diag[1].points[0][1]);
ok(near(gapBetween, 2 * 3), "the two lines of a double line stay the right distance apart on a slant");
ok(near(lineExtent({ ...base, lineStyle: "double", doubleGap: 1 }), 12) && lineExtent({ ...base, lineStyle: "solid" }) === 4, "a double line covers both lines and the space");
ok(strokeHitTest([50, 11], { ...base, tool: "line", lineStyle: "double", doubleGap: 1, points: [[0, 0], [100, 0]] }) && !strokeHitTest([50, 11], { ...base, tool: "line", lineStyle: "solid", points: [[0, 0], [100, 0]] }), "a double line can be clicked across its whole width");

// ---- typing a shape's width and height
const rect = { x: 100, y: 50, width: 80, height: 40 };
let r = resizedShape(rect, { width: 200 }, false);
ok(r.x === 100 && r.y === 50 && r.width === 200 && r.height === 40, "a new width keeps the top-left corner and the height");
r = resizedShape(rect, { height: 90 }, true);
ok(r.height === 90 && r.width === 180 && r.x === 100 && r.y === 50, "keep proportions: the other side follows");
r = resizedShape(rect, { width: 0 }, false);
ok(r.width === 2, "the size cannot go below the smallest shape");
r = resizedShape(rect, { width: 99999 }, false);
ok(r.width === 5000, "or above the largest");
const turned = { ...rect, angle: 90 };
r = resizedShape(turned, { width: 160 }, false);
const corner = (a) => { const cx = a.x + a.width / 2, cy = a.y + a.height / 2, c = Math.cos(Math.PI / 2), sn = Math.sin(Math.PI / 2); return [cx + (-a.width / 2) * c - (-a.height / 2) * sn, cy + (-a.width / 2) * sn + (-a.height / 2) * c]; };
const [ax, ay] = corner(turned), [bx, by] = corner({ ...turned, ...r });
ok(near(ax, bx) && near(ay, by), "on a turned shape the turned top-left corner stays where it is");

if (fails) { console.log(fails + " failed"); process.exit(1); }
