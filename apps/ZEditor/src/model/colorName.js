// A plain-language name for any colour ("Dark blue", "Light orange", "Muted green"), so a colour can be read, not only seen. Pure.
// Worked out from the hue, how light and how strong the colour is, so it names any hex, not only the ones in a list.

import ntc from "ntcjs";
import { hexToRgb } from "./colorSpaces.js";

function toHsl({ r, g, b }) {
  const R = r / 255, G = g / 255, B = b / 255, max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === R) h = ((G - B) / d) % 6; else if (max === G) h = (B - R) / d + 2; else h = (R - G) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s, l };
}

// [up to (degrees), name]: the hue wheel from red round to red again.
const HUES = [[12, "red"], [40, "orange"], [65, "yellow"], [85, "lime"], [150, "green"], [172, "teal"], [192, "cyan"], [215, "sky blue"], [255, "blue"], [272, "violet"], [295, "purple"], [330, "magenta"], [346, "pink"], [360, "red"]];

export function colorName(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return "";
  const { h, s, l } = toHsl(hexToRgb(hex));
  if (l < 0.06) return "Black";
  if (l > 0.96) return "White";
  if (s < 0.1) return l < 0.25 ? "Very dark grey" : l < 0.42 ? "Dark grey" : l < 0.6 ? "Grey" : l < 0.78 ? "Light grey" : "Very light grey";
  let base = HUES.find(([upTo]) => h < upTo)[1];
  if (base === "orange" && l < 0.4) base = "brown";
  else if (base === "yellow" && l < 0.32) base = "olive";
  else if (base === "red" && l > 0.72) base = "pink";
  else if (base === "sky blue" && l < 0.4) base = "blue";
  const light = l < 0.2 ? "very dark" : l < 0.35 ? "dark" : l > 0.85 ? "very light" : l > 0.68 ? "light" : "";
  const strength = s < 0.35 ? "muted" : "";
  const name = [light, strength, base].filter(Boolean).join(" ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// The closest name from the Name That Color list (about 1,500 names, e.g. "Dodger Blue"). The list is by Chirag Mehta,
// Creative Commons Attribution 2.5; credited in the wiki and the licence notes.
export function closestColorName(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || "")) return "";
  return ntc.name(hex)[1];
}

// Both together, as the picker and the Format panels show it: { closest: "Dodger Blue", plain: "Blue" }.
export function colorNames(hex) {
  return { closest: closestColorName(hex), plain: colorName(hex) };
}
