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

  const status = running ? 'Practicing' : won ? 'Fixed' : 'Broken'

  function train() {
    setTries(tries + 1)
    start(rewards)
  }

  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <a href="#/">← All levels</a>
        <a href={`#/learn/${level.learn}`}>Learn: {level.concept}</a>
      </nav>
      <header className={styles.header}>
        <div>
          <h1>{level.name}</h1>
          <p className={styles.goal}>{level.goal}</p>
        </div>
        <span className={`${styles.badge} ${styles[status]}`}>{status}</span>
      </header>

      <div className={styles.layout}>
        <section className={styles.stage}>
          <ParkingLot weights={shown?.weights ?? null} />
          <div className={styles.speech}>
            <p key={line} className={styles.bubble}>
              {line}
            </p>
            {won && (
              <div className={styles.stars} aria-label={`${stars} of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= stars ? styles.earned : ''}>
                    ★
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className={`panel ${styles.controls}`}>
          <h2>What {level.name} gets points for</h2>
          <RewardSliders
            rewards={rewards}
            controls={level.controls}
            disabled={running}
            onChange={setRewards}
          />
          {/* stop is wired in when the charts branch joins */}
          <button
            className={`primary ${running ? styles.stop : ''}`}
            onClick={running ? undefined : train}
          >
            {running ? 'Stop' : 'Train'}
          </button>
        </section>

        <section className="panel">
          <h2>Practice</h2>
          <ScoreGraph history={history} />
        </section>
        <section className="panel">
          <h2>{level.name}'s brain</h2>
          <BrainView weights={shown?.weights ?? null} />
        </section>
      </div>
    </main>
  )
}
