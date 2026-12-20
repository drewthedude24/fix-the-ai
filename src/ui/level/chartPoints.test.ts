import { describe, expect, it } from 'vitest'
import type { Progress } from '../../levels/types'
import { chartPoints } from './chartPoints'

function progress(round: number, score: number, success: number): Progress {
  return { round, score, success, weights: new Float64Array(0) }
}

describe('chartPoints', () => {
  it('has no points for an empty history', () => {
    const empty = chartPoints([])
    expect(empty.score).toBe('')
    expect(empty.success).toBe('')
    expect(empty.latest).toBeNull()
  })

  it('puts success 100% at the top and 0% at the bottom', () => {
    const { success } = chartPoints([progress(100, 0, 0), progress(100, 0, 1)])
    expect(success).toBe('150,110 150,10')
  })

  it('labels the score axis with round numbers that cover the scores', () => {
    const { ticks } = chartPoints([progress(0, -5, 0), progress(200, 15, 1)])
    expect(ticks.map((t) => t.value)).toEqual([-5, 0, 5, 10, 15])
    expect(ticks[0].y).toBe(110)
    expect(ticks[4].y).toBe(10)
  })

  it('keeps earlier points where they are while scores stay inside the axis', () => {
    const first = chartPoints([progress(0, 1, 0), progress(5, 4, 0)])
    const later = chartPoints([
      progress(0, 1, 0),
      progress(5, 4, 0),
      progress(10, 9, 0),
    ])
    expect(later.score.startsWith(first.score)).toBe(true)
  })

  it('marks the newest point', () => {
    const { latest } = chartPoints([progress(0, 0, 0), progress(100, 10, 0.5)])
    expect(latest).toEqual({ x: 150, scoreY: 10, successY: 60 })
  })
})
