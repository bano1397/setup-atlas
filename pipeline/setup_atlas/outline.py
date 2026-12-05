"""Map outline from the density of recorded positions: no game artwork is used."""
from collections import Counter
from collections.abc import Iterable

CELL_CM = 100


def outline(points: Iterable[tuple[float, float]], cell: int = CELL_CM, min_hits: int = 2) -> dict:
    hits: Counter[tuple[int, int]] = Counter((int(x // cell), int(y // cell)) for x, y in points)
    keep = sorted(k for k, v in hits.items() if v >= min_hits)
    if not keep:
        return {"cell": cell, "x0": 0, "y0": 0, "w": 0, "h": 0, "rows": []}
    x0 = min(k[0] for k in keep); y0 = min(k[1] for k in keep)
    w = max(k[0] for k in keep) - x0 + 1; h = max(k[1] for k in keep) - y0 + 1
    rows: dict[int, list[int]] = {}
    for cx, cy in keep:
        rows.setdefault(cy - y0, []).append(cx - x0)
    runs = []
    for ry in sorted(rows):
        xs = sorted(rows[ry]); start = prev = xs[0]
        for x in xs[1:] + [None]:
            if x is not None and x == prev + 1:
                prev = x
                continue
            runs.append([ry, start, prev - start + 1])
            if x is not None:
                start = prev = x
    return {"cell": cell, "x0": x0 * cell, "y0": y0 * cell, "w": w, "h": h, "runs": runs}
