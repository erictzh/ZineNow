// The small icon set the context menu (and anything else that wants it) can name: id → the inside of a 24×24 stroke icon.
// Drawn with currentColor, so the menu's text colour is the icon colour. Add icons here; menus refer to them by name.

export const MENU_ICONS = {
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  paste: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 12h6M9 16h4"/>',
  duplicate: '<rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/>',
  trash: '<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  arrange: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>',
  group: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h5v6M13 17H8v-6" stroke-dasharray="2 2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  crop: '<path d="M7 3v14h14M3 7h14v14"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  selectAll: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2.5"/><path d="M9 12l2 2 4-4"/>',
  page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>',
  eyeOff: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><path d="M4 4l16 16"/>',
  eye: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>',
  rename: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  front: '<path d="M12 19V6M6 11l6-6 6 6"/><path d="M5 21h14"/>',
  forward: '<path d="M12 19V6M6 11l6-6 6 6"/>',
  backward: '<path d="M12 5v13M6 13l6 6 6-6"/>',
  back: '<path d="M12 5v13M6 13l6 6 6-6"/><path d="M5 3h14"/>',
  ungroup: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  clip: '<circle cx="9" cy="12" r="6"/><rect x="11" y="6" width="10" height="12" rx="2"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  pageLayout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18M10 10v11"/>',
  pageSize: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M7 6v4M11 6v3M15 6v4M19 6v3"/>',
  pageBleed: '<rect x="3" y="3" width="18" height="18" rx="1" stroke-dasharray="2 2"/><rect x="6" y="6" width="12" height="12"/>',
  pageFilter: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  pageOnion: '<rect x="4" y="4" width="12" height="14" rx="1"/><rect x="8" y="7" width="12" height="14" rx="1" stroke-dasharray="2 2"/>',
  pageNumbers: '<path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16"/>',
  pageRuler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  pageGuide: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M9 4v16" stroke-dasharray="2 2"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  back_arrow: '<path d="M15 6l-6 6 6 6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  // For the Project panel and other file-style menus.
  fileNew: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>',
  folderOpen: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H7l-4 8z"/><path d="M3 18l4-8h16l-4 8z"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  saveAs: '<path d="M5 4h11l3 3v6M5 4v16h7"/><path d="M8 4v5h7V4"/><path d="M16 21l5-5-2-2-5 5v2z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5 4.5 4.5 0 0 1 17 18z"/>',
  device: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  template: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/>',
  restore: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5M12 8v4l3 2"/>',
  font: '<path d="M5 20L11 4h2l6 16M7.5 14h9"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
};

// The icon as an <svg> string (for code that is not React).
export function iconSvg(name, size = 18) {
  const body = MENU_ICONS[name];
  if (!body) return "";
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
