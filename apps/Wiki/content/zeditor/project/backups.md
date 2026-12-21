## Intro

While you edit, ZEditor keeps the last few **backup copies** of your project inside the browser, on this device only. They are a safety net for a save that went wrong, a tab that was closed, or a browser that crashed. Nothing is sent anywhere.

## How to use

- Backups are made by themselves: about **10 seconds after you stop editing**, at least **once a minute** while you keep editing, when the tab is **hidden** (switching apps on a tablet), and **just before every Save**.
- **Project → Restore backup…** lists the copies, newest first, with the project name, how long ago, the number of pages and the size. **Open** brings one back. It replaces what is open now, so save that first if you want it. A restored project is not saved to a file yet: use **Save**.
- **Delete all backups** clears them.
- ZEditor no longer announces a backup when it starts; open **Project > Restore backup…** whenever you want to look for one.
- Only the newest **three** are kept. A backup made within 5 minutes of the newest one replaces it, so a long editing session does not push the older copies out.
- A backup is **not** a replacement for saving a file: it lives in this browser, and clearing the browser's site data, using a private window or running out of storage removes or prevents it. System fonts are not embedded in backups.

## How it works

The project is turned into the same text a saved `.znow` file holds (`serializeProject`), and stored in **IndexedDB** (`io/autoBackup.js`), the browser's own database, which can hold large projects. `model/backupPlan.js` decides which copy a new backup replaces and which are dropped (pure, and tested). A backup is skipped when the project text is identical to the last one, and is never made for an empty project.

Saving makes a backup first, so a save that goes wrong (for example an empty file written by a download that failed) cannot lose the work. A failed backup (storage blocked or full) is ignored, and never gets in the way of editing.
