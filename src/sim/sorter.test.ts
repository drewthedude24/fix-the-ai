import { expect, test } from 'vitest'
import golden from '../../reference/golden/sorter.json'
import { makeRandom } from '../ml/rng'
import { exam, newPicture, practicePile } from './sorter'

test('pictures match Python', () => {
  const random = makeRandom(3)
  golden.pictures.forEach((c) => {
    const pixels = newPicture(c.isCat, random)
    c.pixels.forEach((value, i) => expect(pixels[i]).toBeCloseTo(value, 9))
  })
})

test('practice pile matches Python', () => {
  const { isCat } = practicePile(
    golden.pile.pictures,
    golden.pile.cats,
    makeRandom(1),
  )
  expect(isCat).toEqual(golden.pile.isCat)
})

test('exam matches Python', () => {
  const { pictures, isCat } = exam()
  expect(isCat).toEqual(golden.exam.isCat)
  golden.exam.pictures.forEach((expected, p) =>
    expected.forEach((value, i) =>
      expect(pictures[p][i]).toBeCloseTo(value, 9),
    ),
  )
})
