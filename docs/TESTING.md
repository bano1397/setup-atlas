# Testing

All tests run locally on a MacBook Air with no network access and no paid service.

| Suite | Command | Count | Runs on |
|---|---|---|---|
| Pipeline (pytest) | `cd pipeline && uv run --python 3.14 pytest` | 23 | Hand-made synthetic feeds and the demo generator |
| Web unit (Vitest) | `cd web && npx vitest run` | 26 | Synthetic objects |
| End-to-end (Playwright, Chromium) | `cd web && npx playwright test` | 7 | Production build, synthetic demo dataset |
| Types | `cd web && npx tsc -b` | n/a | |

Results last run on 5 Dec 2026: all passing.

## What is covered

**Pipeline**
- Feed replay: games, round numbers, team sides, rollbacks, feed restarts.
- Supplement position choice by quality flag.
- Clustering: distinct-round counting (two casts in one round count once), determinism, aim direction.
- Map outline from position density.
- Build rule: enough evidence needs 8+ defence rounds and 2+ games; round dates written per round.
- Demo generator: deterministic output, every hotspot's rounds inside its team's defence rounds, evidence rows equal to the round count, one team-map under the minimum.

**Web**
- Evidence rules: sample threshold, share never above 100% (throws), evidence level, headline wording.
- Filters: inclusive dates, player filter changes n but not N, filtered game count.
- Most repeated setup: pair counting once per round, ties, null when nothing repeats.
- Data loading: falls back to the demo on a 404 and when a dev server answers with HTML.

**End-to-end**
- Demo banner and first team on load; hotspots labelled n/N.
- Evidence table rows equal n for the top hotspot.
- Setup card selects a hotspot.
- Every player filter keeps n the same or lower and N unchanged.
- Date range with no games shows an empty state.
- Under-minimum team-map shows the warning headline.
- Keyboard: Tab to a hotspot, Enter opens it.
- Any console or page error fails the test.

## Checked on the real GRID data (local only)

- Full build of 817 series: 135,528 of 135,529 placeable defence casts joined; the numerator-subset assertion passes; 1 cast dropped for a side mismatch.
- The UI was checked in a browser on several teams and maps; no console errors.

## Not tested

- Browsers other than Chromium.
- Screen readers (keyboard access is tested; announcements are not).
- Very small screens below 760 px wide (layout exists, not tested).
- Hosting: the app has only been run locally.
