"""Edge cases that planted bugs slipped through in the December audit."""
import json
from setup_atlas import build
from setup_atlas.cluster import cluster
from setup_atlas.supplement import choose
from .test_build import GAMES_HEADER, make_dataset, write_zst
from .test_cluster import c
from .test_supplement import frame


def test_only_finished_valorant_games_are_loaded(tmp_path):
    (tmp_path / "meta").mkdir()
    rows = [("ok", "val", "True", "True"), ("unfinished", "val", "True", "False"), ("other", "cs2", "True", "True")]
    (tmp_path / "meta" / "games.csv").write_text(GAMES_HEADER + "".join(
        f"{g},s1,{t},{v},{f},haven,1,2026-01-01T10:00:00Z,t1,t2,A,B\n" for g, t, v, f in rows))
    assert list(build.load_games(tmp_path)) == ["ok"]


def test_a_cast_joins_the_nearest_hotspot():
    assert sorted(h.x for h in cluster([c(1, 0, 0), c(2, 600, 0), c(3, 400, 0)])) == [0, 500]


def test_the_closest_frame_wins_even_when_it_is_later():
    assert choose({"quality": "gap_exceeded", "frame_before": frame(-900, 1), "frame_after": frame(40, 2)}).x == 2


def test_hotspots_rank_by_rounds_not_casts():
    assert len(cluster([c(1, 0, 0), c(1, 1, 0), c(1, 2, 0), c(1, 5000, 0), c(2, 5000, 0)])[0].rounds) == 2


def test_low_quality_positions_do_not_draw_the_map(tmp_path):
    make_dataset(tmp_path)
    far = {"game_id": "g1", "quality": "gap_exceeded", "interpolated": {"position": {"x": 9000, "y": 0}}}
    near = {"game_id": "g1", "quality": "ok", "interpolated": {"position": {"x": 0, "y": 0}}}
    write_zst(tmp_path / "val-ability-supplements" / "s1.jsonl.zst", [far, far, near, near])
    build.build(tmp_path, tmp_path / "out", None)
    assert json.loads((tmp_path / "out" / "maps" / "haven.json").read_text())["outline"]["w"] == 1
