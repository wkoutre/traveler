import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PAGES, GUARDED, buildCommands, confirm, DATA_TYPES, RANGES, flipPrivacy, setSiteRule, resetSiteRule, heldSiteRule, openTab, setHomeWindow, searchWeb } from '../extension/src/catalog.js';
import { ICON_NAMES } from '../extension/src/icons.js';

const commands = buildCommands();
const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url)));

test('every id is unique', () => {
  const ids = [...PAGES, ...commands].map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every item has a title, a known icon and exactly one way to act', () => {
  for (const item of [...PAGES, ...commands]) {
    assert.ok(item.title, item.id);
    assert.ok(ICON_NAMES.includes(item.icon), `${item.id} icon ${item.icon}`);
    assert.equal(typeof item.run === 'function', typeof item.children !== 'function', item.id);
  }
});

test('every Chrome page is a chrome:// URL', () => {
  for (const page of PAGES) assert.match(page.url, /^chrome:\/\/[a-z-]+\//, page.id);
});

test('guarded commands exist and open a choice page instead of running', () => {
  for (const id of GUARDED) {
    const command = commands.find((c) => c.id === id);
    assert.ok(command, id);
    assert.equal(command.run, undefined, `${id} must not run directly`);
    assert.equal(typeof command.children, 'function', id);
  }
});

test('confirm() offers the action first, marked dangerous, and a cancel that only goes back', () => {
  let ran = false;
  const [yes, no] = confirm('Delete things', 'gone for good', () => (ran = true));
  assert.equal(yes.title, 'Delete things');
  assert.equal(yes.danger, true);
  assert.deepEqual(no.run(), { pop: true });
  assert.equal(ran, false);
});

test('deleting browsing data takes three choices: what, when, confirm', async () => {
  const calls = [];
  globalThis.chrome = { browsingData: { remove: async (...args) => calls.push(args) } };
  const what = await commands.find((c) => c.id === 'data.clear').children();
  assert.equal(what.length, DATA_TYPES.length);
  const when = await what[0].children();
  assert.equal(when.length, RANGES.length);
  const [yes, no] = await when[0].children();
  assert.equal(calls.length, 0, 'nothing is deleted before the confirm row runs');
  no.run();
  assert.equal(calls.length, 0, 'cancel deletes nothing');
  assert.deepEqual(await yes.run(), { reset: true, message: 'Deleted cached images and files' });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][1], { cache: true, cacheStorage: true });
  assert.ok(Date.now() - calls[0][0].since >= 3600e3);
  delete globalThis.chrome;
});

test('"All time" deletes from the epoch', async () => {
  const calls = [];
  globalThis.chrome = { browsingData: { remove: async (...args) => calls.push(args) } };
  const what = await commands.find((c) => c.id === 'data.clear').children();
  const when = await what[2].children();
  const [yes] = await when.at(-1).children();
  await yes.run();
  assert.deepEqual(calls[0], [{ since: 0 }, { history: true }]);
  delete globalThis.chrome;
});

test('the manifest registers no always-on code', () => {
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.host_permissions, undefined);
  // Asked for only on browsers whose shortcut grants no activeTab (Dia), and only websites.
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
  const overlay = readFileSync(new URL('../extension/src/overlay.js', import.meta.url), 'utf8');
  assert.ok(overlay.includes("origins: ['http://*/*', 'https://*/*']"), 'SITE_ACCESS matches the manifest');
  assert.deepEqual(Object.keys(manifest.commands), ['open-palette']);
});

test('the manifest holds only permissions the code uses', () => {
  const source = ['background.js', 'overlay.js', 'access.js', 'catalog.js', 'palette.js', 'options.js']
    .map((f) => readFileSync(new URL(`../extension/src/${f}`, import.meta.url), 'utf8'))
    .join('\n');
  const evidence = {
    activeTab: 'scripting.executeScript',
    scripting: '.scripting.',
    storage: 'chrome.storage.',
    tabs: 'chrome.tabs.',
    tabGroups: 'chrome.tabGroups.',
    bookmarks: 'chrome.bookmarks.',
    history: 'chrome.history.',
    sessions: 'chrome.sessions.',
    downloads: 'chrome.downloads.',
    readingList: 'chrome.readingList.',
    favicon: '/_favicon/',
    management: 'chrome.management.',
    browsingData: 'chrome.browsingData.',
    contentSettings: 'chrome.contentSettings',
    privacy: 'chrome.privacy',
    search: 'chrome.search.query',
  };
  assert.deepEqual([...manifest.permissions].sort(), Object.keys(evidence).sort());
  for (const [permission, needle] of Object.entries(evidence)) assert.ok(source.includes(needle), permission);
  assert.ok(source.includes('permissions.request(SITE_ACCESS)'), 'optional_host_permissions');
});

test('only the palette page is web-accessible', () => {
  assert.deepEqual(manifest.web_accessible_resources.flatMap((r) => r.resources), ['src/palette.html']);
});

test('closing duplicate tabs asks first and keeps active and pinned tabs', async () => {
  const removed = [];
  globalThis.chrome = {
    tabs: {
      query: async () => [
        { id: 1, url: 'https://a.test/', active: false, pinned: false },
        { id: 2, url: 'https://a.test/', active: false, pinned: false },
        { id: 3, url: 'https://a.test/', active: true, pinned: false },
        { id: 4, url: 'https://a.test/', active: false, pinned: true },
        { id: 5, url: 'https://b.test/', active: false, pinned: false },
      ],
      remove: async (ids) => removed.push(...ids),
    },
  };
  const [yes, no] = await commands.find((c) => c.id === 'tabs.closeDuplicates').children();
  assert.equal(yes.title, 'Close 1 duplicate tab');
  no.run();
  assert.deepEqual(removed, []);
  await yes.run();
  assert.deepEqual(removed, [2]);
  delete globalThis.chrome;
});

// Runs a command's choice page against a fake set of tabs and windows.
const TAB = { id: 1, windowId: 10, index: 0 };
async function choices(id, chrome, tab = TAB) {
  globalThis.chrome = chrome;
  return commands.find((c) => c.id === id).children({ tab });
}
const withTabs = (tabs) => ({ tabs: { query: async () => tabs, remove: async () => {} } });

test('closing tabs counts them in words, and with none offers nothing to confirm', async () => {
  const other = (id, more) => ({ id, windowId: 10, index: id, url: `https://${id}.test/`, pinned: false, ...more });
  const first = async (id, tabs) => (await choices(id, withTabs(tabs)))[0];
  assert.equal((await first('tabs.closeOthers', [TAB, other(2)])).title, 'Close 1 other tab');
  assert.equal((await first('tabs.closeOthers', [TAB, other(2), other(3)])).title, 'Close 2 other tabs');
  assert.equal((await first('tabs.closeRight', [TAB, other(2)])).title, 'Close 1 tab to the right');
  assert.equal((await first('win.close', [TAB])).title, 'Close this window and its only tab');
  assert.equal((await first('win.close', [TAB, other(2)])).title, 'Close this window and its 2 tabs');
  for (const [id, title] of [
    ['tabs.closeOthers', 'No other tabs to close'],
    ['tabs.closeRight', 'No tabs to the right'],
    ['tabs.closeDuplicates', 'No duplicate tabs to close'],
  ]) {
    const rows = await choices(id, withTabs([TAB, other(2, { pinned: true, index: -1 })]));
    assert.deepEqual(rows.map((r) => r.title), [title]);
    assert.equal(rows[0].danger, undefined);
    assert.deepEqual(rows[0].run(), { pop: true });
  }
  delete globalThis.chrome;
});

test('merging windows asks first, keeps groups and pins, and never mixes in private windows', async () => {
  const calls = [];
  const windows = [
    { id: 10, incognito: false, tabs: [TAB] },
    {
      id: 11,
      incognito: false,
      tabs: [
        { id: 2, pinned: true, groupId: -1 },
        { id: 3, pinned: false, groupId: 7 },
        { id: 4, pinned: false, groupId: 7 },
        { id: 5, pinned: false, groupId: -1 },
      ],
    },
    { id: 12, incognito: true, tabs: [{ id: 6, pinned: false, groupId: -1 }] },
  ];
  const fake = (list) => ({
    windows: { getAll: async () => list },
    tabs: { move: async (...a) => calls.push(['tab', ...a]), update: async (...a) => calls.push(['update', ...a]) },
    tabGroups: { move: async (...a) => calls.push(['group', ...a]) },
  });
  const [yes, no] = await choices('win.merge', fake(windows));
  assert.equal(yes.title, 'Move 4 tabs from 1 other window into this one');
  no.run();
  assert.deepEqual(calls, []);
  assert.deepEqual(await yes.run(), { reset: true, message: 'Moved 4 tabs' });
  const end = { windowId: 10, index: -1 };
  assert.deepEqual(calls, [['tab', 2, end], ['update', 2, { pinned: true }], ['group', 7, end], ['tab', 5, end]]);
  assert.deepEqual((await choices('win.merge', fake(windows.slice(0, 1)))).map((r) => r.title), ['No other windows to merge']);
  delete globalThis.chrome;
});

test('a new tab group is made in the window of the tab, not the focused one', async () => {
  const calls = [];
  const [fresh] = await choices('group.add', {
    tabGroups: { query: async () => [] },
    tabs: { group: async (o) => calls.push(o) },
  });
  await fresh.run();
  assert.deepEqual(calls, [{ tabIds: 1, createProperties: { windowId: 10 } }]);
  delete globalThis.chrome;
});

test('an ad setting that is off is never offered to be turned on, which Chrome refuses', async () => {
  const setting = (value, levelOfControl) => ({ get: async () => ({ value, levelOfControl }) });
  const open = async (s) => {
    const rows = await choices('privacy.toggles', { privacy: { websites: { topicsEnabled: s } } });
    return (await rows[0].children()).map((r) => r.title);
  };
  assert.deepEqual(await open(setting(false, 'controllable_by_this_extension')), ["Open the browser's privacy settings", 'Cancel']);
  assert.deepEqual(await open(setting(true, 'controllable_by_this_extension')), ['Turn off: Ad topics', 'Cancel']);
  assert.deepEqual(await open(setting(false, 'controlled_by_this_extension')), ['Back to your own setting: Ad topics', 'Cancel']);
  delete globalThis.chrome;
});

test('names keep their capitals inside a sentence', async () => {
  const chrome = {
    contentSettings: { javascript: { get: async () => ({ setting: 'allow' }) } },
    storage: { local: { get: async () => ({}) } },
  };
  const rows = await choices('site.permissions', chrome, { ...TAB, url: 'https://a.test/' });
  assert.equal(rows[0].children()[0].title, 'Block JavaScript on a.test');
  delete globalThis.chrome;
});

// A fake chrome.types.ChromeSetting: the extension's value overrides the
// user's until cleared, as Chrome documents.
function fakeSetting(userValue) {
  let own;
  return {
    calls: [],
    async get() {
      return own === undefined
        ? { value: userValue, levelOfControl: 'controllable_by_this_extension' }
        : { value: own, levelOfControl: 'controlled_by_this_extension' };
    },
    async set({ value }) {
      this.calls.push(`set:${value}`);
      own = value;
    },
    async clear() {
      this.calls.push('clear');
      own = undefined;
    },
  };
}

test('flipping a privacy switch back to the user\'s own value releases control', async () => {
  const setting = fakeSetting(false);
  await flipPrivacy(setting);
  assert.deepEqual(await setting.get(), { value: true, levelOfControl: 'controlled_by_this_extension' });
  await flipPrivacy(setting);
  assert.deepEqual(await setting.get(), { value: false, levelOfControl: 'controllable_by_this_extension' });
  assert.deepEqual(setting.calls, ['set:true', 'clear']);
});

test('flipping keeps control only when the user\'s own value differs from the target', async () => {
  const setting = fakeSetting(true);
  await setting.set({ value: true }); // held by the extension at the same value the user has
  setting.calls.length = 0;
  await flipPrivacy(setting);
  assert.equal((await setting.get()).value, false);
  assert.deepEqual(setting.calls, ['clear', 'set:false']);
});

test('letting go of an ad setting reports the value the user has, and turns nothing on', async () => {
  for (const own of [true, false]) {
    const setting = fakeSetting(own);
    await setting.set({ value: false });
    setting.calls.length = 0;
    assert.equal(await flipPrivacy(setting, { onlyOff: true }), own);
    assert.deepEqual(setting.calls, ['clear']);
  }
});

function fakeSiteChrome() {
  const rules = {}; // type -> pattern -> setting, as held by the extension
  const store = {};
  const api = (type) => ({
    set: async ({ primaryPattern, setting }) => ((rules[type] ??= {})[primaryPattern] = setting),
    clear: async () => (rules[type] = {}),
  });
  return {
    rules,
    chrome: {
      contentSettings: { javascript: api('javascript'), images: api('images') },
      storage: { local: { get: async (k) => ({ [k]: store[k] }), set: async (o) => Object.assign(store, o) } },
    },
  };
}

test('resetting a site permission drops that one rule and keeps the others', async () => {
  const fake = fakeSiteChrome();
  globalThis.chrome = fake.chrome;
  await setSiteRule('javascript', 'https://a.test/*', 'block');
  await setSiteRule('javascript', 'https://b.test/*', 'block');
  await setSiteRule('images', 'https://a.test/*', 'block');
  assert.equal(await heldSiteRule('javascript', 'https://a.test/*'), 'block');
  await resetSiteRule('javascript', 'https://a.test/*');
  assert.deepEqual(fake.rules, {
    javascript: { 'https://b.test/*': 'block' },
    images: { 'https://a.test/*': 'block' },
  });
  assert.equal(await heldSiteRule('javascript', 'https://a.test/*'), undefined);
  delete globalThis.chrome;
});

test('tabs are opened through openTab and queries never use currentWindow', () => {
  for (const file of ['catalog.js', 'palette.js', 'options.js']) {
    const source = readFileSync(new URL(`../extension/src/${file}`, import.meta.url), 'utf8');
    const direct = source.match(/chrome\.tabs\.create\(/g) || [];
    assert.equal(direct.length, file === 'catalog.js' ? 2 : file === 'options.js' ? 1 : 0, `${file} calls chrome.tabs.create directly`);
    if (file !== 'palette.js') assert.equal(source.includes('currentWindow'), false, `${file} uses currentWindow`);
  }
});

test('openTab targets the home window once one is set', async () => {
  const calls = [];
  globalThis.chrome = { tabs: { create: async (props) => calls.push(props) } };
  await openTab({ url: 'https://a.test/' });
  setHomeWindow(7);
  await openTab({ url: 'https://b.test/' });
  await openTab();
  setHomeWindow(undefined);
  assert.deepEqual(calls, [{ url: 'https://a.test/' }, { windowId: 7, url: 'https://b.test/' }, { windowId: 7 }]);
  delete globalThis.chrome;
});

test('opening a tab from the palette window brings the browser window forward', async () => {
  // Dia left chrome://extensions behind the closing palette window: the tab opened, out of sight.
  const calls = [];
  globalThis.chrome = {
    tabs: { create: async (props) => (calls.push(['create', props]), { id: 1 }) },
    windows: { update: async (id, props) => calls.push(['focus', id, props]) },
  };
  setHomeWindow(7);
  await openTab({ url: 'chrome://extensions/' });
  await openTab({ active: false });
  setHomeWindow(undefined);
  await openTab({ url: 'https://a.test/' });
  delete globalThis.chrome;
  assert.deepEqual(calls, [
    ['create', { windowId: 7, url: 'chrome://extensions/' }],
    ['focus', 7, { focused: true }],
    ['create', { windowId: 7, active: false }],
    ['create', { url: 'https://a.test/' }],
  ]);
});

function searchFake({ fail = false } = {}) {
  const calls = [];
  globalThis.chrome = {
    tabs: {
      create: async (props) => (calls.push(['create', props]), { id: 42 }),
      update: async (id, props) => calls.push(['update', id, props]),
      remove: async (id) => calls.push(['remove', id]),
    },
    search: {
      query: async (info) => {
        calls.push(['query', info]);
        if (fail) throw new Error('no provider');
      },
    },
  };
  return calls;
}

test('web search runs in a new tab through the default search engine', async () => {
  const calls = searchFake();
  setHomeWindow(7);
  await searchWeb('quokka facts');
  setHomeWindow(undefined);
  delete globalThis.chrome;
  assert.deepEqual(calls, [
    // Opened in the background so the toolbar popup is still alive for the next two calls.
    ['create', { windowId: 7, active: false }],
    ['query', { text: 'quokka facts', tabId: 42 }],
    ['update', 42, { active: true }],
  ]);
});

test('a web search that fails closes its empty tab and says so', async () => {
  const calls = searchFake({ fail: true });
  await assert.rejects(searchWeb('quokka facts'), { message: 'Could not run the search: no provider' });
  delete globalThis.chrome;
  assert.deepEqual(calls.map((c) => c[0]), ['create', 'query', 'remove']);
});

test('no search address is built into the extension', () => {
  const dir = new URL('../extension/src/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  assert.ok(files.includes('palette.js') && files.includes('overlay.js'));
  // Any engine's results address: a /search path, or a q= or query= parameter.
  for (const file of files) assert.ok(!/\/search\?|[?&](q|query|p|text)=/.test(readFileSync(new URL(file, dir), 'utf8')), file);
});
