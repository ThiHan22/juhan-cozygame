# Phase 5.7.0B.1 · World Studio initialization hotfix

The permanent launcher reused a server instance that started before the global editor update. That instance read the updated HTML and main script from disk while keeping its older list of allowed editor files and area routes. At port 4431, the updated HTML requested `/area-editor.js`. The old process returned a JSON 404 and Chrome refused to run it as JavaScript. `studio.js` then raised `StudioAreaEditor is not defined` before populating the area menu, library or canvas. Both the HTML and 404 response used `Cache-Control: no-store`. The earlier isolated review server had started from the updated files.

The launcher compares the running process’s revision with the project’s current revision and restarts an outdated instance after confirming its identity. The server serves the dashboard, its declared dependencies and the shared game entry and startup scripts from the same snapshot. It checks the declared startup files before switching releases. A browser startup failure now names the missing dependency and updates the status.

## Permanent access

Use the installed Sweet Home World Studio macOS app, or run this command from the game repository.

```sh
node dev/world-studio/manage.cjs open
```

The editor is at [127.0.0.1:4431](http://127.0.0.1:4431/). Its isolated playable origin is [127.0.0.1:4432](http://127.0.0.1:4432/). The hotfix keeps the same project store and browser origins.

## Verification

- Reproduced the 404 and browser console error at the permanent URL. Ran the installed macOS launcher, observed the PID and instance change, and confirmed that `/area-editor.js` and the Farmyard session endpoint returned HTTP 200.
- Hard-refreshed with cache disabled in Chrome. Checked nonblank canvas pixels, all eight areas, asset cards and thumbnails where provided, the object inspector, building and vegetation scaling, undo/redo, Background Manager, Enhanced controls and Play Draft. The successful run captured zero failed requests or runtime exceptions.
- Simulated the missing script in a separate browser context and checked the reported startup failure. The save and reload check wrote only to a temporary store.
- All **246/246** tests passed with the browser tests enabled. The 241-test baseline remains intact. The permanent store and published map received no test writes.

The browser regression uses Playwright and a running Studio. Set `STUDIO_BROWSER_URL` for the read-only startup check and make Playwright resolvable to Node. Set `STUDIO_BROWSER_FIXTURE_URL` to an empty disposable Studio on another port to enable the save-and-load check. `STUDIO_BROWSER_EXECUTABLE` can point to an installed Chromium browser.

## Changed files

- Launcher and server · `dev/world-studio/manage.cjs`, `server.cjs`, `release.cjs`
- Browser startup · `dev/world-studio/studio.js`
- Tests · `tests/world-studio-browser.cjs`, `tests/world-studio-release.cjs`
- Documentation · `README.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `docs/PHASE_5_7_0A_WORLD_STUDIO.md` and this report
