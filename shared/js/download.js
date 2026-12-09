// Saving by forced download: the fallback when the browser has no native Save As dialog.

// Starts a download of `blob` named `filename` through a temporary link.
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Kept for a minute, not a second: where the browser hands the download to a download manager (Android) it can read a big file after the link
  // click returns, and a link freed too soon gave an empty file.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
