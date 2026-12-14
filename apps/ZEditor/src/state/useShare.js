// "Ready to share": a built file waits for a tap on Share (the share sheet only opens from a tap, see shared/js/share.js).
// `ask(file, label)` resolves "shared", "skipped" (leave this one) or "stopped" (stop the whole job).

const { useState } = React;

export function useShare() {
  const [offer, setOffer] = useState(null); // { file, label, resolve }
  const ask = (file, label) => new Promise((resolve) => setOffer({ file, label, resolve }));
  const answer = (result) => { if (offer) offer.resolve(result); setOffer(null); };
  return { offer, ask, answer };
}
