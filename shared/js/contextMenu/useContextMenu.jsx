// Keeps one context menu (ContextMenu.jsx) open or shut for a component. Usage:
//
//   const cm = useContextMenu();
//   cm.open(e.clientX, e.clientY, items, { look: "list" });   // from a contextmenu or long-press handler
//   return <div> ... {cm.menu} </div>;                        // renders the menu (into <body>) while open
//
// While it is open it closes itself on a press anywhere outside it, Escape, scrolling, resizing or the window losing focus.
// Opening another one replaces it.

import { ContextMenu } from "./ContextMenu.jsx";

const { useState, useEffect, useCallback } = React;

export function useContextMenu() {
  const [state, setState] = useState(null); // { x, y, items, look, id } while open
  const close = useCallback(() => setState(null), []);
  const open = useCallback((x, y, items, options = {}) => setState({ x, y, items, look: options.look === "buttons" ? "buttons" : "list", id: Math.random() }), []);

  useEffect(() => {
    if (!state) return;
    const inside = (e) => e.target && e.target.closest && e.target.closest(".zn-cm");
    const onDown = (e) => { if (!inside(e)) close(); };
    const onScroll = (e) => { if (!inside(e)) close(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("wheel", onScroll, { capture: true, passive: true });
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("wheel", onScroll, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [state, close]);

  const menu = state ? ReactDOM.createPortal(<ContextMenu key={state.id} items={state.items} x={state.x} y={state.y} look={state.look} onClose={close} />, document.body) : null;
  return { open, close, menu, isOpen: Boolean(state) };
}
