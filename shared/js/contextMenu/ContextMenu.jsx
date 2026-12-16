// A pop-up menu opened at a point (a right-click, or a long press on a touch screen). Plain React, no ZEditor code, so any ZineNow app can use it.
//
//   <ContextMenu items={[...]} x={420} y={180} look="list" onClose={() => ...} />
//
// `items` are the entries described in menuModel.js. Two looks, the same entries:
//   look="list"     rows of icon, name and shortcut; a sub-menu flies out to the side (for a mouse)
//   look="buttons"  big buttons in a row for the items marked `quick`, then taller rows; a sub-menu replaces the list, with a Back row (for a finger)
// Most apps use it through useContextMenu.js, which keeps it open or shut and closes it on a click elsewhere, Escape, scrolling and resizing.
// Styles: shared/styles/contextMenu.css.

import { MENU_ICONS } from "./menuIcons.js";
import { layoutMenu, nextEnabled, placeMenu, subMenuSide } from "./menuModel.js";

const { useState, useRef, useLayoutEffect } = React;

export function MenuIcon({ name, size = 18 }) {
  const body = MENU_ICONS[name];
  if (!body) return <span className="zn-cm-noicon" style={{ width: size, height: size }} />;
  return <svg className="zn-cm-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />;
}

// One sub-menu that flies out beside its row; it measures itself and flips to the left side when the right one is full.
function Fly({ items, onPick, look }) {
  const ref = useRef(null);
  const [side, setSide] = useState("right");
  useLayoutEffect(() => {
    const el = ref.current, parent = el && el.parentElement;
    if (!el || !parent) return;
    const p = parent.getBoundingClientRect();
    setSide(subMenuSide({ parentRight: p.right, parentLeft: p.left, subWidth: el.offsetWidth, viewW: window.innerWidth }));
    const room = window.innerHeight - 6 - p.top - el.offsetHeight;
    el.style.top = (room < 0 ? room - 6 : -6) + "px"; // moved up if it would run off the bottom
  }, []);
  return (
    <div ref={ref} className={"zn-cm zn-cm-fly is-" + side} role="menu">
      <Entries items={items} onPick={onPick} look={look} />
    </div>
  );
}

function Entries({ items, onPick, look, onOpenChildren }) {
  const [openId, setOpenId] = useState(null);
  const { quick, rest } = layoutMenu(items, look);
  const row = (it, key) => {
    if (it.separator) return <div key={key} className="zn-cm-sep" role="separator" />;
    if (it.heading) return <div key={key} className="zn-cm-head">{it.heading}</div>;
    const hasKids = Boolean(it.children);
    const id = it.id || key;
    const open = openId === id;
    return (
      <div key={key} className="zn-cm-row" onMouseEnter={() => { if (look === "list") setOpenId(hasKids ? id : null); }}>
        <button
          type="button" role="menuitem" disabled={it.disabled}
          className={"zn-cm-item" + (it.danger ? " is-danger" : "") + (open ? " is-open" : "")}
          aria-haspopup={hasKids ? "menu" : undefined} aria-expanded={hasKids ? open : undefined}
          onClick={() => { if (hasKids) { if (look === "buttons") onOpenChildren(it); else setOpenId(open ? null : id); } else onPick(it); }}
        >
          <MenuIcon name={it.icon} />
          <span className="zn-cm-label">{it.label}{it.detail && <span className="zn-cm-detail">{it.detail}</span>}</span>
          {hasKids ? <span className="zn-cm-end"><MenuIcon name="chevron" size={14} /></span> : it.shortcut ? <span className="zn-cm-end">{it.shortcut}</span> : null}
        </button>
        {hasKids && look === "list" && open && <Fly items={it.children} onPick={onPick} look={look} />}
      </div>
    );
  };
  return (
    <React.Fragment>
      {quick.length > 0 && (
        <div className="zn-cm-quick">
          {quick.map((it, i) => (
            <button key={it.id || i} type="button" role="menuitem" disabled={it.disabled} className={"zn-cm-qbtn" + (it.danger ? " is-danger" : "")} onClick={() => onPick(it)}>
              <MenuIcon name={it.icon} size={22} />
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
      {quick.length > 0 && rest.length > 0 && <div className="zn-cm-sep" role="separator" />}
      {rest.map((it, i) => row(it, "r" + i))}
    </React.Fragment>
  );
}

export function ContextMenu({ items, x, y, look = "list", onClose }) {
  const ref = useRef(null);
  const [stack, setStack] = useState([]); // "buttons" look: the sub-menus opened so far, [{ label, items }]
  const [placed, setPlaced] = useState(null);
  const level = stack.length ? stack[stack.length - 1] : null;
  const shownLook = level ? "list" : look;

  // Measured after drawing (and again when a sub-menu swaps in), then moved so it stays inside the window.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setPlaced(placeMenu({ x, y, width: el.offsetWidth, height: el.offsetHeight, viewW: window.innerWidth, viewH: window.innerHeight }));
  }, [x, y, stack.length, items]);
  useLayoutEffect(() => { if (ref.current) ref.current.focus({ preventScroll: true }); }, []);

  function pick(it) {
    onClose();
    if (it.onSelect) it.onSelect();
  }

  function onKeyDown(e) {
    const root = ref.current;
    if (!root) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); return; }
    const active = document.activeElement;
    // The menu that holds the focused button (the main one, or a fly-out), else the main one.
    const box = (active && active.closest && active.closest(".zn-cm")) || root;
    const buttons = Array.from(box.querySelectorAll(":scope > .zn-cm-row > .zn-cm-item, :scope > .zn-cm-quick > .zn-cm-qbtn, :scope > .zn-cm-back"));
    const idx = buttons.indexOf(active);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const i = nextEnabled(buttons, idx, e.key === "ArrowDown" ? 1 : -1);
      if (i >= 0) buttons[i].focus();
    } else if (e.key === "ArrowRight" && active && active.getAttribute("aria-haspopup")) {
      e.preventDefault();
      if (active.getAttribute("aria-expanded") !== "true") active.click();
      requestAnimationFrame(() => { const first = active.parentElement.querySelector(".zn-cm-fly .zn-cm-item:not(:disabled)"); if (first) first.focus(); });
    } else if (e.key === "ArrowLeft") {
      if (box.classList.contains("zn-cm-fly")) { e.preventDefault(); const owner = box.parentElement.querySelector(":scope > .zn-cm-item"); if (owner) { owner.click(); owner.focus(); } }
      else if (stack.length) { e.preventDefault(); setStack(stack.slice(0, -1)); }
    }
  }

  return (
    <div
      ref={ref} role="menu" tabIndex={-1}
      className={"zn-cm is-" + shownLook}
      style={{ left: placed ? placed.left : x, top: placed ? placed.top : y, visibility: placed ? "visible" : "hidden" }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {level && (
        <button type="button" className="zn-cm-back" onClick={() => setStack(stack.slice(0, -1))}>
          <MenuIcon name="back_arrow" size={16} /><span>{level.label}</span>
        </button>
      )}
      <Entries key={stack.length} items={level ? level.items : items} look={shownLook} onPick={pick} onOpenChildren={(it) => setStack([...stack, { label: it.label, items: it.children }])} />
    </div>
  );
}
