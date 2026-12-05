# User stories and acceptance criteria

## US1: Scout an opponent's defensive setups (P0)

As an analyst, I want to pick an opponent and a map and see where they place sentinel utility on defence, so that I can brief players without scrubbing VODs.

- Given a team and map with data, the map shows hotspots, each labelled `n/N` defence rounds.
- N equals the number of defence rounds that team played on that map in the selected matches.
- Hotspots are sorted by n; the top hotspot is listed in a summary sentence such as "Razorvine near B Main: 7 of 12 defence rounds (2 maps)".

## US2: Check the evidence (P0)

As a head coach, I want to see exactly which rounds support a hotspot, so that I can trust it before planning around it.

- Clicking a hotspot opens a panel listing series, date, opponent, map number, round numbers and caster.
- The count of rounds listed equals n on the hotspot.

## US3: Not be misled by small samples (P0)

As a coach, I want the tool to say when there is not enough data, so that I do not plan around one game.

- When N is below the threshold (default 8 defence rounds), the UI shows "Not enough evidence" and no percentage.
- The threshold is visible in the UI.

## US4: Self-scout Cloud9 GC (P0)

As Cloud9 staff, I want the same view for our own team, so that I can find setups we repeat too often.

- "Cloud9 GC" is selectable and labelled Self-scout.

## US5: Read the aim (P1)

As a player, I want to see the direction utility was thrown or placed toward, so that I know which angle to check.

- Hotspots show an aim cone, and the legend says "inferred from aim direction; landing spot not recorded".

## US6: Filter (P1)

As an analyst, I want to filter by player, ability and date range, so that I can focus on the current roster.

- Changing a filter updates counts and denominators together.

## US7: Predictability score (P1)

As a coach, I want to know the team's most repeated full setup, so that I can prepare one counter.

- "Most repeated setup" shows the set of hotspots and the count of rounds it occurred in.
