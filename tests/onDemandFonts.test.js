// Chinese on-demand fonts (io/onDemandFonts.js): the registry, and which pages need a download.
import fs from "node:fs";
import { ON_DEMAND_FONTS, isOnDemandFont, isOnDemandReady, onDemandBytes, ensureFontsForPages } from "../apps/ZEditor/src/io/onDemandFonts.js";
import { DEFAULT_FONT_OPTIONS } from "../apps/ZEditor/src/model/text/textControls.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };

(async () => {
ok(isOnDemandFont("Noto Sans SC") && isOnDemandFont("noto serif sc") && !isOnDemandFont("Inter") && !isOnDemandFont(""), "only the Chinese fonts are on-demand (case-insensitive)");
ok(!isOnDemandReady("Noto Sans SC"), "nothing is downloaded before it is used");
ok(ON_DEMAND_FONTS.every((f) => DEFAULT_FONT_OPTIONS.includes(f.family)), "every on-demand font is in the font menu");
for (const f of ON_DEMAND_FONTS) for (const w of f.weights) ok(fs.existsSync(`apps/ZEditor/fonts-cjk/${f.file}-${w}-normal.ttf`), `${f.family} ${w} file exists`);
ok((await onDemandBytes("Inter", false, false)) === null, "a built-in font is not an on-demand one");
ok((await onDemandBytes("LXGW WenKai", true, false)) === null && (await onDemandBytes("Noto Sans SC", false, true)) === null, "no bold file / no italic: stays a picture (nothing is fetched)");
ok((await ensureFontsForPages([{ annotations: [{ type: "text", fontFamily: "Inter" }, { type: "rect" }] }])).length === 0, "pages with no Chinese font need no download");
if (fails) { console.log(`\n${fails} failed`); process.exit(1); }
console.log("\nall passed");
})();
