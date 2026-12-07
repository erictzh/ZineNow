// A page card's three-dots menu (top right of the card): Duplicate page, Download PNG, Download JPG. The list is drawn where the button is, on top of
// everything (fixed), so the scrolling page strip never cuts it off.

import { MenuItem } from "../topbar/TopMenu.jsx";
const { useState, useRef, useEffect } = React;

export function ThumbMenu({ idx, onDuplicate, onDownloadImage }) {
  const [at, setAt] = useState(null); // { top, right } in screen px while open
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const close = () => setAt(null);

  useEffect(() => {
    if (!at) return;
    const away = (e) => { if (!(menuRef.current && menuRef.current.contains(e.target)) && !(buttonRef.current && buttonRef.current.contains(e.target))) close(); };
    const escape = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", close, true); // the strip scrolled: the card moved away from the menu
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", escape); window.removeEventListener("resize", close); document.removeEventListener("scroll", close, true); };
  }, [at]);

  function toggle(e) {
    e.stopPropagation();
    if (at) { close(); return; }
    const r = buttonRef.current.getBoundingClientRect();
    setAt({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
  }

  return (
    <>
      <button ref={buttonRef} type="button" className={"ze-thumb-more" + (at ? " open" : "")} aria-haspopup="menu" aria-expanded={Boolean(at)} aria-label={"Page " + (idx + 1) + " menu"} title="More"
        onClick={toggle} onDoubleClick={(e) => e.stopPropagation()}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
      </button>
      {at && (
        <div ref={menuRef} className="ze-menu ze-thumb-menu" role="menu" style={{ top: at.top, right: at.right }} onClick={(e) => e.stopPropagation()}>
          <MenuItem close={close} label="Duplicate page" hint="A copy of this page, placed right after it" onClick={() => onDuplicate(idx)} />
          <MenuItem close={close} label="Download PNG" hint="This page as a picture with a see-through background" onClick={() => onDownloadImage("png", idx)} />
          <MenuItem close={close} label="Download JPG" hint="This page as a picture on white" onClick={() => onDownloadImage("jpg", idx)} />
        </div>
      )}
    </>
  );
}
