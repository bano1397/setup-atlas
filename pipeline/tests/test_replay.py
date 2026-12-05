from setup_atlas.replay import replay
from tests.fakefeed import env, ev, start_game, start_round, use


def test_rounds_sides_and_uses():
    e1, u1 = use("trapwire", "a", "defender")
    e2, u2 = use("razorvine", "b", "attacker")
    feed = [start_game("g1"), start_round(1, {"a": "defender", "b": "attacker"}), u1,
            start_round(2, {"a": "attacker", "b": "defender"}), u2]
    r = replay("s1", feed)
    assert r.rounds_on_side("g1", "a", "defender") == {1}
    assert r.rounds_on_side("g1", "b", "defender") == {2}
    assert [(u.round_no, u.ability, u.side) for u in r.uses] == [(1, "trapwire", "defender"), (2, "razorvine", "attacker")]
    assert r.uses[0].event_id == e1["id"]
    assert r.team_names["a"] == "A"


def test_uses_before_first_round_are_ignored():
    _, u = use("trapwire", "a", "defender")
    r = replay("s1", [start_game("g1"), u])
    assert r.uses == []


def test_rolled_back_game_is_dropped():
    _, u = use("trapwire", "a", "defender")
    feed = [start_game("g1"), start_round(1, {"a": "defender"}), u,
            env(ev("series-!started-game", target={"id": "g1"})),
            start_game("g2"), start_round(1, {"a": "defender"})]
    r = replay("s1", feed)
    assert r.uses == []
    assert ("g1", "a") not in r.round_sides
    assert r.rounds_on_side("g2", "a", "defender") == {1}


def test_new_feed_session_resets_state():
    _, u = use("trapwire", "a", "defender")
    feed = [start_game("g1"), start_round(1, {"a": "defender"}), env(ev("grid-started-feed")), u]
    assert replay("s1", feed).uses == []


def test_round_side_is_authoritative_over_cast_side():
    # A cast tagged defender in a round where the team is recorded as attacker
    _, u = use("trapwire", "a", "defender")
    r = replay("s1", [start_game("g1"), start_round(12, {"a": "attacker"}), u])
    assert r.round_sides[("g1", "a")][r.uses[0].round_no] == "attacker"
