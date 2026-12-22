# Contributing to Traveler

Issues are welcome: [open one](https://github.com/wkoutre/traveler/issues/new/choose) for a bug or an idea. Only the maintainer's account can open pull requests here, but the code is MIT licensed, so you can fork it. [AGENTS.md](AGENTS.md) explains how the code is laid out and what is easy to get wrong; it is written for coding agents and reads fine for people.

## Build and test

There is no build step and the extension has no dependencies. Node 22 runs the tests.

```sh
npm test                           # unit tests
cd e2e && npm ci && node run.mjs   # browser tests, in a throwaway Chrome profile
```

To run your copy, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension/` folder.

## Pull requests

- Add the failing case as a test in the same pull request as its fix.
- The title is the line people read in the changelog, so write it for someone who uses Traveler. AGENTS.md says how to reword it or leave a change out when merging.
- Never bump the version or add a CHANGELOG file. Merging to `main` releases a change to the extension by itself.
- A new permission needs its reason in `tests/catalog.test.js` and STORE_LISTING.md.
- CI runs the tests and [zizmor](https://github.com/zizmorcore/zizmor) on every pull request. Actions are pinned to full commit SHAs, and Dependabot proposes updates after a week's cooldown.

## License

By contributing you agree your work is released under the [MIT license](LICENSE).
