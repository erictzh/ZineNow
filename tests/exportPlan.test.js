// Big record exports (model/dataMerge/exportPlan.js): parts, file names, start part, time left.
import { partFileName, partRanges, pictureNames, startPartOf, timeLeftText } from "../apps/ZEditor/src/model/dataMerge/exportPlan.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };

let r = partRanges(2000, 100);
ok(r.length === 20 && r[0].from === 0 && r[0].to === 100 && r[19].to === 2000, "2000 records in 100s: 20 parts");
r = partRanges(250, 100);
ok(r.length === 3 && r[2].from === 200 && r[2].to === 250, "the last part holds the rest");
ok(partRanges(0, 100).length === 0 && partRanges(5, 0).length === 5 && partRanges(5, NaN).length === 5, "no records: no parts; a bad size counts as 1");

ok(partFileName("Receipts", "print", 3, 20, ".pdf") === "Receipts - print 03 of 20.pdf", "part names are padded to sort in order");
ok(partFileName("R", "records", 1, 8, ".zip") === "R - records 1 of 8.zip", "no padding below 10 parts");

ok(pictureNames("A-001.pdf", 1, ".png").join() === "A-001.png", "one page: the plain name");
ok(pictureNames("A-001.pdf", 3, ".jpg").join() === "A-001 p1.jpg,A-001 p2.jpg,A-001 p3.jpg", "several pages: p1, p2…");
ok(pictureNames("Plain name", 1, ".png")[0] === "Plain name.png", "a name without .pdf is kept");

ok(startPartOf("3", 20) === 3 && startPartOf("", 20) === 1 && startPartOf(0, 20) === 1 && startPartOf(21, 20) === 1 && startPartOf(2.9, 20) === 2, "start part: 1..total, otherwise 1");

ok(timeLeftText(1, 100, 5000) === null && timeLeftText(100, 100, 5000) === null, "no estimate at the start or the end");
ok(timeLeftText(10, 110, 10000) === "about 100 s left".replace("100 s", "2 min") || /left$/.test(timeLeftText(10, 110, 10000)), "an estimate reads as words");
ok(timeLeftText(50, 100, 500) === "about 10 s left", "short waits are rounded to 10 s");

if (fails) { console.log(fails + " failed"); process.exit(1); }
console.log("all passed");
