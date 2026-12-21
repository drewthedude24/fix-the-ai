import type { Level } from './types'

/** Every level in levels/, in the order the home page shows them. */
export const LEVELS: Level[] = Object.values(
  import.meta.glob<Level>('../../levels/*.json', {
    eager: true,
    import: 'default',
  }),
).sort((a, b) => a.order - b.order)
