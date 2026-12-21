import type { Lesson } from './types'

/** Every Learn page in learn/. A level's `learn` is the id of one of these. */
export const LESSONS: Lesson[] = Object.values(
  import.meta.glob<Lesson>('../../learn/*.json', {
    eager: true,
    import: 'default',
  }),
)
