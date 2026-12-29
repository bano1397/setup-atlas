import json
import re
from compression import zstd
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest

from setup_atlas import build
from setup_atlas.replay import SeriesReplay

from .fakefeed import start_game, start_round, use


def index_maps(out):
    return json.loads((out / "index.json").read_text())["teams"][0]["maps"]["haven"]


@pytest.mark.parametrize(
    "defence_counts, enough",
    [([8], False), ([7, 0], False), ([8, 0], False), ([3, 4], False), ([4, 4], True)],
)
def test_enough_evidence_requires_rounds_from_two_games(monkeypatch, defence_counts, enough):
    games = {
        f"g{i}": {"series_id": "s1", "team1_id": "t1", "team2_id": "t2", "map": "haven",
                  "game_number": str(i + 1), "team1_name": "T1", "team2_name": "T2",
                  "started_at": f"2026-01-{2-i:02d}T12:00:00Z"}
        for i in range(len(defence_counts))
    }
    rep = SeriesReplay("s1", round_sides={
        (gid, "t1"): {r: "defender" if r <= count else "attacker" for r in range(1, 9)}
        for gid, count in zip(games, defence_counts)
    })
    monkeypatch.setattr(build, "load_games", lambda root: games)
    monkeypatch.setattr(build, "stream_jsonl_zst", lambda path: iter(()))
    monkeypatch.setattr(build, "replay", lambda sid, events: rep)
    with TemporaryDirectory(dir=Path(__file__).parent) as directory:
        root = Path(directory)
        (root / "val").mkdir()
        (root / "val-ability-supplements").mkdir()
        (root / "val" / "events_s1_grid.jsonl.zst").touch()
        (root / "val-ability-supplements" / "s1.jsonl.zst").touch()
        out = root / "output"
        build.build(root, out, None)
        team = json.loads((out / "teams" / "t1.json").read_text())
        assert team["maps"]["haven"]["defenceRounds"] == sum(defence_counts)
        assert team["maps"]["haven"]["enoughEvidence"] is enough
        played = [c for c in defence_counts if c]
        assert team["maps"]["haven"]["maps"] == len(played)  # games without defence rounds do not count
        assert sorted(g["rounds"] for g in team["maps"]["haven"]["defenceGames"]) == sorted(played)
        assert index_maps(out) == {"defenceRounds": sum(defence_counts), "maps": len(played)}
        index = json.loads((out / "index.json").read_text())
        assert index["minDefenceRounds"] == 8
        assert index["minGames"] == 2


GAMES_HEADER = ("game_id,series_id,title,session_valid,finished,map,game_number,started_at,"
                "team1_id,team2_id,team1_name,team2_name\n")


def write_zst(path, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with zstd.open(path, "wt", encoding="utf-8") as f:
        f.writelines(json.dumps(r) + "\n" for r in rows)


def make_dataset(root):
    """Two valid games and one invalid session, written as real files. T1 defends rounds 1-5."""
    (root / "meta").mkdir(parents=True)
    rows = "".join(f"g{i},s1,val,{valid},True,haven,{i},2026-01-0{i}T10:00:00Z,t1,t2,Alpha,Beta\n"
                   for i, valid in [(1, "True"), (2, "True"), (3, "False")])
    (root / "meta" / "games.csv").write_text(GAMES_HEADER + rows)
    feed, supplement = [], []

    def cast(ability, team, side, x):
        event, envelope = use(ability, team, side)
        feed.append(envelope)
        supplement.append({"in_grid": True, "grid_event_id": event["id"], "quality": "ok",
                           "interpolated": {"position": {"x": x, "y": 0, "z": 0}, "view": {"x": 0, "y": 1}}})

    for g in (1, 2, 3):
        feed.append(start_game(f"g{g}"))
        for r in range(1, 7):
            defending = r <= 5
            feed.append(start_round(r, {"t1": "defender" if defending else "attacker",
                                        "t2": "attacker" if defending else "defender"}))
            # Round 6 is an attack round, but the cast claims "defender": the round side must win.
            cast("trapwire", "t1", "defender", 100 if r % 2 else 300)
            cast("not-placeable", "t1", "defender", 0)
    write_zst(root / "val" / "events_s1_grid.jsonl.zst", feed)
    write_zst(root / "val-ability-supplements" / "s1.jsonl.zst", supplement)


def test_full_build_from_files(tmp_path):
    make_dataset(tmp_path / "data")
    meta = build.build(tmp_path / "data", tmp_path / "out", None)
    tm = json.loads((tmp_path / "out" / "teams" / "t1.json").read_text())["maps"]["haven"]
    assert (tm["defenceRounds"], tm["maps"], tm["enoughEvidence"]) == (10, 2, True)  # invalid g3 excluded
    assert meta["side_mismatch_dropped"] == 2
    [spot] = tm["hotspots"]
    assert (spot["rounds"], spot["casts"], spot["agent"]) == (10, 10, "Cypher")
    assert spot["x"] == 180  # mean of six casts at 100 and four at 300
    assert spot["aim"]["dy"] == 1
    assert {e["opponent"] for e in spot["evidence"]} == {"Beta"}
    assert max(e["round"] for e in spot["evidence"]) == 5
    assert [e["date"] for e in spot["evidence"]] == ["2026-01-01"] * 5 + ["2026-01-02"] * 5


def test_nothing_is_overwritten_when_no_series_match(tmp_path):
    make_dataset(tmp_path / "data")
    out = tmp_path / "out"
    build.build(tmp_path / "data", out, None)
    before = (out / "index.json").read_bytes()
    with pytest.raises(SystemExit, match="No matching series"):
        build.build(tmp_path / "data", out, {"Typo"})
    (tmp_path / "data" / "val" / "events_s1_grid.jsonl.zst").unlink()
    with pytest.raises(SystemExit, match="No series files"):
        build.build(tmp_path / "data", out, None)
    assert (out / "index.json").read_bytes() == before


def test_wrong_data_path_has_a_clear_message(tmp_path):
    with pytest.raises(SystemExit, match="--data"):
        build.build(tmp_path, tmp_path / "out", None)


def test_parallel_build_matches_one_process(tmp_path, monkeypatch):
    """Twelve copies of the synthetic series: the worker processes must not change any result."""
    root = tmp_path / "data"
    make_dataset(root)
    header, *rows = (root / "meta" / "games.csv").read_text().splitlines()
    ids = sorted({r.split(",")[1] for r in rows})
    lines = [header]
    for i in range(12):
        lines += [",".join([f"{c[0]}x{i}", f"{c[1]}x{i}", *c[2:]]) for c in (r.split(",") for r in rows)]
        for sid in ids:
            for src, dst in ((root / "val" / f"events_{sid}_grid.jsonl.zst", root / "val" / f"events_{sid}x{i}_grid.jsonl.zst"),
                             (root / "val-ability-supplements" / f"{sid}.jsonl.zst", root / "val-ability-supplements" / f"{sid}x{i}.jsonl.zst")):
                if src.exists():
                    text = zstd.open(src, "rt").read()
                    for gid in {r.split(",")[0] for r in rows}:
                        text = text.replace(f'"{gid}"', f'"{gid}x{i}"')
                    # Different positions, so the copies do not all collapse into one hotspot.
                    text = re.sub(r'"x": (-?[\d.]+)', lambda m: f'"x": {float(m[1]) + i * 170}', text)
                    with zstd.open(dst, "wt") as f:
                        f.write(text)
    (root / "meta" / "games.csv").write_text("\n".join(lines) + "\n")
    build.build(root, tmp_path / "many", None)
    monkeypatch.setattr(build, "ProcessPoolExecutor", lambda workers: build.nullcontext())
    build.build(root, tmp_path / "one", None)
    files = sorted(p.relative_to(tmp_path / "one") for p in (tmp_path / "one" / "teams").rglob("*.json"))
    assert files and json.loads((tmp_path / "one" / files[0]).read_text())["maps"]
    assert all((tmp_path / "one" / p).read_bytes() == (tmp_path / "many" / p).read_bytes() for p in files)
