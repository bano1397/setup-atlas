export interface Evidence {
  series: string
  game: number
  round: number
  date: string
  opponent: string
  players: string[]
}

export interface Hotspot {
  id: string
  ability: string
  abilityName: string
  agent: string
  kind: 'trap' | 'wall' | 'camera' | 'deployable'
  x: number
  y: number
  rounds: number
  casts: number
  aim: { dx: number; dy: number; concentration: number }
  evidence: Evidence[]
}

/** One game in which the team defended at least one round, oldest first. */
export interface DefenceGame {
  series: string
  game: number
  date: string
  rounds: number
}

export interface TeamMap {
  defenceGames: DefenceGame[]
  defenceRounds: number
  maps: number
  enoughEvidence: boolean
  hotspots: Hotspot[]
}

export interface TeamDoc {
  id: string
  name: string
  maps: Record<string, TeamMap>
}

export interface TeamIndexEntry {
  id: string
  name: string
  maps: Record<string, { defenceRounds: number; maps: number }>
}

export interface AtlasIndex {
  demo?: boolean
  /** Name of the team shown as "Self-scout". */
  selfScout?: string
  minGames?: number
  minDefenceRounds: number
  radiusCm: number
  teams: TeamIndexEntry[]
  maps: string[]
  build: Record<string, number>
}

export interface Outline {
  cell: number
  x0: number
  y0: number
  w: number
  h: number
  runs: [number, number, number][]
}
