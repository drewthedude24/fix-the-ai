import { expect, test } from 'vitest'
import golden from '../../reference/golden/parking_lot.json'
import { makeRandom } from '../ml/rng'
import {
  hasCrashed,
  insideLines,
  isParked,
  newCar,
  rayDistance,
  senses,
} from './parkingLot'

golden.new_cars.forEach((c) => {
  test(`new car for seed ${c.seed} matches Python`, () => {
    const car = newCar(makeRandom(c.seed))
    expect(car.x).toBeCloseTo(c.x, 9)
    expect(car.y).toBeCloseTo(c.y, 9)
    expect(car.angle).toBeCloseTo(c.angle, 9)
  })
})

golden.rays.forEach((c, i) => {
  test(`ray ${i} matches Python`, () => {
    expect(rayDistance(c.x, c.y, c.angle)).toBeCloseTo(c.distance, 9)
  })
})

golden.cars.forEach((c, i) => {
  test(`car ${i} matches Python`, () => {
    const car = {
      x: c.x,
      y: c.y,
      angle: c.angle,
      speed: c.speed,
      turned: 0,
      crashed: false,
    }
    expect(hasCrashed(car)).toBe(c.crashed)
    expect(insideLines(car)).toBeCloseTo(c.inside, 9)
    const numbers = senses(car)
    expect(numbers).toHaveLength(c.senses.length)
    numbers.forEach((n, j) => expect(n).toBeCloseTo(c.senses[j], 9))
    expect(isParked(car)).toBe(c.parked)
  })
})
