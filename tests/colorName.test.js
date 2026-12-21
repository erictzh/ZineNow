import { colorName } from "../apps/ZEditor/src/model/colorName.js";

const cases = {
  "#000000": "Black", "#ffffff": "White", "#808080": "Grey", "#ff0000": "Red", "#ffff00": "Yellow", "#66ff33": "Green",
  "#ff66cc": "Light magenta", "#33ffff": "Cyan", "#dd77ff": "Light purple", "#ffaa1d": "Orange", "#0000ff": "Blue",
  "#1a1a1a": "Very dark grey", "#8b4513": "Dark brown", "#00008b": "Dark blue", "#ffcccc": "Very light pink",
};
for (const [hex, want] of Object.entries(cases)) {
  const got = colorName(hex);
  console.log((got === want ? "ok  : " : "FAIL: ") + hex + " -> " + got + (got === want ? "" : " (wanted " + want + ")"));
  if (got !== want) process.exitCode = 1;
}
if (colorName("nope") !== "") { console.log("FAIL: bad input"); process.exitCode = 1; } else console.log("ok  : bad input gives an empty name");

import { closestColorName, colorNames } from "../apps/ZEditor/src/model/colorName.js";
{
  const t = [["#2a6df4", "Dodger Blue"], ["#000000", "Black"], ["#ffffff", "White"]];
  for (const [hex, want] of t) { const g = closestColorName(hex); console.log((g === want ? "ok  : " : "FAIL: ") + "closest " + hex + " -> " + g); if (g !== want) process.exitCode = 1; }
  const n = colorNames("#2a6df4");
  if (n.closest !== "Dodger Blue" || n.plain !== "Blue") { console.log("FAIL: colorNames", JSON.stringify(n)); process.exitCode = 1; } else console.log("ok  : colorNames pair");
  if (closestColorName("nope") !== "") { console.log("FAIL: closest bad input"); process.exitCode = 1; } else console.log("ok  : closest bad input is empty");
}
if (!process.exitCode) console.log("all passed");
