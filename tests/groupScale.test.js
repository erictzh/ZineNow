import { scaledAnnotation } from "../apps/ZEditor/src/render/itemGeometry.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const img = { id: 1, type: "image", x: 100, y: 100, width: 200, height: 100 };
const a = scaledAnnotation(img, 2, 2, 100, 100); // grow from the top-left corner
ok(near(a.x, 100) && near(a.y, 100) && near(a.width, 400) && near(a.height, 200), "x2 about its own corner");
const b = scaledAnnotation(img, 0.5, 0.5, 300, 200); // shrink toward the bottom-right corner of the box
ok(near(b.x + b.width, 300) && near(b.y + b.height, 200) && near(b.width, 100), "shrinks toward the anchor");
const c = scaledAnnotation(img, 2, 1, 100, 100);
ok(near(c.width, 400) && near(c.height, 100), "a side handle stretches one way");
const tilted = scaledAnnotation({ ...img, angle: 30 }, 2, 1, 0, 0);
ok(near(tilted.width / 200, tilted.height / 100) && near(tilted.width / 200, Math.SQRT2), "a tilted box is scaled evenly, not sheared");
const turned = scaledAnnotation({ ...img, angle: 90 }, 2, 1, 100, 100);
ok(near(turned.width, 200) && near(turned.height, 200), "a box turned 90 degrees stretches along the page's x");
const s = scaledAnnotation({ id: 2, type: "stroke", tool: "pen", strokeWidth: 4, points: [[0, 0], [10, 20]] }, 3, 3, 0, 0);
ok(s.points[1][0] === 30 && s.points[1][1] === 60 && near(s.strokeWidth, 12), "a stroke's points and thickness scale");
const r = scaledAnnotation(img, 1, 1, 10, 10);
ok(near(r.x, 100) && near(r.width, 200), "scale 1 changes nothing");
console.log("group scale: ok");
