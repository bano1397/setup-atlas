import { evidenceLevel, sampleIsUsable } from './insight'
import type { Evidence, Hotspot, TeamMap } from './types'

export interface Habit {
  spot: Hotspot
  /** The hotspot most often used in the same rounds as `spot`. */
  partner: { spot: Hotspot; rounds: number } | null
  latest: { date: string; opponent: string; rounds: number; of: number } | null
}

const roundKey = (e: Evidence) => JSON.stringify([e.series, e.game, e.round])

/** The top habits of a team on one map. Empty when the sample is too small to claim any. */
export function topHabits(tm: TeamMap, limit = 3): Habit[] {
  if (!sampleIsUsable(tm)) return []
  const last = tm.defenceGames.at(-1)
  const opponent = tm.hotspots.flatMap(h => h.evidence).find(e => e.series === last?.series)?.opponent ?? ''
  return tm.hotspots.filter(h => h.rounds >= 2 && evidenceLevel(h, tm) !== 'insufficient').slice(0, limit).map(spot => {
    const rounds = new Set(spot.evidence.map(roundKey))
    const partner = tm.hotspots.filter(h => h.id !== spot.id)
      .map(h => ({ spot: h, rounds: h.evidence.filter(e => rounds.has(roundKey(e))).length }))
      .filter(p => p.rounds >= 2)
      .sort((a, b) => b.rounds - a.rounds)[0] ?? null
    const latest = last ? {
      date: last.date, opponent, of: last.rounds,
      rounds: spot.evidence.filter(e => e.series === last.series && e.game === last.game).length,
    } : null
    return { spot, partner, latest }
  })
}

/** What to do about each ability. Fixed rules, not a model and not a claim about results. */
const RESPONSE: Record<string, string> = {
  trapwire: 'Expect a tripwire near here. Look for it and shoot it before anyone runs through.',
  'cyber-cage': 'Expect vision to be cut near here. Do not cross the cage alone.',
  spycam: 'Expect to be seen from here. Shoot the camera before you show numbers.',
  alarmbot: 'Expect an Alarmbot near here. Bait it out or shoot it before the team commits.',
  nanoswarm: 'Expect hidden damage near here. Do not stop or plant in the open without checking for it.',
  turret: 'Expect a Turret to spot the first player. Break it together, not one by one.',
  razorvine: 'Expect a hidden slow and damage near here. Do not force a fast run through it.',
  shear: 'Expect a wall to rise behind the first player through. Cross together so nobody is cut off.',
  'arc-rose': 'Expect a hidden flash near here. Find and break it, or clear the angle with a partner.',
  trademark: 'Expect a trap watching the flank near here. Destroy it before you rotate.',
  rendezvous: 'Expect Chamber to fight near here and teleport out. Trade fast or do not take the duel.',
  'sonic-sensor': 'Expect a sensor that reacts to sound near here. Walk, or break it first.',
  'barrier-mesh': 'Expect the path near here to be blocked for a while. Have a second route ready.',
  'barrier-orb': 'Expect a wall near here. Break it together or have a second route ready.',
  chokehold: 'Expect a trap that holds players in place near here. Shoot it before it activates.',
  interceptor: 'Expect thrown utility to be destroyed near here. Break the Interceptor before you use yours.',
}

export function suggestion(ability: string, self: boolean): string {
  if (self) return 'Opponents can prepare for this. Rehearse a second setup and mix it in.'
  return RESPONSE[ability] ?? 'Expect utility near here. Clear it before the team commits.'
}

export interface Shift {
  /** First date of the recent block: the team's last two games. */
  since: string
  up: Move
  down: Move | null
}
interface Move { spot: Hotspot; recent: number; recentOf: number; before: number; beforeOf: number }

const SHIFT_POINTS = 0.25

/** Did a habit appear in the last two games that was rare before? Both blocks must pass the sample rule. */
export function habitShift(tm: TeamMap): Shift | null {
  const since = tm.defenceGames.at(-2)?.date
  if (!since) return null
  const block = (games: TeamMap['defenceGames']) => ({ defenceRounds: games.reduce((n, g) => n + g.rounds, 0), maps: games.length })
  const recent = block(tm.defenceGames.filter(g => g.date >= since))
  const before = block(tm.defenceGames.filter(g => g.date < since))
  if (!sampleIsUsable(recent) || !sampleIsUsable(before)) return null
  const moves = tm.hotspots.map((spot): Move & { change: number } => {
    const now = spot.evidence.filter(e => e.date >= since).length
    const then = spot.evidence.length - now
    return { spot, recent: now, recentOf: recent.defenceRounds, before: then, beforeOf: before.defenceRounds,
      change: now / recent.defenceRounds - then / before.defenceRounds }
  }).sort((a, b) => b.change - a.change)
  const up = moves[0]
  const down = moves.at(-1)
  if (!up || !down || up.change < SHIFT_POINTS) return null
  return { since, up, down: down.change <= -SHIFT_POINTS ? down : null }
}
