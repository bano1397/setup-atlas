# AI workflow showcase

Results computed from the licensed GRID data are described here without their figures, because the licence does not allow publishing them. The figures are in the local build log and can be shown to judges.

How Setup Atlas was built with AI agents, written from a dated log kept during the build. Everything here happened; nothing is estimated or invented.

## Tools

| Tool | Role |
|---|---|
| **JetBrains Air** (standalone Air app, signed in with the hackathon JetBrains account), agent Codex / GPT 6.1 Sol Low, "Full" mode | Implemented the features below from written specs |
| **WebStorm 2026.3** (All Products Pack, hackathon licence) | Project, Git, `.idea` settings |
| **Claude Code** (Anthropic) | Research, the first pipeline, writing the Air prompts, reviewing every Air change, running tests and browser checks |

The workflow: write a precise spec, let Air implement it, then review the diff, re-run every test suite, and check the result in a real browser on real data. When the result was wrong or weak, write a follow-up with the evidence and send it back to Air.

## One rule for every prompt: licensed data stays local

The GRID data may not go to third-party services. Every Air prompt began with:

> Never open, read or print anything under grid-data/ or setup-atlas/derived/ (licensed data); use only synthetic data in tests.

Air respected this in all seven sessions; each change was checked to touch only source and test files. Claude Code worked under the same rule: it only ever saw counts and aggregates printed by local scripts, never raw event lines.

## The sessions

### Before Air: the pipeline (Claude Code)

- Replays GRID feeds into games, rounds and team sides; joins ability positions from the supplement; clusters placements per team, map and ability.
- **Bug caught early:** ability events carry a game id that does not match the round's game, so every round key was empty and every denominator was 0. Fixed by tracking the current game from `series-started-game`.
- **Bug caught by an assertion:** the first full build failed "numerator rounds must be a subset of the denominator". One cast out of 135,529 was tagged as defence in a round where its team was recorded as attacking. The round's recorded side is now the source of truth.

### Air 1: the two-game evidence rule

- **Spec:** a team-map needs 8+ defence rounds **and** rounds from 2+ different games.
- **Air:** added `MIN_GAMES`, the combined rule, `minGames` in the index and a pytest.
- **Review:** correct; it counts distinct (series, game) pairs. 22 tests passed.

### Air 2: player and date filters

- **Air:** round dates in the build, a pure `filters.ts` with tests, and Player / From / To controls.
- **Review:** the logic was right (the player filter changes n, never N). **Gap found:** with a date range set, the "2+ games" check still counted games outside the range.
- **Real-data check:** the Player list usually has one name. Not a bug: these abilities belong to sentinel agents, usually one player per team (most team-maps show a single player).

### Air 3: most repeated setup, and the date-filter gap

- **Air:** `setups.ts` plus a card under the headline, and the date-filter fix.
- **Review on real data:** the card worked but was weak. Air matched each round's *exact full set* of hotspots, which rarely repeats. A local count over every team-map with enough evidence showed that pair matching would find a repeated setup far more often than exact sets. On the team-map we inspected, the card showed a setup seen in only a handful of rounds, and its label repeated one ability name for two different spots.

### Air 4: pairs and rank labels (follow-up written from that evidence)

- **Air:** switched to pair counting and labelled each item "ability #rank", matching the map numbers.
- **Result:** on the same team-map, the setup's round count rose about fivefold, and the two spots are now told apart by their map numbers.

### Air 5: synthetic demo dataset

- **Why:** the licence forbids publishing the data or anything derived from it, so the public repo needs invented data to run.
- **Air:** a seeded generator with fictional teams, players and maps in the real JSON format, a CLI command, tests, a `/data` → `/demo` fallback and a "Demo data" banner.
- **Review:** no real team, player or map names in the output; the production build keeps the demo and still strips licensed data.
- **Bug found in the browser (fixed by hand):** the Vite dev server answers a missing `/data/index.json` with `index.html` and HTTP 200, so the 404-only fallback never fired. The fix also falls back when the response is not JSON, with a new test.

### Air 6: making the demo believable (follow-up)

- **Problems seen in the browser:** all hotspots in one clump at the edge of the map, a fake-looking 12/12 (100%), an empty screen on load, and a footer with no number.
- **Air:** fixed all four. It asked permission before editing a test outside the stated scope, and it was approved.
- **Review:** that test edit did not land. The test still assumed 2 games, so the subset check failed. The generator was correct; the test line was rewritten by hand to compute the expected rounds from the game count.

### Air 7: Playwright end-to-end tests

- **Spec:** Chromium against the production build, which never contains licensed data, so the tests always run on the demo.
- **Air:** 7 tests:
  - banner and first team on load
  - evidence rows equal n
  - setup card selects a hotspot
  - filters never raise n or change N
  - date range with no games shows an empty state
  - under-minimum warning
  - keyboard Tab and Enter
- Every test also fails on any console error.
- **Review:** re-run, 7 passed in 2.5 s. The assertions check behaviour, not just page loads.

## What worked

- **Specs with acceptance commands.** Every prompt ended with the exact test commands. Air ran them and reported results, which were then re-run independently.
- **Reviewing on real data, not just tests.** Two of the biggest issues (exact-set matching, the dev-server fallback) passed every unit test. They showed up only when the feature was used on the full dataset or in a browser.
- **Evidence in follow-ups.** A count comparing the two matching methods across the whole local dataset made the fix obvious.

## What the agent got wrong

| Issue | How it was caught | Fixed by |
|---|---|---|
| Date filter still counted games outside the range | Code review | Air (session 3) |
| Exact-set matching gave weak, rare results | Count on real data | Air (session 4) |
| Duplicate labels ("Razorvine + Razorvine") | Browser | Air (session 4) |
| Demo fallback broken in the dev server | Browser | Hand fix + test |
| Demo hotspots off the map, 100% numbers | Browser | Air (session 6) |
| Approved test edit did not land | Re-running pytest | Hand fix |

## Numbers

- Full build: 817 series, 1,340,874 ability uses, 135,528 of 135,529 placeable defence casts joined to a position, about 13 minutes on a MacBook Air.
- Tests: 23 pytest, 26 Vitest, 7 Playwright, all passing at the time of writing.
