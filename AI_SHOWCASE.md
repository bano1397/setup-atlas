# AI workflow showcase

Team and player results computed from the licensed GRID data are described here without their figures. The figures can be shown to judges.

How Setup Atlas was built with AI agents, written from a dated log kept during the build. Everything here happened, including the mistakes. The prompts given to JetBrains Air are in [docs/AIR_PROMPTS.md](docs/AIR_PROMPTS.md).

## Tools

| Tool | Role |
|---|---|
| **JetBrains Air** (standalone Air app, signed in with the hackathon JetBrains account), agent Codex / GPT 6.1 Sol Low, "Full" mode | Implemented the features below from written specs |
| **WebStorm 2026.3** (All Products Pack, hackathon licence) | Project, Git, `.idea` settings |
| **Claude Code** (Anthropic) | Research, the first pipeline, writing the Air prompts, reviewing every Air change, running tests and browser checks |

The workflow: write a precise spec, let Air implement it, then review the diff, re-run every test suite, and check the result in a real browser on real data. When the result was wrong or weak, write a follow-up with the evidence and send it back to Air.

## One rule for every prompt: licensed data stays local

We kept raw GRID data away from the coding agents. JetBrains Air was instructed:

> Never open, read or print anything under grid-data/ or setup-atlas/derived/ (licensed data); use only synthetic data in tests.

Its diffs touched only source, test and demo files. Claude Code ran the local scripts and checked the local app, so it saw derived results, but was not given raw event files to read.

## The sessions

### Before Air: the pipeline (Claude Code)

- Replays GRID feeds into games, rounds and team sides; joins ability positions from the supplement; clusters placements per team, map and ability.
- **Bug caught early:** ability events carry a game id that does not match the round's game, so every round key was empty and every denominator was 0. Fixed by tracking the current game from `series-started-game`.
- **Bug caught by an assertion:** the first full build failed "numerator rounds must be a subset of the denominator". One cast was tagged as defence in a round where its team was recorded as attacking. The round's recorded side is now the source of truth.

### Air 1: the two-game evidence rule

- **Spec:** a team-map needs 8+ defence rounds **and** rounds from 2+ different games.
- **Air:** added `MIN_GAMES`, the combined rule, `minGames` in the index and a pytest.
- **Review:** correct; it counts distinct (series, game) pairs. 22 tests passed.

### Air 2: player and date filters

- **Air:** round dates in the build, a pure `filters.ts` with tests, and Player / From / To controls.
- **Review:** the logic was right (the player filter changes n, never N). **Gap found:** with a date range set, the "2+ games" check still counted games outside the range.
- **Player list:** often only one name. Not a bug: these abilities belong to sentinel agents, usually one player per team.

### Air 3: most repeated setup, and the date-filter gap

- **Air:** `setups.ts` plus a card under the headline, and the date-filter fix.
- **Review on real data:** the card worked but was weak. Air matched each round's *exact full set* of hotspots, which rarely repeats. A local count over every team-map with enough evidence showed that pair matching would find a repeated setup far more often than exact sets. On the team-map we inspected, the card showed a setup seen in only a handful of rounds, and its label repeated one ability name for two different spots.

### Air 4: pairs and rank labels (follow-up written from that evidence)

- **Air:** switched to pair counting and labelled each item "ability #rank", where the number is its rank by round count.
- **Result:** on the same team-map, the setup's round count rose clearly, and the two spots had different rank labels.

### Air 5: synthetic demo dataset

- **Why:** the licence forbids republishing the GRID data, and I chose to keep real results out of the public repo as well, so it needs invented data to run.
- **Air:** a seeded generator with fictional teams, players and maps in the real JSON format, a CLI command, tests, a `/data` → `/demo` fallback and a "Demo data" banner.
- **Review:** no real team, player or map names in the output; the production build keeps the demo and still strips licensed data.
- **Bug found in the browser (fixed by Claude Code):** the Vite dev server answers a missing `/data/index.json` with `index.html` and HTTP 200, so the 404-only fallback never fired. The fix also falls back when the response is not JSON, with a new test.

### Air 6: making the demo believable (follow-up)

- **Problems seen in the browser:** all hotspots in one clump at the edge of the map, a fake-looking 12/12 (100%), an empty screen on load, and a footer with no number.
- **Air:** fixed all four. It asked permission before editing a test outside the stated scope, and it was approved.
- **Review:** that test edit did not land. The test still assumed 2 games, so the subset check failed. The generator was correct; Claude Code rewrote the test line to compute the expected rounds from the game count.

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

### After Air: the audit round (Claude Code, 28 December)

Ten review agents each checked one area of a clean copy: a fresh-clone run, the pipeline, the web logic, design, accessibility, licence, docs, requirements, a skeptical judge, and test quality. They only reported; the fixes were made and re-tested afterwards.

- **Planted bugs:** one agent broke the code 15 times on purpose. The tests caught only 5. The missing cases now have tests.
- **Voided rounds:** GRID can void a round or an ability use after the fact. The pipeline ignored that and could count a round that never stood. It now drops exactly the voided events.
- **The "2+ games" rule** could count games the wrong way under a date filter. Every game now carries its own round count.
- **A slow network answer** for one team could replace the team the user had since opened.
- **A new end-to-end test** found that one hotspot's aim cone was blocking clicks on its neighbour.
- **Added:** the match brief, grid references, and a demo dataset that runs through the real clustering code.

A second round of five reviewers checked the fixes. It found advice that was wrong for some abilities (Vyse's wall rises behind the player and cannot be broken), a missing agent (Veto), demo rounds that could not happen in VALORANT, and a brief that led with an old habit after a team had changed. All four were fixed, and the last one became the "Habit change" note. One reviewer planted 41 bugs and the tests missed 19, so tests were added for each. In a final run with new bugs added, every planted bug that could change a result was caught (46 of 46).

### Air 8: a way straight to the main idea (29 December)

- **Problem seen on the live demo:** it opens on Demo Comets, which has no habit change, so a visitor could miss the most useful feature.
- **Air:** a demo-only link in the top bar, "See a team that changed its habit", with 2 Playwright tests that also cover keyboard, print and phone width.
- **Review:** the change matched the spec. Every suite was re-run (37 pytest, 45 Vitest, 27 Playwright), and a check on the local real-data build confirmed that the link never appears there.

## What worked

- **Specs with acceptance commands.** Every prompt ended with the exact test commands. Air ran them and reported results, which were then re-run independently.
- **Reviewing on real data, not just tests.** Two of the biggest issues (exact-set matching, the dev-server fallback) passed every unit test. They showed up only when the feature was used on the full dataset or in a browser.
- **Evidence in follow-ups.** A count comparing the two matching methods across the whole local dataset made the fix obvious.

## What the agent got wrong

| Issue | How it was caught | Fixed by |
|---|---|---|
| Date filter still counted games outside the range | Code review | Air (session 3) |
| Exact-set matching gave weak, rare results | Count on real data | Air (session 4) |
| Duplicate labels (the same ability name twice) | Browser | Air (session 4) |
| Demo fallback broken in the dev server | Browser | Claude Code, with a new test |
| Demo hotspots off the map, 100% numbers | Browser | Air (session 6) |
| Approved test edit did not land | Re-running pytest | Claude Code |

## Numbers

- Full build: 817 series in about 6 minutes on a MacBook Air (4 processes).
- Tests: 37 pytest, 45 Vitest, 27 Playwright, all passing at the time of writing.
