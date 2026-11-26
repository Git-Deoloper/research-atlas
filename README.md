# Research Atlas

**Keep your sources. Show your reasoning.**

A local browser workspace for connecting research questions, sources, claims, counter-evidence, and open questions. Organize a literature review, investigate a product decision, or keep an AI-assisted research session grounded in sources you can actually inspect.

No account, API key, subscription, runtime dependency, or automatic upload is required. Research Atlas organizes evidence you enter; it does not search the web, read linked pages, call a model, or verify that a claim is true.

## What works

- **Evidence map:** write claims and link sources as supporting evidence, counter-evidence, or context. Add your reasoning for each link.
- **Source library:** keep titles, original URLs, and notes. Source links open only when you choose them.
- **Explicit review:** distinguish claims needing review from claims you have reviewed. Changing a claim or its evidence reopens it for review.
- **Open questions:** record missing evidence and next checks, then mark them complete.
- **Search and filters:** find claims by their text, evidence notes, or linked source titles; show unlinked, challenged, or reviewed claims.
- **Portable exports:** download a JSON workspace or a Markdown report with numbered source references, evidence stances, and open questions.
- **Optional device storage:** choose **Save on device** to retain one workspace in your browser. Editing does not automatically overwrite that saved copy.
- **Responsive interface:** desktop and narrow-screen layouts, semantic controls, native dialogs, keyboard access, and reduced-motion styling.

The included example is a **fictional research exercise**, visibly labeled in the interface, exported data, and report. Its imagined interviews and time log are not real academic sources.

## Quick start

Requires Node.js 22 or later. There are no npm package dependencies.

```bash
git clone https://github.com/Git-Deoloper/research-atlas.git
cd research-atlas
npm ci --ignore-scripts
npm run dev
```

Open **http://127.0.0.1:4173**. The development server binds to loopback only.

To use another port:

```bash
PORT=4180 npm run dev
```

On PowerShell, set `$env:PORT = '4180'` before running `npm run dev`.

## A useful first session

1. Explore the labeled example, then choose **New** or **Start fresh**.
2. Give the workspace a specific research question.
3. Add sources with attribution and notes you can verify.
4. Write a claim, choose **Connect a source**, and explain whether the source supports, challenges, or contextualizes it.
5. Capture what remains unknown in **Open questions**.
6. Export a report and a JSON backup. Choose **Save on device** if you want this browser to remember the workspace.

Click an evidence source title in a claim to edit that link. The source library holds the actual outgoing URLs. Removing a source removes its evidence links and marks affected claims as needing review.

## Data and privacy

All workspace processing happens in the browser. The application has no network client, telemetry, remote fonts, or cloud API. A static hosting provider can still receive normal connection metadata when it serves the app, and opening a source link visits that external site.

- The workspace remains in the current tab until you explicitly save it or export a file.
- **Save on device** writes one workspace to local storage. That storage is unencrypted, tied to a browser profile and origin, and can be cleared by browser settings or cleanup tools.
- **Forget saved copy** deletes the saved browser copy; it does not erase the workspace still open in the tab.
- JSON backups and Markdown reports are plain text. Review them before sharing and keep sensitive research outside public issues.
- Starting a new workspace or importing another one replaces the current tab after confirmation. The saved browser copy remains until you explicitly save again.

Limits: 200 sources, 200 claims, 200 questions, 10 source links per claim, and a 20 MB JSON import. Text field limits are enforced during both entry and import. Exported workspaces within these schema limits can be imported again, including long multilingual notes.

## Build and validation

```bash
npm run verify
```

This runs JavaScript syntax checks, Node tests, and a static build into `dist/`. Tests cover schema limits, cross-references, Unicode roundtrips, unsafe URLs, Markdown escaping, source deletion, storage denial, report citations, local-server boundaries, and interface control references.

The initial release was validated with these automated checks. **Full browser rendering and interaction QA was not available in the build environment.** Before a public launch, check desktop and mobile layouts in current Chrome, Firefox, and Safari; exercise dialogs, downloads, imports, storage denial, and keyboard navigation. See [the manual checklist](TESTING.md).

## Deploy

Serve `dist/` with any static HTTPS host. No database or environment secrets are needed. Paths are relative, so the app can be hosted at a project subpath. `_headers` contains security headers for hosts that support that convention; configure equivalent headers explicitly elsewhere.

The app does not install a service worker. Local use requires the local server; a hosted copy requires its files to be available to the browser. There is no account sync, collaboration backend, automatic citation extraction, PDF import, or autonomous research agent.

## Architecture

| File | Responsibility |
| --- | --- |
| `src/core.js` | Validated workspace model, evidence links, filters, report generation |
| `src/app.js` | Interface, dialogs, explicit persistence, file import/export |
| `styles.css` | Responsive visual system and print styles |
| `scripts/serve.mjs` | Restricted local static server |
| `scripts/build.mjs` | Static release packaging |
| `tests/` | Core behavior, HTTP boundaries, interface checks |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Useful contributions include reproducible interaction fixes, accessibility improvements, and additional export formats with roundtrip tests. Keep fictional example data clearly labeled.

## License

[MIT](LICENSE) © 2026 CantalopApps contributors.
