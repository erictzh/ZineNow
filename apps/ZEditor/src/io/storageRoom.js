// How much storage the browser says this site can still use (bytes), or null when it can't tell.

export async function storageRoom() {
  try {
    if (!navigator.storage || !navigator.storage.estimate) return null;
    const e = await navigator.storage.estimate();
    if (!e || !e.quota) return null;
    return Math.max(0, e.quota - (e.usage || 0));
  } catch (err) { return null; }
}
