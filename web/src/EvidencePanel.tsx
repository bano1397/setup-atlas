import type { Hotspot, TeamMap } from './types'
import { evidenceLevel, fraction, percent } from './insight'

const LEVEL_TEXT = {
  strong: 'Strong pattern',
  emerging: 'Emerging pattern',
  insufficient: 'Not enough evidence',
}

export function EvidencePanel({ spot, teamMap, onClose }: { spot: Hotspot; teamMap: TeamMap; onClose: () => void }) {
  const level = evidenceLevel(spot, teamMap)
  return (
    <aside className="evidence" aria-label="Evidence for selected hotspot">
      <header>
        <div>
          <p className="eyebrow">{spot.agent} · {spot.kind}</p>
          <h2>{spot.abilityName}</h2>
        </div>
        <button className="ghost" onClick={onClose} aria-label="Close evidence">✕</button>
      </header>
      <div className="big">
        <span className="num">{fraction(spot, teamMap)}</span>
        <span className="lbl">defence rounds{level !== 'insufficient' && <> · {percent(spot, teamMap)}</>}</span>
      </div>
      <p className={`badge ${level}`}>{LEVEL_TEXT[level]}</p>
      <dl className="facts">
        <dt>Casts</dt><dd>{spot.casts}</dd>
        <dt>Maps in sample</dt><dd>{teamMap.maps}</dd>
        <dt>Aim agreement</dt><dd>{Math.round(spot.aim.concentration * 100)}%</dd>
      </dl>
      <p className="note">Position is where the caster stood when placing it (GRID ability supplement). The cone shows the aim direction and is inferred: the landing spot is not recorded.</p>
      <h3>Rounds behind this number</h3>
      <table>
        <thead><tr><th>Date</th><th>Opponent</th><th>Map no.</th><th>Round</th><th>Player</th></tr></thead>
        <tbody>
          {spot.evidence.map((e) => (
            <tr key={`${e.series}-${e.game}-${e.round}`}>
              <td>{e.date}</td><td>{e.opponent}</td><td>{e.game}</td><td>{e.round}</td><td>{e.players.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </aside>
  )
}
