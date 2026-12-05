import type { TeamMap } from './types'

export interface RepeatedSetup {
  hotspotIds: string[]
  rounds: number
  defenceRounds: number
}

/** Count hotspot pairs, once per distinct series/game/round. */
export function mostRepeatedSetup(tm: TeamMap): RepeatedSetup | null {
  const rounds = new Map<string, Set<string>>()
  for (const hotspot of tm.hotspots) {
    for (const e of hotspot.evidence) {
      const key = JSON.stringify([e.series, e.game, e.round])
      if (!rounds.has(key)) rounds.set(key, new Set())
      rounds.get(key)!.add(hotspot.id)
    }
  }
  const counts = new Map<string, RepeatedSetup>()
  for (const ids of rounds.values()) {
    const sortedIds = [...ids].sort()
    for (let i = 0; i < sortedIds.length; i++) {
      for (let j = i + 1; j < sortedIds.length; j++) {
        const hotspotIds = [sortedIds[i], sortedIds[j]]
        const key = JSON.stringify(hotspotIds)
        const setup = counts.get(key)
        if (setup) setup.rounds++
        else counts.set(key, { hotspotIds, rounds: 1, defenceRounds: tm.defenceRounds })
      }
    }
  }
  return [...counts.values()].filter(s => s.rounds >= 2).sort((a, b) => {
    if (a.rounds !== b.rounds) return b.rounds - a.rounds
    for (let i = 0; i < a.hotspotIds.length; i++) {
      if (a.hotspotIds[i] !== b.hotspotIds[i]) return a.hotspotIds[i] < b.hotspotIds[i] ? -1 : 1
    }
    return 0
  })[0] ?? null
}
