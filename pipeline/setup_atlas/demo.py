"""Deterministic, entirely synthetic demo data (stdlib only).

Teams, players, maps and habits are invented. The numbers are not written by hand: invented casts
go through the same clustering and evidence code as the real build."""
import json
import math
import random
from collections import defaultdict
from pathlib import Path

from .build import MIN_DEFENCE_ROUNDS, MIN_GAMES, index_entry, team_map_doc
from .catalog import PLACEABLE
from .cluster import RADIUS_CM, Cast

CELL = 200
SELF_SCOUT = "Demo Comets"

# Rooms and lanes as (x, y, width, height) in cells. Drawn for this demo, not traced from any game map.
MAPS = {
    "foundry": [(30, 20, 9, 6), (16, 19, 9, 8), (25, 22, 5, 2), (32, 6, 9, 8), (35, 14, 4, 6), (18, 11, 8, 5),
                (19, 16, 3, 3), (26, 12, 6, 2), (2, 8, 8, 7), (5, 15, 4, 9), (9, 21, 7, 3), (10, 11, 8, 2),
                (6, 3, 3, 5), (9, 3, 21, 3), (30, 3, 5, 4)],
    "quarry": [(17, 22, 10, 5), (3, 17, 10, 8), (13, 21, 4, 3), (31, 16, 10, 9), (27, 22, 4, 3), (19, 11, 6, 11),
               (4, 8, 5, 9), (9, 13, 10, 3), (35, 7, 5, 9), (25, 12, 8, 3), (31, 14, 2, 2), (14, 1, 16, 5),
               (4, 3, 10, 5), (30, 3, 10, 4), (20, 6, 4, 5)],
}

# (team, map) -> setups: (weight before the change date, weight after, [(ability, x, y, aim in degrees)])
CHANGE_DATE = "2026-02-01"
STYLES = {
    ("Demo Tide", "quarry"): [
        (8, 1, [("trapwire", 5.5, 18, 270), ("cyber-cage", 9, 20, 235), ("spycam", 11, 23, 215)]),
        (1, 8, [("trapwire", 37, 17, 275), ("cyber-cage", 34, 20, 300), ("spycam", 39, 23, 240)]),
        (1, 1, [("trapwire", 21, 13, 180), ("spycam", 24, 20, 260)])],
    ("Demo Tide", "foundry"): [
        (5, 5, [("trapwire", 16.6, 22, 180), ("cyber-cage", 19, 24, 200), ("spycam", 23, 25.5, 215)]),
        (3, 3, [("trapwire", 33, 7, 215), ("cyber-cage", 35, 10, 240)]),
        (2, 2, [("cyber-cage", 21, 13, 180)])],
    ("Demo Lanterns", "quarry"): [
        (5, 5, [("razorvine", 36.5, 17.5, 270), ("shear", 37, 16.6, 270), ("arc-rose", 33, 23, 250)]),
        (4, 4, [("razorvine", 6, 19, 265), ("arc-rose", 10.5, 23, 230)]),
        (1, 1, [("shear", 22, 14, 270)])],
    ("Demo Lanterns", "foundry"): [
        (3, 3, [("razorvine", 18, 21, 190), ("shear", 17, 22.5, 180)]),
        (3, 3, [("razorvine", 34, 8.5, 225), ("arc-rose", 38, 12, 235)]),
        (3, 3, [("shear", 20, 12.5, 180), ("arc-rose", 24, 14.5, 200)])],
    ("Demo Falcons", "quarry"): [
        (5, 5, [("sonic-sensor", 6.5, 15, 270), ("barrier-mesh", 6, 17.8, 270)]),
        (3, 3, [("sonic-sensor", 36, 14.5, 270), ("barrier-orb", 37.5, 16.8, 270)]),
        (3, 3, [("sonic-sensor", 23, 12.5, 250)])],
    ("Demo Falcons", "foundry"): [
        (6, 6, [("sonic-sensor", 20, 15, 200), ("barrier-mesh", 19, 12, 180)]),
        (3, 3, [("sonic-sensor", 12, 22, 180), ("barrier-orb", 16.8, 22.5, 180)])],
    ("Demo Comets", "quarry"): [
        (7, 7, [("alarmbot", 34, 18, 255), ("turret", 39, 22, 235), ("nanoswarm", 36, 19.5, 265)]),
        (3, 3, [("alarmbot", 5.5, 18.5, 270), ("turret", 11, 23.5, 225)])],
    ("Demo Comets", "foundry"): [
        (4, 4, [("alarmbot", 34, 7, 210), ("turret", 39, 12, 215), ("nanoswarm", 35.5, 9, 220)]),
        (4, 4, [("alarmbot", 18, 22, 185), ("turret", 23.5, 20.5, 170), ("nanoswarm", 20, 24, 200)])],
    ("Demo Kestrels", "quarry"): [(1, 1, [("trademark", 7, 19, 255), ("rendezvous", 9.5, 21, 90)])],
    ("Demo Kestrels", "foundry"): [(1, 1, [("trademark", 33.5, 8, 215), ("rendezvous", 37, 12, 80)])],
}
SCHEDULE = [("Demo Tide", "Demo Falcons", "2026-01-10"), ("Demo Comets", "Demo Lanterns", "2026-01-11"),
            ("Demo Tide", "Demo Lanterns", "2026-01-17"), ("Demo Comets", "Demo Falcons", "2026-01-18"),
            ("Demo Comets", "Demo Tide", "2026-01-24"), ("Demo Lanterns", "Demo Falcons", "2026-01-25"),
            ("Demo Falcons", "Demo Tide", "2026-02-07"), ("Demo Lanterns", "Demo Comets", "2026-02-08"),
            ("Demo Comets", "Demo Kestrels", "2026-02-14"), ("Demo Tide", "Demo Comets", "2026-02-21"),
            ("Demo Falcons", "Demo Lanterns", "2026-02-22")]


def outline_doc(rects: list[tuple[int, int, int, int]]) -> dict:
    cells = {(cx, cy) for x, y, w, h in rects for cx in range(x, x + w) for cy in range(y, y + h)}
    width, height = max(c[0] for c in cells) + 1, max(c[1] for c in cells) + 1
    runs = []
    for cy in range(height):
        start = None
        for cx in range(width + 1):
            if (cx, cy) in cells and start is None:
                start = cx
            elif (cx, cy) not in cells and start is not None:
                runs.append([cy, start, cx - start])
                start = None
    return {"cell": CELL, "x0": 0, "y0": 0, "w": width, "h": height, "runs": runs}


def _casts(rng: random.Random, team: str, map_name: str, key: tuple[str, str, int], date: str,
           line_up: tuple[str, str]) -> list[Cast]:
    if rng.random() < 0.08:  # some rounds have no sentinel utility at all
        return []
    setups = STYLES[(team, map_name)]
    items = rng.choices([s[2] for s in setups], [s[date >= CHANGE_DATE] for s in setups])[0]
    out = []
    for ability, cx, cy, deg in items:
        if rng.random() > 0.8:
            continue
        # Agents are locked for a whole game, so Sage is always the other player.
        player = line_up[PLACEABLE[ability].agent == "Sage"]
        for _ in range(2 if rng.random() < 0.06 else 1):  # picked up and placed again
            a = math.radians(deg + rng.gauss(0, 16))
            out.append(Cast(*key, player, ability, cx * CELL + rng.gauss(0, 90), cy * CELL + rng.gauss(0, 90),
                            math.cos(a), math.sin(a)))
    return out


def generate(out: Path) -> dict:
    rng = random.Random(2026)
    names = sorted({t for s in SCHEDULE for t in s[:2]})
    ids = {name: f"demo-{i + 1}" for i, name in enumerate(names)}
    games: dict[str, dict] = {}
    rounds: dict[tuple[str, str], set] = defaultdict(set)
    casts: dict[tuple[str, str], list[Cast]] = defaultdict(list)
    for si, (one, two, date) in enumerate(SCHEDULE):
        sid = f"demo-series-{si + 1:02d}"
        for gi, map_name in enumerate(MAPS if si % 2 else reversed(MAPS)):
            gid = f"{sid}-g{gi + 1}"
            games[gid] = {"game_number": str(gi + 1), "started_at": f"{date}T18:00:00Z", "map": map_name,
                          "team1_id": ids[one], "team2_id": ids[two], "team1_name": one, "team2_name": two}
            line_ups = {}
            for t in (one, two):
                pair = [f"{t.removeprefix('Demo ')} Sentinel", f"{t.removeprefix('Demo ')} Flex"]
                line_ups[t] = tuple(pair if rng.random() < 0.8 else reversed(pair))
            # First to 13: team one defends the first 12 rounds, team two the rest.
            total = 19 if "Demo Kestrels" in (one, two) else rng.randint(18, 24)
            for r in range(1, total + 1):
                team = one if r <= 12 else two
                rounds[(team, map_name)].add((sid, gid, r))
                casts[(team, map_name)] += _casts(rng, team, map_name, (sid, gid, r), date, line_ups[team])

    def write(path: Path, doc: dict) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(doc, sort_keys=True, indent=1) + "\n", encoding="utf-8")

    for map_name, rects in MAPS.items():
        write(out / "maps" / f"{map_name}.json", {"map": map_name, "outline": outline_doc(rects)})
    entries = []
    for name, tid in ids.items():
        maps = {m: team_map_doc(tid, m, rounds[(name, m)], casts[(name, m)], games) for m in MAPS}
        write(out / "teams" / f"{tid}.json", {"id": tid, "name": name, "maps": maps})
        entries.append(index_entry(tid, name, maps))
    doc = {"demo": True, "minDefenceRounds": MIN_DEFENCE_ROUNDS, "minGames": MIN_GAMES, "radiusCm": int(RADIUS_CM),
           "selfScout": SELF_SCOUT, "teams": entries, "maps": sorted(MAPS),
           "build": {"series": len(SCHEDULE), "games": len(games),
                     "defenceRounds": sum(len(r) for r in rounds.values()), "teams": len(names)}}
    write(out / "index.json", doc)
    return doc["build"]
