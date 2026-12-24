// Flatten bakes a Screen or Multiply layer's blend into see-through pixels, so the picture keeps the look without the blend mode.
//
// Screen drops black: over black the layer shows as (alpha x colour), so that becomes the new opacity (the brightest channel) and
// the colour is scaled back up to match. Multiply drops white the same way, from how the layer looks over white. Both are exact for
// grey pixels over any background and for coloured ones over black (Screen) or white (Multiply); a coloured pixel over another colour
// can come out slightly different, and no other blend mode is baked (they depend too much on what lies underneath).
export const BAKED_BLENDS = ["screen", "multiply"];

// `data`: RGBA bytes as getImageData gives them (colour not premultiplied). Changed in place.
export function blendToAlpha(data, mode) {
  const multiply = mode === "multiply";
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] / 255;
    if (alpha === 0) continue;
    const strength = [0, 1, 2].map((c) => {
      const v = data[i + c] / 255;
      return alpha * (multiply ? 1 - v : v); // how much this channel differs from the background
    });
    const top = Math.max(strength[0], strength[1], strength[2]);
    if (top <= 0) { data[i + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) {
      const out = multiply ? (top - strength[c]) / top : strength[c] / top;
      data[i + c] = Math.round(Math.min(1, Math.max(0, out)) * 255);
    }
    data[i + 3] = Math.round(top * 255);
  }
}
