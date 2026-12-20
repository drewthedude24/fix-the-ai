import type { Progress } from '../../levels/types'

export const MAX_ROUND = 200
export const LEFT = 10
export const TOP = 10
export const WIDTH = 280
export const HEIGHT = 100

/** The two lines as SVG point lists. Score fills the height from its lowest to its highest value. */
export function chartPoints(history: Progress[]): {
  score: string
  parked: string
} {
  const scores = history.map((p) => p.score)
  const low = Math.min(...scores)
  const high = Math.max(...scores)
  const x = (p: Progress) => LEFT + (p.round / MAX_ROUND) * WIDTH
  const y = (share: number) => TOP + (1 - share) * HEIGHT
  const point = (px: number, py: number) => `${px},${py}`

  return {
    // A flat score line sits in the middle.
    score: history
      .map((p) =>
        point(x(p), y(high === low ? 0.5 : (p.score - low) / (high - low))),
      )
      .join(' '),
    parked: history.map((p) => point(x(p), y(p.parked))).join(' '),
  }
}
