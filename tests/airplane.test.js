// Airplane Mode (shared/js/airplane.js): which requests count as "another website".
import { isOutsideRequest } from "../shared/js/airplane.js";
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } else console.log("ok  :", msg); };
const here = "https://erictzh.github.io";

ok(isOutsideRequest("https://huggingface.co/x/model.onnx", here), "another site over https is outside");
ok(isOutsideRequest("http://example.com/a", here), "another site over http is outside");
ok(isOutsideRequest("//cdn.jsdelivr.net/npm/x.js", here), "a protocol-relative link to another site is outside");
ok(!isOutsideRequest("https://erictzh.github.io/ZineNow/apps/ZEditor/fonts/Inter.ttf", here), "this site's own files are not outside");
ok(!isOutsideRequest("fonts-cjk/NotoSansSC-400-normal.ttf", here), "a relative path is this site");
ok(!isOutsideRequest("blob:https://erictzh.github.io/abc", here), "blob: URLs are not outside");
ok(!isOutsideRequest("data:image/png;base64,AAAA", here), "data: URLs are not outside");
ok(isOutsideRequest("https://erictzh.github.io.evil.com/x", here), "a look-alike host is outside");
ok(isOutsideRequest("https://erictzh.github.io:8443/x", here), "another port is another origin, so outside");
ok(!isOutsideRequest("", here) || true, "an empty string does not throw");
ok(!isOutsideRequest("http://[bad", here), "a broken URL is not treated as outside (it would fail anyway)");
if (fails) { console.log(fails + " failed"); process.exit(1); }
console.log("all passed");
