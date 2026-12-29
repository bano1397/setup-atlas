"""Replay one GRID series feed into rounds and ability-use events."""
from collections.abc import Iterable
from dataclasses import dataclass, field


@dataclass
class AbilityUse:
    event_id: str
    game_id: str
    round_no: int
    team_id: str
    side: str
    player_id: str
    player_name: str
    ability: str


@dataclass
class SeriesReplay:
    series_id: str
    team_names: dict[str, str] = field(default_factory=dict)
    # (game_id, team_id) -> {round_no: side}
    round_sides: dict[tuple[str, str], dict[int, str]] = field(default_factory=dict)
    uses: list[AbilityUse] = field(default_factory=list)
    rolled_back: set[str] = field(default_factory=set)

    def rounds_on_side(self, game_id: str, team_id: str, side: str) -> set[int]:
        return {r for r, s in self.round_sides.get((game_id, team_id), {}).items() if s == side}


@dataclass
class _Round:
    game_id: str
    number: int
    sides: dict[str, str]
    uses: list[AbilityUse] = field(default_factory=list)


def replay(series_id: str, envelopes: Iterable[dict]) -> SeriesReplay:
    """Rounds are kept by the id of the event that started them. When GRID voids a round or an
    ability use, a `!` event names the original in `revertedEventId`, and we drop exactly that."""
    out = SeriesReplay(series_id)
    rounds: dict[str, _Round] = {}
    game: str | None = None
    current: _Round | None = None
    voided_uses: set[str] = set()
    for env in envelopes:
        for e in env.get("events", []):
            t = e.get("type")
            if t == "grid-started-feed":
                game, current = None, None
            elif t == "series-started-game":
                game, current = e["target"]["id"], None
            elif t == "series-!started-game":
                out.rolled_back.add(e["target"]["id"])
            elif t == "game-started-round" and game:
                seg = e["target"].get("state") or {}
                teams = seg.get("teams") or []
                out.team_names.update({tm["id"]: tm["name"] for tm in teams if tm.get("name")})
                number = seg.get("sequenceNumber")
                current = None
                if number is not None:
                    current = _Round(game, number, {tm["id"]: tm["side"] for tm in teams if tm.get("side")})
                    rounds[e["id"]] = current
            elif t == "game-!started-round":
                gone = rounds.pop(e.get("revertedEventId", ""), None)
                if gone is not None and gone is current:
                    # Play resumes from the last round that still stands in this game.
                    current = next((r for r in reversed(rounds.values()) if r.game_id == game), None)
            elif t == "player-!used-ability":
                voided_uses.add(e.get("revertedEventId", ""))
            elif t == "player-used-ability" and current:
                st = e["actor"].get("state") or {}
                current.uses.append(AbilityUse(
                    event_id=e["id"], game_id=current.game_id, round_no=current.number,
                    team_id=st.get("teamId", ""), side=st.get("side", ""),
                    player_id=e["actor"]["id"], player_name=st.get("name", ""),
                    ability=e["target"]["id"],
                ))
    for r in rounds.values():
        if r.game_id in out.rolled_back:
            continue
        for team, side in r.sides.items():
            out.round_sides.setdefault((r.game_id, team), {})[r.number] = side
        out.uses += [u for u in r.uses if u.event_id not in voided_uses]
    return out
