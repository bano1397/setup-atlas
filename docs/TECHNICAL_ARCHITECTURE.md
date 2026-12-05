# Technical architecture

## Overview

Setup Atlas has two parts and no server:

1. **Pipeline** (Python 3.14, standard library only at runtime). It streams the licensed GRID files from the user's local clone and writes small aggregate JSON to `derived/`, which is git-ignored.
2. **Web app** (Vite + React + TypeScript, SVG rendering). It reads `derived/` through a local dev/preview server.

```mermaid
flowchart LR
  A[GRID data repo clone<br/>val/*.jsonl.zst<br/>val-ability-supplements/*.jsonl.zst<br/>meta/*.csv] -->|stream, never decompress| B[pipeline: replay.py<br/>games, rounds, sides]
  A --> C[pipeline: supplement join<br/>grid_event_id]
  B --> D[casts.py<br/>placeable utility casts]
  C --> D
  D --> E[cluster.py<br/>hotspots + distinct rounds]
  A --> F[outline.py<br/>map outline from density]
  E --> G[(derived/*.json<br/>git-ignored)]
  F --> G
  G --> H[web: React + SVG<br/>map, hotspots, evidence]
```

## Pipeline modules (`pipeline/setup_atlas/`)

| Module | Responsibility |
|---|---|
| `io.py` | `stream_jsonl_zst(path)`; data dir from `STL_DATA_DIR` |
| `catalog.py` | Ability catalogue: id → agent, category (placeable, recon, …) |
| `meta.py` | Load `games.csv`: game → map, validity, teams, date |
| `replay.py` | Walk a series feed: current game, round number, team sides per round, rolled-back games; emit `RoundInfo` and `AbilityEvent` |
| `supplement.py` | Load supplement rows keyed by `grid_event_id`; choose position by quality rule |
| `casts.py` | Join to `Cast(series, game, map, round, team, side, player, ability, x, y, z, view, quality)` |
| `cluster.py` | Per (team, map, ability): greedy radius clustering; distinct-round counts; denominators |
| `outline.py` | 1 m grid of occupied cells per map (all teams) |
| `build.py` | CLI: `python -m setup_atlas build --teams ... --out derived/` |

## Derived JSON contract (per map)

```json
{
  "map": "lotus",
  "outline": {"cell": 100, "x0": 0, "y0": 0, "w": 0, "h": 0, "cells": "run-length or list"},
  "teams": {
    "<team_id>": {
      "name": "Cloud9 GC",
      "defenceRounds": 44,
      "maps": 4,
      "hotspots": [
        {"id": "h1", "ability": "razorvine", "agent": "Deadlock", "x": 0, "y": 0,
         "rounds": 7, "casts": 7, "aim": {"dx": 0, "dy": 0, "spread": 0},
         "evidence": [{"series": "…", "game": 1, "round": 5, "player": "…"}]}
      ]
    }
  }
}
```

`derived/` holds results built from the licensed data. It is never committed or published (see the licence notes in the README).

## Decisions

- **No backend:** the data is static after the build. A static app is simpler, faster and works offline.
- **SVG, not canvas:** a few thousand cells and hotspots render fine; SVG gives crisp export and accessible elements.
- **No numpy:** the clustering sizes are small; standard library only keeps installation trivial for judges.
- **No LLM:** insights are deterministic counts; the brief asks for visual insights, not a chatbot.

## Testing

- **pytest:** unit tests on hand-written synthetic feeds (not GRID data).
- **Integration:** an optional test that runs only when `STL_DATA_DIR` exists.
- **Vitest:** UI logic.
- **Playwright:** end-to-end against the built app using a synthetic fixture.

## Security

- No secrets.
- No runtime network calls.
- No user input sent anywhere.
- A pre-commit check blocks `.zst`, `.jsonl` and `derived/` from being committed.
