"""Deterministic, entirely synthetic public demo assets (stdlib only)."""
import json
from pathlib import Path
import random

from .catalog import PLACEABLE


def generate(out: Path) -> dict:
    rng = random.Random(2026)
    names = ['Demo Falcons', 'Demo Tide', 'Demo Lanterns', 'Demo Comets']
    maps = ['demo-harbor', 'demo-quarry']
    entries = []
    total_games = total_rounds = 0
    for directory in ('teams', 'maps'):
        (out / directory).mkdir(parents=True, exist_ok=True)
    def write(path, doc):
        path.write_text(json.dumps(doc, sort_keys=True, indent=2) + '\n', encoding='utf-8')
    for mi, map_name in enumerate(maps):
        # Two broad rooms connected by a narrow rectangular corridor.
        runs = [[y, 2, 10] for y in range(2, 12)]
        runs += [[y, 12, 8] for y in range(6 + mi, 9 + mi)]
        runs += [[y, 20, 10] for y in range(3, 14)]
        write(out / 'maps' / f'{map_name}.json', {'map': map_name, 'outline': {
            'cell': 200, 'x0': 0, 'y0': 0, 'w': 32, 'h': 16, 'runs': runs}})
    for ti, name in enumerate(names):
        team_id = f'demo-{ti + 1}'
        players = [f'Demo Pilot {ti + 1}-{p + 1}' for p in range(5)]
        team_maps = {}
        for mi, map_name in enumerate(maps):
            games = 3 + (ti + mi) % 4
            count = 6 if (ti, mi) == (0, 1) else 20 + 4 * (ti + mi)
            # Distribute distinct denominator rounds across 3–6 games.
            defence = [{'series': f'demo-series-{ti}-{mi}', 'game': g + 1,
                        'round': r + 1, 'date': f'2026-01-{g + 1:02d}',
                        'opponent': names[(ti + 1) % 4], 'players': players}
                       for g in range(games)
                       for r in range(count // games + (g < count % games))]
            total_games += games
            total_rounds += count
            # Left room, central corridor, and right room, in game coordinates.
            positions = [(1000, 1000), (1800, 2000), (3200, 1500 + mi * 200),
                         (4600, 1200), (5400, 2200)]
            frequencies = (0.55 + 0.03 * ti, 0.30, 0.25, 0.20, 0.15)
            hotspots = []
            for hi, ability in enumerate(list(PLACEABLE.values())[:5]):
                evidence = rng.sample(defence, max(1, round(count * frequencies[hi])))
                hotspots.append({'id': f'{map_name}-{hi}', 'ability': ability.id,
                    'abilityName': ability.name, 'agent': ability.agent, 'kind': ability.kind,
                    'x': positions[hi][0], 'y': positions[hi][1],
                    'rounds': len(evidence), 'casts': len(evidence),
                    'aim': {'dx': 1, 'dy': 0, 'concentration': 1}, 'evidence': evidence})
            team_maps[map_name] = {'defenceRoundDates': sorted(d['date'] for d in defence),
                'defenceRounds': count, 'maps': games, 'enoughEvidence': count >= 8,
                'hotspots': hotspots}
        write(out / 'teams' / f'{team_id}.json', {'id': team_id, 'name': name, 'maps': team_maps})
        entries.append({'id': team_id, 'name': name, 'maps': {
            m: {k: v[k] for k in ('defenceRounds', 'maps')} for m, v in team_maps.items()}})
    doc = {'demo': True, 'minDefenceRounds': 8, 'minGames': 2, 'radiusCm': 500,
           'teams': sorted(entries, key=lambda t: t['name'].lower()), 'maps': maps,
           'build': {'series': len(names) * len(maps), 'games': total_games,
                     'defenceRounds': total_rounds, 'teams': len(names)}}
    write(out / 'index.json', doc)
    return doc['build']
