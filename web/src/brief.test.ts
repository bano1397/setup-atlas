import { describe, expect, it } from 'vitest'
import { habitShift, suggestion, topHabits } from './brief'
import type { Hotspot, TeamMap } from './types'

const spot = (id: string, rounds: [game: number, round: number][]): Hotspot => ({
  id, ability: id, abilityName: id, agent: 'X', kind: 'trap', x: 0, y: 0, rounds: rounds.length, casts: rounds.length,
  aim: { dx: 1, dy: 0, concentration: 1 },
  evidence: rounds.map(([game, round]) => ({ series: `s${game}`, game: 1, round, date: `2026-01-0${game}`, opponent: `Opp ${game}`, players: ['P'] })),
})
const tm = (hotspots: Hotspot[], maps = 2): TeamMap => ({
  defenceRounds: 12, maps, enoughEvidence: maps > 1, hotspots,
  defenceGames: [{ series: 's1', game: 1, date: '2026-01-01', rounds: 6 }, { series: 's2', game: 1, date: '2026-01-02', rounds: 6 }].slice(0, maps),
})
const a = spot('a', [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2]])
const b = spot('b', [[1, 1], [1, 2], [2, 1], [2, 6]])
const c = spot('c', [[1, 3], [2, 2]])

describe('match brief (synthetic)', () => {
  it('finds the partner used in the same rounds and the latest game count', () => {
    const [first] = topHabits(tm([a, b, c]))
    expect(first.partner).toMatchObject({ spot: { id: 'b' }, rounds: 3 })
    expect(first.latest).toEqual({ date: '2026-01-02', opponent: 'Opp 2', rounds: 2, of: 6 })
  })
  it('claims nothing on a thin sample', () => {
    expect(topHabits(tm([a, b], 1))).toEqual([])
  })
  it('skips single-round spots and keeps at most three habits', () => {
    expect(topHabits(tm([a, b, c, spot('d', [[1, 5], [1, 6]])])).map((h) => h.spot.id)).toEqual(['a', 'b', 'c'])
    expect(topHabits(tm([spot('one', [[1, 1]])]))).toEqual([])
  })
  it('has a response for every ability in the demo, and its own line for the own team', () => {
    expect(suggestion('shear', false)).toMatch(/behind the first player/)
    expect(suggestion('arc-rose', false)).toMatch(/flash/)
    expect(suggestion('trapwire', true)).toMatch(/second setup/)
    expect(suggestion('unknown', false)).toMatch(/^Expect utility/)
  })
})

describe('habit shift (synthetic)', () => {
  const games = (rounds: number[]) => rounds.map((n, i) => ({ series: `s${i + 1}`, game: 1, date: `2026-01-0${i + 1}`, rounds: n }))
  const map = (hotspots: Hotspot[], rounds: number[]): TeamMap => ({
    hotspots, defenceGames: games(rounds), defenceRounds: rounds.reduce((a, n) => a + n, 0), maps: rounds.length, enoughEvidence: true })
  const oldSpot = spot('old', [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1]])
  const newSpot = spot('new', [[2, 3], [3, 2], [3, 3], [4, 1], [4, 2]])

  it('compares the last two games with the ones before', () => {
    expect(habitShift(map([oldSpot, newSpot], [5, 5, 5, 5]))).toMatchObject({
      since: '2026-01-03',
      up: { spot: { id: 'new' }, recent: 4, recentOf: 10, before: 1, beforeOf: 10 },
      down: { spot: { id: 'old' }, recent: 1, recentOf: 10, before: 4, beforeOf: 10 },
    })
  })
  it('stays silent when either block is too small or nothing moved', () => {
    expect(habitShift(map([oldSpot, newSpot], [5, 5, 3, 4]))).toBeNull()
    expect(habitShift(map([newSpot], [5, 5, 5]))).toBeNull()
    expect(habitShift(map([spot('flat', [[1, 1], [2, 1], [3, 1], [4, 1]])], [5, 5, 5, 5]))).toBeNull()
  })
})
