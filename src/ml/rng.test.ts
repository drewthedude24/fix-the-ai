import { expect, test } from 'vitest'
import golden from '../../reference/golden/rng.json'
import { makeRandom, normal } from './rng'

for (const c of golden.cases) {
  test(`uniform numbers match Python for seed ${c.seed}`, () => {
    const random = makeRandom(c.seed)
    const numbers = c.uniform.map(() => random())
    expect(numbers).toEqual(c.uniform)
  })

  test(`normal numbers match Python for seed ${c.seed}`, () => {
    const random = makeRandom(c.seed)
    const numbers = c.normal.map(() => normal(random))
    numbers.forEach((n, i) => expect(n).toBeCloseTo(c.normal[i], 12))
  })
}
