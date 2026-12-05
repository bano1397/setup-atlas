# Setup Atlas

**Evidence-first VALORANT utility scouting.** Setup Atlas turns GRID match feeds into a map of where a team places its defensive sentinel utility (trapwires, cyber cages, alarm bots, walls, sensors). Every claim carries its sample: *"in 23 of 36 defence rounds, across 3 maps"*. When the sample is too small, it says so instead of showing a percentage.

Built by Shehar Bano for the Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, Category 1 (VALORANT tactical scouting, utility placement and ability analysis).

![Setup Atlas running on the synthetic demo dataset](docs/images/demo-map.png)

*Screenshot of the synthetic demo dataset. Teams, players and maps are invented.*

## The problem

Before a match, analysts scrub hours of opponent VODs to learn where the opponent's sentinel sets up on defence. Stats sites report picks and win rates, not utility positions. Heatmaps show where utility lands, but not how often or how sure we can be.

## What it does

- **Hotspot map.** Each hotspot is a cluster of one ability's placements, labelled `n/N`: n distinct defence rounds where it was placed there, out of N defence rounds the team played on that map.
- **Evidence panel.** Click a hotspot to see every round behind the number: date, opponent, map number, round and player.
- **Minimum-sample rule.** A team-map needs at least 8 defence rounds from at least 2 different games. Below that, the headline warns "Not enough evidence" instead of stating a tendency.
- **Most repeated setup.** The pair of hotspots a team uses together most often, with its round count.
- **Filters.** Player and date range; the numbers, headline and evidence all recompute. A player filter changes n but never N.
- **Inferred aim cones.** The average view direction at the time of placement, labelled as inferred.
- **Self-scout.** Cloud9 GC is marked so staff can see where their own team is predictable.
- **No game art.** Map outlines are drawn from recorded player positions, not Riot images.

## Run it

Requirements: Node 20+, and [uv](https://docs.astral.sh/uv/) for the Python pipeline (Python 3.14 is fetched by uv). Everything is free and runs offline after install.

### With the synthetic demo dataset (no GRID data needed)

```bash
cd web
npm install
npm run dev
```

The app finds no local GRID build, falls back to `web/public/demo`, and shows a yellow "Demo data" banner.

### With your own copy of the GRID data

The GRID data is licensed for the hackathon and is **not** in this repository. Clone the official starter repo next to this one, then build locally:

```bash
cd pipeline
uv run --python 3.14 python -m setup_atlas build --data /path/to/stl-hackathon-2026-grid-starter --out ../derived
```

A full build over 817 series took about 13 minutes on a MacBook Air. Output goes to `derived/`, which is git-ignored; `web/public/data` is a symlink to it. Restart `npm run dev` and the app uses the real data.

### Regenerate the demo dataset

```bash
cd pipeline
uv run --python 3.14 python -m setup_atlas demo --out ../web/public/demo
```

## Tests

```bash
cd pipeline && uv run --python 3.14 pytest        # 23 tests: replay, supplement, clustering, outline, build rules, demo
cd web && npx vitest run                           # 26 tests: evidence rules, filters, setups, data fallback
cd web && npx playwright test                      # 7 end-to-end tests in Chromium on the demo build
```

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

- No GRID file, extract or derived result is committed. `.gitignore` blocks `*.zst`, `*.jsonl`, `derived/` and `web/public/data`, and the production build deletes `dist/data`.
- All images in this repo show the synthetic demo dataset.
- See [docs/SECURITY_AND_DATA.md](docs/SECURITY_AND_DATA.md).

## Built with JetBrains

Developed in WebStorm 2026.3 with JetBrains Air as the coding agent. Seven Air sessions built the evidence rule, the filters, the setup card, the demo dataset and the Playwright suite; every change was reviewed and re-tested. The full story, including what the agent got wrong, is in [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

## Licence

Code: MIT, see [LICENSE](LICENSE). The GRID data is not covered by this licence and is not included.

VALORANT is a trademark of Riot Games. Cloud9 is a trademark of Cloud9 Esports. This project is not endorsed by Riot Games, Cloud9 or GRID.
