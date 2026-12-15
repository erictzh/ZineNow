// Rows made from the photos themselves: no spreadsheet needed. One row per photo, in file-name order (numbers counted as numbers, so
// "img2" comes before "img10"), with a single column holding the file name.

export const PHOTO_COLUMN = "photo";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function photoNamesInOrder(photos) {
  return (photos || []).map((p) => p.name).sort((a, b) => collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0));
}

const cell = (t) => (/[",\r\n]/.test(t) || /^\s|\s$/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t);

// CSV text for the photos: a header line, then one file name per line.
export function photoRowsCsv(photos) {
  return [PHOTO_COLUMN, ...photoNamesInOrder(photos).map(cell)].join("\n");
}
