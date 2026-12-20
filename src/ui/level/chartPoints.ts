import type { Progress } from '../../levels/types'

export const MAX_ROUND = 200
export const LEFT = 34
export const TOP = 10
export const WIDTH = 232
export const HEIGHT = 100

/** The score axis always covers at least 0 to 10, so the first points do not stretch it. */
const MIN_LOW = 0
const MIN_HIGH = 10

/** Round step for the axis: 1, 2 or 5 times a power of ten, giving about 4 gaps. */
function niceStep(range: number): number {
  const raw = range / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
}

/**
 * The two lines as SVG point lists, plus the score axis labels and the newest point.
 * The score axis only moves when a score leaves it, and then to the next round numbers,
 * so earlier points stay put almost always.
 */
export function chartPoints(history: Progress[]): {
  score: string
  success: string
  ticks: { value: number; y: number }[]
  latest: { x: number; scoreY: number; successY: number } | null
} {
  const scores = history.map((p) => p.score)
  const rawLow = Math.min(MIN_LOW, ...scores)
  const rawHigh = Math.max(MIN_HIGH, ...scores)
  const step = niceStep(rawHigh - rawLow)
  const low = Math.floor(rawLow / step) * step
  const high = Math.ceil(rawHigh / step) * step

  const x = (p: Progress) => LEFT + (p.round / MAX_ROUND) * WIDTH
  const y = (share: number) => TOP + (1 - share) * HEIGHT
  const scoreY = (score: number) => y((score - low) / (high - low))
  const list = (yOf: (p: Progress) => number) =>
    history.map((p) => `${x(p)},${yOf(p)}`).join(' ')

  const ticks = []
  for (let value = low; value <= high + step / 2; value += step) {
    ticks.push({ value, y: scoreY(value) })
  }
  const newest = history.at(-1)

  return {
    score: list((p) => scoreY(p.score)),
    success: list((p) => y(p.success)),
    ticks,
    latest: newest
      ? {
          x: x(newest),
          scoreY: scoreY(newest.score),
          successY: y(newest.success),
        }
      : null,
  }
}
