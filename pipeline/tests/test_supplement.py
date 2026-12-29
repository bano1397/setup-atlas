from setup_atlas.supplement import choose, index


def frame(off, x):
    return {"offset_ms": off, "position": {"x": x, "y": 0, "z": 0}, "view": {"x": 1, "y": 0, "z": 0}}


def test_ok_uses_interpolated():
    row = {"quality": "ok", "interpolated": frame(0, 5)}
    assert choose(row).x == 5


def test_gap_exceeded_uses_closest_frame():
    row = {"quality": "gap_exceeded", "interpolated": frame(0, 999),
           "frame_before": frame(-40, 1), "frame_after": frame(900, 2)}
    assert choose(row).x == 1


def test_missing_both_is_none():
    assert choose({"quality": "missing_both", "interpolated": None}) is None


def test_index_skips_not_in_grid():
    rows = [{"in_grid": False, "grid_event_id": None, "quality": "ok", "interpolated": frame(0, 1)},
            {"in_grid": True, "grid_event_id": "e9", "quality": "ok", "interpolated": frame(0, 2)}]
    assert list(index(rows)) == ["e9"]


def test_row_without_a_position_is_skipped():
    assert choose({"quality": "ok", "interpolated": {"position": None, "view": {"x": 1, "y": 0}}}) is None
