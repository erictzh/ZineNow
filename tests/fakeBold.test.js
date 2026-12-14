import { fakeBoldStroke, FAKE_ITALIC_SKEW_DEGREES } from "../apps/ZEditor/src/io/vectorText.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
ok(near(fakeBoldStroke(9), 9 / 24), "1/24 at 9 px");
ok(near(fakeBoldStroke(36), 36 / 32), "1/32 at 36 px");
ok(near(fakeBoldStroke(100), 100 / 32), "1/32 above 36 px");
ok(near(fakeBoldStroke(4), 4 / 24), "1/24 below 9 px");
const mid = fakeBoldStroke(22.5) / 22.5; ok(mid < 1 / 24 && mid > 1 / 32, "in between");
ok(near(Math.tan(FAKE_ITALIC_SKEW_DEGREES * Math.PI / 180), 0.25), "quarter slant");
