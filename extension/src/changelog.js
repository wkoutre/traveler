// The options page's Changelog section: every release of Traveler, newest
// first, with what it changed. Nobody writes the list: scripts/gen-changelog.py
// reads it from git history when the store zip is built (release.sh writes
// src/changelog.json), and the publish workflow posts the same entry as each
// GitHub Release's notes. A copy loaded from a plain checkout has no
// changelog.json until `npm run changelog`; the section then says so.

export const SHOWN = 5; // releases shown before "Show all"

/** "0.1.8" as [0, 1, 8]; null if it isn't three whole numbers. */
export function parts(v) {
  const p = String(v ?? '').trim().split('.');
  if (p.length !== 3 || !p.every((x) => /^\d+$/.test(x))) return null;
  return p.map(Number);
}

/** The pull request's page, when the change names one. */
export function prLink(log, change) {
  if (!Number.isInteger(change?.pr) || !/^[\w.-]+\/[\w.-]+$/.test(log?.repository ?? '')) return null;
  return `https://github.com/${log.repository}/pull/${change.pr}`;
}

/** "2026-11-28" as "November 28, 2026", read as a UTC day. */
export function day(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m) return date ?? '';
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

/**
 * What the section shows, as plain data: one entry per release (unreleased
 * changes first, when a local build has any), each change with its link.
 * Empty when there is no changelog.
 */
export function view(log, installed) {
  const out = [];
  const change = (c) => ({ text: String(c?.text ?? ''), pr: Number.isInteger(c?.pr) ? c.pr : null, link: prLink(log, c) });
  const unreleased = Array.isArray(log?.unreleased) ? log.unreleased : [];
  if (unreleased.length) out.push({ title: 'Not released yet', date: 'In this copy only', current: false, changes: unreleased.map(change) });
  for (const r of Array.isArray(log?.releases) ? log.releases : []) {
    if (!parts(r?.version)) continue;
    out.push({
      title: `Traveler ${r.version}`,
      date: day(r.date),
      current: r.version === installed,
      changes: (Array.isArray(r.changes) ? r.changes : []).map(change),
    });
  }
  return out;
}

/** Fills `container` (textContent only, never HTML) from `view`. */
export function render(container, log, installed, releasesUrl) {
  const doc = container.ownerDocument;
  const el = (tag, cls, text) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const releases = view(log, installed);
  if (!releases.length) {
    const p = el('p', 'note', 'This copy of Traveler was built without its release history, so it has no changelog here. ');
    if (releasesUrl) {
      const a = el('a', null, 'Every release lists its changes on GitHub.');
      a.href = releasesUrl;
      a.target = '_blank';
      a.rel = 'noopener';
      p.append(a);
    }
    container.replaceChildren(p);
    return;
  }
  const rows = releases.map((r, i) => {
    const box = el('div', 'cl-release');
    const head = el('div', 'cl-head');
    head.append(el('h3', 'cl-version', r.title), el('span', 'cl-date', r.date));
    if (r.current) head.append(el('span', 'cl-badge', 'This version'));
    const list = el('ul', 'cl-changes');
    if (!r.changes.length) list.append(el('li', 'cl-quiet', 'Maintenance: nothing you would notice changed.'));
    for (const c of r.changes) {
      const li = el('li', 'cl-change');
      li.append(el('span', 'cl-text', c.text));
      if (c.link) {
        const a = el('a', 'cl-pr', `#${c.pr}`);
        a.href = c.link;
        a.target = '_blank';
        a.rel = 'noopener';
        a.title = `Open pull request #${c.pr} on GitHub`;
        li.append(a);
      }
      list.append(li);
    }
    box.append(head, list);
    box.hidden = i >= SHOWN;
    return box;
  });
  container.replaceChildren(...rows);
  if (rows.length > SHOWN) {
    const more = el('button', 'cl-more', `Show all ${rows.length} releases`);
    more.type = 'button';
    more.addEventListener('click', () => {
      for (const r of rows) r.hidden = false;
      more.remove();
    });
    container.append(more);
  }
}
