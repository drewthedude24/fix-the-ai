import { expect, test } from 'vitest'
import golden from '../../reference/golden/parking_lot.json'
import { makeRandom } from '../ml/rng'
import {
  hasCrashed,
  insideLines,
  isParked,
  newCar,
  newLot,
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

golden.new_lots.forEach((c) => {
  test(`new lot for seed ${c.seed} matches Python`, () => {
    const lot = newLot(makeRandom(c.seed))
    expect(lot.spotX).toBeCloseTo(c.lot.spotX, 9)
    expect(lot.spotY).toBeCloseTo(c.lot.spotY, 9)
    lot.parkedCar.forEach((n, j) =>
      expect(n).toBeCloseTo(c.lot.parkedCar[j], 9),
    )
    expect(lot.cones).toHaveLength(c.lot.cones.length)
    lot.cones.forEach(([x, y], j) => {
      expect(x).toBeCloseTo(c.lot.cones[j][0], 9)
      expect(y).toBeCloseTo(c.lot.cones[j][1], 9)
    })
  })
})

golden.rays.forEach((c, i) => {
  test(`ray ${i} matches Python`, () => {
    expect(rayDistance(c.lot, c.x, c.y, c.angle)).toBeCloseTo(c.distance, 9)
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
      lot: c.lot,
    }
    expect(hasCrashed(car)).toBe(c.crashed)
    expect(insideLines(car)).toBeCloseTo(c.inside, 9)
    const numbers = senses(car)
    expect(numbers).toHaveLength(c.senses.length)
    numbers.forEach((n, j) => expect(n).toBeCloseTo(c.senses[j], 9))
    expect(isParked(car)).toBe(c.parked)
  })
})
