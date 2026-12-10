// Space check before a big export (model/dataMerge/spaceCheck.js).
import { bytesNeeded, spaceVerdict } from "../apps/ZEditor/src/model/dataMerge/spaceCheck.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };
const MB = 1024 * 1024;

ok(bytesNeeded({ perRecordBytes: 100 * 1024, records: 2000, recordsPerPart: 250, toFolder: false }) === 100 * 1024 * 2000 + 100 * 1024 * 250 * 2, "zips: every file plus the part being built (copied twice)");
ok(bytesNeeded({ perRecordBytes: 100 * 1024, records: 2000, recordsPerPart: 250, toFolder: true }) === 100 * 1024 * 2000, "a folder: just the files");
ok(bytesNeeded({ perRecordBytes: 1000, records: 10, recordsPerPart: 250, toFolder: false }) === 10000 + 1000 * 10 * 2, "a part never counts more records than there are");

ok(spaceVerdict(100 * MB, 1000 * MB).level === "ok", "plenty of room: ok");
const low = spaceVerdict(300 * MB, 200 * MB);
ok(low.level === "low" && /300/.test(low.text) && /200/.test(low.text) && /storage quota/.test(low.text), "too little room: a warning that names both sizes");
ok(spaceVerdict(100 * MB, 110 * MB).level === "low", "needing more than 80% of what is left is low");
ok(spaceVerdict(100 * MB, null).level === "unknown" && spaceVerdict(100 * MB, undefined).level === "unknown" && spaceVerdict(1, NaN).level === "unknown", "the browser can't say: no warning");

if (fails) { console.log(fails + " failed"); process.exit(1); }
console.log("all passed");
