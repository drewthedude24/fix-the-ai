import { expect, test } from 'vitest'
import golden from '../../reference/golden/parking_lot.json'
import { isParked } from '../sim/parkingLot'
import { drive } from './drive'

golden.drives.forEach((c, i) => {
  test(`drive ${i} matches Python`, () => {
    const car = { ...c.start, speed: 0, turned: 0, crashed: false }
    const score = drive(new Float64Array(c.weights), car, c.rewards)
    expect(score).toBeCloseTo(c.score, 9)
    expect(car.x).toBeCloseTo(c.end.x, 9)
    expect(car.y).toBeCloseTo(c.end.y, 9)
    expect(car.angle).toBeCloseTo(c.end.angle, 9)
    expect(car.speed).toBeCloseTo(c.end.speed, 9)
    expect(car.turned).toBeCloseTo(c.end.turned, 9)
    expect(car.crashed).toBe(c.end.crashed)
    expect(isParked(car)).toBe(c.parked)
  })
})
