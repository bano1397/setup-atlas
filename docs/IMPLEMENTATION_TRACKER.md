# Implementation tracker

Statuses: NOT STARTED · IN PROGRESS · BLOCKED · COMPLETED · VERIFIED (has test or measured evidence)

| ID | Task | Pri | Status | Evidence |
|---|---|---|---|---|
| T1 | Repo scaffold, MIT LICENSE, data-blocking .gitignore | P0 | COMPLETED | `setup-atlas/` |
| T2 | Stream reader (`io.py`) | P0 | VERIFIED | used by the real build |
| T3 | Feed replay: games, rounds, sides, rollbacks, feed sessions (`replay.py`) | P0 | VERIFIED | 4 unit tests |
| T4 | Supplement position rule by quality (`supplement.py`) | P0 | VERIFIED | 4 unit tests |
| T5 | Ability catalogue, agents confirmed from data (`catalog.py`) | P0 | VERIFIED | ability→agent purity ≥99% over 107 supplement files |
| T6 | Clustering with distinct-round counts and aim (`cluster.py`) | P0 | VERIFIED | 6 unit tests |
| T7 | Map outline from position density (`outline.py`) | P0 | VERIFIED | 2 unit tests + visual check of Lotus |
| T8 | Build CLI writing `derived/` JSON (`build.py`) | P0 | VERIFIED | full build: 817 series, 135,528/135,529 casts joined, 843 s, 375 MB peak RAM; numerator-subset assertion passes |
| T9 | Web app: team/map pickers, outline, hotspots `n/N` | P0 | VERIFIED | in-app browser on real build; no console errors |
| T10 | Evidence panel | P0 | VERIFIED | evidence rows equal the hotspot count (browser check on real data; Playwright on demo) |
| T11 | Minimum-sample rule (8+ defence rounds AND 2+ games) | P0 | VERIFIED | pytest + Vitest + Playwright warning test |
| T12 | Self-scout label for Cloud9 GC | P0 | COMPLETED | default team on load |
| T13 | Aim cones (inferred) | P1 | COMPLETED | labelled inferred in panel |
| T14 | Filters (player, date) | P1 | VERIFIED | Vitest + Playwright; Air sessions 2–3 |
| T15 | Most repeated setup (pairs) | P1 | VERIFIED | Vitest + Playwright; Air 3–4 |
| T16 | Op Watch tab | P1 | NOT STARTED | |
| T17 | Synthetic demo dataset | P2 | VERIFIED | pytest consistency + determinism; Air 5–6 |
| T18 | Playwright E2E | P0 | VERIFIED | 7 tests pass on the demo build; Air 7 |
| T19 | README, AI_SHOWCASE.md, Devpost text, video | P0 | IN PROGRESS | README, AI_SHOWCASE, TESTING, LIMITATIONS, SECURITY done; Devpost text and video not started |
