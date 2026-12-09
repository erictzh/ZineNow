// Automatic backups: which saved copy a new backup replaces and which are dropped. Pure.
//
// Backups are kept in the browser (io/autoBackup.js): the newest few, not just one, so a bad one (say, after a mistake that was then backed up) does
// not cost the good copy before it. A new backup within BACKUP_MIN_GAP_MS of the newest one replaces it (so editing for a while does not push the
// older copies out); after that gap it is a new copy, and the oldest copies beyond BACKUP_KEEP are dropped.

export const BACKUP_KEEP = 3;
export const BACKUP_MIN_GAP_MS = 5 * 60 * 1000;
export const BACKUP_QUIET_MS = 10 * 1000; // a backup follows this long after the last change...
export const BACKUP_MAX_WAIT_MS = 60 * 1000; // ...or this long after the first change since the last backup, if the editing never pauses

// `entries`: the backups there are now, [{ id, savedAt }] in any order. Returns { replaceId, dropIds }: `replaceId` is the backup the new one
// takes the place of (null: add a new one), `dropIds` the ones to delete.
export function planBackup(entries, now) {
  const newest = [...entries].sort((a, b) => b.savedAt - a.savedAt);
  if (newest.length && now - newest[0].savedAt < BACKUP_MIN_GAP_MS) return { replaceId: newest[0].id, dropIds: newest.slice(BACKUP_KEEP).map((e) => e.id) };
  return { replaceId: null, dropIds: newest.slice(BACKUP_KEEP - 1).map((e) => e.id) };
}

// How long ago, for the Restore dialog: "just now", "5 minutes ago", "3 hours ago", "2 days ago".
export function agoText(savedAt, now) {
  const s = Math.max(0, Math.round((now - savedAt) / 1000));
  if (s < 45) return "just now";
  const unit = (n, word) => n + " " + word + (n === 1 ? "" : "s") + " ago";
  if (s < 3600) return unit(Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return unit(Math.round(s / 3600), "hour");
  return unit(Math.round(s / 86400), "day");
}

export function sizeText(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (Math.round(bytes / 1024 / 102.4) / 10) + " MB";
}
