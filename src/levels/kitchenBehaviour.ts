import { makeRandom } from '../ml/rng'
import {
  CHEESE_SPOTS,
  mouseAtHole,
  runAttempt,
  STEPS_PER_ATTEMPT,
} from '../sim/kitchen'

/**
 * What a brain mostly does, in one word, so Cheddar's line can match it. It runs with
 * the cheese at each of the 8 spots:
 * "finding" (finds it at 6 or more), "memorised" (finds it in the far corner, where
 * practice always starts, but misses several others), "still", "bumping" (stuck on
 * furniture most of the time) or "lost" (running about without finding it).
 */
export function kitchenBehaviour(weights: Float64Array): string {
  let finds = 0
  let travelled = 0
  let bumps = 0
  let cornerFound = false
  CHEESE_SPOTS.forEach(([x, y], spot) => {
    const mouse = mouseAtHole(makeRandom(spot + 1), x, y)
    const startX = mouse.x
    const startY = mouse.y
    runAttempt(weights, mouse)
    finds += mouse.found ? 1 : 0
    if (spot === 0) cornerFound = mouse.found
    travelled += Math.hypot(mouse.x - startX, mouse.y - startY)
    bumps += mouse.bumps / STEPS_PER_ATTEMPT
  })
  const attempts = CHEESE_SPOTS.length
  if (finds >= 6) return 'finding'
  if (cornerFound) return 'memorised'
  if (travelled / attempts < 2) return 'still'
  if (bumps / attempts > 0.5) return 'bumping'
  return 'lost'
}
