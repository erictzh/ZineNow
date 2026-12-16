// Project > the Project panel: one window for opening, saving and the housekeeping around a project, instead of a long menu. The window
// itself (section list, content area, Esc) is shared/js/sidePanelDialog/; this file says which sections there are and what each one holds.
// Every button here calls an action that already existed in the old menu, so nothing about saving or opening changed.

import { ActionCard, PanelHead, PanelLabel, PanelNote, PanelTabs, SidePanelDialog } from "../../../../../shared/js/sidePanelDialog/SidePanelDialog.jsx";
import { canReadSystemFonts, fontLicenceSeen } from "../../io/fontEmbed.js";
import { DrivePane } from "./DrivePane.jsx";
import { RecentCopies } from "./RecentCopies.jsx";

const { useState } = React;
const WHERE_TABS = [{ id: "device", label: "This device", icon: "device" }, { id: "drive", label: "Google Drive", icon: "cloud" }];

export const PROJECT_SECTIONS = [
  { id: "open", label: "Open", icon: "folderOpen" },
  { id: "save", label: "Save", icon: "save" },
  { id: "new", label: "New project", icon: "fileNew" },
  { id: "template", label: "Data template", icon: "template" },
  { id: "fonts", label: "Fonts", icon: "font" },
  { id: "backups", label: "Backups", icon: "restore" },
  { id: "downloads", label: "Downloaded files", icon: "download" },
];

// `go(fn)` closes the panel, then runs the action (the actions open their own dialogs, file pickers or saves).
export function ProjectPanel({ open, section, setSection, onClose, project, dialogs, view, pageCount, loading, title }) {
  const [where, setWhere] = useState({ open: "device", save: "device" }); // which tab each of Open and Save shows (kept while the app runs)
  if (!open) return null;
  const setTab = (sec) => (id) => setWhere((w) => ({ ...w, [sec]: id }));
  const go = (fn) => () => { onClose(); fn(); };
  const empty = pageCount === 0;
  const saving = project.savingProject;
  const canReadFonts = canReadSystemFonts();
  const file = project.projectFile ? project.projectFile.name : null;

  const content = {
    open: (
      <React.Fragment>
        <PanelHead title="Open" lead="Pick where your project is." />
        <PanelTabs tabs={WHERE_TABS} active={where.open} onSelect={setTab("open")} />
        {where.open === "device" ? (
          <React.Fragment>
            <div className="zn-spd-cards is-one">
              <ActionCard icon="folderOpen" title="Open a file…" note="A ZEditor project file from this device" disabled={loading} onClick={go(dialogs.handleLoadProjectClick)} />
            </div>
            <PanelLabel>Recent copies in this browser</PanelLabel>
            <RecentCopies limit={3} onOpen={(id) => { onClose(); project.restoreBackup(id); }} onSeeAll={() => setSection("backups")} />
          </React.Fragment>
        ) : (
          <DrivePane key="open" mode="open" project={project} title={title} onDone={onClose} />
        )}
        {!empty && <PanelNote>Opening a project or a copy replaces what is open now. Save it first if you want to keep it.</PanelNote>}
      </React.Fragment>
    ),
    save: (
      <React.Fragment>
        <PanelHead title="Save" lead={file ? "This project saves to " + file + "." : "This project is not saved to a file yet."} />
        <PanelTabs tabs={WHERE_TABS} active={where.save} onSelect={setTab("save")} />
        {where.save === "device" ? (
          <div className="zn-spd-cards">
            <ActionCard icon="save" title="Save" shortcut="Ctrl+S" note={file ? "Saves over " + file : "Saves an editable project file: pages, text, images and settings"} disabled={empty || saving} onClick={go(() => project.handleSaveProject())} />
            <ActionCard icon="saveAs" title="Save As…" shortcut="Ctrl+Shift+S" note="A new file, and keeps saving there" disabled={empty || saving} onClick={go(() => project.handleSaveProject({ saveAs: true }))} />
          </div>
        ) : empty ? <PanelNote>There is nothing to save yet.</PanelNote> : (
          <DrivePane key="save" mode="save" project={project} title={title} onDone={onClose} />
        )}
      </React.Fragment>
    ),
    new: (
      <React.Fragment>
        <PanelHead title="New project" lead="Start again with an empty document, or load a different PDF." />
        <div className="zn-spd-cards is-one">
          <ActionCard icon="fileNew" title="New project…" note="Erases the current unsaved project, after two confirmations" disabled={empty} onClick={go(dialogs.handleNewProjectClick)} />
        </div>
      </React.Fragment>
    ),
    template: (
      <React.Fragment>
        <PanelHead title="Data template" lead="Share your design so someone can fill it with their own data." />
        <div className="zn-spd-cards is-one">
          <ActionCard icon="template" title="Save as data template…" note="A shareable file with your designs and merge settings, without the spreadsheet or photos" disabled={empty || saving} onClick={go(project.handleSaveDataTemplate)} />
        </div>
      </React.Fragment>
    ),
    fonts: (
      <React.Fragment>
        <PanelHead title="Fonts" lead="Make the saved project look the same on a computer that does not have your fonts." />
        <label className={"ze-panel-switch" + (empty || !canReadFonts ? " is-off" : "")} title={canReadFonts ? undefined : "Needs a browser that can read this computer's fonts (Chrome or Edge)"}>
          <span><strong>Embed system fonts</strong><small>in the saved project{canReadFonts ? "" : " (needs Chrome or Edge)"}</small></span>
          <span className="toggle-switch">
            <input
              type="checkbox" checked={view.embedFonts && canReadFonts} disabled={empty || !canReadFonts}
              onChange={(e) => { if (!e.target.checked) view.setEmbedFonts(false); else if (fontLicenceSeen()) view.setEmbedFonts(true); else { onClose(); dialogs.openEmbedFonts(true); } }}
            />
            <span className="toggle-slider"></span>
          </span>
        </label>
        <div className="zn-spd-cards is-one" style={{ marginTop: 14 }}>
          <ActionCard icon="font" title="Fonts in this project…" note="See which fonts it uses, which are inside the file, and choose which system fonts to embed" disabled={empty} onClick={go(() => dialogs.openEmbedFonts(false))} />
        </div>
      </React.Fragment>
    ),
    backups: (
      <React.Fragment>
        <PanelHead title="Backups" lead="While you edit, ZEditor keeps the last few copies of your project in this browser, on this device only. Use one if a save went wrong or a tab was closed." />
        <RecentCopies onOpen={(id) => { onClose(); project.restoreBackup(id); }} onDeleteAll={project.deleteBackups} />
        {!empty && <PanelNote>Opening a copy replaces what is open now. Save it first if you want to keep it.</PanelNote>}
      </React.Fragment>
    ),
    downloads: (
      <React.Fragment>
        <PanelHead title="Downloaded files" lead="The AI models and Chinese fonts downloaded to this device." />
        <div className="zn-spd-cards is-one">
          <ActionCard icon="download" title="Manage downloaded files…" note="See how much space they use, and delete them" onClick={go(dialogs.openDownloads)} />
        </div>
      </React.Fragment>
    ),
  };

  return (
    <SidePanelDialog open title="Project" sections={PROJECT_SECTIONS} active={section} onSelect={setSection} onClose={onClose}>
      {content[section] || content.open}
    </SidePanelDialog>
  );
}
