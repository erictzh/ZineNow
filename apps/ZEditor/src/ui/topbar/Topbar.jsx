// The top bar: brand, undo/redo, the zine title, and the Page / Project / Export menus.

import { shareAvailable } from "../../../../../shared/js/share.js";
import { PagePanel } from "../page/PagePanel.jsx";
import { MenuCheck, MenuItem, MenuSelect, TopMenu } from "./TopMenu.jsx";
import { EXPORT_DPI_CHOICES } from "../../constants.js";

export function Topbar({ doc, history, view, edits, layouts, pageBleed, pageSize, guideSet, project, dialogs, exporter, status }) {
  const { pages, selectedPage } = doc;
  const [pageSection, setPageSection] = React.useState(null); // the Page panel: the section showing, or null when closed
  const { docTitle, setDocTitle, savingProject, justSaved } = project;
  const { exporting, sendingToArranger } = exporter;

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo">ZE</div>
        <div className="topbar-brand-text">
          <div className="topbar-title">ZEditor</div>
          {/* The build number (tools/build.mjs) shows which version is running, e.g. on a tablet after a deploy. */}
          <div className="topbar-subtitle" title="Build number: changes whenever the app is updated">Compose zine pages · build {__BUILD__}</div>
        </div>
      </div>
      <div className="topbar-actions">
        <div className="ze-tool-bar-group">
          <button type="button" className="ze-tool-icon-btn" title="Undo (Ctrl+Z)" disabled={history.undoStack.length === 0} onClick={history.handleUndo}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 7L4 12l5 5" />
              <path d="M4 12h11a5 5 0 0 1 0 10h-1" />
            </svg>
          </button>
          <button type="button" className="ze-tool-icon-btn" title="Redo (Ctrl+Shift+Z)" disabled={history.redoStack.length === 0} onClick={history.handleRedo}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 7l5 5-5 5" />
              <path d="M20 12H9a5 5 0 0 0 0 10h1" />
            </svg>
          </button>
          <button
            type="button" className="ze-tool-icon-btn" disabled={project.reloading}
            title="Reload the app (picks up code changes) and keep your work: pages, items, title and the file it saves to come back. Undo history starts fresh."
            onClick={project.reloadKeepingWork}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 11a8 8 0 1 0-2.3 5.7" />
              <path d="M20 4v7h-7" />
            </svg>
          </button>
        </div>
        <input
          type="text"
          className="ze-title-input"
          aria-label="Zine title"
          placeholder="Untitled zine"
          title="Zine title — names the saved project and exported PDF"
          disabled={pages.length === 0}
          value={docTitle}
          onChange={(e) => setDocTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur(); }}
          onBlur={() => setDocTitle((t) => t.trim())}
        />
        {/* Page opens the Page panel (ui/page/PagePanel.jsx), not a menu: layout, size, bleed, filter, onion skin, page numbers, guides. */}
        <div className="ze-topbar-control">
          <button type="button" className="ze-menu-trigger" aria-haspopup="dialog" title="Page set-up, looks, page numbers and guides" onClick={() => setPageSection("layout")}>
            <span className="ze-menu-trigger-label">Page</span>
          </button>
        </div>
        <PagePanel open={Boolean(pageSection)} section={pageSection} setSection={setPageSection} onClose={() => setPageSection(null)} doc={doc} view={view} edits={edits} pageBleed={pageBleed} pageSize={pageSize} guideSet={guideSet} dialogs={dialogs} />
        {/* Project opens the Project panel (ui/project/ProjectPanel.jsx), not a menu: open, save, new, template, fonts, backups, downloads. */}
        <div className="ze-topbar-control">
          <button type="button" className="ze-menu-trigger" aria-haspopup="dialog" title="Open, save and manage this project" onClick={() => dialogs.openProjectPanel("open")}>
            <span className="ze-menu-trigger-label">{savingProject ? "Saving…" : justSaved ? "Saved ✓" : "Project"}</span>
          </button>
        </div>
        <TopMenu label={exporting ? "Exporting…" : sendingToArranger ? "Sending…" : "Export"} solid>
          {({ close }) => (
            <React.Fragment>
              <MenuItem
                close={close}
                label="Export PDF"
                disabled={pages.length === 0 || exporting}
                onClick={exporter.handleExportPdf}
              />
              <MenuSelect label="Resolution" value={view.exportDpi} onChange={view.setExportDpi}
                options={EXPORT_DPI_CHOICES.map((d) => ({ value: d, label: d + " dpi" + (d === 200 ? " (default)" : d === 300 ? " (print)" : "") }))}
                hint="Pixels per inch of the exported PDF pages and PNG/JPG pictures. Higher is sharper and makes bigger files. Saved with the project" />
              {shareAvailable() && (
                <MenuItem
                  close={close}
                  label="Share PDF…"
                  disabled={pages.length === 0 || exporting}
                  onClick={exporter.handleSharePdf}
                  hint="Builds the PDF, then opens this device's share sheet to send it to another app"
                />
              )}
              {pages.some((p) => p.isBlank && p.bleedMm > 0) && (
                <React.Fragment>
                  <MenuCheck label="Include bleed" checked={view.exportBleed} onChange={view.setExportBleed}
                    hint="On: pages with bleed are exported whole, with the trim and bleed boxes set. Off: they are trimmed to the cut size" />
                  <MenuCheck label="Crop marks" checked={view.exportBleed && view.exportCropMarks} disabled={!view.exportBleed} onChange={view.setExportCropMarks}
                    hint="Cut lines in the corners outside the bleed. Only with bleed" />
                </React.Fragment>
              )}
              <MenuItem
                close={close}
                label="Export page as PNG (transparent)"
                disabled={doc.selectedIdx === null || exporting}
                onClick={() => exporter.handleExportImage("png")}
                hint="The page you're on, as a picture with a see-through background"
              />
              <MenuItem
                close={close}
                label="Export page as JPG"
                disabled={doc.selectedIdx === null || exporting}
                onClick={() => exporter.handleExportImage("jpg")}
                hint="The page you're on, as a picture on white"
              />
              <MenuItem
                close={close}
                label="Export page as SVG (Illustrator)"
                disabled={doc.selectedIdx === null || exporting}
                onClick={() => exporter.handleExportPagesSvg(false)}
                hint="The whole page as an SVG: its layers are named groups, shapes and drawings stay vectors, text can become outlines"
              />
              <MenuItem
                close={close}
                label="Export all pages as one SVG"
                disabled={pages.length === 0 || exporting}
                onClick={() => exporter.handleExportPagesSvg(true)}
                hint="Every page side by side in one SVG, each page a group (Page 1, Page 2…)"
              />
              <MenuCheck label="SVG: text as outlines" checked={view.svgOutlineText} onChange={view.setSvgOutlineText}
                hint="On: letters become shapes, so the file opens without the fonts (needs the font file: upload it or allow Load Local System Fonts). Off: live text" />
              <MenuItem
                close={close}
                label="Export selection as SVG"
                disabled={exporting || !exporter.canExportSvg()}
                onClick={() => exporter.handleExportSvg()}
                hint="Only the selected layers, cropped to them, on a see-through background. Vectorized images, shapes and pen strokes stay editable vectors"
              />
              <MenuItem
                close={close}
                label="Send to ZineArranger"
                disabled={pages.length === 0 || exporting || sendingToArranger}
                onClick={exporter.handleSendToZineArranger}
                hint="Exports the current zine and opens it directly in ZineArranger — no manual save/reopen step"
              />
            </React.Fragment>
          )}
        </TopMenu>
      </div>
    </header>
  );
}
