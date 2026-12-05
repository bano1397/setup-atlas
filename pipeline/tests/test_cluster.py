import math

from setup_atlas.cluster import Cast, cluster


def c(r, x, y, ab="trapwire", g="g1", vx=1.0, vy=0.0):
    return Cast("s1", g, r, "P", ab, x, y, vx, vy)


def test_counts_distinct_rounds_not_casts():
    spots = cluster([c(1, 0, 0), c(1, 50, 0), c(2, 0, 30), c(3, 5000, 5000)])
    assert len(spots[0].rounds) == 2 and len(spots[0].casts) == 3
    assert len(spots[1].rounds) == 1


def test_abilities_never_merge():
    spots = cluster([c(1, 0, 0, "trapwire"), c(2, 0, 0, "alarmbot")])
    assert len(spots) == 2


def test_same_round_in_two_games_counts_twice():
    spots = cluster([c(1, 0, 0, g="g1"), c(1, 0, 0, g="g2")])
    assert len(spots[0].rounds) == 2


def test_radius_boundary():
    assert len(cluster([c(1, 0, 0), c(2, 499, 0)])) == 1
    assert len(cluster([c(1, 0, 0), c(2, 501, 0)])) == 2


def test_aim_concentration():
    same = cluster([c(1, 0, 0, vx=1, vy=0), c(2, 0, 0, vx=1, vy=0)])[0].aim()
    assert math.isclose(same[2], 1.0)
    opposite = cluster([c(1, 0, 0, vx=1, vy=0), c(2, 0, 0, vx=-1, vy=0)])[0].aim()
    assert opposite[2] == 0.0


def test_deterministic_order():
    casts = [c(r, (r * 37) % 300, 0) for r in range(1, 20)]
    a = [(h.x, len(h.rounds)) for h in cluster(casts)]
    b = [(h.x, len(h.rounds)) for h in cluster(list(reversed(casts)))]
    assert a == b
