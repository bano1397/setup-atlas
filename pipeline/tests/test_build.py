import json
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest

from setup_atlas import build
from setup_atlas.replay import SeriesReplay


@pytest.mark.parametrize(
    "defence_counts, enough",
    [([8], False), ([7, 0], False), ([8, 0], False), ([3, 4], False), ([4, 4], True)],
)
def test_enough_evidence_requires_rounds_from_two_games(monkeypatch, defence_counts, enough):
    games = {
        f"g{i}": {"series_id": "s1", "team1_id": "t1", "team2_id": "t2", "map": "haven",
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
        assert team["maps"]["haven"]["defenceRoundDates"] == sorted(
            date for i, count in enumerate(defence_counts)
            for date in [f"2026-01-{2-i:02d}"] * count
        )
        index = json.loads((out / "index.json").read_text())
        assert index["minDefenceRounds"] == 8
        assert index["minGames"] == 2
