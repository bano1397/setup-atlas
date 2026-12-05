import type { Hotspot, TeamMap } from './types'

export const MIN_DEFENCE_ROUNDS = 8
export const MIN_MAPS = 2
export const SELF_SCOUT_TEAM = 'Cloud9 GC'

export type EvidenceLevel = 'insufficient' | 'emerging' | 'strong'

/** A sample is usable only with enough defence rounds AND more than one map played. */
export function sampleIsUsable(tm: Pick<TeamMap, 'defenceRounds' | 'maps'>): boolean {
  return tm.defenceRounds >= MIN_DEFENCE_ROUNDS && tm.maps >= MIN_MAPS
}

export function share(h: Pick<Hotspot, 'rounds'>, tm: Pick<TeamMap, 'defenceRounds'>): number {
  if (tm.defenceRounds <= 0) return 0
  if (h.rounds > tm.defenceRounds) throw new Error('hotspot rounds exceed defence rounds')
  return h.rounds / tm.defenceRounds
}

export function evidenceLevel(h: Pick<Hotspot, 'rounds'>, tm: Pick<TeamMap, 'defenceRounds' | 'maps'>): EvidenceLevel {
  if (!sampleIsUsable(tm)) return 'insufficient'
  const s = share(h, tm)
  if (h.rounds >= 5 && s >= 0.4) return 'strong'
  return 'emerging'
}

export function fraction(h: Pick<Hotspot, 'rounds'>, tm: Pick<TeamMap, 'defenceRounds'>): string {
  return `${h.rounds}/${tm.defenceRounds}`
}

export function percent(h: Pick<Hotspot, 'rounds'>, tm: Pick<TeamMap, 'defenceRounds'>): string {
  return `${Math.round(share(h, tm) * 100)}%`
}

export function headline(team: string, map: string, tm: TeamMap): string {
  if (!sampleIsUsable(tm)) {
    return `Not enough evidence for ${team} on ${titleCase(map)}: ${tm.defenceRounds} defence rounds over ${tm.maps} map${tm.maps === 1 ? '' : 's'} (need ${MIN_DEFENCE_ROUNDS}+ rounds and ${MIN_MAPS}+ maps).`
  }
  const top = tm.hotspots[0]
  if (!top) return `${team} placed no tracked sentinel utility on ${titleCase(map)} defence in ${tm.defenceRounds} rounds.`
  return `${team} places ${top.agent} ${top.abilityName} at this spot in ${fraction(top, tm)} defence rounds (${percent(top, tm)}) on ${titleCase(map)}, across ${tm.maps} maps.`
}

export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function visibleHotspots(tm: TeamMap, opts: { minRounds: number; kinds: Set<string> }): Hotspot[] {
  return tm.hotspots.filter((h) => h.rounds >= opts.minRounds && opts.kinds.has(h.kind))
}
