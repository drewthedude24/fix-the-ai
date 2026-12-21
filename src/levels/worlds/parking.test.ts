import { expect, test } from 'vitest'
import golden from '../../../reference/golden/parking_lot.json'
import { world } from './parking'

test('exam starts match Python', () => {
  const starts = world.examStarts({})
  expect(starts).toHaveLength(golden.exam_starts.length)
  starts.forEach((car, i) => {
    const c = golden.exam_starts[i]
    expect(car.x).toBeCloseTo(c.x, 9)
    expect(car.y).toBeCloseTo(c.y, 9)
    expect(car.angle).toBeCloseTo(c.angle, 9)
    expect(car.lot.spotX).toBeCloseTo(c.lot.spotX, 9)
    expect(car.lot.spotY).toBeCloseTo(c.lot.spotY, 9)
    car.lot.parkedCar.forEach((n, j) =>
      expect(n).toBeCloseTo(c.lot.parkedCar[j], 9),
    )
    car.lot.cones.forEach(([x, y], j) => {
      expect(x).toBeCloseTo(c.lot.cones[j][0], 9)
      expect(y).toBeCloseTo(c.lot.cones[j][1], 9)
    })
  })
})
