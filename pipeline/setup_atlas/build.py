"""Build the derived JSON the web app reads. Output must stay local (git-ignored)."""
import argparse
import csv
import json
import os
import time
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from contextlib import nullcontext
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
SELF_SCOUT_TEAM = "Cloud9 GC"


def load_games(root: Path) -> dict[str, dict]:
    games_csv = root / "meta" / "games.csv"
    if not games_csv.is_file():
        raise SystemExit(f"{games_csv} not found. Pass --data with the path to your clone of the GRID starter repo.")
    with open(games_csv, encoding="utf-8") as f:
        return {g["game_id"]: g for g in csv.DictReader(f)
                if g["title"] == "val" and g["session_valid"] == "True" and g["finished"] == "True"}


def build(root: Path, out: Path, team_filter: set[str] | None, series_limit: int | None = None) -> dict:
    t0 = time.time()
    games = load_games(root)
    series_ids = sorted({g["series_id"] for g in games.values()
                         if not team_filter or team_filter & {g["team1_name"], g["team2_name"]}})
    if series_limit:
        series_ids = series_ids[:series_limit]

    if not series_ids:
        raise SystemExit("No matching series, so nothing was written. Check the --team spelling.")

    casts: dict[tuple[str, str], list[Cast]] = defaultdict(list)        # (team, map) -> casts
    def_rounds: dict[tuple[str, str], set] = defaultdict(set)          # (team, map) -> round keys
    team_names: dict[str, str] = {}
    outline_pts: dict[str, list[tuple[float, float]]] = defaultdict(list)
    meta = Counter(dict.fromkeys(("series", "skipped_missing_files", "ability_uses", "placeable_defence", "joined",
                                  "unjoined", "side_mismatch_dropped"), 0))
    jobs = [(root, sid, {k: g for k, g in games.items() if g["series_id"] == sid}) for sid in series_ids]
    workers = min(4, os.cpu_count() or 1) if len(jobs) > 8 else 0  # a few series are quicker in one process
    with ProcessPoolExecutor(workers) if workers else nullcontext() as pool:
        for part in pool.map(_read_series, jobs, chunksize=4) if pool else map(_read_series, jobs):  # both keep order
            meta.update(part["meta"])
            team_names.update(part["names"])
            for m, pts in part["outline"].items():
                outline_pts[m] += pts
            for key, keys in part["rounds"].items():
                def_rounds[key] |= keys
            for key, cs in part["casts"].items():
                casts[key] += cs

    if not meta["series"]:
        raise SystemExit("No series files found under --data, so nothing was written.")

    out.mkdir(parents=True, exist_ok=True)
    (out / "maps").mkdir(exist_ok=True)
    (out / "teams").mkdir(exist_ok=True)
    for m, pts in outline_pts.items():
        (out / "maps" / f"{m}.json").write_text(json.dumps({"map": m, "outline": outline(pts)}))

    teams_index = []
    by_team: dict[str, dict] = defaultdict(dict)
    for (team, m), rounds in def_rounds.items():
        if rounds:
            by_team[team][m] = team_map_doc(team, m, rounds, casts.get((team, m), []), games)
    for team, maps in by_team.items():
        name = team_names.get(team, team)
        (out / "teams" / f"{team}.json").write_text(json.dumps({"id": team, "name": name, "maps": maps}))
        teams_index.append(index_entry(team, name, maps))
    meta["seconds"] = round(time.time() - t0, 1)
    index_doc = {"minDefenceRounds": MIN_DEFENCE_ROUNDS, "minGames": MIN_GAMES, "radiusCm": 500,
                 "selfScout": SELF_SCOUT_TEAM,
                 "teams": sorted(teams_index, key=lambda t: t["name"].lower()),
                 "maps": sorted(outline_pts), "build": meta}
    (out / "index.json").write_text(json.dumps(index_doc))
    return meta


def _read_series(job: tuple[Path, str, dict[str, dict]]) -> dict:
    """One series: defence rounds and placed utility per (team, map). Runs in a worker process."""
    root, sid, games = job
    meta: Counter = Counter()
    rounds: dict[tuple[str, str], set] = defaultdict(set)
    casts: dict[tuple[str, str], list[Cast]] = defaultdict(list)
    pts: dict[str, list[tuple[float, float]]] = defaultdict(list)
    feed = root / "val" / f"events_{sid}_grid.jsonl.zst"
    sup_path = root / "val-ability-supplements" / f"{sid}.jsonl.zst"
    if not feed.exists() or not sup_path.exists():
        meta["skipped_missing_files"] += 1
        return {"meta": meta, "names": {}, "outline": {}, "rounds": {}, "casts": {}}
    sup_rows = list(stream_jsonl_zst(sup_path))
    for r in sup_rows:
        g = games.get(r.get("game_id"))
        p = r.get("interpolated")
        if g and p and r.get("quality") == "ok":
            pts[g["map"]].append((p["position"]["x"], p["position"]["y"]))
    sup = index(sup_rows)
    rep = replay(sid, stream_jsonl_zst(feed))
    meta["series"] += 1
    for (gid, team), sides in rep.round_sides.items():
        g = games.get(gid)
        if g and team in (g["team1_id"], g["team2_id"]):
            rounds[(team, g["map"])] |= {(sid, gid, r) for r, s in sides.items() if s == "defender"}
    for u in rep.uses:
        meta["ability_uses"] += 1
        g = games.get(u.game_id)
        if not g or u.ability not in PLACEABLE or u.team_id not in (g["team1_id"], g["team2_id"]):
            continue
        if rep.round_sides.get((u.game_id, u.team_id), {}).get(u.round_no) != "defender":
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
    return {"meta": meta, "names": rep.team_names, "outline": dict(pts), "rounds": dict(rounds), "casts": dict(casts)}


def index_entry(team: str, name: str, maps: dict[str, dict]) -> dict:
    return {"id": team, "name": name,
            "maps": {m: {"defenceRounds": v["defenceRounds"], "maps": v["maps"]} for m, v in maps.items()}}


def team_map_doc(team: str, map_name: str, rounds: set[tuple[str, str, int]], casts: list[Cast],
                 games: dict[str, dict]) -> dict:
    """Everything the UI shows for one team on one map. Used for real and demo data alike."""
    hot = []
    for i, h in enumerate(cluster(casts)[:TOP_HOTSPOTS]):
        assert h.rounds <= rounds, "numerator rounds must be a subset of the denominator"
        dx, dy, conc = h.aim()
        ab = PLACEABLE[h.ability]
        evidence = [
            {"series": s, "game": int(games[g]["game_number"]), "round": r,
             "date": games[g]["started_at"][:10], "opponent": _opponent(games[g], team),
             "players": sorted({c.player for c in h.casts if c.round_key == (s, g, r)})}
            for s, g, r in h.rounds
        ]
        hot.append({
            "id": f"{map_name}-{i}", "ability": h.ability, "abilityName": ab.name, "agent": ab.agent,
            "kind": ab.kind, "x": round(h.x), "y": round(h.y),
            "rounds": len(h.rounds), "casts": len(h.casts),
            "aim": {"dx": round(dx, 3), "dy": round(dy, 3), "concentration": round(conc, 3)},
            "evidence": sorted(evidence, key=lambda e: (e["date"], e["series"], e["game"], e["round"])),
        })
    # One entry per game with defence rounds, so filters can count rounds AND games correctly.
    per_game = Counter((s, g) for s, g, _ in rounds)
    defence_games = sorted(
        ({"series": s, "game": int(games[g]["game_number"]), "date": games[g]["started_at"][:10], "rounds": n}
         for (s, g), n in per_game.items()), key=lambda d: (d["date"], d["series"], d["game"]))
    return {
        "defenceGames": defence_games, "defenceRounds": len(rounds), "maps": len(per_game),
        "enoughEvidence": len(rounds) >= MIN_DEFENCE_ROUNDS and len(per_game) >= MIN_GAMES,
        "hotspots": hot,
    }


def _opponent(g: dict, team: str) -> str:
    return g["team2_name"] if g["team1_id"] == team else g["team1_name"]


def main() -> None:
    ap = argparse.ArgumentParser(prog="setup_atlas")
    ap.add_argument("command", choices=["build", "demo"])
    ap.add_argument("--data", type=Path, default=None, help="path to the GRID starter repo clone")
    ap.add_argument("--out", type=Path, default=Path("../derived"))
    ap.add_argument("--team", action="append", help="limit to series involving this team; totals for its opponents are then partial")
    ap.add_argument("--limit", type=int, default=None, help="build only the first N series (quick check)")
    a = ap.parse_args()
    if a.limit is not None and a.limit < 1:
        ap.error("--limit must be 1 or more")
    if a.command == "demo":
        from .demo import generate
        print(json.dumps(generate(a.out)))
        return
    meta = build((a.data or data_dir()).resolve(), a.out, set(a.team) if a.team else None, a.limit)
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
