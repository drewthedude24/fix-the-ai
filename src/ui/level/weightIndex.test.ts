import { describe, expect, it } from 'vitest'
import { weightCount } from '../../ml/network'
import { lineLook, weightIndex } from './weightIndex'

const SIZES = [12, 16, 16, 2]

describe('weightIndex', () => {
  it('starts at 0', () => {
    expect(weightIndex(SIZES, 0, 0, 0)).toBe(0)
  })

  it('goes one row of inputs per neuron', () => {
    expect(weightIndex(SIZES, 0, 1, 0)).toBe(12)
  })

  it('skips the earlier layers weights and biases', () => {
    expect(weightIndex(SIZES, 1, 0, 0)).toBe(13 * 16)
  })

  it('puts the last weight just before the last layer biases', () => {
    expect(weightIndex(SIZES, 2, 1, 15)).toBe(weightCount(SIZES) - 2 - 1)
  })
})

describe('lineLook', () => {
  it('colours by sign', () => {
    expect(lineLook(0.5).positive).toBe(true)
    expect(lineLook(-0.5).positive).toBe(false)
  })

  it('makes weak weights nearly invisible and strong ones solid', () => {
    expect(lineLook(0.1).opacity).toBeLessThan(0.01)
    expect(lineLook(-5).opacity).toBe(1)
    expect(lineLook(-5).width).toBeGreaterThan(lineLook(0.1).width)
  })
})
