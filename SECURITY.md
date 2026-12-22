# Security policy

Traveler can search your tabs, bookmarks and history and run browser actions. A bug that lets a web page drive the palette, read what it shows, or run one of its commands is a security bug.

## Reporting a vulnerability

Please report it privately, through GitHub (the repository's **Security** tab, **Report a vulnerability**) or by email to nick@simplyautomated.io. Don't open a public issue.

Include the Traveler version (on `chrome://extensions`), your browser and its version, and the steps that show the problem, with anything private removed.

Expect a reply within a week. Fixes ship in the next release, and the advisory credits you unless you ask otherwise.

## Supported versions

Only the latest release gets security fixes. The browser installs it by itself.

## How Traveler limits what it can do

- It makes no network requests, runs no remote code and never puts page or user data into `innerHTML`. [PRIVACY.md](PRIVACY.md) says what it reads and keeps.
- Every permission is justified by a use in the code, which `tests/catalog.test.js` checks.
- A command that deletes data, closes many tabs or changes a setting asks first.
- Releases are built and submitted to the Chrome Web Store by GitHub Actions from `main`. No store credential is saved anywhere.
