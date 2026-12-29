# Setup Atlas: Requirements specification

The original plan, updated where the scope changed. See [IMPLEMENTATION_TRACKER.md](IMPLEMENTATION_TRACKER.md) for what was built.

Category 1 (VAL/GC): VALORANT Tactical Scouting, Utility Placement & Ability Analysis.

## 1. Problem

Before a match, VALORANT coaches scrub through hours of opponent VODs to learn where the opponent's sentinel places trapwires, alarm bots, walls and sensors on defence. The Cloud9 x JetBrains brief names this exact work as the pain to remove.

Existing options and their gaps:
- Manual VOD review: slow, and depends on memory.
- Public stats sites: report agent picks and win rates, not utility positions.
- Heatmaps: show where, but not how often or how large the sample is.

**Setup Atlas** turns GRID match feeds and the ability supplement into a map of repeated defensive setups. Every hotspot carries its evidence: "from G2 in 13/22 defence rounds, across 2 games" (demo data). It refuses to state a tendency when the sample is too small.

## 2. Users

| User | Goal | Pain | Decision supported |
|---|---|---|---|
| Analyst or assistant coach (primary) | Brief players on opponent setups in minutes | Hours of VOD scrubbing, notes in spreadsheets | Which areas to clear first, which utility to bait |
| Head coach | Trust the claim before building a strategy on it | Stats without context | Is this a real habit or one game? |
| Player | See where traps will be | Text reports are hard to picture | Entry routes, clearing order |
| Cloud9 staff (self-scout) | Find where Cloud9 GC is predictable | No easy view of own patterns | Which setups to vary |

## 3. Functional requirements

P0 = MVP, P1 = differentiator, P2 = optional.

| ID | Pri | Requirement |
|---|---|---|
| F1 | P0 | Local pipeline streams GRID feeds + ability supplement (no decompression to disk) and rebuilds games, rounds, team sides |
| F2 | P0 | Extract placeable / sentinel utility casts with caster, team, side, round, position, quality |
| F3 | P0 | Cluster casts per team, map, ability; count **distinct rounds** per cluster and the defence-round denominator |
| F4 | P0 | Draw each map's outline from position density, with no Riot images |
| F5 | P0 | Web UI: choose team and map; hotspots on the map labelled "n/N rounds" |
| F6 | P0 | Evidence panel: for a hotspot, list the date, opponent, game, round and player behind it (series id on hover) |
| F7 | P0 | Minimum-sample rule: below the threshold, show "not enough evidence" instead of a percentage |
| F8 | P0 | Self-scout: same view for Cloud9 GC |
| F9 | P1 | Aim cones from the `view` vector, labelled "inferred direction" |
| F10 | P1 | Filters: player, date range, utility type, minimum rounds |
| F11 | P1 | Most repeated pair of hotspots, with its round count |
| F12 | P1 | Op Watch tab (out of scope: the Operator profiler is a separate blueprint in the brief) |
| F13 | P2 | One-page printable match brief |
| F14 | P2 | Synthetic demo dataset for a public link |

## 4. Non-functional requirements

- **Correctness:**
  - Every displayed number is traceable to round ids.
  - Numerator rounds are always a subset of the denominator (tested).
  - Rolled-back games and `session_valid = False` series are excluded.
- **Compliance:**
  - No GRID file, extract or derived dataset is ever committed. Derived output goes to git-ignored `derived/`.
  - The app reads the user's local clone of the official data repo.
- **Performance:**
  - A full build over all Game Changers series finishes on a MacBook Air in minutes; target: one series parses in under 1 s (not measured).
  - Target: UI interactions respond in under 100 ms (not measured).
- **Offline:** after `npm install`, the app runs with no internet and no paid service.
- **Accessibility:**
  - Colour is never the only signal (counts shown as text).
  - Keyboard-navigable controls, target WCAG AA contrast.
- **Browsers:** tested in current Chrome only; desktop first, usable at a 1024 px width.
- **Security:** no secrets, no backend accepting input, no external calls at runtime.
- **Maintainability:** typed Python (dataclasses) and TypeScript; pipeline logic unit-tested.

## 5. Scope

- **In:** VALORANT, defensive placeable/sentinel utility, all maps present in the data, any team in the data, Cloud9 GC self-scout.
- **Out:** League of Legends, live/real-time feeds, an LLM chat, exact landing positions, accounts/login, a hosted backend.
- **Deferred:** attack-side utility, smokes and flashes (except Vyse's placed Arc Rose), learned anti-strat suggestions (the brief uses fixed rules).

## 6. Known limitations

- Small samples for many opponent-map pairs.
- VCT Americas 2025 positions are 1 Hz, so less precise.
- Landing spots are not in the data. Cones show aim direction only.
- The data licence ends with the hackathon; the tool works only while the licence is valid.

## 7. Dependencies

- The official GRID starter repo (local clone).
- Python 3.14 (built-in zstd).
- Node 24.
- A JetBrains IDE (PyCharm / WebStorm) and JetBrains Air / Junie.
