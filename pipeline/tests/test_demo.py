import json
from collections import Counter

from setup_atlas.catalog import PLACEABLE
from setup_atlas.demo import generate


def test_demo(tmp_path):
    a, b = tmp_path / 'a', tmp_path / 'b'
    generate(a)
    generate(b)
    files = sorted(p.relative_to(a) for p in a.rglob('*.json'))
    assert len(files) == 7
    assert all((a / p).read_bytes() == (b / p).read_bytes() for p in files)
    index = json.loads((a / 'index.json').read_text())
    assert index['demo'] and index['minGames'] == 2
    warnings = 0
    for entry in index['teams']:
        team = json.loads((a / 'teams' / f"{entry['id']}.json").read_text())
        players = set()
        for name, tm in team['maps'].items():
            n = tm['defenceRounds']
            assert len(tm['defenceRoundDates']) == n
            assert entry['maps'][name] == {'defenceRounds': n, 'maps': tm['maps']}
            assert tm['enoughEvidence'] == (n >= 8 and tm['maps'] >= 2)
            warnings += not tm['enoughEvidence']
            # Generator spreads n rounds over tm['maps'] games as evenly as possible.
            k = tm['maps']
            denominator = {(g + 1, r + 1) for g in range(k) for r in range(n // k + (g < n % k))}
            assert len(denominator) == n
            for h in tm['hotspots']:
                assert h['ability'] in PLACEABLE
                assert h['rounds'] <= n
                assert len(h['evidence']) == h['rounds'] <= h['casts']
                keys = {(e['series'], e['game'], e['round']) for e in h['evidence']}
                assert len(keys) == h['rounds']
                assert {(g, r) for _, g, r in keys} <= denominator
                assert Counter(e['date'] for e in h['evidence']) <= Counter(tm['defenceRoundDates'])
                for e in h['evidence']:
                    assert e['date'] == f"2026-01-{e['game']:02d}"
                    players.update(e['players'])
        assert len(players) == 5
    assert warnings == 1
