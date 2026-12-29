import type { Hotspot, TeamMap } from './types'
import { sampleIsUsable } from './insight'

export interface Filters {
  player: string
  from: string
  to: string
}

/** ISO calendar dates compare lexically; both bounds are inclusive. */
export function dateInRange(date: string, filters: Pick<Filters, 'from' | 'to'>): boolean {
  return (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to)
}

export function playersForMap(tm: TeamMap): string[] {
  return [...new Set(tm.hotspots.flatMap(h => h.evidence.flatMap(e => e.players)))].sort()
}

export function filterHotspot(h: Hotspot, filters: Filters): Hotspot | null {
  const evidence = h.evidence.filter(e => dateInRange(e.date, filters)
    && (!filters.player || e.players.includes(filters.player)))
  return evidence.length ? { ...h, evidence, rounds: evidence.length } : null
}

export function filterTeamMap(tm: TeamMap, filters: Filters): TeamMap {
  const defenceGames = tm.defenceGames.filter(g => dateInRange(g.date, filters))
  const result = {
    ...tm,
    defenceGames,
    defenceRounds: defenceGames.reduce((n, g) => n + g.rounds, 0),
    maps: defenceGames.length,
    hotspots: tm.hotspots.map(h => filterHotspot(h, filters))
      .filter((h): h is Hotspot => h !== null).sort((a, b) => b.rounds - a.rounds),
  }
  return { ...result, enoughEvidence: sampleIsUsable(result) }
}
