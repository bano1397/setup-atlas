# User stories and acceptance criteria

## US1: Scout an opponent's defensive setups (P0)

As an analyst, I want to pick an opponent and a map and see where they place sentinel utility on defence, so that I can brief players without scrubbing VODs.

- Given a team and map with data, the map shows hotspots, each labelled `n/N` defence rounds.
- N equals the number of defence rounds that team played on that map in the selected matches.
- Hotspots are sorted by n; the top hotspot is listed in a summary sentence such as "Demo Tide uses Cypher Cyber Cage from G2 in 13/22 defence rounds (59%) on Quarry, across 2 games" (demo data, recent games only).

## US2: Check the evidence (P0)

As a head coach, I want to see exactly which rounds support a hotspot, so that I can trust it before planning around it.

- Clicking a hotspot opens a panel listing date, opponent, game, round and player.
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

- Hotspots show an aim cone, and the legend and the evidence panel say the direction is inferred.

## US6: Filter (P1)

As an analyst, I want to filter by player, utility type and date range, so that I can focus on the current roster.

- Dates change n and N. A player filter changes only n.

## US7: Most repeated setup (P1)

As a coach, I want to know the team's most repeated pair of placements, so that I can prepare one counter.

- "Most repeated setup" names two hotspots, highlights both, and shows the count of rounds it occurred in.

## US8: Take it into the prep meeting (P1)

As a coach, I want one page with the main habits and a response to each, so that I can brief the team quickly.

- The match brief lists up to three habits with n/N, the grid reference, what usually comes with it and the most recent game.
- It can be printed or saved as a PDF, and each habit links back to its rounds.
- On a thin sample it lists nothing.
