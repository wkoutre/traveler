<p align="center"><img src="extension/icons/logo.svg" width="96" alt=""></p>

# Traveler

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/ahnbjljinfihjbhdipnfkmhcljdimabp?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/ahnbjljinfihjbhdipnfkmhcljdimabp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/ahnbjljinfihjbhdipnfkmhcljdimabp)** (free)

**Get anywhere in Chrome from the keyboard.** Press Cmd+K (Ctrl+Shift+K on Windows and Linux) on any page to search open tabs, bookmarks, history and recently closed tabs, open any Chrome settings page, and run browser actions without touching the mouse.

- **Free and open source.** MIT licensed. The code that runs is the code in this repo: plain JavaScript, Manifest V3, no dependencies, no build step.
- **Private by design.** No servers, no analytics, no network requests of its own. See [PRIVACY.md](PRIVACY.md).
- **Costs nothing while idle.** No content scripts, no host permissions by default; it wakes only when you press the shortcut.

Traveler is part of an open-source suite of keyboard-first Chrome extensions, alongside [Keyline](https://github.com/wkoutre/keyline) (keyboard shortcuts, a command palette and split inbox for Gmail).

## Install

**[Add Traveler to Chrome](https://chromewebstore.google.com/detail/ahnbjljinfihjbhdipnfkmhcljdimabp)**. Free. Then press Cmd+K, or Ctrl+Shift+K on Windows and Linux (see step 3 below if Chrome did not assign it).

From source:

1. Open `chrome://extensions` and turn on Developer mode.
2. Choose "Load unpacked" and select the `extension/` folder.
3. Press Cmd+K (Ctrl+Shift+K on Windows and Linux, where Chrome keeps Ctrl+K for its own address bar). To use a different shortcut, or if Chrome did not assign this one because another extension holds it, set it at `chrome://extensions/shortcuts` (the palette's "Change the palette shortcut" command opens that page, and with no shortcut set the palette's first row does). Chrome gives extensions no way to set their own shortcut.

## Use

| Key | Does |
|---|---|
| Cmd+K, or Ctrl+Shift+K on Windows and Linux | Open or close the palette |
| Up, Down (on a Mac also Ctrl+N, Ctrl+P) | Move |
| Enter | Run the highlighted row, or open its page of choices |
| Tab, Shift+Tab | Switch scope: All, Tabs, Actions, Settings, Bookmarks, History |
| Cmd+Backspace (Mac) | Close the highlighted tab |
| Backspace on an empty field, Esc, Cmd+[ (Ctrl+[ on Windows and Linux), mouse back button | Go back one page; Esc at the root closes |
| Cmd+] (Ctrl+] on Windows and Linux), mouse forward button | Open again the page you went back from |
| Drag the search row, or hold Option or Alt and drag anywhere | Move the palette |

On pages the browser does not let extensions touch (`chrome://` pages, the Web Store, the PDF viewer), and on pages served in a sandbox (raw.githubusercontent.com), the palette opens in a small window of its own, centered over the browser window, instead of an overlay. That window closes on Esc, on a second press of the shortcut, or when it loses focus, and it takes its own entry out of your browser history. Clicking the toolbar icon opens the same palette as a popup.

The palette opens where you last left it. The overlay remembers its place as a share of the page, so it stays put when the browser is resized; the palette's own window remembers its offset from the browser window, and dragging its title bar counts too. The command "Reset palette position" puts both back in the center. The toolbar popup is placed by the browser and does not move.

## Learned ranking

The palette remembers which result you pick for what you typed, and ranks it higher the next time. The rules, all in `extension/src/learn.js`:

- **Two picks to lead.** The first pick for some typed text moves that result up, but the best text match keeps first place. The second pick puts it first.
- **A changed habit wins after two picks.** Each pick halves the other results learned for the same text.
- **It carries over while you type.** A pick for "sett" counts in part for "set" and "settin", by the share of characters in common.
- **Exact typing wins.** A result picked twice for exactly what you typed leads one that only carried over from other typing, so "sett" and "settings" can each keep a different first result.
- **It fades.** A pick loses half its weight every 30 days, so a result picked twice and then left alone gives up first place after about three weeks.
- **Overall use counts a little.** A result you pick often, whatever you typed, gets a small bonus that never beats a clearly better text match.

Pages are learned by address, so an open tab, a bookmark and a history entry for the same address share what was learned. The record holds the text you typed and the id or address of what you picked, at most 500 pairs, in the browser profile on this machine. Picks made from a private window, or of a tab in one, are not recorded, nor are web searches, steps inside a command's page of choices, or a pick made when the palette cannot tell which tab it was opened from. The command "Clear learned ranking" deletes the record. Deleting browsing data, from the palette or in the browser, leaves the record in place; clear it separately.

## What it reaches

- **Tabs and windows:** switch, close, pin, mute, duplicate, reload, move to a new window, zoom, close others or duplicates, discard background tabs, merge windows (groups and pinned tabs are kept).
- **Tab groups:** add to a group, ungroup, collapse or expand all, group by site.
- **Chrome pages:** every settings section and the internal pages listed in `extension/src/catalog.js`.
- **Your browser's own settings:** "Search Brave settings for …" (or Edge, Opera, Chrome) hands the text to the browser's own settings search, so settings only that browser has are found too. Its internal pages you have had open (`brave://rewards`, `edge://settings/...`) stay searchable afterwards under Visited.
- **Bookmarks, history, Reading List, recently closed tabs:** search and open. With nothing typed, the Bookmarks and History scopes list the most recent ones.
- **Downloads:** show the latest file, open the folder, clear the list.
- **Extensions:** turn others on or off, open their options.
- **Privacy switches and per-site permissions:** read the live value and change it. Chrome lets extensions turn its ad settings off but not on, so for those the palette opens Chrome's privacy settings instead.
- **Web addresses:** type one (`example.com`, `localhost:3000`, `192.168.1.1`) to open it.
- **Web search:** when nothing else fits, search the web with the browser's default search engine. The extension asks the browser to run the search and never learns which engine it is.
- **Browsing data:** delete cache, cookies, history, download history or form data for a chosen time range.

Chrome has no extension API for menu-only features (Always Show Bookmarks Bar, Task Manager, Print, DevTools). Those are not reachable yet.

## Cost while idle

No content script is registered and the extension has no host permissions. The service worker has one listener, for the shortcut, and Chrome stops it when idle. The palette is injected into the current tab only when the shortcut fires, using the access `activeTab` grants for that key press.

Some browsers (Dia) grant nothing to a shortcut, so on a web page the palette first opens in its own window. Its top row, "Open Traveler over the page, not in a window", opens Traveler's settings, whose "Allow Traveler on websites" button asks once for the optional access to websites (`http://*/*`, `https://*/*`). If the browser shows no prompt, the settings page links to the browser's extension page, where site access can be set by hand. After that the palette opens over the page there too. Chrome, Brave, Edge and Arc never show that row.

## Safety

- Commands that delete data, close many tabs, or change a privacy, site or extension setting never run from the first Enter. Each ends in a page with an explicit choice and a Cancel row.
- The palette page is web-accessible so the overlay can frame it, which means any page can also frame it or open it in a tab. It stays blank unless it is the overlay with a one-time token the service worker stored for that key press, the palette's own window with the same kind of token, or the toolbar popup. The overlay frame sits in a closed shadow root so the page cannot read its URL. A page can still detect that the extension is installed.
- A privacy switch or site permission changed from the palette is marked "set by Traveler". Flipping a switch back, or choosing Reset on a site permission, hands the setting back to Chrome instead of leaving the extension in control of it.
- The extension makes no network requests of its own. A web search is run by the browser, with the engine set in its settings. Site icons come from Chrome's local favicon cache.

## Themes

Daylight (default, light only) and Cream and Coral (light and dark). Switch from the palette ("Theme: …", "Appearance: …") or the options page. To add a theme, add one token block to `extension/src/themes.css`, one entry to `THEMES` in `catalog.js`, and its id to the list in `boot.js`; `npm test` fails if a token is missing.

The themes name their fonts (Inter, Basel Grotesk) but ship no font files, so each falls back to the system font where the named one is not installed.

## Develop

Report bugs and suggest ideas at <https://github.com/wkoutre/traveler/issues>.

```sh
npm test                      # unit tests, Node only
cd e2e && npm ci && node run.mjs   # browser tests against the installed Chrome
```

The browser tests start Chrome with a throwaway profile. Suites: `overlay`, `ui`, `window` (the fallback window on a `chrome://` page), `edges` (sandboxed, fullscreen and transformed pages, addresses, empty scopes, groups and windows), `pages` (loads every catalogued `chrome://` URL), `idle` (waits 40 seconds, then checks the service worker has stopped) and `shots` (theme screenshots in `e2e/out/`). Pass suite names to run a subset.

Chrome grants `activeTab` only on a real key press, which automation cannot send to the shortcut handler. The overlay and edges suites therefore load a temporary copy of the extension with host access added and fire the command event directly; pressing the real shortcut is a manual check.

## First Chrome Web Store upload

Done on 2026-11-21: the listing is live at <https://chromewebstore.google.com/detail/ahnbjljinfihjbhdipnfkmhcljdimabp>. This section stays as the record of how it was set up. The Web Store dashboard only works by hand (Chrome blocks extensions and automation from its pages), so the first listing was created manually. After that, CI uploads every release (see Release below). Every field to paste is in [STORE_LISTING.md](STORE_LISTING.md).

The paths below assume this repo is cloned at `/Volumes/Storage/Projects/traveler`. Elsewhere, use the repo-relative path.

| Upload | Where in the dashboard | Local path |
|---|---|---|
| Package | New item | `/Volumes/Storage/Projects/traveler/dist/traveler-0.1.1.zip` (`dist/traveler-<version>.zip`; run `./release.sh` to build it) |
| Store icon, 128×128 | Store listing → Graphic assets → Store icon | `/Volumes/Storage/Projects/traveler/extension/icons/128.png` |
| Screenshot 1 | Store listing → Screenshots | `/Volumes/Storage/Projects/traveler/store-assets/screenshot-1-palette-1280x800.png` |
| Screenshot 2 | Store listing → Screenshots | `/Volumes/Storage/Projects/traveler/store-assets/screenshot-2-tabs-1280x800.png` |
| Screenshot 3 | Store listing → Screenshots | `/Volumes/Storage/Projects/traveler/store-assets/screenshot-3-settings-1280x800.png` |
| Screenshot 4 | Store listing → Screenshots | `/Volumes/Storage/Projects/traveler/store-assets/screenshot-4-safety-1280x800.png` |
| Screenshot 5 | Store listing → Screenshots | `/Volumes/Storage/Projects/traveler/store-assets/screenshot-5-themes-1280x800.png` |
| Small promo tile, 440×280 | Store listing → Small promo tile | `/Volumes/Storage/Projects/traveler/store-assets/promo-tile-440x280.png` |

Steps:

1. Open <https://chrome.google.com/webstore/devconsole>, signed in as the Keyline publisher account. Click **New item** and choose the zip above.
2. **Store listing:** paste the description from [STORE_LISTING.md](STORE_LISTING.md#store-listing-tab). Set the category to Productivity: Tools and the language to English. Upload the icon, the five screenshots in order and the promo tile. Homepage URL: `https://github.com/wkoutre/traveler`. Support URL: `https://github.com/wkoutre/traveler/issues`.
3. **Privacy:** paste the single purpose and the 16 permission justifications from [STORE_LISTING.md](STORE_LISTING.md#privacy-tab). Remote code: **No**. Tick the three data-use certifications. Privacy policy URL: `https://github.com/wkoutre/traveler/blob/main/PRIVACY.md`.
4. **Distribution:** Public, all regions, free.
5. Click **Submit for review**.
6. Copy the item id, the 32-letter id in the dashboard URL. Automatic publishing then needs three things:
   - Repo variables (Settings → Secrets and variables → Actions → Variables): `CWS_EXTENSION_ID` (that id), `CWS_PUBLISHER_ID`, `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_SERVICE_ACCOUNT`. The publisher id and service account are the same values Keyline uses. The provider is printed by the script in the next step.
   - A `chrome-web-store` environment (Settings → Environments).
   - Run `scripts/gcp-keyless-setup.sh` once in Cloud Shell for project `keyline-cws`.

## Release

Merging to `main` a change to `extension/manifest.json`, `extension/src/**` or the icon PNGs bumps the patch version, builds `dist/traveler-<version>.zip` with `./release.sh`, and submits it to the Chrome Web Store (`.github/workflows/publish.yml`). The publish job signs in to Google keylessly through Workload Identity Federation (`scripts/gcp-keyless-setup.sh`); no credential is stored. Never bump the version by hand. Store copy and assets live in [STORE_LISTING.md](STORE_LISTING.md) and `store-assets/`; `cd e2e && node store-shots.mjs` regenerates the screenshots and promo tile from a throwaway profile with demo tabs.

## License

[MIT](LICENSE)
