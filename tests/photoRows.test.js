import { photoRowsCsv, photoNamesInOrder } from "../apps/ZEditor/src/model/dataMerge/photoRows.js";
import { parseCsv } from "../apps/ZEditor/src/model/dataMerge/csv.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
const photos = ["IMG 10.jpg", "IMG 2.JPG", "a,b.png", 'q"x.png', "IMG 1.jpg"].map((name) => ({ name }));
const order = photoNamesInOrder(photos);
ok(order.indexOf("IMG 1.jpg") < order.indexOf("IMG 2.JPG") && order.indexOf("IMG 2.JPG") < order.indexOf("IMG 10.jpg"), "natural order: " + order);
const r = parseCsv(photoRowsCsv(photos));
ok(r.headers.length === 1 && r.headers[0] === "photo", "header");
ok(JSON.stringify(r.records.map((x) => x.photo)) === JSON.stringify(order), "round trip with commas and quotes: " + JSON.stringify(r.records));
