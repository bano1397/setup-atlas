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
  defenceRoundDates: Array(4).fill('2026-01-01').concat(Array(4).fill('2026-01-02'), ['2026-01-03']),
  defenceRounds: 9, maps: 2, enoughEvidence: true, hotspots: [hotspot],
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
    expect(result.maps).toBe(1)
    expect(headline('A', 'haven', result)).toMatch(/^Not enough evidence/)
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
    expect(headline('A', 'haven', result)).toMatch(/^Not enough evidence/)
  })
})

describe('date-filtered map counts (synthetic)', () => {
  it('preserves original maps without dates, including player-only filters', () => {
    expect(filterTeamMap(tm, all).maps).toBe(2)
    expect(filterTeamMap(tm, { ...all, player: 'Unknown' }).maps).toBe(2)
  })
  it('counts distinct series/game pairs across all kept hotspots', () => {
    const rows = [
      { ...hotspot.evidence[0], series: 'A', game: 1 },
      { ...hotspot.evidence[0], series: 'A', game: 2 },
      { ...hotspot.evidence[0], series: 'B', game: 1 },
    ]
    const input = { ...tm, maps: 10, hotspots: [
      { ...hotspot, evidence: rows.slice(0, 2) },
      { ...hotspot, id: 'b', evidence: [rows[0], rows[2]] },
    ] }
    for (const bounds of [{ from: '2026-01-01', to: '' }, { from: '', to: '2026-01-01' }]) {
      expect(filterTeamMap(input, { player: '', ...bounds }).maps).toBe(3)
      expect(filterTeamMap(input, { player: 'Unknown', ...bounds }).maps).toBe(0)
    }
    expect(input.maps).toBe(10)
    expect(filterTeamMap(input, { ...all, from: '2027-01-01' }).maps).toBe(0)
  })
})
