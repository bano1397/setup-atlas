# Testing

All tests run locally with no paid service, and none of them needs GRID data.

| Suite | Command | Count | Runs on |
|---|---|---|---|
| Pipeline (pytest) | `cd pipeline && uv run --python 3.14 pytest` | 37 | Hand-made synthetic feeds, one full build from files, the demo generator |
| Web unit (Vitest) | `cd web && npm test` | 45 | Synthetic objects |
| End-to-end (Playwright, Chrome) | `cd web && npm run e2e` | 27 | Production build, synthetic demo |
| Types | `cd web && npx tsc -b` | n/a | |

Results last run on 29 Dec 2026: all passing.

## What is covered

**Pipeline**
- Feed replay: games, rounds, sides, feed restarts, rolled-back games, voided rounds (replayed or not) and voided ability uses.
- A full build from compressed files: invalid sessions excluded, the round side wins over the cast's own label, the right opponent, exact cluster centre, exact n and N.
- Evidence rule: 8+ defence rounds and 2+ games; games without defence rounds do not count.
- Clear errors for a wrong path or a team name with no matches, without overwriting an earlier build.
- Position choice by quality, clustering, aim direction, map outline.
- Demo: deterministic, consistent, and identical to the committed files.

**Web**
- Sample threshold, evidence levels at the boundary, headline wording, share never above 100%.
- Filters: inclusive dates, player changes n but not N, games counted correctly, hotspots re-sorted.
- Setup pairs, habit change, match brief habits and partners, grid references.
- Data loading: demo fallback, server errors, and production builds never asking for licensed data.

**End-to-end** (every test also fails on any console error)
- Headline, map label, grid cell, panel and evidence rows all agree.
- The setup card highlights exactly the two hotspots it names, even when filters hid them.
- Thin samples show no percentage, setup or brief.
- Empty and reversed dates are explained; filters clear.
- A slow answer for an old team never replaces the current one.
- Keyboard: Tab, Enter, Escape with focus return, arrow keys on map tabs. Teams stay reachable at 200% zoom size.

## Checked on the live demo site

- 29 Dec 2026, before the habit-change link was added: the 25 Playwright tests at that time pass in Chrome against the published address, and no `data/` folder is served.

## Checked on the real GRID data (local only)

- Full build of 817 series (28 Dec 2026): every n equals its evidence rows and never exceeds N.
- 274 team-map pages opened in the browser: no errors, headline and top hotspot agree, no hotspot outside the map.

## Not tested

- Browsers other than Chrome, and Windows or Linux.
- Screen readers (roles, names and keyboard use are tested; announcements are not).
- Phone-size screens beyond a basic layout check.
