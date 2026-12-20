import crammer from '../../levels/crammer.json'
import espresso from '../../levels/espresso.json'
import spinny from '../../levels/spinny.json'
import type { Level } from './types'

/** Every level, in the order the home page shows them. */
export const LEVELS: Level[] = [spinny, espresso, crammer]
