import { expect, test } from 'vitest'
import { LESSONS } from './lessons'
import { LEVELS } from './levels'

test('every level links to a Learn page that exists', () => {
  for (const level of LEVELS) {
    expect(LESSONS.map((lesson) => lesson.id)).toContain(level.learn)
  }
})
