import type { Hotspot, TeamMap } from './types'

export const MIN_DEFENCE_ROUNDS = 8
export const MIN_MAPS = 2

export type EvidenceLevel = 'insufficient' | 'emerging' | 'strong'

/** A sample is usable only with enough defence rounds AND more than one game played. */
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

/** One sentence about the top visible hotspot. `cell` is its map grid reference. */
export function headline(who: string, map: string, tm: TeamMap, top: Hotspot | undefined, cell: string): string {
  const games = `${tm.maps} game${tm.maps === 1 ? '' : 's'}`
  if (!sampleIsUsable(tm)) {
    return `Not enough evidence for ${who} on ${titleCase(map)}: ${tm.defenceRounds} defence rounds over ${games} (need ${MIN_DEFENCE_ROUNDS}+ rounds and ${MIN_MAPS}+ games).`
  }
  if (!tm.hotspots.length) return `${who} placed no tracked sentinel utility on ${titleCase(map)} defence in ${tm.defenceRounds} rounds.`
  if (!top) return `No placement by ${who} on ${titleCase(map)} matches the utility type and minimum rounds you chose.`
  return `${who} uses ${top.agent} ${top.abilityName}${cell && ` from ${cell}`} in ${fraction(top, tm)} defence rounds (${percent(top, tm)}) on ${titleCase(map)}, across ${games}.`
}

export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function visibleHotspots(tm: TeamMap, opts: { minRounds: number; kinds: Set<string> }): Hotspot[] {
  return tm.hotspots.filter((h) => h.rounds >= opts.minRounds && opts.kinds.has(h.kind))
}
