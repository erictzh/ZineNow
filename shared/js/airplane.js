// Airplane Mode, shared by the ZineNow apps: while it is on, nothing leaves for another website. Requests to ZineNow's own site (its
// files, its fonts) still work, and so does anything already saved on the device (the service worker answers from its cache).
// It is a promise about the apps, not about the device: only the device's own airplane mode cuts the connection completely.
//
// Two layers, because neither sees everything alone:
//  - the service worker (shared/js/pwa/sw-core.js) refuses every request to another website, pictures, scripts and fonts included,
//    except what it already has in its cache;
//  - guards in the page itself refuse fetch / XMLHttpRequest / sendBeacon / WebSocket / EventSource to another website, which
//    the service worker can't see (or can't see before it takes control of the page).
// The switch is one setting for the whole site (every ZineNow app shares it), kept in localStorage, and works at once: no reload.

export const AIRPLANE_KEY = "zinenow.airplane";
export const AIRPLANE_EVENT = "zn-airplane";
export const AIRPLANE_MESSAGE = "zinenow-airplane";

// Is `url` a request to another website (http or https, not this page's own origin)? Pure, so it can be tested.
export function isOutsideRequest(url, pageOrigin) {
  let u;
  try { u = new URL(String(url), pageOrigin); } catch (err) { return false; }
  return (u.protocol === "http:" || u.protocol === "https:") && u.origin !== pageOrigin;
}

export function airplaneOn() {
  try { return localStorage.getItem(AIRPLANE_KEY) === "1"; } catch (err) { return false; }
}

const BLOCKED = "Airplane Mode is on: nothing is sent to or loaded from another website. Turn it off in the gear menu to do this.";
let guardsInstalled = false;

function tellWorker() {
  if (!("serviceWorker" in navigator)) return;
  const on = airplaneOn();
  navigator.serviceWorker.ready.then((reg) => { if (reg.active) reg.active.postMessage({ type: AIRPLANE_MESSAGE, on }); }).catch(() => {});
}

function blockedError() { return new TypeError(BLOCKED); }

function installGuards() {
  if (guardsInstalled || typeof window === "undefined") return;
  guardsInstalled = true;
  const outside = (url) => airplaneOn() && isOutsideRequest(url, window.location.origin);
  const realFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = input && typeof input === "object" && "url" in input ? input.url : input;
    if (outside(url)) return Promise.reject(blockedError());
    return realFetch.apply(this, arguments);
  };
  const realOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (outside(url)) throw blockedError();
    return realOpen.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    const realBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => (outside(url) ? false : realBeacon(url, data));
  }
  for (const name of ["WebSocket", "EventSource"]) {
    const Real = window[name];
    if (!Real) continue;
    const Guarded = function (url, ...rest) {
      if (outside(url)) throw blockedError();
      return new Real(url, ...rest);
    };
    Guarded.prototype = Real.prototype;
    for (const k of ["CONNECTING", "OPEN", "CLOSING", "CLOSED"]) if (k in Real) Guarded[k] = Real[k];
    window[name] = Guarded;
  }
}

function reflect() {
  const on = airplaneOn();
  document.documentElement.classList.toggle("zn-airplane", on);
  window.dispatchEvent(new CustomEvent(AIRPLANE_EVENT, { detail: { on } }));
}

// Call once as the app starts (the guards, the worker's copy of the switch, and the <html> class). Safe to call again.
export function installAirplane() {
  if (typeof window === "undefined") return;
  installGuards();
  document.documentElement.classList.toggle("zn-airplane", airplaneOn());
  tellWorker();
  // Another tab or app of the same site flipped it.
  window.addEventListener("storage", (e) => { if (e.key === AIRPLANE_KEY) { tellWorker(); reflect(); } });
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("controllerchange", tellWorker);
}

export function setAirplane(on) {
  try { localStorage.setItem(AIRPLANE_KEY, on ? "1" : "0"); } catch (err) { /* not remembered: still on for this page below */ }
  tellWorker();
  reflect();
}

// For messages: why a request failed, when Airplane Mode is the reason.
export const airplaneNote = () => (airplaneOn() ? "Airplane Mode is on. Turn it off in the gear menu to download." : "");
