// A file is built and waiting: Share opens the device's share sheet. Skip leaves this file out and goes on; Stop ends the job.

import { shareFiles } from "../../../../../shared/js/share.js";
const { useState, useEffect } = React;

export function ShareDialog({ share }) {
  const offer = share.offer;
  const [error, setError] = useState(null);
  useEffect(() => { setError(null); }, [offer]);
  if (!offer) return null;
  const mb = Math.max(0.1, Math.round(offer.file.size / 104857.6) / 10);
  async function go() {
    setError(null);
    try { if ((await shareFiles([offer.file], offer.file.name)) === "shared") share.answer("shared"); }
    catch (err) { setError("The share sheet could not open: " + (err && err.message ? err.message : "unknown error")); }
  }
  return (
    <div className="ze-modal-backdrop">
      <div className="ze-modal" role="dialog" aria-label="Share">
        <div className="ze-modal-head"><span>Ready to share</span></div>
        <div className="ze-modal-body">
          <p><strong>{offer.file.name}</strong> ({mb} MB) is ready. Tap Share to send it with another app.</p>
          {error ? <p role="alert" style={{ color: "#b00020" }}>{error}</p> : null}
          <div className="ze-modal-actions">
            <button type="button" className="ze-btn ze-btn-primary" onClick={go}>Share</button>
            <button type="button" className="ze-btn" onClick={() => share.answer("skipped")}>Skip this one</button>
            <button type="button" className="ze-btn" onClick={() => share.answer("stopped")}>Stop</button>
          </div>
        </div>
      </div>
    </div>
  );
}
