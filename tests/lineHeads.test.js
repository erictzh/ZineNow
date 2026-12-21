import { highlighterPasses, isRealisticInk, strokeCap, taperedPathD } from "../apps/ZEditor/src/model/strokes.js";
import { blendOf } from "../apps/ZEditor/src/model/controls.js";
import { lineHeads, linePieces, lineExtent, lineSettings, lineFields } from "../apps/ZEditor/src/model/lineStyles.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const base = { type: "stroke", tool: "line", points: [[0, 0], [100, 0]], strokeWidth: 4, color: "#000000" };
ok(lineHeads(base).length === 0, "no heads by default");
ok(lineSettings({ arrowEnd: "bogus" }).arrowEnd === "none", "bad value falls back");
ok(lineFields({ arrowEnd: "arrow" }).arrowEnd === "arrow", "fields carry heads");
const a = { ...base, arrowEnd: "arrow" };
ok(lineHeads(a).length === 1 && lineHeads(a)[0].filled, "one filled head");
const piece = linePieces(a)[0];
ok(piece.points[0][0] === 0 && piece.points[1][0] < 100 && piece.points[1][0] > 60, "line stops short of the tip: " + piece.points[1][0]);
ok(linePieces({ ...base, arrowEnd: "open" })[0].points[1][0] === 100, "open head: line runs to the tip");
const both = lineHeads({ ...base, arrowStart: "dot", arrowEnd: "open" });
ok(both.length === 2 && both[0].filled && !both[1].filled, "dot filled, open stroked");
ok(lineExtent(a) > lineExtent(base), "arrowhead widens the bounds");
const tiny = { ...base, points: [[0, 0], [3, 0]], arrowStart: "arrow", arrowEnd: "arrow" };
const tp = linePieces(tiny)[0].points; ok(tp[0][0] <= tp[1][0], "short line never flips");
// More shapes, size, colour, filled
{
  const kinds = ["arrow", "stealth", "curved", "diamond", "square", "dot", "ocircle", "open", "bar", "slash", "crow", "chevrons"];
  ok(kinds.every((k) => lineHeads({ ...base, arrowEnd: k }).length === 1), "every shape draws one head");
  ok(lineSettings({ arrowEnd: "bogus" }).arrowEnd === "none" && lineSettings({ arrowEndSize: 99 }).arrowEndSize === 4, "size clamps");
  const big = lineHeads({ ...base, arrowEnd: "stealth", arrowEndSize: 2 })[0], small = lineHeads({ ...base, arrowEnd: "stealth" })[0];
  ok(big.d !== small.d, "size changes the drawing");
  ok(lineHeads({ ...base, arrowEnd: "arrow", arrowEndColor: "#ff0000" })[0].color === "#ff0000", "own colour");
  ok(!lineHeads({ ...base, arrowEnd: "diamond", arrowEndFilled: false })[0].filled, "outline");
  ok(lineHeads({ ...base, arrowEnd: "dot" })[0].filled, "old dot still filled");
  ok(lineExtent({ ...base, arrowEnd: "dot", arrowEndSize: 3 }) > lineExtent({ ...base, arrowEnd: "dot" }), "bigger head widens bounds");
}
// Realistic highlighter ink
{
  const plain = { type: "stroke", tool: "highlighter" }, real = { ...plain, realistic: true };
  ok(highlighterPasses(plain).length === 1 && highlighterPasses(plain)[0].opacity === 0.45, "plain highlighter unchanged");
  ok(highlighterPasses(real).length === 1 && highlighterPasses(real)[0].opacity === 0.85, "realistic: one stronger pass, no halo");
  ok(blendOf(real) === "multiply" && blendOf(plain) === "normal" && blendOf({ ...real, blend: "normal" }) === "normal", "realistic multiplies unless set by hand");
  ok(isRealisticInk(real) && !isRealisticInk(plain), "isRealisticInk");
}
// A tapered stroke with only two points (a Shift straight line) keeps its middle width, not a needle
{
  const d = taperedPathD([[0, 0], [100, 0]], 14, 0.38);
  ok(d.includes("L 38,7") && d.includes("L 62,7"), "two-point taper is full width in the middle: " + d);
}
ok(strokeCap({ tool: "highlighter", tip: "square" }) === "square", "highlighter square tip");
ok(strokeCap({ tool: "highlighter", tip: "round" }) === "round", "highlighter round tip");
ok(strokeCap({ tool: "highlighter" }) === "round", "an older highlighter stroke (no tip) stays round");
ok(strokeCap({ tool: "pen", tip: "square" }) === "round", "the pen is always round");
