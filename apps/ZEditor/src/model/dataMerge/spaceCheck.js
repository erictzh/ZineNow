// Before a big export: is there room for it? The browser reports how much storage this site may still use (navigator.storage.estimate:
// on a phone or tablet that follows the free space on the device), so a nearly full disk is caught before an hour of work, not after.

import { sizeText } from "../backupPlan.js";

// What the whole job is expected to take: every file saved (`perRecordBytes` x records) plus the part being built, which is held in
// memory and copied a couple of times before it is saved.
export function bytesNeeded({ perRecordBytes, records, recordsPerPart, toFolder }) {
  const total = perRecordBytes * records;
  const working = toFolder ? 0 : perRecordBytes * Math.min(records, Math.max(1, recordsPerPart)) * 2;
  return Math.round(total + working);
}

// { level: "ok" | "low" | "unknown", text }. `available`: bytes the browser says are left (null when it can't say).
// "low" when the job needs more than 80% of what is left.
export function spaceVerdict(needed, available) {
  if (available === null || available === undefined || !Number.isFinite(available)) return { level: "unknown", text: "" };
  if (needed <= available * 0.8) return { level: "ok", text: "" };
  return {
    level: "low",
    text: `This export needs about ${sizeText(needed)} of room and the browser says about ${sizeText(Math.max(0, available))} is left, so it may stop with a "storage quota" error. Free some space on the device, choose JPG or PDF instead of PNG, or lower the number of records per zip.`,
  };
}
