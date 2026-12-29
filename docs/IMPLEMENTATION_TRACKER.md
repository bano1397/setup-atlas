# Implementation tracker

Statuses: NOT STARTED · IN PROGRESS · BLOCKED · COMPLETED · OUT OF SCOPE · VERIFIED (has test or measured evidence)

| ID | Task | Pri | Status | Evidence |
|---|---|---|---|---|
| T1 | Repo scaffold, MIT LICENSE, data-blocking .gitignore | P0 | COMPLETED | `setup-atlas/` |
| T2 | Stream reader (`io.py`) | P0 | VERIFIED | used by the real build |
| T3 | Feed replay: games, rounds, sides, rollbacks, voided rounds and uses (`replay.py`) | P0 | VERIFIED | unit tests |
| T4 | Supplement position rule by quality (`supplement.py`) | P0 | VERIFIED | unit tests |
| T5 | Ability catalogue, agents confirmed from data (`catalog.py`) | P0 | VERIFIED | checked against rosters in the supplement |
| T6 | Clustering with distinct-round counts and aim (`cluster.py`) | P0 | VERIFIED | 6 unit tests |
| T7 | Map outline from position density (`outline.py`) | P0 | VERIFIED | 2 unit tests + visual check of Lotus |
| T8 | Build CLI writing `derived/` JSON (`build.py`) | P0 | VERIFIED | synthetic full-build test; full local build of 817 series |
| T9 | Web app: team/map pickers, outline, hotspots `n/N` | P0 | VERIFIED | in-app browser on real build; no console errors |
| T10 | Evidence panel | P0 | VERIFIED | evidence rows equal the hotspot count (browser check on real data; Playwright on demo) |
| T11 | Minimum-sample rule (8+ defence rounds AND 2+ games) | P0 | VERIFIED | pytest + Vitest + Playwright warning test |
| T12 | Self-scout label (Cloud9 GC; Demo Comets in the demo) | P0 | VERIFIED | Playwright |
| T13 | Aim cones (inferred) | P1 | COMPLETED | labelled inferred in panel |
| T14 | Filters (player, date, utility type, minimum rounds) | P1 | VERIFIED | Vitest + Playwright; Air sessions 2 and 3, corrected in the audit round |
| T15 | Most repeated setup (pairs) | P1 | VERIFIED | Vitest + Playwright; Air 3–4 |
| T16 | Op Watch tab | P1 | OUT OF SCOPE | separate blueprint in the brief |
| T17 | Synthetic demo dataset | P2 | VERIFIED | pytest consistency + determinism; Air 5–6 |
| T18 | Playwright E2E | P0 | VERIFIED | 25 tests on the demo build; first suite by Air session 7 |
| T19 | README, AI_SHOWCASE.md, Devpost text, video | P0 | IN PROGRESS | docs done; Devpost text and video in progress |
| T20 | Match brief (printable), grid references | P1 | VERIFIED | Vitest + Playwright |
