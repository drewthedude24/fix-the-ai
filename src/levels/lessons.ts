import learningRate from '../../learn/learning-rate.json'
import overfitting from '../../learn/overfitting.json'
import rewardHacking from '../../learn/reward-hacking.json'
import type { Lesson } from './types'

/** Every Learn page. A level's `learn` is the id of one of these. */
export const LESSONS: Lesson[] = [rewardHacking, learningRate, overfitting]
