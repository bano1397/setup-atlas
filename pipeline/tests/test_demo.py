import json

from setup_atlas.catalog import PLACEABLE
from setup_atlas.demo import SELF_SCOUT, generate


def test_demo(tmp_path):
    a, b = tmp_path / 'a', tmp_path / 'b'
    generate(a)
    generate(b)
    files = sorted(p.relative_to(a) for p in a.rglob('*.json'))
    assert len(files) == 8
    assert all((a / p).read_bytes() == (b / p).read_bytes() for p in files)
    index = json.loads((a / 'index.json').read_text())
    assert index['demo'] and index['minGames'] == 2
    assert SELF_SCOUT == index['selfScout'] and SELF_SCOUT in {t['name'] for t in index['teams']}
    thin = []
    agents = {}
    for entry in index['teams']:
        assert entry['name'].startswith('Demo ')
        team = json.loads((a / 'teams' / f"{entry['id']}.json").read_text())
        for name, tm in team['maps'].items():
            n, played = tm['defenceRounds'], tm['defenceGames']
            assert sum(g['rounds'] for g in played) == n
            assert entry['maps'][name] == {'defenceRounds': n, 'maps': len(played)}
            assert all(1 <= g['rounds'] <= 12 for g in played)
            if not tm['enoughEvidence']:
                thin.append(entry['name'])
            games = {(g['series'], g['game'], g['date']) for g in played}
            for h in tm['hotspots']:
                assert h['ability'] in PLACEABLE
                assert len(h['evidence']) == h['rounds'] <= min(n, h['casts'])
                assert len({(e['series'], e['game'], e['round']) for e in h['evidence']}) == h['rounds']
                assert {(e['series'], e['game'], e['date']) for e in h['evidence']} <= games
                for e in h['evidence']:  # agents are locked for a whole game
                    assert agents.setdefault((e['series'], e['game'], e['players'][0]), h['agent']) == h['agent']
                    assert agents.setdefault((e['series'], e['game'], entry['id'], h['agent']), e['players']) == e['players']
                assert all(len(e['players']) == 1 and e['opponent'] != entry['name'] for e in h['evidence'])
    assert thin == ['Demo Kestrels'] * 2


def test_committed_demo_matches_the_generator(tmp_path):
    from pathlib import Path
    committed = Path(__file__).parents[2] / 'web' / 'public' / 'demo'
    generate(tmp_path)
    for p in tmp_path.rglob('*.json'):
        assert p.read_bytes() == (committed / p.relative_to(tmp_path)).read_bytes()
