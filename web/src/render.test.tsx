import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EvidencePanel } from './EvidencePanel'
import { MapView } from './MapView'
import { MatchBrief } from './MatchBrief'
import { topHabits } from './brief'
import { evidenceLevel } from './insight'
import type { Hotspot, TeamMap } from './types'

const ev = (game: number, round: number) => ({ series: 's', game, round, date: '2026-01-01', opponent: 'O', players: ['P'] })
const spot = (id: string, evidence = [ev(1, 1), ev(1, 2), ev(2, 1)]): Hotspot => ({
  id, ability: 'shear', abilityName: id, agent: 'X', kind: 'wall', x: 50, y: 350, rounds: evidence.length, casts: 9,
  aim: { dx: 0, dy: 1, concentration: 1 }, evidence })
const tm = (hotspots: Hotspot[]): TeamMap => ({ defenceRounds: 12, maps: 2, enoughEvidence: true, hotspots,
  defenceGames: [1, 2].map((game) => ({ series: 's', game, date: '2026-01-01', rounds: 6 })) })
const none = () => {}

describe('evidence rules', () => {
  it('needs five rounds for a strong pattern', () =>
    expect(evidenceLevel({ rounds: 4 }, { defenceRounds: 8, maps: 2 })).toBe('emerging'))
  it('counts only the last game of a series as the latest game', () =>
    expect(topHabits(tm([spot('a')]))[0].latest!.rounds).toBe(1))
  it('does not call one shared round a partner', () =>
    expect(topHabits(tm([spot('a'), spot('b', [ev(1, 1), ev(2, 5)])]))[0].partner).toBeNull())
})

describe('what is drawn', () => {
  it('puts high y at the top, for the outline and the aim cone', () => {
    const html = renderToStaticMarkup(<MapView outline={{ cell: 100, x0: 0, y0: 0, w: 1, h: 4, runs: [[3, 0, 1]] }} teamMap={tm([spot('a')])}
      hotspots={[spot('a')]} selected={null} pair={[]} onSelect={none} />)
    const box = document.createElement('div')
    box.innerHTML = html
    expect(box.querySelector('.outline rect')!.getAttribute('y')).toBe('0')
    expect(Number(box.querySelector('.cone')!.getAttribute('d')!.match(/L[^,]+,(\S+)/)![1])).toBeLessThan(50)
  })
  it('gives a response against an opponent and a warning for the own team', () => {
    const brief = (self: boolean) => renderToStaticMarkup(<MatchBrief team="T" map="m" teamMap={tm([spot('a')])} self={self} demo={false}
      scope="" place={() => ' from A1'} onShow={none} />)
    expect(brief(false)).toContain('behind the first player')
    expect(brief(true)).toContain('Rehearse a second setup')
  })
  it('hides the total number of casts while filters apply', () => {
    const panel = (filtered: boolean) => renderToStaticMarkup(<EvidencePanel spot={spot('a')} cell="A1" teamMap={tm([])} filtered={filtered} onClose={none} />)
    expect(panel(false)).toContain('Total casts')
    expect(panel(true)).not.toContain('Total casts')
  })
})
