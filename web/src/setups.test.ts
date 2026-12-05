import { describe, expect, it } from 'vitest'
import { mostRepeatedSetup } from './setups'
import { filterTeamMap } from './filters'
import type { Hotspot, TeamMap } from './types'

function fixture(sets: string[][]): TeamMap {
  const ids = [...new Set(sets.flat())]
  return {
    maps: 3, defenceRounds: 20, defenceRoundDates: [], enoughEvidence: true,
    hotspots: ids.map(id => ({
      id, ability: id, abilityName: id, agent: 'Synthetic', kind: 'trap',
      x: 0, y: 0, rounds: 10, casts: 10,
      aim: { dx: 0, dy: 0, concentration: 1 },
      evidence: sets.flatMap((set, round) => set.filter(value => value === id).map(() => ({
        series: 'synthetic', game: 1, round, date: '2026-01-01', opponent: 'Synthetic', players: ['Ada'],
      }))),
    } satisfies Hotspot)),
  }
}

describe('mostRepeatedSetup (synthetic)', () => {
  it('counts pairs across larger sets once per round and preserves the denominator without mutation', () => {
    const tm = fixture([['b', 'a', 'a'], ['a', 'b'], ['a', 'b', 'c']])
    const before = JSON.stringify(tm)
    expect(mostRepeatedSetup(tm)).toEqual({ hotspotIds: ['a', 'b'], rounds: 3, defenceRounds: 20 })
    expect(JSON.stringify(tm)).toBe(before)
  })
  it('returns null for empty, singleton, or nonrepeating sets', () => {
    for (const sets of [[], [['a'], ['a']], [['a', 'b']], [['a', 'b'], ['a', 'c']]]) {
      expect(mostRepeatedSetup(fixture(sets))).toBeNull()
    }
  })
  it('breaks frequency ties by lexicographically lower ids', () => {
    expect(mostRepeatedSetup(fixture([
      ['a', 'b'], ['a', 'b'], ['d', 'e', 'f'], ['f', 'd', 'e'],
      ['a', 'c', 'd'], ['a', 'c', 'd'],
    ]))?.hotspotIds).toEqual(['a', 'b'])
  })
  it('counts a pair in every containing round', () => {
    expect(mostRepeatedSetup(fixture([
      ['a', 'b'], ['a', 'b'], ['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c'],
    ]))?.rounds).toBe(5)
  })
  it('distinguishes games and series in round keys', () => {
    const tm = fixture([['a', 'b'], ['a', 'b'], ['a', 'b']])
    for (const h of tm.hotspots) h.evidence.forEach((e, i) => {
      e.round = 1
      e.game = i === 1 ? 2 : 1
      e.series = i === 2 ? 'other' : 'synthetic'
    })
    expect(mostRepeatedSetup(tm)?.rounds).toBe(3)
  })
  it('uses the player and date filtered evidence', () => {
    const tm = fixture([['a', 'b'], ['a', 'b']])
    tm.hotspots[1].evidence[1].players = ['Bob']
    expect(mostRepeatedSetup(filterTeamMap(tm, { player: 'Ada', from: '', to: '' }))).toBeNull()
    expect(mostRepeatedSetup(filterTeamMap(tm, { player: '', from: '2026-02-01', to: '' }))).toBeNull()
  })
})
