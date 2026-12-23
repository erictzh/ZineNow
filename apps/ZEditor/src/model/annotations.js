// Item-level rules: groups, moving and rotating items, bounding boxes, layer order.

// ---- Groups. Items grouped together share a `groupId`. Selecting any one
// selects them all, so they move, turn and delete as one; Alt + click
// picks a single member, and Ungroup (Ctrl+Shift+G) lets them go.
// `ids` plus every other selectable (not hidden, not locked) member of
// their groups, with `ids` first.
export function withGroupMates(annotations, ids) {
  const groups = new Set(annotations.filter((a) => ids.includes(a.id) && a.groupId).map((a) => a.groupId));
  if (groups.size === 0) return ids;
  const mates = annotations.filter((a) => groups.has(a.groupId) && !a.hidden && !a.locked).map((a) => a.id);
  return [...new Set([...ids, ...mates])];
}
// A steady colour per group, for the marker beside its layers.
export function groupColor(groupId) {
  let hash = 0;
  for (const ch of String(groupId)) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${(hash * 47) % 360} 70% 60%)`;
}

export function translatedAnnotation(ann, dx, dy) {
  return ann.type === "stroke"
    ? { ...ann, points: ann.points.map(([px, py]) => [px + dx, py + dy]) }
    : { ...ann, x: ann.x + dx, y: ann.y + dy };
}

// Before layers, items were drawn by type whatever order they were
// added in, so projects saved back then are sorted to look the same.
export function legacyLayerOrder(annotations) {
  const rank = { image: 0, stroke: 1, text: 2 };
  return annotations.slice().sort((a, b) => rank[a.type] - rank[b.type]);
}

// The old indices in their new order after moving a block of items in
// front of slot `insertBefore`, or null if nothing changes.
export function orderAfterMove(count, fromIndices, insertBefore) {
  const moving = new Set(fromIndices);
  const allIndices = Array.from({ length: count }, (_, i) => i);
  const block = allIndices.filter((i) => moving.has(i));
  const rest = allIndices.filter((i) => !moving.has(i));
  const insertAt = rest.filter((i) => i < insertBefore).length;
  const newOrder = [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
  return newOrder.every((oldIdx, newIdx) => oldIdx === newIdx) ? null : newOrder;
}

export function bboxOf(ann) {
  if (ann.type === "text") {
    return { x: ann.x, y: ann.y, width: ann.width || 160, height: ann.height || 26 };
  }
  const xs = ann.points.map((p) => p[0]);
  const ys = ann.points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

// A copy of a page's items for a duplicated page: every item gets a new id (and every group a new group id), a thread link to a frame on this same
// page follows to the copy, and one to a frame on another page is dropped (the copy is a story of its own, not a second frame of the original's).
// `newId()` / `newGroupId()` give fresh ids. Without new ids the copy and the original would be the same items to everything that works by id (deleting,
// selecting, stories), and deleting the copy would delete the original's items.
export function copyPageItems(annotations, newId, newGroupId) {
  const ids = new Map(), groups = new Map();
  for (const a of annotations) ids.set(a.id, newId());
  return annotations.map((a) => {
    const copy = { ...a, id: ids.get(a.id) };
    if (copy.groupId) {
      if (!groups.has(copy.groupId)) groups.set(copy.groupId, newGroupId());
      copy.groupId = groups.get(copy.groupId);
    }
    if (copy.threadFrom != null) copy.threadFrom = ids.has(copy.threadFrom) ? ids.get(copy.threadFrom) : undefined;
    return copy;
  });
}

// Repair for projects saved while duplicating a page shared ids: an item id (or group id) that an earlier page already uses gets a new one on the
// later page. Returns { pages, nextId, fixed } where `fixed` counts the items renumbered; pages without a clash are returned as they were.
export function repairDuplicateIds(pages, startId) {
  let nextId = startId, fixed = 0;
  const seenIds = new Set(), seenGroups = new Set();
  const out = pages.map((page) => {
    const anns = page.annotations || [];
    const clash = anns.some((a) => seenIds.has(a.id) || (a.groupId && seenGroups.has(a.groupId)));
    let result = page;
    if (clash) {
      const ids = new Map(), groups = new Map();
      for (const a of anns) if (seenIds.has(a.id)) ids.set(a.id, nextId++);
      for (const a of anns) if (a.groupId && seenGroups.has(a.groupId) && !groups.has(a.groupId)) groups.set(a.groupId, "g" + nextId++);
      fixed += ids.size;
      result = { ...page, annotations: anns.map((a) => {
        const copy = { ...a };
        if (ids.has(a.id)) copy.id = ids.get(a.id);
        if (groups.has(a.groupId)) copy.groupId = groups.get(a.groupId);
        if (a.threadFrom != null && ids.has(a.threadFrom)) copy.threadFrom = ids.get(a.threadFrom);
        return copy;
      }) };
    }
    for (const a of result.annotations || []) { seenIds.add(a.id); if (a.groupId) seenGroups.add(a.groupId); }
    return result;
  });
  return { pages: out, nextId, fixed };
}
