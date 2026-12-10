// The changelog: scripts/gen-changelog.py (its own cases), and what the
// options page's Changelog section shows from what it writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { SHOWN, day, parts, prLink, view } from '../extension/src/changelog.js';

const root = new URL('..', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');

const log = {
  repository: 'wkoutre/traveler',
  releases: [
    { version: '0.1.8', date: '2026-11-28', changes: [{ text: 'Don’t say "no prompt" <b>early</b>', pr: 17 }, { text: 'No PR', pr: null }] },
    { version: '0.1.7', date: '2026-11-28', changes: [] },
    { version: 'soon', date: '2026-11-28', changes: [{ text: 'skipped', pr: 1 }] },
  ],
  unreleased: [],
};

test('the generator passes its own cases', () => {
  const out = execFileSync('python3', [new URL('scripts/gen-changelog.py', root).pathname, '--self-test'], { encoding: 'utf8' });
  assert.match(out, /self-test: ok/);
});

test('versions, links and dates', () => {
  assert.deepEqual(parts('0.1.8'), [0, 1, 8]);
  assert.equal(parts('0.1'), null);
  assert.equal(prLink(log, { pr: 17 }), 'https://github.com/wkoutre/traveler/pull/17');
  assert.equal(prLink(log, { pr: null }), null);
  assert.equal(prLink({ repository: 'javascript:alert(1)//' }, { pr: 1 }), null, 'only owner/name makes a link');
  assert.match(day('2026-11-28'), /2026/);
  assert.equal(day('soon'), 'soon');
  assert.equal(SHOWN, 5);
});

test('releases newest first, the installed one marked, each change linked', () => {
  const v = view(log, '0.1.8');
  assert.deepEqual(v.map((r) => r.title), ['Traveler 0.1.8', 'Traveler 0.1.7']);
  assert.deepEqual(v.map((r) => r.current), [true, false]);
  assert.deepEqual(v[0].changes, [
    { text: 'Don’t say "no prompt" <b>early</b>', pr: 17, link: 'https://github.com/wkoutre/traveler/pull/17' },
    { text: 'No PR', pr: null, link: null },
  ]);
  assert.deepEqual(v[1].changes, []);
});

test('no changelog shows nothing to list; unreleased changes come first', () => {
  assert.deepEqual(view(null, '0.1.8'), []);
  assert.deepEqual(view({ repository: 'wkoutre/traveler', releases: [] }, '0.1.8'), []);
  const v = view({ ...log, unreleased: [{ text: 'Soon', pr: 20 }] }, '0.1.8');
  assert.equal(v[0].title, 'Not released yet');
});

test('wired into the options page, the palette, the zip and the release', () => {
  const html = read('extension/src/options.html');
  assert.match(html, /<section id="changelog">[\s\S]*id="changelog-list"/);
  const options = read('extension/src/options.js');
  assert.match(options, /import \{ render as renderChangelog \} from '\.\/changelog\.js'/);
  assert.match(options, /chrome\.runtime\.getURL\('src\/changelog\.json'\)/);
  assert.ok(!/innerHTML/.test(read('extension/src/changelog.js')), 'text only, never HTML');
  assert.match(read('extension/src/catalog.js'), /action\('palette\.changelog'/);
  assert.match(read('release.sh'), /gen-changelog\.py --require "\$VERSION" --out extension\/src\/changelog\.json/);
  assert.match(read('.gitignore'), /^extension\/src\/changelog\.json$/m);
  assert.match(read('.github/workflows/publish.yml'), /TRAVELER_CHANGELOG_REQUIRED: "1"/);
});
