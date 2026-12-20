/** Returns a number from 0 up to (not including) 1. Always seeded, so a run can be replayed. */
export type Random = () => number

/** A seeded random generator (mulberry32). The same seed always gives the same numbers. */
export function makeRandom(seed: number): Random {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One number from a bell curve centred on 0 with spread 1 (the Box-Muller method). */
export function normal(random: Random): number {
  const distance = Math.sqrt(-2 * Math.log(1 - random()))
  const angle = 2 * Math.PI * random()
  return distance * Math.cos(angle)
}
