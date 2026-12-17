// Small building blocks for the Data panel: an icon, a big icon button (icon above, short word below, optional (i) help), the four step tabs, and a fold for rare options.

import { DATA_ICONS } from "./dataIcons.js";

export function Ico({ name, size = 30 }) {
  const ic = DATA_ICONS[name];
  if (!ic) return null;
  return <svg className="ze-dp-ico" viewBox={"0 0 " + ic[0] + " " + ic[0]} width={size} height={size} fill="none" stroke="currentColor" strokeWidth={ic[0] === 56 ? 1.8 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ic[1] }} />;
}

// A big button: the icon, the word under it, and a small line under that. `on` = the chosen one (border and icon turn the accent colour).
// `info` adds a small (i) in the corner that opens `onInfo`.
export function Tile({ icon, label, sub, on, onClick, disabled, title, size, info, onInfo, infoOpen, ariaLabel }) {
  return (
    <div className="ze-dp-tilewrap">
      <button type="button" className={"ze-dp-tile" + (on ? " is-on" : "")} aria-pressed={on === undefined ? undefined : Boolean(on)} aria-label={ariaLabel} disabled={disabled} title={title} onClick={onClick}>
        <Ico name={icon} size={size} />
        <span className="ze-dp-tile-label">{label}</span>
        {sub && <span className="ze-dp-tile-sub">{sub}</span>}
      </button>
      {info && <button type="button" className={"ze-dp-info" + (infoOpen ? " is-open" : "")} aria-label={"About “" + label + "”"} aria-expanded={Boolean(infoOpen)} onClick={onInfo}>i</button>}
    </div>
  );
}

export const TileGrid = ({ cols = 3, children }) => <div className={"ze-dp-grid ze-dp-cols" + cols}>{children}</div>;
export const Sub = ({ children }) => <div className="ze-dp-sub">{children}</div>;

// The four steps along the top: each shows a tick (done), a warning (needs something) or nothing, and the current one is underlined.
const STEPS = [["sheet", "Data"], ["grid", "Layout"], ["photo", "Link"], ["play", "Make"]];
export function StepTabs({ step, setStep, status }) {
  return (
    <div className="ze-dp-steps" role="tablist" aria-label="Steps">
      {STEPS.map(([icon, label], i) => (
        <button key={label} type="button" role="tab" aria-selected={step === i} className={"ze-dp-step" + (step === i ? " is-on" : "") + " is-" + (status[i] || "todo")} onClick={() => setStep(i)}>
          <Ico name={icon} size={22} />
          <span>{i + 1}. {label}</span>
          <i className="ze-dp-mark" aria-hidden="true">{status[i] === "ok" ? "✓" : status[i] === "warn" ? "!" : ""}</i>
        </button>
      ))}
    </div>
  );
}

// "More" for the rare options: folded by default, but every control inside is still here.
export function Fold({ title, children, open }) {
  return (
    <details className="ze-dp-fold" open={open}>
      <summary>{title}</summary>
      <div className="ze-dp-fold-body">{children}</div>
    </details>
  );
}

// Required / optional marks. A "Required" tag sits on a heading for what must be filled in; an "Optional" divider then separates the
// rest, which is shown as slim rows that say when to use them.
export const Req = ({ text = "Required" }) => <span className="ze-dp-tag is-req">{text}</span>;
export const SubReq = ({ children, text }) => <div className="ze-dp-sub ze-dp-subreq">{children}<Req text={text} /></div>;
export const OptDivider = () => <div className="ze-dp-optdiv" role="separator"><span>Optional</span></div>;

// An optional setting that opens in place: a slim row with its name, its current value and a "Use when…" line.
export function OptRow({ title, now, use, open, children }) {
  return (
    <details className="ze-dp-optrow" open={open}>
      <summary>
        <span className="ze-dp-opt-name">{title}{now ? <em>{now}</em> : null}</span>
        {use && <span className="ze-dp-opt-use">{use}</span>}
      </summary>
      <div className="ze-dp-opt-body">{children}</div>
    </details>
  );
}

// An optional setting that is just one value: the row itself holds the control, so nothing opens. `control` is the input; `children`
// are controls that already carry their own label.
export function OptBox({ use, control, title, children }) {
  return (
    <div className="ze-dp-optrow is-inline">
      {title ? <div className="ze-dp-opt-top"><span className="ze-dp-opt-name">{title}</span>{control}</div> : children}
      {use && <span className="ze-dp-opt-use">{use}</span>}
    </div>
  );
}
