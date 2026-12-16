// The automatic copies ZEditor keeps in this browser (io/autoBackup.js), newest first, each with an Open button. Used by the Project panel's
// Open section (a few of them) and Backups section (all of them, with Delete all). Opening one replaces what is open now.

import { listBackups } from "../../io/autoBackup.js";
import { agoText, sizeText } from "../../model/backupPlan.js";

const { useEffect, useState } = React;

export function RecentCopies({ limit, onOpen, onDeleteAll, onSeeAll }) {
  const [list, setList] = useState(null); // null while loading
  useEffect(() => { let live = true; listBackups().then((l) => { if (live) setList(l); }).catch(() => { if (live) setList([]); }); return () => { live = false; }; }, []);
  if (list === null) return <p className="zn-spd-note">Looking…</p>;
  if (list.length === 0) return <p className="zn-spd-note"><strong>No copies yet.</strong> One is made a few seconds after you stop editing, and just before each Save.</p>;
  const now = Date.now();
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <div>
      <ul className="ze-recent-list">
        {shown.map((b) => (
          <li key={b.id}>
            <span className="ze-recent-name">{b.title}</span>
            <span className="ze-recent-meta">{agoText(b.savedAt, now)} · {b.pages} page{b.pages === 1 ? "" : "s"} · {sizeText(b.bytes)}</span>
            <button type="button" className="ze-btn" onClick={() => onOpen(b.id)}>Open</button>
          </li>
        ))}
      </ul>
      {limit && list.length > limit && onSeeAll && <button type="button" className="ze-recent-more" onClick={onSeeAll}>See all {list.length} copies</button>}
      {onDeleteAll && <button type="button" className="ze-btn" onClick={async () => { await onDeleteAll(); setList([]); }}>Delete all copies</button>}
    </div>
  );
}
