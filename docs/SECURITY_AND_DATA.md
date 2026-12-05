# Security and data handling

## Licensed GRID data

The hackathon data is licensed for use during the hackathon only; it may not be redistributed, and neither may anything derived from it.

- **Never committed.** `.gitignore` blocks `*.zst`, `*.jsonl`, `derived/` and `web/public/data` (a symlink to `derived/`).
- **Never shipped.** The Vite build plugin `stripLicensedData` deletes `dist/data` after every production build.
- **Never sent anywhere.** The pipeline and web app make no network requests beyond loading their own files. There is no backend, analytics or tracking.
- **AI agents never saw it.** Every JetBrains Air prompt forbade reading `grid-data/` and `derived/`, and the resulting changes were checked. Claude Code saw only counts and aggregates printed by local scripts.
- **Public material is synthetic.** Screenshots in this repo and all automated tests use the demo dataset.

## Application security

- Static app with no login, no user input stored and no server.
- Data files are parsed with `JSON.parse`; nothing is evaluated.
- Team and map names are passed through `encodeURIComponent` before use in file paths.
- React escapes all text output; no `dangerouslySetInnerHTML`.
- No secrets, API keys or `.env` files are used or committed.

## Dependencies

- Pipeline: Python standard library only (pytest for tests).
- Web: Vite, React, TypeScript; Vitest, Testing Library and Playwright for tests.
