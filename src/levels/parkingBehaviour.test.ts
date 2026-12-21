import { expect, test } from 'vitest'
import { weightCount } from '../ml/network'
import { LAYER_SIZES } from '../sim/parkingLot'
import { parkingBehaviour } from './parkingBehaviour'

test('a brain that outputs nothing stands still', () => {
  const weights = new Float64Array(weightCount(LAYER_SIZES))
  expect(parkingBehaviour(weights)).toBe('still')
})

test('a brain that always turns and drives is spinning', () => {
  const weights = new Float64Array(weightCount(LAYER_SIZES))
  // The last two numbers are the biases of steering and gas.
  weights[weights.length - 2] = 3
  weights[weights.length - 1] = 0.6
  expect(['spinning', 'crashing']).toContain(parkingBehaviour(weights))
})
