"""Hand-written synthetic feed builder for tests. Contains no GRID data."""
import itertools

_ids = itertools.count(1)


def ev(type_, actor=None, target=None):
    return {"id": f"e{next(_ids)}", "type": type_, "actor": actor or {}, "target": target or {}}


def env(*events):
    return {"events": list(events)}


def start_game(gid):
    return env(ev("series-started-game", target={"id": gid}))


def start_round(n, sides):
    teams = [{"id": t, "name": t.upper(), "side": s} for t, s in sides.items()]
    return env(ev("game-started-round", target={"id": f"r{n}", "state": {"sequenceNumber": n, "teams": teams}}))


def use(ability, team, side, player="p1"):
    e = ev("player-used-ability",
           actor={"id": player, "state": {"teamId": team, "side": side, "name": player.upper()}},
           target={"id": ability})
    return e, env(e)
