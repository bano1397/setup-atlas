# Prompts given to JetBrains Air

These are the prompts for Air sessions 2 to 7 (5 December 2026) and 8 (29 December 2026). Claude Code drafted them; Shehar Bano ran them in JetBrains Air and approved the changes. They are unedited except for two details from licensed data, marked [figure removed] and [example removed]. Session 1's prompt was not kept. Some details changed later: see [AI_SHOWCASE.md](../AI_SHOWCASE.md).

## Session 2: Player and date filters

```text
Feature: player and date filters for Setup Atlas. Never open, read or print anything under grid-data/ or setup-atlas/derived/ (licensed data); use only synthetic data in tests.

1) Pipeline (setup-atlas/pipeline/setup_atlas/build.py): for each team map, also write "defenceRoundDates": a sorted list with one "YYYY-MM-DD" date per defence round (the game's started_at date), so the web app can recompute denominators for a date range. Add a pytest with a synthetic example.

2) Web (setup-atlas/web/src): add to the controls in App.tsx a "Player" select (all players found in the current map's hotspot evidence, plus "All") and "From"/"To" date inputs. Put the filtering logic as pure functions in a new src/filters.ts: given a hotspot and the filters, keep only evidence rows inside the date range that include the player; the hotspot's numerator becomes the number of kept rows; the denominator becomes the count of defenceRoundDates inside the date range (the player filter does not change the denominator). Hide hotspots with 0 kept rows. The headline, the n/N labels and the evidence panel must use the filtered numbers, and the existing minimum-sample rule must still apply to the filtered denominator. Add Vitest tests in src/filters.test.ts.

3) Run: cd setup-atlas/pipeline && uv run --python 3.14 pytest, and cd setup-atlas/web && npx vitest run && npx tsc -b. All must pass.
```

## Session 3: Most repeated setup

```text
Feature: "most repeated setup" + a date-filter fix for Setup Atlas. Web only: change files under setup-atlas/web/src only. Never open, read or print anything under grid-data/ or setup-atlas/derived/ (licensed data); use only synthetic data in tests.

1) Fix in src/filters.ts: when a From or To date is set, the filtered TeamMap's "maps" value must be recomputed as the number of distinct (series, game) pairs among the kept evidence rows of all kept hotspots (this is stricter, which is safe). With no date filter, keep the original "maps" value. Add Vitest tests.

2) New pure function in a new src/setups.ts: mostRepeatedSetup(tm: TeamMap). Group evidence rows from all hotspots by round key (series + game + round). For each round, take the set of hotspot ids used in it. Count how often each set of 2 or more hotspots appears across rounds, and return the most frequent one with its hotspot ids, its round count and tm.defenceRounds as the denominator (ties: more hotspots first, then lower ids). Return null if no set of 2+ hotspots appears in at least 2 rounds. Add Vitest tests in src/setups.test.ts.

3) In App.tsx, under the headline, show a small card: "Most repeated setup: <ability A> + <ability B> ... in n/N defence rounds", using the filtered TeamMap (so the player and date filters apply). Clicking it selects the first hotspot of the setup on the map. Show nothing if the function returns null. Use the existing CSS style; add a few lines to index.css if needed.

4) Run: cd setup-atlas/web && npx vitest run && npx tsc -b. All must pass.
```

## Session 4: Count pairs instead of full sets

```text
Follow-up on mostRepeatedSetup (setup-atlas/web/src only; never open grid-data/ or setup-atlas/derived/).

Problem found on real data: counting the exact full set of hotspots per round rarely repeats, so the card often shows weak results like [figure removed]. Change mostRepeatedSetup to count PAIRS of hotspots instead: for each round, every pair of distinct hotspot ids used in that round counts once for that round. Return the pair seen in the most rounds (ties: lower ids first), only if it appears in at least 2 rounds, else null. Keep the same return shape.

Also, when two hotspots in the card share an ability name, the label is ambiguous ([example removed]). Label each item as "<ability name> #<rank>", where rank is the hotspot's 1-based position in the map's hotspot list, matching the number shown on the map if one is shown.

Update src/setups.test.ts accordingly. Run: cd setup-atlas/web && npx vitest run && npx tsc -b.
```

## Session 5: Synthetic demo dataset

```text
Feature: synthetic demo dataset so the public repo runs without the licensed GRID data. Never open, read or print anything under grid-data/ or setup-atlas/derived/. Do not use real team, player or map names, and do not copy real map layouts.

1) New script setup-atlas/pipeline/setup_atlas/demo.py, run as: cd setup-atlas/pipeline && uv run --python 3.14 python -m setup_atlas demo --out ../web/public/demo
   - Deterministic (fixed random seed), Python stdlib only.
   - Writes exactly the same JSON shapes the real build writes (index.json, maps/<map>.json, teams/<id>.json), matching web/src/types.ts, including defenceRoundDates, minGames and the evidence rows.
   - 4 fictional teams (e.g. "Demo Falcons", "Demo Tide"...), 5 fictional players each, 2 fictional maps (e.g. "demo-harbor", "demo-quarry") with simple made-up outlines built from rectangles.
   - Use the real ability ids from catalog.py. Make the stats internally consistent: every hotspot's rounds <= its map's defenceRounds, evidence rows count == rounds, evidence round keys are a subset of the defence rounds, and dates fall inside defenceRoundDates. Include one team-map below the 8-round minimum so the warning state is visible.
   - index.json must include "demo": true.
   - Hook it into __main__.py / build.py's CLI as the "demo" command.
   - Add pytest tests for the consistency rules and determinism (same output twice).

2) Web: in src/data.ts, load from /data first; if /data/index.json is missing, load from /demo instead. When the index has "demo": true, show a clear banner at the top of the app: "Demo data: synthetic teams and maps, not real matches." Add a Vitest test for the fallback.

3) Commit-safe: web/public/demo must NOT be git-ignored (check setup-atlas/.gitignore), and the vite stripLicensedData plugin must keep dist/demo.

4) Run the demo command, then: cd setup-atlas/pipeline && uv run --python 3.14 pytest, and cd setup-atlas/web && npx vitest run && npx tsc -b && npx vite build. All must pass.
```

## Session 6: Demo follow-up

```text
Follow-up on the demo dataset (setup-atlas/pipeline/setup_atlas/demo.py and setup-atlas/web/src only; never open grid-data/ or setup-atlas/derived/). Problems seen in the browser:

1) All demo hotspots sit in one clump at the bottom-left edge of the map, outside the outline, and their labels overlap. Place hotspots inside the outline rectangles, spread across at least 3 different areas of each map, at least 800 units apart.
2) The numbers look fake: the top hotspot is 12/12 (100%). Make them realistic: 20 to 40 defence rounds per team-map over 3 to 6 games, top hotspot around 40 to 70%, others falling off to 10 to 30%. Keep one team-map below the 8-round minimum.
3) When the default team (Cloud9 GC) is not in the index, App.tsx must select the first team so the map is not empty on load.
4) The sidebar footer shows "series · rule..." with no number in demo mode. Write build meta into the demo index.json (series count etc.) like the real build, or hide the count when it is missing.

Regenerate with: cd setup-atlas/pipeline && uv run --python 3.14 python -m setup_atlas demo --out ../web/public/demo. Then run pytest, and cd setup-atlas/web && npx vitest run && npx tsc -b. All must pass.
```

## Session 7: Playwright tests

```text
Feature: Playwright end-to-end tests for Setup Atlas. Work only in setup-atlas/web. Never open, read or print anything under grid-data/ or setup-atlas/derived/, and never touch web/public/data. Tests must run on the synthetic demo data only.

1) Add setup-atlas/web/playwright.config.ts: Chromium only, testDir "e2e", webServer runs "npm run build && npx vite preview --port 4179 --strictPort" (the production build strips licensed data, so it always serves the demo), baseURL http://localhost:4179, reuseExistingServer false. Add an npm script "e2e": "playwright test". Make sure Vitest does not pick up e2e/ files (exclude it in vite.config.ts test settings).

2) Add e2e/atlas.spec.ts with these tests, using accessible roles/labels where possible:
   - Loads in demo mode: the "Demo data: synthetic teams and maps, not real matches." banner is visible, the first team is selected, and the map shows at least one hotspot label in the form "n/N".
   - Evidence panel: clicking the top hotspot opens the evidence panel; the number of evidence table rows equals n from its "n/N" label.
   - Most repeated setup card is visible and clicking it selects a hotspot (evidence panel opens).
   - Player filter: choosing a player never increases any hotspot's n, and N stays the same.
   - Date filter: setting From to a date after all demo dates shows an empty state or no hotspots, with no crash.
   - Under-minimum warning: the team-map that is below the 8-round minimum shows the warning headline style.
   - Keyboard: a hotspot can be focused with Tab and opened with Enter.
   - No console errors during the run.

3) Run: cd setup-atlas/web && npx playwright test. All tests must pass. Do not install any paid service; use the already installed Chromium.
```

## Session 8: Habit-change link in the demo

```text
Feature: a small link in the demo banner that opens the habit-change example. Work only in setup-atlas/web. Never open, read or print anything under grid-data/ or setup-atlas/derived/ or setup-atlas/web/public/data (licensed data). Do not commit.

Why: the demo opens on Demo Comets, which has no "Habit change" note, so a visitor can miss the most useful feature. Demo Tide on Quarry shows it.

1) src/App.tsx: when index.value.demo is true, show a button with class "link" next to the demo banner text: "See a team that changed its habit". Put it in the same visible bar, but outside the element with role="status", so the status text stays exactly "Demo data: synthetic teams and maps, not real matches."
2) Clicking it must select the team named "Demo Tide" and the map "quarry", switch to the map view, clear all filters (also when Demo Tide is already selected), clear any selected hotspot, and clear the team search. Do not hard-code a team id. If no team has that name, do not show the button.
3) The button must never appear with real data. Keep it readable on the orange bar, usable by keyboard, hidden in print, and without sideways scrolling at 390 px width. Keep existing behaviour and style; add a few lines to src/index.css if needed.
4) Add Playwright tests in e2e/atlas.spec.ts: (a) from first load, clicking it shows Demo Tide, the Quarry tab selected and the "Habit change" note; (b) it also works from the match brief of Demo Tide with a From date set: the map view returns and the From date is empty.
5) Run: cd setup-atlas/web && npx vitest run && npx tsc -b && npm run e2e. All must pass.
```
