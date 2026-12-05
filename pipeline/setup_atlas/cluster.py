"""Group casts into hotspots and count the distinct rounds behind each one."""
import math
from dataclasses import dataclass, field

RADIUS_CM = 500.0


@dataclass(frozen=True)
class Cast:
    series_id: str
    game_id: str
    round_no: int
    player: str
    ability: str
    x: float
    y: float
    vx: float
    vy: float

    @property
    def round_key(self) -> tuple[str, str, int]:
        return (self.series_id, self.game_id, self.round_no)


@dataclass
class Hotspot:
    ability: str
    x: float
    y: float
    casts: list[Cast] = field(default_factory=list)

    @property
    def rounds(self) -> set[tuple[str, str, int]]:
        return {c.round_key for c in self.casts}

    def aim(self) -> tuple[float, float, float]:
        """Mean aim direction and its concentration (1 = all casts aimed the same way)."""
        sx = sum(c.vx for c in self.casts)
        sy = sum(c.vy for c in self.casts)
        n = sum(math.hypot(c.vx, c.vy) for c in self.casts) or 1.0
        length = math.hypot(sx, sy)
        if length == 0:
            return 0.0, 0.0, 0.0
        return sx / length, sy / length, length / n


def cluster(casts: list[Cast], radius: float = RADIUS_CM) -> list[Hotspot]:
    """Deterministic greedy clustering per ability: each cast joins the nearest hotspot of the
    same ability whose centre is within `radius`, else starts a new one."""
    spots: list[Hotspot] = []
    for c in sorted(casts, key=lambda c: (c.ability, c.series_id, c.game_id, c.round_no, c.x, c.y)):
        best, best_d = None, radius
        for h in spots:
            if h.ability != c.ability:
                continue
            d = math.hypot(h.x - c.x, h.y - c.y)
            if d < best_d:
                best, best_d = h, d
        if best is None:
            spots.append(Hotspot(c.ability, c.x, c.y, [c]))
        else:
            best.casts.append(c)
            n = len(best.casts)
            best.x += (c.x - best.x) / n
            best.y += (c.y - best.y) / n
    return sorted(spots, key=lambda h: (-len(h.rounds), -len(h.casts), h.ability))
