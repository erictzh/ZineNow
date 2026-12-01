// Format panel, QR code: how the code looks (model/qrStyle.js). Ready-made looks on top, then the shape of the squares, the three big corner squares,
// the colours, the error-correction level and a logo in the middle. The code's content never changes with the style. Choices that would stop a phone
// reading the code get a warning; print one and scan it before printing many.

import { loadQrLogo, qrLogoReady, qrPatch } from "../../../io/qrImage.js";
import { CLASSIC, EC_LEVELS, FINDER_INNER, FINDER_OUTER, MODULE_SHAPES, QR_PRESETS, effectiveEc, normalizeStyle, styleWarnings } from "../../../model/qrStyle.js";
import { qrBytes } from "../../../model/qrTypes.js";
import { PanelSection } from "../../controls/PanelSection.jsx";
const { useEffect, useRef } = React;

// A logo is shrunk to at most 256 px (a QR only needs a small picture) and kept as a PNG so transparency survives.
function readLogo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("image"));
      img.onload = () => {
        const scale = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function QrStyleSection({ ann, patch }) {
  const style = normalizeStyle(ann.qrStyle);
  const text = ann.qrText || "";
  const fileRef = useRef(null);
  // Set the look: everything not given stays as it is. The picture is drawn again for the same text.
  const setStyle = (change) => patch(qrPatch(text, { ...style, ...change }));
  // A file that was saved with a logo: its picture must be loaded before the code can be drawn with it again.
  useEffect(() => { if (style.logo && !qrLogoReady(style.logo)) loadQrLogo(style.logo).then(() => patch(qrPatch(text, style))); }, []);
  const choosePreset = (preset) => patch(qrPatch(text, { ...CLASSIC, ec: style.ec, logo: style.logo, logoSize: style.logoSize, ...preset.style }));
  async function chooseLogo(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try { const logo = await readLogo(file); await loadQrLogo(logo); setStyle({ logo }); } catch { /* not a picture: nothing changes */ }
  }
  const warnings = styleWarnings(style);
  if (style.logo && qrBytes(text) > 120) warnings.push({ key: "logo-dense", text: "A logo on a long text makes a dense code that is hard to scan. Use a shorter text, a smaller logo, or no logo." });
  const sameAsPreset = (preset) => JSON.stringify(normalizeStyle({ ...CLASSIC, ec: style.ec, logo: style.logo, logoSize: style.logoSize, ...preset.style })) === JSON.stringify(style);
  const select = (label, value, options, onChange) => (
    <>
      <label className="ze-format-label">{label}</label>
      <select className="ze-format-select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </>
  );
  const colour = (label, value, onChange, extra) => (
    <div className="ze-qr-colour-row">
      <label className="ze-format-label">{label}</label>
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
      {extra}
    </div>
  );
  return (
    <PanelSection id="image.qrstyle" title="QR style" hint="How the code looks. The text it holds never changes. Dark squares on a light background scan best: the more a style differs from that, the more important it is to print one and scan it with a phone before you print many.">
      <label className="ze-format-label">Look</label>
      <div className="ze-seg-tabs ze-qr-presets" role="group" aria-label="Look">
        {QR_PRESETS.map((p) => <button key={p.key} type="button" className={"ze-seg-tab" + (sameAsPreset(p) ? " active" : "")} aria-pressed={sameAsPreset(p)} onClick={() => choosePreset(p)}>{p.label}</button>)}
      </div>
      <div style={{ marginTop: 10 }}>{select("Squares", style.shape, MODULE_SHAPES, (v) => setStyle({ shape: v }))}</div>
      <div style={{ marginTop: 10 }}>{select("Corner squares: outer", style.finderOuter, FINDER_OUTER, (v) => setStyle({ finderOuter: v }))}</div>
      <div style={{ marginTop: 10 }}>{select("Corner squares: inner", style.finderInner, FINDER_INNER, (v) => setStyle({ finderInner: v }))}</div>
      <div style={{ marginTop: 10 }}>
        {colour("Code colour", style.fg, (v) => setStyle({ fg: v }))}
        {colour("Corner colour", style.finderColor || style.fg, (v) => setStyle({ finderColor: v }), style.finderColor ? <button type="button" className="ze-data-link" onClick={() => setStyle({ finderColor: "" })}>Same as code</button> : null)}
        {colour("Background", style.bg === "transparent" ? "#ffffff" : style.bg, (v) => setStyle({ bg: v }),
          <label className="ze-qr-inline"><input type="checkbox" checked={style.bg === "transparent"} onChange={(e) => setStyle({ bg: e.target.checked ? "transparent" : CLASSIC.bg })} /> Transparent</label>)}
      </div>
      <div style={{ marginTop: 10 }}>
        {select("Error correction", effectiveEc(style), EC_LEVELS.map((l) => [l.key, l.label]), (v) => setStyle({ ec: v }))}
        <div className="ze-format-hint">Higher levels still read when more of the code is dirty or covered, but hold less text and look denser.</div>
      </div>
      <div style={{ marginTop: 10 }}>
        <label className="ze-format-label">Logo in the middle</label>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={chooseLogo} />
        <div className="ze-qr-colour-row">
          <button type="button" onClick={() => fileRef.current && fileRef.current.click()}>{style.logo ? "Change logo…" : "Choose logo…"}</button>
          {style.logo && <button type="button" onClick={() => setStyle({ logo: "" })}>Remove logo</button>}
        </div>
        {style.logo && (
          <>
            <label className="ze-format-label">Logo size: {style.logoSize}% of the code</label>
            <input type="range" min="10" max="25" step="1" aria-label="Logo size" value={style.logoSize} onChange={(e) => setStyle({ logoSize: Number(e.target.value) })} style={{ width: "100%" }} />
          </>
        )}
      </div>
      {warnings.map((w) => <div key={w.key} className="ze-format-empty" style={{ marginTop: 8, color: "#e0a040" }} role="note">{w.text}</div>)}
    </PanelSection>
  );
}
