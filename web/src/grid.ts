import type { Outline } from './types'

const COLUMNS = 8

export interface Grid {
  x: number
  /** Top edge in game coordinates (game y grows upward). */
  top: number
  size: number
  cols: number
  rows: number
}

/** A neutral reference grid over the map: letters left to right, numbers top to bottom. */
export function mapGrid(o: Outline): Grid {
  const width = Math.max(o.w, 1) * o.cell
  const height = Math.max(o.h, 1) * o.cell
  const size = Math.max(width, height) / COLUMNS
  return { x: o.x0, top: o.y0 + height, size, cols: Math.ceil(width / size), rows: Math.ceil(height / size) }
}

export function cellName(g: Grid, x: number, y: number): string {
  const clamp = (n: number, max: number) => Math.min(max - 1, Math.max(0, n))
  const col = clamp(Math.floor((x - g.x) / g.size), g.cols)
  const row = clamp(Math.floor((g.top - y) / g.size), g.rows)
  return `${String.fromCharCode(65 + col)}${row + 1}`
}
