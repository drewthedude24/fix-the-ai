import { expect, test } from 'vitest'
import { weightCount } from '../ml/network'
import { LAYER_SIZES } from '../sim/kitchen'
import { kitchenBehaviour } from './kitchenBehaviour'

function brainWithBiases(turn: number, run: number) {
  const weights = new Float64Array(weightCount(LAYER_SIZES))
  // The last two numbers are the biases of turn and run.
  weights[weights.length - 2] = turn
  weights[weights.length - 1] = run
  return weights
}

test('a brain that never runs stays still', () => {
  expect(kitchenBehaviour(brainWithBiases(0, -10))).toBe('still')
})

test('a brain that runs straight ahead ends up stuck on the furniture', () => {
  expect(kitchenBehaviour(brainWithBiases(0, 3))).toBe('bumping')
})
