import { useEffect, useRef } from 'react'
import type { Hotspot, TeamMap } from './types'
import { evidenceLevel, fraction, percent } from './insight'

const LEVEL_TEXT = {
  strong: 'Strong pattern',
  emerging: 'Emerging pattern',
  insufficient: 'Not enough evidence',
}

interface Props {
  spot: Hotspot
  cell: string
  teamMap: TeamMap
  /** Cast totals and aim describe all rounds, so they are hidden or labelled while filtering. */
  filtered: boolean
  onClose: () => void
}

export function EvidencePanel({ spot, cell, teamMap, filtered, onClose }: Props) {
  const level = evidenceLevel(spot, teamMap)
  const close = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
    if (panel.current) panel.current.scrollTop = 0
  }, [spot.id])
  return (
    <aside ref={panel} className="evidence" aria-label="Evidence for selected hotspot"
           onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <header>
        <div>
          <p className="eyebrow">{spot.agent} · {spot.kind}</p>
          <h2>{spot.abilityName}{cell && ` from ${cell}`}</h2>
        </div>
        <button ref={close} className="ghost" onClick={onClose} aria-label="Close evidence">✕</button>
      </header>
      <div className="big">
        <span className="num">{fraction(spot, teamMap)}</span>
        <span className="lbl">defence rounds{level !== 'insufficient' && <> · {percent(spot, teamMap)}</>}</span>
      </div>
      <p className={`badge ${level}`}>{LEVEL_TEXT[level]}</p>
      <dl className="facts">
        <dt>Games in sample</dt><dd>{teamMap.maps}</dd>
        {!filtered && <><dt>Total casts</dt><dd>{spot.casts}</dd></>}
        <dt>Aim agreement{filtered && ' (all rounds)'}</dt><dd>{Math.round(spot.aim.concentration * 100)}%</dd>
      </dl>
      <h3>Rounds behind this number</h3>
      <table>
        <thead><tr><th>Date</th><th>Opponent</th><th title="Which game of the series">Game</th><th>Round</th><th>Player</th></tr></thead>
        <tbody>
          {spot.evidence.map((e) => (
            <tr key={`${e.series}-${e.game}-${e.round}`} title={`Series ${e.series}`}>
              <td>{e.date}</td><td>{e.opponent}</td><td>{e.game}</td><td>{e.round}</td><td>{e.players.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Position is where the caster stood when using it (GRID ability supplement). The cone shows the aim direction and is inferred: the landing spot is not recorded.</p>
    </aside>
  )
}
