import { outputScale, EXPORT_DPI_CHOICES, DEFAULT_OUTPUT_DPI } from "../apps/ZEditor/src/constants.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const near = (a, b) => Math.abs(a - b) < 1e-9;
ok(DEFAULT_OUTPUT_DPI === 200, "default stays 200 dpi");
ok(near(outputScale(200, 612, 792), 200 / 72), "200 dpi on Letter");
ok(near(outputScale(300, 612, 792), 300 / 72), "300 dpi on Letter fits");
ok(near(outputScale(undefined, 612, 792), 200 / 72), "no setting means 200 dpi");
ok(near(outputScale(999, 612, 792), 200 / 72), "an unknown value falls back to 200 dpi");
ok(EXPORT_DPI_CHOICES.includes(600) && EXPORT_DPI_CHOICES.includes(72), "choices cover 72 to 600");
const huge = outputScale(600, 4000, 6000); // a poster: 600 dpi would be 33,000 px on a side
ok(6000 * huge <= 16000 + 1e-6 && huge < 600 / 72, "a poster is capped so its longest side is at most 16,000 px");
console.log("export scale: ok");
