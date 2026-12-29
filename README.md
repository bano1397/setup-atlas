# Setup Atlas

**Evidence-first VALORANT utility scouting.** Setup Atlas turns GRID match feeds into a map of where a team places its defensive sentinel utility (trapwires, cyber cages, alarm bots, walls, sensors). Every claim carries its sample: *"from G2 in 13/22 defence rounds, across 2 games"*. When the sample is too small, it says so instead of showing a percentage.

Built by Shehar Bano for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 1 (VALORANT tactical scouting, utility placement and ability analysis).

**[Try the live demo](https://bano1397.github.io/setup-atlas/)** (invented demo data, no sign-in, runs in the browser). Start with **See a team that changed its habit** in the top bar.

![Setup Atlas running on the synthetic demo dataset](docs/images/demo-map.png)

![The app notices that the team changed its habit](docs/images/demo-shift.png)

![The one-page match brief for the same team](docs/images/demo-brief.png)

*Screenshots of the synthetic demo, Demo Tide on Quarry. The first and last are after pressing "Use only recent games". Teams, players and maps are invented.*

## The problem

Before a match, analysts scrub opponent VODs to learn where the opponent's sentinel sets up on defence. A heatmap can show where utility was used, but a coach also needs to know how often, in which rounds, and whether the sample is big enough to trust. Setup Atlas adds the round count and the sample behind each position.

## What it does

- **Hotspot map.** Each hotspot is a cluster of one ability's uses, labelled `n/N`: n distinct defence rounds with it, out of N defence rounds the team played on that map. Positions are where the caster stood, not where the utility landed. A neutral A1 to H8 grid gives every spot a name a coach can call out.
- **Evidence panel.** Click a hotspot to see every round behind the number: date, opponent, game, round and player.
- **Match brief.** One printable page with a team's top three habits on a map, what usually comes with each one, how often it appeared in the most recent game, and what to do about it. The advice lines are fixed rules per ability, not a model.
- **Minimum-sample rule.** A team-map needs at least 8 defence rounds from at least 2 different games. Below that, the app says "Not enough evidence" and shows no percentage, no setup and no brief.
- **Most repeated setup.** The pair of hotspots a team uses together most often, highlighted together on the map.
- **Habit change.** If the last two games differ clearly from the ones before, the app says so with both counts, and one click limits everything to recent games.
- **Filters.** Player, date range, utility type and minimum rounds. Dates change n and N; a player filter changes only n.
- **Self-scout.** Cloud9 GC is marked in the real build, and the brief switches to what to vary.
- **No game art.** Map outlines are drawn from recorded player positions, not Riot images.

## Run it

Requirements: Node 24.15+ (or 22.22.2+), and [uv](https://docs.astral.sh/uv/) for the Python pipeline (Python 3.14 is fetched by uv). Everything is free and runs offline after install.

### With the synthetic demo dataset (no GRID data needed)

From the repository root:

```bash
cd web
npm install
npm run dev
```

The app finds no local GRID build, falls back to `web/public/demo`, and shows an orange "Demo data" banner.

### With your own copy of the GRID data

The GRID data is licensed for the hackathon and is **not** in this repository. Clone the official starter repo linked on the hackathon's Resources page, then build locally from the repository root:

```bash
cd pipeline
uv run --python 3.14 python -m setup_atlas build --data /path/to/stl-hackathon-2026-grid-starter --out ../derived
ln -s ../../derived ../web/public/data   # once; both paths are git-ignored
```

On Windows, skip the link and use `--out ../web/public/data` instead (not tested). A full build over 817 series takes about 6 minutes on a MacBook Air (4 processes). Restart `npm run dev` and the app uses the real data. A production build (`npm run build`) always uses the demo and removes any copy of the licensed data from `dist/`. Your local `derived/` folder is not touched.

### Regenerate the demo dataset

From the repository root:

```bash
cd pipeline
uv run --python 3.14 python -m setup_atlas demo --out ../web/public/demo
```

## Tests

From the repository root:

```bash
(cd pipeline && uv run --python 3.14 pytest)   # 37 tests
(cd web && npm test)                           # 45 unit tests
(cd web && npm run e2e)                        # 27 end-to-end tests on the production demo build
```

The end-to-end tests use your installed Google Chrome. Without Chrome, run `npx playwright install chromium` in `web/` and set `PW_CHANNEL=chromium`.

See [docs/TESTING.md](docs/TESTING.md) for what each suite covers.

## How it works

```
GRID feed (.jsonl.zst) ─┐
                        ├─ replay: games, rounds, team sides, ability uses
ability supplement ─────┘        │
                                 ├─ join positions on grid_event_id
                                 ├─ keep placeable utility on defence (round side is the source of truth)
                                 ├─ cluster per team, map, ability (5 m radius)
                                 └─ derived/*.json  ──►  React + SVG web app
```

- Python standard library only (`compression.zstd` streams the files, nothing is decompressed to disk).
- The build asserts that every hotspot's rounds are a subset of the team's defence rounds.
- Web: Vite, React, TypeScript, SVG. No map images, no tracking, no backend.

More detail: [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md).

## Data and licence compliance

- No GRID file, extract, or team or player result is committed. `.gitignore` blocks `*.zst`, `*.jsonl`, `derived/` and `web/public/data`, and the production build deletes `dist/data`.
- All images in this repo show the synthetic demo dataset.
- See [docs/SECURITY_AND_DATA.md](docs/SECURITY_AND_DATA.md).

## Built with JetBrains

Developed with WebStorm 2026.3, JetBrains Air and Claude Code. Claude Code wrote the first pipeline, drafted the Air prompts and reviewed every change. Eight Air sessions built the two-game evidence rule, the filters, the setup card, the first demo dataset, the first Playwright suite and the demo's habit-change link. The full story, including what the agents got wrong, is in [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

## Licence

Code: MIT, see [LICENSE](LICENSE). The GRID data is not covered by this licence and is not included.

VALORANT is a trademark of Riot Games. Cloud9 is a trademark of Cloud9 Esports. JetBrains is a trademark of JetBrains s.r.o. This project is not endorsed by any of them, or by GRID.
