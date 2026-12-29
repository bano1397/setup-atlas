# Security and data handling

## Licensed GRID data

The hackathon data is licensed for use during the hackathon only, and it may not be redistributed. Section 4(b) of the licence allows showing results made from it to the judges and in hackathon demos, with only small excerpts. This project is stricter: the public site and repository contain no real results.

- **Never committed.** `.gitignore` blocks `*.zst`, `*.jsonl`, `derived/` and `web/public/data` (a symlink to `derived/`).
- **Never shipped.** The Vite build plugin `stripLicensedData` deletes `dist/data` after every production build, and production builds only request the demo files.
- **Never sent anywhere.** The pipeline and web app make no network requests beyond loading their own files. There is no backend, analytics or tracking.
- **AI agents and the data.** JetBrains Air was told not to read `grid-data/` or `derived/`, and its changes were reviewed. Claude Code ran local scripts and checked the local app, so it saw derived results and event field names, but was not given raw event files to read. The licence allows AI tools for building the project.
- **Public material is synthetic.** Screenshots in this repo and all automated tests use invented data.

## Application security

- Static app with no login, no user input stored and no server.
- Data files are parsed with `JSON.parse`; nothing is evaluated.
- Team and map names are passed through `encodeURIComponent` before use in file paths.
- React escapes all text output; no `dangerouslySetInnerHTML`.
- No secrets, API keys or `.env` files are used or committed.

## Dependencies

- Pipeline: Python standard library only (pytest for tests).
- Web: Vite, React, TypeScript; Vitest, jsdom, Oxlint and Playwright for checks.
