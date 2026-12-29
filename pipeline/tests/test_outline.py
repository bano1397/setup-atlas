from setup_atlas.outline import outline


def test_runs_cover_kept_cells_only():
    pts = [(0, 0), (10, 10), (150, 0), (160, 0), (950, 0)]  # cell (9,0) has one hit only
    o = outline(pts)
    assert o["w"] == 2 and o["h"] == 1
    assert o["runs"] == [[0, 0, 2]]


def test_empty():
    assert outline([]) == {"cell": 100, "x0": 0, "y0": 0, "w": 0, "h": 0, "runs": []}
