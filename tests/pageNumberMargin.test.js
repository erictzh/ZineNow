import { marginInToMm, mmToMarginIn, DEFAULT_PAGE_NUMBERS } from "../apps/ZEditor/src/model/pageNumbers.js";
const ok = (c, m) => { if (!c) throw new Error(m); };
ok(marginInToMm(DEFAULT_PAGE_NUMBERS.marginIn) === 10.2, "default 0.4in shows as 10.2 mm: " + marginInToMm(0.4));
ok(Math.abs(mmToMarginIn(10) * 25.4 - 10) < 1e-9, "10 mm round trip");
ok(mmToMarginIn(-5) === 0 && mmToMarginIn("abc") === 0, "never negative");
ok(marginInToMm(mmToMarginIn(12.5)) === 12.5, "12.5 mm stays 12.5");
