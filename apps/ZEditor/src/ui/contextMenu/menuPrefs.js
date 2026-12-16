// What the user chose in the gear's "Right-click menu" settings (ui/displaySettings.js), read from the classes on <html>.
// Read when a menu opens, so a change in the gear takes effect at once, with nothing to keep in step.

const html = () => document.documentElement;

// Is ZEditor's own right-click menu on? Off (a debug switch): the browser's own menu shows instead, with Inspect and so on.
export function ownMenuEnabled() { return !html().classList.contains("ze-native-menu"); }

// Is a finger or pen the last thing used? (ui/touchInput.js keeps this attribute up to date.)
export function usingTouch() { return html().getAttribute("data-ze-input") === "touch"; }

// "list" or "buttons": the look chosen for the kind of pointer in use. Defaults: a mouse gets the list, a finger the big buttons.
export function menuLook(touch = usingTouch()) {
  const cl = html().classList;
  if (touch) return cl.contains("ze-menu-touch-list") ? "list" : "buttons";
  return cl.contains("ze-menu-mouse-buttons") ? "buttons" : "list";
}
