"""Ability supplement: precise cast position and aim, keyed by GRID event id."""
from collections.abc import Iterable
from dataclasses import dataclass


@dataclass(frozen=True)
class Placement:
    x: float
    y: float
    z: float
    vx: float
    vy: float
    quality: str


def choose(row: dict) -> Placement | None:
    """Apply the supplement README rule: use `interpolated`, except for gap_exceeded,
    where the frame closest in time is used instead."""
    q = row.get("quality", "")
    if q == "missing_both":
        return None
    if q == "gap_exceeded":
        frames = [f for f in (row.get("frame_before"), row.get("frame_after")) if f]
        if not frames:
            return None
        src = min(frames, key=lambda f: abs(f["offset_ms"]))
    else:
        src = row.get("interpolated")
        if not src:
            return None
    p, v = src.get("position"), src.get("view")
    if not p or not v:
        return None
    return Placement(p["x"], p["y"], p.get("z", 0.0), v["x"], v["y"], q)


def index(rows: Iterable[dict]) -> dict[str, Placement]:
    out: dict[str, Placement] = {}
    for r in rows:
        if r.get("in_grid") and r.get("grid_event_id"):
            pl = choose(r)
            if pl:
                out[r["grid_event_id"]] = pl
    return out
