import { expect, test } from 'vitest'
import { LESSONS } from './lessons'
import { LEVELS } from './levels'
import { WORLDS } from './worlds'

test('every level links to a Learn page that exists', () => {
  for (const level of LEVELS) {
    expect(LESSONS.map((lesson) => lesson.id)).toContain(level.learn)
  }
})

test('every level is played in a world that exists', () => {
  for (const level of LEVELS) {
    expect(Object.keys(WORLDS)).toContain(level.world)
  }
})
