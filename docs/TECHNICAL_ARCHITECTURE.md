# Technical architecture

## Overview

Setup Atlas has two parts and no server:

1. **Pipeline** (Python 3.14, standard library only at runtime). It streams the licensed GRID files from the user's local clone and writes small aggregate JSON to `derived/`, which is git-ignored.
2. **Web app** (Vite + React + TypeScript, SVG rendering). It reads `derived/` through a local dev/preview server.

```mermaid
flowchart LR
  A[GRID data repo clone<br/>val/*.jsonl.zst<br/>val-ability-supplements/*.jsonl.zst<br/>meta/*.csv] -->|stream, never decompress| B[pipeline: replay.py<br/>games, rounds, sides]
  A --> C[pipeline: supplement join<br/>grid_event_id]
  B --> D[build.py<br/>join + defence filter]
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
| `io.py` | `stream_jsonl_zst(path)`; data folder from `--data` or `STL_DATA_DIR` |
| `catalog.py` | Ability catalogue: id to agent, name and kind (trap, wall, camera, deployable) |
| `replay.py` | Walk a series feed: games, rounds, sides, ability uses. Drops rolled-back games, voided rounds and voided uses |
| `supplement.py` | Position and aim keyed by `grid_event_id`, chosen by the quality rule |
| `cluster.py` | Per ability: greedy 5 m clustering, distinct-round counts, mean aim |
| `outline.py` | 1 m grid of occupied cells per map (all teams) |
| `build.py` | `python -m setup_atlas build --data PATH --out ../derived [--team NAME] [--limit N]`; joins, filters to defence rounds, writes the JSON |
| `demo.py` | Invented casts passed through the same clustering and evidence code |

## Output

- `index.json`: teams, maps, thresholds, self-scout team, build statistics.
- `maps/<map>.json`: outline as runs of cells.
- `teams/<id>.json`: per map, the defence rounds of each game and the hotspots with their evidence rows.

The types are in `web/src/types.ts`, and synthetic examples are in `web/public/demo/`. `derived/` holds results built from the licensed data and is never committed or published.

## Decisions

- **No backend:** the data is static after the build. A static app is simpler, faster and works offline.
- **SVG, not canvas:** a few thousand cells and hotspots render fine; SVG gives crisp export and accessible elements.
- **No numpy:** the clustering sizes are small; standard library only keeps installation trivial for judges.
- **No LLM:** insights are deterministic counts; the brief asks for visual insights, not a chatbot.

## Testing

- **pytest:** unit tests and one full build on hand-written synthetic feeds (not GRID data).
- **Vitest:** UI logic.
- **Playwright:** end-to-end against the built app using a synthetic fixture.

## Security

- No secrets.
- No runtime network calls.
- No user input sent anywhere.
- `.gitignore` blocks `.zst`, `.jsonl` and `derived/`.
