import { describe, expect, it } from 'vitest'
import { evidenceLevel, fraction, headline, percent, sampleIsUsable, share, visibleHotspots } from './insight'
import type { Hotspot, TeamMap } from './types'

const hs = (rounds: number, kind: Hotspot['kind'] = 'trap'): Hotspot => ({
  id: `h${rounds}`, ability: 'trapwire', abilityName: 'Trapwire', agent: 'Cypher', kind,
  x: 0, y: 0, rounds, casts: rounds, aim: { dx: 1, dy: 0, concentration: 1 }, evidence: [],
})
const tm = (defenceRounds: number, maps: number, hotspots: Hotspot[] = []): TeamMap => ({
  defenceRoundDates: [], defenceRounds, maps, enoughEvidence: true, hotspots,
})

describe('sample rule', () => {
  it('needs both rounds and more than one map', () => {
    expect(sampleIsUsable(tm(12, 1))).toBe(false)
    expect(sampleIsUsable(tm(7, 3))).toBe(false)
    expect(sampleIsUsable(tm(8, 2))).toBe(true)
  })
  it('insufficient samples never get a level above insufficient', () => {
    expect(evidenceLevel(hs(12), tm(12, 1))).toBe('insufficient')
  })
})

describe('numbers', () => {
  it('formats fraction and percent from the same counts', () => {
    expect(fraction(hs(7), tm(12, 2))).toBe('7/12')
    expect(percent(hs(7), tm(12, 2))).toBe('58%')
  })
  it('rejects a numerator larger than the denominator', () => {
    expect(() => share(hs(13), tm(12, 2))).toThrow()
  })
  it('zero denominator gives zero share', () => {
    expect(share(hs(0), tm(0, 0))).toBe(0)
  })
  it('levels', () => {
    expect(evidenceLevel(hs(6), tm(12, 2))).toBe('strong')
    expect(evidenceLevel(hs(3), tm(12, 2))).toBe('emerging')
  })
})

describe('headline', () => {
  it('states the count, the share and the map count', () => {
    expect(headline('Team A', 'harbor', tm(40, 5, [hs(18)]))).toBe(
      'Team A places Cypher Trapwire at this spot in 18/40 defence rounds (45%) on Harbor, across 5 maps.')
  })
  it('refuses to claim on a small sample', () => {
    expect(headline('Team A', 'sunset', tm(12, 1, [hs(6)]))).toMatch(/^Not enough evidence/)
  })
  it('handles no hotspots', () => {
    expect(headline('Team A', 'abyss', tm(9, 2))).toMatch(/placed no tracked/)
  })
})

describe('filters', () => {
  it('filters by minimum rounds and kind', () => {
    const t = tm(20, 3, [hs(9), hs(2), hs(5, 'wall')])
    expect(visibleHotspots(t, { minRounds: 3, kinds: new Set(['trap']) }).map((h) => h.rounds)).toEqual([9])
  })
})
