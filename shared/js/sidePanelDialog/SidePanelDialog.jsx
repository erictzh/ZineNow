// A pop-up window with a list of sections down the left and the chosen section's content on the right (like a "File" or "Settings" screen).
// Plain React, no app code: the app owns the sections and what each one shows, this only draws the window and handles Esc / click outside.
//
//   <SidePanelDialog
//     open={open} title="Project" onClose={...}
//     (a section may also have `group`: a heading shown above the first section of each group, and `on`: a small green dot)
//     sections={[{ id: "open", label: "Open", icon: "folderOpen" }, { id: "save", label: "Save", icon: "save", badge: "!" }]}
//     active={section} onSelect={setSection}>
//     ...the content of the active section...
//   </SidePanelDialog>
//
// Also here, small pieces to build the content with: PanelHead, ActionCard (a big button: icon, title, a line of explanation, an optional
// "optional" badge), PanelNote. Icons are named from ../contextMenu/menuIcons.js. Styles: shared/styles/sidePanelDialog.css.
// On a narrow screen the section list becomes a row along the top.

import { MenuIcon } from "../contextMenu/ContextMenu.jsx";

const { useEffect, useRef } = React;

export function SidePanelDialog({ open, title, sections, active, onSelect, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    if (ref.current) ref.current.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);
  if (!open) return null;

  // Up and Down move through the section list.
  function onNavKey(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const enabled = sections.filter((s) => !s.disabled);
    const i = enabled.findIndex((s) => s.id === active);
    const next = enabled[(i + (e.key === "ArrowDown" ? 1 : -1) + enabled.length) % enabled.length];
    if (next) { onSelect(next.id); requestAnimationFrame(() => { const b = ref.current && ref.current.querySelector(".zn-spd-nav button.is-active"); if (b) b.focus(); }); }
  }

  return (
    <div className="zn-spd-backdrop" onMouseDown={onClose}>
      <div className="zn-spd" role="dialog" aria-label={title} tabIndex={-1} ref={ref} onMouseDown={(e) => e.stopPropagation()}>
        <nav className="zn-spd-nav" aria-label={title + " sections"} onKeyDown={onNavKey}>
          <div className="zn-spd-title">{title}</div>
          {sections.map((s, i) => (
            <React.Fragment key={s.id}>
            {s.group && s.group !== (sections[i - 1] || {}).group && <div className="zn-spd-group">{s.group}</div>}
            <button type="button" disabled={s.disabled} className={"zn-spd-tab" + (s.id === active ? " is-active" : "")} aria-current={s.id === active ? "page" : undefined} onClick={() => onSelect(s.id)}>
              <MenuIcon name={s.icon} size={18} />
              <span>{s.label}</span>
              {s.badge && <span className="zn-spd-badge">{s.badge}</span>}
              {s.on && <span className="zn-spd-on" title="Switched on" />}
            </button>
            </React.Fragment>
          ))}
        </nav>
        <section className="zn-spd-body">
          <button type="button" className="zn-spd-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>×</button>
          {children}
        </section>
      </div>
    </div>
  );
}

export function PanelHead({ title, lead }) {
  return (
    <header className="zn-spd-head">
      <h2>{title}</h2>
      {lead && <p>{lead}</p>}
    </header>
  );
}

// A big button with an icon, a title and a line under it. `badge`: a small pill after the title ("optional").
export function ActionCard({ icon, title, note, badge, shortcut, disabled, onClick }) {
  return (
    <button type="button" className="zn-spd-card" disabled={disabled} onClick={onClick}>
      <MenuIcon name={icon} size={24} />
      <span className="zn-spd-card-text">
        <span className="zn-spd-card-title">{title}{badge && <span className="zn-spd-pill">{badge}</span>}</span>
        {note && <span className="zn-spd-card-note">{note}</span>}
      </span>
      {shortcut && <span className="zn-spd-card-key">{shortcut}</span>}
    </button>
  );
}

// A row of tabs inside a section (e.g. "This device" | "Google Drive"). `tabs`: [{ id, label, icon }].
export function PanelTabs({ tabs, active, onSelect }) {
  return (
    <div className="zn-spd-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === active} className={"zn-spd-subtab" + (t.id === active ? " is-active" : "")} onClick={() => onSelect(t.id)}>
          <MenuIcon name={t.icon} size={16} />{t.label}
        </button>
      ))}
    </div>
  );
}

export function PanelNote({ children }) { return <p className="zn-spd-note">{children}</p>; }
export function PanelLabel({ children }) { return <h3 className="zn-spd-label">{children}</h3>; }
