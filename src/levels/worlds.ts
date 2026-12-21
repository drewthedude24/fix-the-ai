import { byFileName } from './byFileName'
import type { World } from './types'

/** Every world, by file name in ./worlds/. A level's `world` is one of these names. */
export const WORLDS = byFileName(
  import.meta.glob<World<unknown>>(['./worlds/*.ts', '!./worlds/*.test.ts'], {
    eager: true,
    import: 'world',
  }),
)
