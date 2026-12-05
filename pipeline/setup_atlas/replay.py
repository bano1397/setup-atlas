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


def replay(series_id: str, envelopes: Iterable[dict]) -> SeriesReplay:
    out = SeriesReplay(series_id)
    game: str | None = None
    round_no: int | None = None
    for env in envelopes:
        for e in env.get("events", []):
            t = e.get("type")
            if t == "grid-started-feed":
                game, round_no = None, None
            elif t == "series-started-game":
                game, round_no = e["target"]["id"], None
            elif t == "series-!started-game":
                out.rolled_back.add(e["target"]["id"])
            elif t == "game-started-round" and game:
                seg = e["target"].get("state") or {}
                round_no = seg.get("sequenceNumber")
                for tm in seg.get("teams") or []:
                    if tm.get("name"):
                        out.team_names[tm["id"]] = tm["name"]
                    if tm.get("side") and round_no is not None:
                        out.round_sides.setdefault((game, tm["id"]), {})[round_no] = tm["side"]
            elif t == "player-used-ability" and game and round_no is not None:
                st = e["actor"].get("state") or {}
                out.uses.append(AbilityUse(
                    event_id=e["id"], game_id=game, round_no=round_no,
                    team_id=st.get("teamId", ""), side=st.get("side", ""),
                    player_id=e["actor"]["id"], player_name=st.get("name", ""),
                    ability=e["target"]["id"],
                ))
    if out.rolled_back:
        out.uses = [u for u in out.uses if u.game_id not in out.rolled_back]
        out.round_sides = {k: v for k, v in out.round_sides.items() if k[0] not in out.rolled_back}
    return out
