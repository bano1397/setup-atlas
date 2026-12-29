import { suggestion, topHabits } from './brief'
import { fraction, percent, titleCase } from './insight'
import type { Hotspot, TeamMap } from './types'

interface Props {
  team: string
  map: string
  teamMap: TeamMap
  self: boolean
  demo: boolean
  scope: string
  /** " from C1", or empty when the map could not be drawn. */
  place: (h: Hotspot) => string
  onShow: (id: string) => void
}

export function MatchBrief({ team, map, teamMap, self, demo, scope, place, onShow }: Props) {
  const habits = topHabits(teamMap)
  return (
    <article className="brief" aria-label="Match brief">
      <header>
        <div>
          <p className="eyebrow">Match brief · {self ? 'Self-scout' : 'Opponent'}</p>
          <h2>{team} on {titleCase(map)}, defence</h2>
          <p className="muted">{teamMap.defenceRounds} defence rounds in {teamMap.maps} game{teamMap.maps === 1 ? '' : 's'}{scope}{demo && ' · demo data, not real matches'}</p>
        </div>
        {habits.length > 0 && <button className="primary no-print" onClick={() => window.print()}>Print or save as PDF</button>}
      </header>
      {habits.length === 0 && <p className="headline warn">Not enough evidence for a brief. A habit needs 8+ defence rounds from 2+ games, and at least 2 rounds at the same spot.</p>}
      <ol>
        {habits.map(({ spot, partner, latest }) => (
          <li key={spot.id}>
            <div className="count"><b>{percent(spot, teamMap)}</b><span>{fraction(spot, teamMap)} rounds</span></div>
            <div>
              <h3>{spot.agent} {spot.abilityName}{place(spot)}</h3>
              <p className="do">{suggestion(spot.ability, self)}</p>
              {partner && <p>In {partner.rounds} of those {spot.rounds} rounds, {partner.spot.abilityName} was also used{place(partner.spot)}.</p>}
              {latest && <p className="muted">Most recent game ({latest.date}{latest.opponent && ` vs ${latest.opponent}`}): {latest.rounds} of {latest.of} defence rounds.</p>}
              <button className="link no-print" onClick={() => onShow(spot.id)}>Show the {spot.rounds} rounds on the map</button>
            </div>
          </li>
        ))}
      </ol>
      <p className="muted small">Counts come from the match data. The advice lines are fixed rules for each ability. Grid references match the letters and numbers on the map, and mark where the player stood when using it, not where it landed.</p>
    </article>
  )
}
