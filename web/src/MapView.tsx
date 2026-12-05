import type { Hotspot, Outline, TeamMap } from './types'
import { evidenceLevel, fraction } from './insight'

interface Props {
  outline: Outline
  teamMap: TeamMap
  hotspots: Hotspot[]
  selected: string | null
  onSelect: (id: string) => void
}

const CONE_LEN = 900

export function MapView({ outline, teamMap, hotspots, selected, onSelect }: Props) {
  const { cell, x0, y0, w, h, runs } = outline
  const width = w * cell
  const height = h * cell
  const maxRounds = Math.max(1, ...hotspots.map((s) => s.rounds))
  const labelled = new Set([...hotspots].sort((a, b) => b.rounds - a.rounds).slice(0, 6).map((s) => s.id))
  // SVG y grows downward; game y grows upward. Flip around the outline box.
  const sy = (y: number) => y0 + height - (y - y0)
  return (
    <svg className="map" viewBox={`${x0 - cell * 4} ${y0 - cell * 4} ${width + cell * 8} ${height + cell * 8}`}
         role="img" aria-label="Map outline drawn from recorded player positions, with utility hotspots">
      <g className="outline">
        {runs.map(([ry, rx, len], i) => (
          <rect key={i} x={x0 + rx * cell} y={y0 + (h - 1 - ry) * cell} width={len * cell} height={cell} />
        ))}
      </g>
      <g>
        {hotspots.map((s) => {
          const level = evidenceLevel(s, teamMap)
          const r = 110 + 230 * (s.rounds / maxRounds)
          const cx = s.x
          const cy = sy(s.y)
          const spread = Math.max(0.15, 1 - s.aim.concentration) * Math.PI / 2
          const ang = Math.atan2(-s.aim.dy, s.aim.dx)
          const a1 = ang - spread
          const a2 = ang + spread
          const cone = `M${cx},${cy} L${cx + CONE_LEN * Math.cos(a1)},${cy + CONE_LEN * Math.sin(a1)} A${CONE_LEN},${CONE_LEN} 0 0 1 ${cx + CONE_LEN * Math.cos(a2)},${cy + CONE_LEN * Math.sin(a2)} Z`
          const isSel = selected === s.id
          return (
            <g key={s.id} className={`spot ${s.kind} ${level} ${isSel ? 'sel' : ''}`}
               tabIndex={0} role="button"
               aria-label={`${s.agent} ${s.abilityName}: ${fraction(s, teamMap)} defence rounds`}
               onClick={() => onSelect(s.id)}
               onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(s.id)}>
              {s.aim.concentration > 0 && <path className="cone" d={cone} />}
              <circle cx={cx} cy={cy} r={r} />
              {(labelled.has(s.id) || isSel) && <text x={cx} y={cy - r - 60} textAnchor="middle">{fraction(s, teamMap)}</text>}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
