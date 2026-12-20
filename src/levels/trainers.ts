import { trainCurve, WIN_EXAM } from './curveTrainer'
import { trainSorter, WIN_SORTED } from './sorterTrainer'
import { MAX_ROUNDS, train, WIN_PARKED } from './trainer'
import type { Trainer } from './types'

/** The trainer of every world, by the `world` name a level gives. */
export const TRAINERS: Record<string, Trainer> = {
  parking: {
    train: (settings, seed, report) => {
      train(settings, seed, MAX_ROUNDS, report)
    },
    winAt: WIN_PARKED,
  },
  curve: {
    train: (settings, seed, report) => {
      trainCurve(settings, seed, MAX_ROUNDS, report)
    },
    winAt: WIN_EXAM,
  },
  sorter: {
    train: (settings, seed, report) => {
      trainSorter(settings, seed, MAX_ROUNDS, report)
    },
    winAt: WIN_SORTED,
  },
}
