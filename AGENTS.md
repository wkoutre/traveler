# Traveler

Traveler (repo formerly `cmdk-chrome`) is a Cmd+K command palette for Chrome: MV3, plain JavaScript, no dependencies, no build step. `README.md` describes behavior; this file is what to know before changing it.

## Layout

- `extension/src/background.js`: the service worker. One listener (`commands.onCommand`). Keep it that way: any other listener, alarm or content script adds idle cost.
- `extension/src/overlay.js`: the function injected into the page. It is serialized by `chrome.scripting`, so it must stay self-contained. The frame sits in the top layer (a manual popover, or a modal dialog when the page has one open), above fullscreen elements and the page's own dialogs. Once the frame loads, the overlay asks it for an answer through `chrome.runtime`; a page sandbox that forbids scripts gives none, so the overlay removes itself and the palette opens in its own window. The palette asks to be closed the same way, never by a window message, which the page could see or stop.
- `extension/src/palette.{html,js,css}`: the UI, shared by the overlay frame, the palette's own window (the fallback on pages that cannot be scripted), the toolbar popup and a plain tab (`?mode=`).
- `extension/src/catalog.js`: every command and Chrome page, as data.
- `extension/src/fuzzy.js`: the matcher. Pure, tested in Node.
- `extension/src/address.js`: whether typed text is a web address. Pure, tested in Node.
- `extension/src/position.js`: where the palette sits (default spot, clamping, saved values). Pure, tested in Node. Saved under `positionOverlay` and `positionWindow` in `chrome.storage.local`; only the palette page writes them, and the service worker only reads `positionWindow`.
- `extension/src/learn.js`: learned ranking (what was picked for which typed text, and how that reorders results). Pure, tested in Node. Saved under `learned` in `chrome.storage.local`; only the palette page reads or writes it, and it never records a pick from a private window.
- `extension/src/themes.css`: one token block per theme. `boot.js` applies the theme before first paint.

## Rules

- A command that deletes data, closes many tabs, or changes a setting has `children()` ending in `confirm()` or an explicit choice, never a top-level `run()`. Add its id to `GUARDED`.
- A new permission needs a line in the `evidence` map in `tests/catalog.test.js`; an unused one fails the test.
- Verify a new `chrome://` URL with `node run.mjs pages` in `e2e/`. Chrome renames and removes these between versions.
- Theme values come from the design system's token files. Mark anything the system does not define with an `addition` comment. Theme names, the store listing and the docs never name another company or product (store keyword-spam policy); `tests/themes.test.js` pins the theme part.
- Never bump the version by hand: merging to main bumps, packages (`./release.sh`) and submits to the Chrome Web Store (`.github/workflows/publish.yml`).
- In `catalog.js` and `palette.js`, open tabs with `openTab()`, never `chrome.tabs.create` directly. In `catalog.js`, scope tab queries with `windowId: c.tab.windowId`, never `currentWindow`. In the palette's own window the "current" window is the palette; `activeTab()` in `palette.js` is the one place that resolves which tab the user meant.
- No network requests, no remote code, no `innerHTML` with page or user data.

## Changelog

The options page's Changelog section, the palette's "What's new in Traveler" and each GitHub Release's notes are one list, and nobody writes it. `scripts/gen-changelog.py` reads it from git history: a release is a `vX.Y.Z` tag (the publish workflow's bump makes it), and its changes are the squash commits since the tag before, minus the bot's `Release vX.Y.Z` bumps, Dependabot, and commits that touch none of the publish workflow's push `paths`. `release.sh` writes `extension/src/changelog.json` into the zip (gitignored; `npm run changelog` makes one locally), and the `release-notes` job posts the entry as the GitHub Release. So the PR title is the line: write it for someone who uses Traveler. When squash-merging, `Changelog: <line>` in the message replaces it and `Changelog: none` leaves it out. Never add a CHANGELOG file.

## Tests

`npm test` for unit tests; `cd e2e && node run.mjs` for the real browser. Write the failing test first for a behavior change.
