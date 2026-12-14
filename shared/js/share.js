// The device's share sheet (Android, iOS, some desktops): send a file straight to another app, such as Messages, Mail or Drive.
// Needs a tap: browsers only open the share sheet from a fresh click or touch, so a file that took a while to build is first
// shown as "ready", and the person taps Share.

export function canShareFiles(files) {
  try { return typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files }); } catch (err) { return false; }
}
// Is there any file type this device can share? (Used to decide whether to show the Share buttons at all.)
export function shareAvailable() {
  try { return canShareFiles([new File(["x"], "a.pdf", { type: "application/pdf" })]); } catch (err) { return false; }
}
// Opens the share sheet. Resolves "shared", or "dismissed" when the person closed the sheet. Rejects on a real failure.
export async function shareFiles(files, title) {
  try { await navigator.share({ files, title }); return "shared"; }
  catch (err) { if (err && err.name === "AbortError") return "dismissed"; throw err; }
}
