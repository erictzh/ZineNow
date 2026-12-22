import { imagePixelAt } from "../apps/ZEditor/src/render/softErase.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const img = { type: "image", x: 100, y: 100, width: 200, height: 100, naturalWidth: 400, naturalHeight: 200 };
ok(imagePixelAt(img, 150, 150).inside, "a point on the image is inside");
ok(!imagePixelAt(img, 95, 150).inside, "5px left of the edge is outside with no margin");
ok(imagePixelAt(img, 95, 150, 20).inside, "5px left of the edge is inside with a 20px margin (the brush's radius)");
ok(!imagePixelAt(img, 70, 150, 20).inside, "30px away is still outside a 20px margin");
ok(imagePixelAt(img, 310, 205, 20).inside, "the margin works at the far corner too");
console.log("soft-eraser edge reach: ok");
