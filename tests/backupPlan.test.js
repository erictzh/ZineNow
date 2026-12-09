// Automatic backups (model/backupPlan.js): which copy a new backup replaces, which are dropped, and the wording of the Restore dialog.
import { BACKUP_KEEP, BACKUP_MIN_GAP_MS, agoText, planBackup, sizeText } from "../apps/ZEditor/src/model/backupPlan.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };
const T = 1_000_000_000_000, MIN = 60 * 1000;

let plan = planBackup([], T);
ok(plan.replaceId === null && plan.dropIds.length === 0, "the first backup is added");
plan = planBackup([{ id: 1, savedAt: T - 2 * MIN }], T);
ok(plan.replaceId === 1 && plan.dropIds.length === 0, "a backup soon after the last one replaces it (long editing does not push older copies out)");
plan = planBackup([{ id: 1, savedAt: T - 6 * MIN }], T);
ok(plan.replaceId === null && plan.dropIds.length === 0, "after the gap a new copy is added");
const three = [{ id: 1, savedAt: T - 60 * MIN }, { id: 2, savedAt: T - 30 * MIN }, { id: 3, savedAt: T - 10 * MIN }];
plan = planBackup(three, T);
ok(BACKUP_KEEP === 3 && plan.replaceId === null && plan.dropIds.length === 1 && plan.dropIds[0] === 1, "with three kept, adding a fourth drops the oldest");
plan = planBackup(three, T - 8 * MIN + 0); // 2 min after the newest
ok(plan.replaceId === 3 && plan.dropIds.length === 0, "within the gap of the newest it replaces the newest and drops nothing");
plan = planBackup([...three, { id: 0, savedAt: T - 90 * MIN }, { id: 9, savedAt: T - 80 * MIN }], T);
ok(plan.dropIds.slice().sort().join() === "0,1,9", "more than the limit (an older version kept more) are trimmed to the newest few");
ok(plan.replaceId === null, "unsorted input is fine");
ok(BACKUP_MIN_GAP_MS === 5 * MIN, "the gap is five minutes");

ok(agoText(T - 10 * 1000, T) === "just now" && agoText(T - 60 * 1000, T) === "1 minute ago" && agoText(T - 5 * MIN, T) === "5 minutes ago", "how long ago, in minutes");
ok(agoText(T - 3 * 3600 * 1000, T) === "3 hours ago" && agoText(T - 2 * 86400 * 1000, T) === "2 days ago" && agoText(T + 5000, T) === "just now", "in hours and days; a clock a little off says just now");
ok(sizeText(500) === "1 KB" && sizeText(250 * 1024) === "250 KB" && sizeText(3.5 * 1024 * 1024) === "3.5 MB", "sizes");

if (fails) { console.log(fails + " failed"); process.exit(1); }
