// The colour's name in words, under a Format-panel colour row, so it can be read without opening the picker.
import { colorNames } from "../../model/colorName.js";

export function ColorNameLine({ color }) {
  if (!/^#[0-9a-f]{6}$/i.test(color || "")) return null;
  const n = colorNames(color);
  return <div className="ze-cp-nameline" aria-live="polite"><b>{n.closest}</b> · {n.plain}</div>;
}
