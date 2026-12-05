"""Build the derived JSON the web app reads. Output must stay local (git-ignored)."""
import argparse
import csv
import json
import time
from collections import defaultdict
from pathlib import Path

from .catalog import PLACEABLE
from .cluster import Cast, cluster
from .io import data_dir, stream_jsonl_zst
from .outline import outline
from .replay import replay
from .supplement import index

MIN_DEFENCE_ROUNDS = 8
MIN_GAMES = 2
TOP_HOTSPOTS = 40


def load_games(root: Path) -> dict[str, dict]:
    with open(root / "meta" / "games.csv", encoding="utf-8") as f:
        return {g["game_id"]: g for g in csv.DictReader(f)
                if g["title"] == "val" and g["session_valid"] == "True" and g["finished"] == "True"}


def build(root: Path, out: Path, team_filter: set[str] | None, series_limit: int | None = None) -> dict:
    t0 = time.time()
    games = load_games(root)
    series_ids = sorted({g["series_id"] for g in games.values()
                         if not team_filter or team_filter & {g["team1_name"], g["team2_name"]}})
    if series_limit:
        series_ids = series_ids[:series_limit]

    casts: dict[tuple[str, str], list[Cast]] = defaultdict(list)        # (team, map) -> casts
    def_rounds: dict[tuple[str, str], set] = defaultdict(set)          # (team, map) -> round keys
    map_games: dict[tuple[str, str], set] = defaultdict(set)
    team_names: dict[str, str] = {}
    outline_pts: dict[str, list[tuple[float, float]]] = defaultdict(list)
    meta = {"series": 0, "ability_uses": 0, "placeable_defence": 0, "joined": 0, "unjoined": 0,
            "side_mismatch_dropped": 0}

    for sid in series_ids:
        feed = root / "val" / f"events_{sid}_grid.jsonl.zst"
        sup_path = root / "val-ability-supplements" / f"{sid}.jsonl.zst"
        if not feed.exists() or not sup_path.exists():
            continue
        sup_rows = list(stream_jsonl_zst(sup_path))
        for r in sup_rows:
            g = games.get(r.get("game_id"))
            p = r.get("interpolated")
            if g and p and r.get("quality") == "ok":
                outline_pts[g["map"]].append((p["position"]["x"], p["position"]["y"]))
        sup = index(sup_rows)
        rep = replay(sid, stream_jsonl_zst(feed))
        meta["series"] += 1
        team_names.update(rep.team_names)
        for (gid, team), sides in rep.round_sides.items():
            g = games.get(gid)
            if not g or team not in (g["team1_id"], g["team2_id"]):
                continue
            key = (team, g["map"])
            map_games[key].add(gid)
            def_rounds[key] |= {(sid, gid, r) for r, s in sides.items() if s == "defender"}
        for u in rep.uses:
            meta["ability_uses"] += 1
            g = games.get(u.game_id)
            if not g or u.ability not in PLACEABLE:
                continue
            round_side = rep.round_sides.get((u.game_id, u.team_id), {}).get(u.round_no)
            if round_side != "defender":
                if u.side == "defender":
                    meta["side_mismatch_dropped"] += 1
                continue
            meta["placeable_defence"] += 1
            pl = sup.get(u.event_id)
            if not pl:
                meta["unjoined"] += 1
                continue
            meta["joined"] += 1
            casts[(u.team_id, g["map"])].append(
                Cast(sid, u.game_id, u.round_no, u.player_name, u.ability, pl.x, pl.y, pl.vx, pl.vy))

    out.mkdir(parents=True, exist_ok=True)
    (out / "maps").mkdir(exist_ok=True)
    (out / "teams").mkdir(exist_ok=True)
    for m, pts in outline_pts.items():
        (out / "maps" / f"{m}.json").write_text(json.dumps({"map": m, "outline": outline(pts)}))

    game_info = {gid: g for gid, g in games.items()}
    teams_index = []
    by_team: dict[str, dict] = defaultdict(dict)
    for (team, m), rounds in def_rounds.items():
        spots = cluster(casts.get((team, m), []))
        hot = []
        for i, h in enumerate(spots[:TOP_HOTSPOTS]):
            assert h.rounds <= rounds, "numerator rounds must be a subset of the denominator"
            dx, dy, conc = h.aim()
            ab = PLACEABLE[h.ability]
            hot.append({
                "id": f"{m}-{i}", "ability": h.ability, "abilityName": ab.name, "agent": ab.agent,
                "kind": ab.kind, "x": round(h.x), "y": round(h.y),
                "rounds": len(h.rounds), "casts": len(h.casts),
                "aim": {"dx": round(dx, 3), "dy": round(dy, 3), "concentration": round(conc, 3)},
                "evidence": [
                    {"series": s, "game": int(game_info[g]["game_number"]), "round": r,
                     "date": game_info[g]["started_at"][:10],
                     "opponent": _opponent(game_info[g], team),
                     "players": sorted({c.player for c in h.casts if c.round_key == (s, g, r)})}
                    for s, g, r in sorted(h.rounds)
                ],
            })
        by_team[team][m] = {
            "defenceRoundDates": sorted(game_info[g]["started_at"][:10] for _, g, _ in rounds),
            "defenceRounds": len(rounds), "maps": len(map_games[(team, m)]),
            "enoughEvidence": (len(rounds) >= MIN_DEFENCE_ROUNDS
                               and len({(sid, gid) for sid, gid, _ in rounds}) >= MIN_GAMES),
            "hotspots": hot,
        }
    for team, maps in by_team.items():
        name = team_names.get(team, team)
        (out / "teams" / f"{team}.json").write_text(json.dumps({"id": team, "name": name, "maps": maps}))
        teams_index.append({"id": team, "name": name,
                            "maps": {m: {"defenceRounds": v["defenceRounds"], "maps": v["maps"]} for m, v in maps.items()}})
    meta["seconds"] = round(time.time() - t0, 1)
    index_doc = {"minDefenceRounds": MIN_DEFENCE_ROUNDS, "minGames": MIN_GAMES, "radiusCm": 500,
                 "teams": sorted(teams_index, key=lambda t: t["name"].lower()),
                 "maps": sorted(outline_pts), "build": meta}
    (out / "index.json").write_text(json.dumps(index_doc))
    return meta


def _opponent(g: dict, team: str) -> str:
    return g["team2_name"] if g["team1_id"] == team else g["team1_name"]


def main() -> None:
    ap = argparse.ArgumentParser(prog="setup_atlas")
    ap.add_argument("command", choices=["build", "demo"])
    ap.add_argument("--data", type=Path, default=None, help="path to the GRID starter repo clone")
    ap.add_argument("--out", type=Path, default=Path("../derived"))
    ap.add_argument("--team", action="append", help="limit to series involving this team name")
    ap.add_argument("--limit", type=int, default=None)
    a = ap.parse_args()
    if a.command == "demo":
        from .demo import generate
        print(json.dumps(generate(a.out)))
        return
    meta = build((a.data or data_dir()).resolve(), a.out, set(a.team) if a.team else None, a.limit)
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
