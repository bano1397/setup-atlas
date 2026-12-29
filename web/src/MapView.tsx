import type { Hotspot, Outline, TeamMap } from './types'
import { evidenceLevel, fraction } from './insight'
import { cellName, mapGrid } from './grid'

interface Props {
  outline: Outline
  teamMap: TeamMap
  hotspots: Hotspot[]
  selected: string | null
  /** Hotspots to highlight together (the most repeated setup). */
  pair: string[]
  onSelect: (id: string) => void
}

const CONE_LEN = 900
const PAD = 550

export function MapView({ outline, teamMap, hotspots, selected, pair, onSelect }: Props) {
  const { cell, x0, y0, w, h, runs } = outline
  const width = w * cell
  const height = h * cell
  const maxRounds = Math.max(1, ...hotspots.map((s) => s.rounds))
  const labelled = new Set([...hotspots].sort((a, b) => b.rounds - a.rounds).slice(0, 6).map((s) => s.id))
  const grid = mapGrid(outline)
  // SVG y grows downward; game y grows upward. Flip around the outline box.
  const sy = (y: number) => y0 + height - (y - y0)
  const cols = Array.from({ length: grid.cols }, (_, i) => i)
  const rows = Array.from({ length: grid.rows }, (_, i) => i)
  const gridBottom = y0 + height
  const gridRight = x0 + grid.cols * grid.size
  return (
    <svg className={`map ${pair.length ? 'has-pair' : ''}`}
         viewBox={`${x0 - PAD} ${y0 - PAD} ${Math.max(width, gridRight - x0) + PAD * 2} ${height + PAD * 1.4}`}
         role="group" aria-label="Map outline drawn from recorded player positions, with utility hotspots">
      <g className="outline">
        {runs.map(([ry, rx, len], i) => (
          <rect key={i} x={x0 + rx * cell} y={y0 + (h - 1 - ry) * cell} width={len * cell} height={cell} />
        ))}
      </g>
      <g className="grid" aria-hidden="true">
        {[...cols, grid.cols].map((c) => <line key={`c${c}`} x1={x0 + c * grid.size} x2={x0 + c * grid.size} y1={y0} y2={gridBottom} />)}
        {[...rows, grid.rows].map((r) => Math.min(y0 + r * grid.size, gridBottom)).map((y, r) => <line key={`r${r}`} y1={y} y2={y} x1={x0} x2={gridRight} />)}
        {cols.map((c) => <text key={`cl${c}`} x={x0 + (c + 0.5) * grid.size} y={y0 - 150} textAnchor="middle">{String.fromCharCode(65 + c)}</text>)}
        {rows.map((r) => <text key={`rl${r}`} x={x0 - 260} y={(y0 + r * grid.size + Math.min(y0 + (r + 1) * grid.size, gridBottom)) / 2 + 70} textAnchor="middle">{r + 1}</text>)}
      </g>
      <g>
        {hotspots.map((s) => {
          const level = evidenceLevel(s, teamMap)
          const r = 130 + 200 * (s.rounds / maxRounds)
          const cx = s.x
          const cy = sy(s.y)
          const spread = Math.max(0.15, 1 - s.aim.concentration) * Math.PI / 2
          const ang = Math.atan2(-s.aim.dy, s.aim.dx)
          const a1 = ang - spread
          const a2 = ang + spread
          const cone = `M${cx},${cy} L${cx + CONE_LEN * Math.cos(a1)},${cy + CONE_LEN * Math.sin(a1)} A${CONE_LEN},${CONE_LEN} 0 0 1 ${cx + CONE_LEN * Math.cos(a2)},${cy + CONE_LEN * Math.sin(a2)} Z`
          const isSel = selected === s.id
          const inPair = pair.includes(s.id)
          return (
            <g key={s.id} data-spot={s.id} className={`spot ${s.kind} ${level} ${isSel ? 'sel' : ''} ${inPair ? 'pair' : ''}`}
               tabIndex={0} role="button" aria-pressed={isSel}
               aria-label={`${s.agent} ${s.abilityName} at ${cellName(grid, s.x, s.y)}: ${fraction(s, teamMap)} defence rounds`}
               onClick={() => onSelect(s.id)}
               onKeyDown={(e) => {
                 if (e.key !== 'Enter' && e.key !== ' ') return
                 e.preventDefault() // Space would also scroll the page
                 onSelect(s.id)
               }}>
              {s.aim.concentration > 0 && <path className="cone" d={cone} />}
              <circle cx={cx} cy={cy} r={r} />
              <text className="kind" x={cx} y={cy + 58} textAnchor="middle">{s.kind[0].toUpperCase()}</text>
              {(labelled.has(s.id) || isSel || inPair) && <text className="count" x={cx} y={cy - r - 60} textAnchor="middle">{fraction(s, teamMap)}</text>}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
