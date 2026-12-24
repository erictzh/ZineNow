import { blendToAlpha } from "../apps/ZEditor/src/render/blendBake.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const px = (r, g, b, a = 255) => new Uint8ClampedArray([r, g, b, a]);
const over = (px4, bg) => { const a = px4[3] / 255; return [0, 1, 2].map((c) => (1 - a) * bg[c] + a * px4[c]); };
const screen = (s, b) => 255 - (255 - s) * (255 - b) / 255;
const multiply = (s, b) => s * b / 255;
let p = px(0, 0, 0); blendToAlpha(p, "screen"); ok(p[3] === 0, "black under Screen disappears");
p = px(255, 255, 255); blendToAlpha(p, "multiply"); ok(p[3] === 0, "white under Multiply disappears");
p = px(255, 255, 255); blendToAlpha(p, "screen"); ok(p[3] === 255 && p[0] === 255, "white under Screen stays solid white");
p = px(0, 0, 0); blendToAlpha(p, "multiply"); ok(p[3] === 255 && p[0] === 0, "black under Multiply stays solid black");
// grey pixels match the real blend over any background
for (const g of [60, 128, 200]) for (const bg of [0, 90, 255]) {
  const s = px(g, g, g); blendToAlpha(s, "screen");
  ok(Math.abs(over(s, [bg, bg, bg])[0] - screen(g, bg)) < 1.5, "grey Screen over " + bg + " matches");
  const m = px(g, g, g); blendToAlpha(m, "multiply");
  ok(Math.abs(over(m, [bg, bg, bg])[0] - multiply(g, bg)) < 1.5, "grey Multiply over " + bg + " matches");
}
// colour over black (Screen) and white (Multiply) matches
const c = px(200, 80, 40); blendToAlpha(c, "screen");
ok(over(c, [0, 0, 0]).every((v, i) => Math.abs(v - [200, 80, 40][i]) < 1.5), "coloured Screen over black matches");
const d = px(200, 80, 40); blendToAlpha(d, "multiply");
ok(over(d, [255, 255, 255]).every((v, i) => Math.abs(v - [200, 80, 40][i]) < 1.5), "coloured Multiply over white matches");
// half-transparent pixels
const h = px(128, 128, 128, 128); blendToAlpha(h, "screen");
ok(h[3] > 0 && h[3] < 128, "a semi-transparent grey Screen pixel gets fainter");
const z = px(10, 20, 30, 0); blendToAlpha(z, "multiply"); ok(z[3] === 0, "transparent stays transparent");
console.log("blend bake: ok");
