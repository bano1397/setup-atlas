import { describe, expect, it } from 'vitest'
import { cellName, mapGrid } from './grid'

const grid = mapGrid({ cell: 100, x0: -400, y0: 1000, w: 80, h: 40, runs: [] })

describe('map grid (synthetic)', () => {
  it('has eight columns across the longer side', () => {
    expect([grid.cols, grid.rows, grid.size]).toEqual([8, 4, 1000])
  })
  it('names cells from the top left, because game y grows upward', () => {
    expect(cellName(grid, -399, 4999)).toBe('A1')
    expect(cellName(grid, 7599, 1001)).toBe('H4')
    expect(cellName(grid, 700, 3500)).toBe('B2')
  })
  it('keeps points outside the outline inside the grid', () => {
    expect(cellName(grid, -9999, 99999)).toBe('A1')
    expect(cellName(grid, 99999, -9999)).toBe('H4')
  })
})
