import { describe, expect, it } from 'vitest'
import { dateInRange, filterHotspot, filterTeamMap, playersForMap } from './filters'
import { evidenceLevel, fraction, headline } from './insight'
import type { Hotspot, TeamMap } from './types'

const hotspot: Hotspot = {
  id: 'a', ability: 'trap', abilityName: 'Trap', agent: 'Sentinel', kind: 'trap',
  x: 0, y: 0, rounds: 3, casts: 4, aim: { dx: 1, dy: 0, concentration: 1 },
  evidence: ['2026-01-01', '2026-01-02', '2026-01-03'].map((date, i) => ({
    date, series: 'synthetic', game: 1, round: i + 1, opponent: 'B',
    players: i === 1 ? ['Bob'] : ['Ada', 'Bob'],
  })),
}
const tm: TeamMap = {
  defenceGames: [['2026-01-01', 4], ['2026-01-02', 4], ['2026-01-03', 1]].map(([date, rounds], i) => ({
    date: String(date), rounds: Number(rounds), series: 'synthetic', game: i + 1 })),
  defenceRounds: 9, maps: 3, enoughEvidence: true, hotspots: [hotspot],
}
const all = { player: '', from: '', to: '' }

describe('player and date filters (synthetic)', () => {
  it('lists unique sorted players across evidence', () => {
    expect(playersForMap(tm)).toEqual(['Ada', 'Bob'])
  })
  it('keeps all rows with empty filters without mutating input', () => {
    const result = filterTeamMap(tm, all)
    expect(result.hotspots[0].rounds).toBe(3)
    expect(result.defenceRounds).toBe(9)
    expect(hotspot.evidence).toHaveLength(3)
  })
  it('combines inclusive bounds and player membership with a date-only denominator', () => {
    const filters = { player: 'Ada', from: '2026-01-01', to: '2026-01-02' }
    const result = filterTeamMap(tm, filters)
    expect(result.defenceRounds).toBe(8)
    expect(result.hotspots[0].evidence).toEqual([hotspot.evidence[0]])
    expect(fraction(result.hotspots[0], result)).toBe('1/8')
    expect(result.maps).toBe(2) // both games count, even the one where Ada placed nothing
    expect(filterTeamMap(tm, { ...filters, player: '' }).defenceRounds).toBe(8)
  })
  it('handles open bounds, reversed ranges and empty matches', () => {
    expect(dateInRange('2026-01-01', { from: '', to: '2026-01-01' })).toBe(true)
    expect(dateInRange('2026-01-03', { from: '2026-01-02', to: '' })).toBe(true)
    expect(filterHotspot(hotspot, { ...all, player: 'Unknown' })).toBeNull()
    const result = filterTeamMap(tm, { ...all, from: '2026-02-01', to: '2026-01-01' })
    expect(result.defenceRounds).toBe(0)
    expect(result.hotspots).toEqual([])
  })
  it('applies the minimum sample rule to the filtered denominator', () => {
    const result = filterTeamMap(tm, { ...all, from: '2026-01-02' })
    expect(result.defenceRounds).toBe(5)
    expect(result.enoughEvidence).toBe(false)
    expect(evidenceLevel(result.hotspots[0], result)).toBe('insufficient')
    expect(headline('A', 'haven', result, result.hotspots[0], 'B2')).toMatch(/^Not enough evidence/)
  })
})

describe('games and order after filtering (synthetic)', () => {
  it('a date range that excludes nothing changes nothing', () => {
    const result = filterTeamMap(tm, { ...all, from: '2026-01-01', to: '2026-01-03' })
    expect([result.defenceRounds, result.maps, result.enoughEvidence]).toEqual([9, 3, true])
  })
  it('a player filter never changes rounds or games', () => {
    const result = filterTeamMap(tm, { ...all, player: 'Unknown' })
    expect([result.defenceRounds, result.maps, result.hotspots]).toEqual([9, 3, []])
  })
  it('sorts hotspots again by their filtered counts', () => {
    const other = { ...hotspot, id: 'b', rounds: 2, evidence: hotspot.evidence.slice(1).map((e) => ({ ...e, date: '2026-01-03' })) }
    const result = filterTeamMap({ ...tm, hotspots: [hotspot, other] }, { ...all, from: '2026-01-03' })
    expect(result.hotspots.map((h) => [h.id, h.rounds])).toEqual([['b', 2], ['a', 1]])
  })
})
