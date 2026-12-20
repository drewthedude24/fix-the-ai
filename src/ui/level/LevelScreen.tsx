import { useEffect, useState } from 'react'
import { WIN_PARKED } from '../../levels/trainer'
import type { Level } from '../../levels/types'
import { better } from '../../workers/history'
import { useTraining } from '../../workers/useTraining'
import { saveStars } from '../stars'
import BrainView from './BrainView'
import styles from './LevelScreen.module.css'
import ParkingLot from './ParkingLot'
import RewardSliders from './RewardSliders'
import ScoreGraph from './ScoreGraph'

/** One level: watch the AI, change its rewards, press Train, watch it learn again. */
export default function LevelScreen({ level }: { level: Level }) {
  const [rewards, setRewards] = useState(level.rewards)
  const [tries, setTries] = useState(0)
  const { history, running, start } = useTraining()

  // On opening, the AI practices once with the broken rewards.
  useEffect(() => start(level.rewards), [start, level])

  // While training, show the newest brain. Afterwards, show the best one.
  const shown = running ? history.at(-1) : history.reduce(better, history[0])
  const won = !running && shown !== undefined && shown.parked >= WIN_PARKED
  const stars = tries <= 1 ? 3 : tries <= 3 ? 2 : 1

  useEffect(() => {
    if (won) saveStars(level.id, stars)
  }, [won, level, stars])

  let line = level.lines.broken
  if (running) line = 'Practicing...'
  if (won) line = level.lines.fixed

  return (
    <main className={styles.page}>
      <nav>
        <a href="#/">All levels</a> ·{' '}
        <a href={`#/learn/${level.learn}`}>Learn: {level.concept}</a>
      </nav>
      <h1>{level.name}</h1>
      <p>{level.goal}</p>
      <ParkingLot weights={shown?.weights ?? null} />
      <p className={styles.line}>
        “{line}” {won && '★'.repeat(stars) + '☆'.repeat(3 - stars)}
      </p>
      <div className={styles.columns}>
        <div>
          <h2>What {level.name} gets points for</h2>
          <RewardSliders
            rewards={rewards}
            controls={level.controls}
            disabled={running}
            onChange={setRewards}
          />
          <button
            className={styles.train}
            disabled={running}
            onClick={() => {
              setTries(tries + 1)
              start(rewards)
            }}
          >
            {running ? 'Training...' : 'Train'}
          </button>
        </div>
        <div>
          <h2>Practice</h2>
          <ScoreGraph history={history} />
          <h2>{level.name}'s brain</h2>
          <BrainView weights={shown?.weights ?? null} />
        </div>
      </div>
    </main>
  )
}
