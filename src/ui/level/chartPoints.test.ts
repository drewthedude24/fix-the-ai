import { describe, expect, it } from 'vitest'
import type { Progress } from '../../levels/types'
import { chartPoints } from './chartPoints'

function progress(round: number, score: number, parked: number): Progress {
  return { round, score, parked, weights: new Float64Array(0) }
}

describe('chartPoints', () => {
  it('has no points for an empty history', () => {
    expect(chartPoints([])).toEqual({ score: '', parked: '' })
  })

  it('puts the lowest score at the bottom and the highest at the top', () => {
    const { score } = chartPoints([progress(0, -5, 0), progress(200, 15, 1)])
    expect(score).toBe('10,110 290,10')
  })

  it('puts parked 100% at the top and 0% at the bottom', () => {
    const { parked } = chartPoints([progress(100, 0, 0), progress(100, 0, 1)])
    expect(parked).toBe('150,110 150,10')
  })

  it('draws a flat score in the middle', () => {
    expect(chartPoints([progress(0, 7, 0)]).score).toBe('10,60')
  })
})
