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
if (!process.exitCode) console.log("all passed");
