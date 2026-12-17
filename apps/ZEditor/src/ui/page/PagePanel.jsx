// Page > the Page panel: one window for the page's set-up, looks and helpers, instead of a menu of eight rows. The window (section list, Esc,
// click outside) is shared/js/sidePanelDialog/; this file says which sections there are and which existing settings each one holds. The settings
// components themselves (ui/settings/) are unchanged; only where they live is new. A chip by each title says what the section changes.

import { ActionCard, PanelHead, PanelNote, SidePanelDialog } from "../../../../../shared/js/sidePanelDialog/SidePanelDialog.jsx";
import { DEFAULT_DUOTONE_DARK, DEFAULT_DUOTONE_LIGHT, PAGE_FILTER_OPTIONS } from "../../model/pageFilters.js";
import { trimSizeMm } from "../../model/pageSize.js";
import { BleedSettings } from "../settings/BleedSettings.jsx";
import { FilterSettings } from "../settings/FilterSettings.jsx";
import { GuidesSettings } from "../settings/GuidesSettings.jsx";
import { OnionSkinSettings } from "../settings/OnionSkinSettings.jsx";
import { PageNumbersSettings } from "../settings/PageNumbersSettings.jsx";
import { PageSizeSettings } from "../settings/PageSizeSettings.jsx";
import { RulersSettings } from "../settings/RulersSettings.jsx";

const GROUPS = { setup: "Page setup", look: "Look", marks: "Marks and guides" };
const Chip = ({ children }) => <span className="zn-spd-chip">{children}</span>;
const headTitle = (name, chip) => <React.Fragment>{name}<Chip>{chip}</Chip></React.Fragment>;

// A switch row for a feature that can be turned on and off.
function SwitchRow({ title, note, checked, disabled, onChange }) {
  return (
    <label className={"ze-panel-switch ze-panel-switch-wide" + (disabled ? " is-off" : "")}>
      <span><strong>{title}</strong><small>{note}</small></span>
      <span className="toggle-switch">
        <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="toggle-slider"></span>
      </span>
    </label>
  );
}

export function PagePanel({ open, section, setSection, onClose, doc, view, edits, pageBleed, pageSize, guideSet, dialogs }) {
  if (!open) return null;
  const { pages, selectedPage, pageFilter } = doc;
  const { updatePageFilter } = edits;
  const blank = Boolean(selectedPage) && selectedPage.isBlank && !selectedPage.isCanvas;
  const filterOn = pageFilter.type !== "none";
  const sections = [
    { id: "layout", label: "Layout", icon: "pageLayout", group: GROUPS.setup },
    { id: "size", label: "Size", icon: "pageSize", group: GROUPS.setup },
    { id: "bleed", label: "Bleed", icon: "pageBleed", group: GROUPS.setup },
    { id: "filter", label: "Filter", icon: "pageFilter", group: GROUPS.look, on: filterOn },
    { id: "onion", label: "Onion skin", icon: "pageOnion", group: GROUPS.look, on: view.onionSkinOn },
    { id: "numbers", label: "Page numbers", icon: "pageNumbers", group: GROUPS.marks, on: view.pageNumbers.on },
    { id: "rulers", label: "Ruler guides", icon: "pageRuler", group: GROUPS.marks, on: view.rulersOn },
    { id: "guides", label: "Page guide", icon: "pageGuide", group: GROUPS.marks, on: view.guidesOn },
  ];
  const blankOnly = <PanelNote>{selectedPage ? "This page was made from a PDF or is a canvas, so its size is fixed. Pick a blank page to change it." : "There is no page yet."}</PanelNote>;

  const content = {
    layout: (
      <React.Fragment>
        <PanelHead title={headTitle("Layout", "Adds pages")} lead="Ready-made pages to start from." />
        <div className="zn-spd-cards is-one">
          <ActionCard icon="pageLayout" title="Choose a layout…" note="Pick from ready-made pages" disabled={pages.length === 0} onClick={() => { onClose(); dialogs.setLayoutOpen(true); }} />
        </div>
      </React.Fragment>
    ),
    size: (
      <React.Fragment>
        <PanelHead title={headTitle("Size", "This page or all pages")} lead={blank ? "Now " + trimSizeMm(selectedPage).width + " × " + trimSizeMm(selectedPage).height + " mm. The paper size of a blank page." : "The paper size of a blank page."} />
        {blank ? <PageSizeSettings key={selectedPage.key + ":" + selectedPage.width + "x" + selectedPage.height} page={selectedPage} onApply={pageSize.setPageSizeMm} /> : blankOnly}
      </React.Fragment>
    ),
    bleed: (
      <React.Fragment>
        <PanelHead title={headTitle("Bleed", "This page or all pages")} lead={blank ? (selectedPage.bleedMm > 0 ? selectedPage.bleedMm + " mm on this page." : "None on this page.") : "Extra picture past the cut edge."} />
        {blank ? <BleedSettings key={selectedPage.key + ":" + selectedPage.bleedMm} currentMm={selectedPage.bleedMm} onApply={pageBleed.setPageBleed} /> : blankOnly}
      </React.Fragment>
    ),
    filter: (
      <React.Fragment>
        <PanelHead title={headTitle("Filter", "This page")} lead="A colour effect over the whole page." />
        {/* Turning it off remembers the filter it was on, and turning it back on restores that (its settings stay on the page throughout). */}
        <SwitchRow
          title="Filter" disabled={!selectedPage} checked={filterOn}
          note={filterOn ? (PAGE_FILTER_OPTIONS.find((o) => o.key === pageFilter.type) || PAGE_FILTER_OPTIONS[0]).label : "Off"}
          onChange={(on) => updatePageFilter(on ? { type: pageFilter.lastType && pageFilter.lastType !== "none" ? pageFilter.lastType : "grayscale" } : { type: "none", lastType: pageFilter.type })}
        />
        <div className="ze-panel-gap" />
        <FilterSettings
          filterType={pageFilter.type} onFilterTypeChange={(type) => updatePageFilter({ type })}
          duotoneDark={pageFilter.darkColor || DEFAULT_DUOTONE_DARK} duotoneLight={pageFilter.lightColor || DEFAULT_DUOTONE_LIGHT}
          onDuotoneDarkChange={(darkColor) => updatePageFilter({ darkColor })} onDuotoneLightChange={(lightColor) => updatePageFilter({ lightColor })}
          filter={pageFilter} onFilterPatch={updatePageFilter}
        />
      </React.Fragment>
    ),
    onion: (
      <React.Fragment>
        <PanelHead title={headTitle("Onion skin", "All pages")} lead="See the previous page faintly under this one." />
        <SwitchRow title="Onion skin" note={view.onionSkinOn ? "On" : "Off"} checked={view.onionSkinOn} onChange={view.setOnionSkinOn} />
        <div className="ze-panel-gap" />
        <OnionSkinSettings opacity={view.onionSkinOpacity} onOpacityChange={view.setOnionSkinOpacity} />
      </React.Fragment>
    ),
    numbers: (
      <React.Fragment>
        <PanelHead title={headTitle("Page numbers", "All pages")} lead="Numbers printed on the pages." />
        <SwitchRow title="Page numbers" note={view.pageNumbers.on ? "On" : "Off"} checked={view.pageNumbers.on} onChange={(on) => view.setPageNumbers((current) => ({ ...current, on }))} />
        <div className="ze-panel-gap" />
        <PageNumbersSettings settings={view.pageNumbers} pageCount={pages.length} onChange={(patch) => view.setPageNumbers((current) => ({ ...current, ...patch }))} />
      </React.Fragment>
    ),
    rulers: (
      <React.Fragment>
        <PanelHead title={headTitle("Ruler guides", "All pages")} lead="Rulers along the page edges, and the guide lines you drag out of them." />
        <SwitchRow title="Rulers and guides" note={guideSet.visible.length ? guideSet.visible.length + " guide" + (guideSet.visible.length === 1 ? "" : "s") : "No guides yet"} checked={view.rulersOn} onChange={view.setRulersOn} />
        <div className="ze-panel-gap" />
        <RulersSettings
          unit={view.rulerUnit} onUnitChange={view.setRulerUnit} guides={guideSet.visible} onClearGuides={guideSet.clearAll}
          snap={view.snapToGuidesOn} onSnapChange={view.setSnapToGuidesOn} locked={view.guidesLocked} onLockedChange={view.setGuidesLocked}
        />
      </React.Fragment>
    ),
    guides: (
      <React.Fragment>
        <PanelHead title={headTitle("Page guide", "All pages")} lead="A fixed frame on every page: margins and bleed lines for a paper format." />
        <SwitchRow title="Page guide" note={view.guidesOn ? "On" : "Off"} checked={view.guidesOn} onChange={view.setGuidesOn} />
        <div className="ze-panel-gap" />
        <GuidesSettings
          format={view.guideFormat} onFormatChange={view.setGuideFormat}
          marginXIn={view.guideMarginXIn} onMarginXChange={view.setGuideMarginXIn} marginYIn={view.guideMarginYIn} onMarginYChange={view.setGuideMarginYIn}
          bleedIn={view.guideBleedIn} onBleedChange={view.setGuideBleedIn}
        />
      </React.Fragment>
    ),
  };

  return (
    <SidePanelDialog open title="Page" sections={sections} active={section} onSelect={setSection} onClose={onClose}>
      {content[section] || content.layout}
    </SidePanelDialog>
  );
}
