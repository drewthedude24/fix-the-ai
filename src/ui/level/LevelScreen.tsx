import { useEffect, useMemo, useState } from 'react'
import { TRAINERS } from '../../levels/trainers'
import type { Level } from '../../levels/types'
import { better } from '../../workers/history'
import { useTraining } from '../../workers/useTraining'
import { saveStars } from '../stars'
import BrainView from './BrainView'
import styles from './LevelScreen.module.css'
import ScoreGraph from './ScoreGraph'
import Sliders from './Sliders'
import { VIEWS } from './views'

/** One level: watch the AI, change its rewards, press Train, watch it learn again. */
export default function LevelScreen({ level }: { level: Level }) {
  const [settings, setSettings] = useState(level.settings)
  const [tries, setTries] = useState(0)
  const { history, running, start, stop } = useTraining(level.world)

  // On opening, the AI practices once with the broken rewards.
  useEffect(() => start(level.settings), [start, level])

  // While training, show the newest brain. Afterwards, show the best one.
  const shown = running ? history.at(-1) : history.reduce(better, history[0])
  const won =
    !running &&
    shown !== undefined &&
    shown.success >= TRAINERS[level.world].winAt
  const view = VIEWS[level.world]
  const { View, brain } = view
  const stars = tries <= 1 ? 3 : tries <= 3 ? 2 : 1

  useEffect(() => {
    if (won) saveStars(level.id, stars)
  }, [won, level, stars])

  // The line matches what the shown brain actually does.
  const behaviour = useMemo(
    () => (shown && view.behaviour ? view.behaviour(shown.weights) : 'broken'),
    [shown, view],
  )
  let line = level.lines[behaviour] ?? level.lines.broken
  if (running) line = 'Practicing...'
  if (won) line = level.lines.fixed

  const status = running ? 'Practicing' : won ? 'Fixed' : 'Broken'

  function train() {
    setTries(tries + 1)
    start(settings)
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
          <View weights={shown?.weights ?? null} settings={settings} />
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
          <h2>{level.controlsTitle}</h2>
          <Sliders
            settings={settings}
            controls={level.controls}
            disabled={running}
            onChange={setSettings}
          />
          <button
            className={`primary ${running ? styles.stop : ''}`}
            onClick={running ? stop : train}
          >
            {running ? 'Stop' : 'Train'}
          </button>
        </section>

        <section className="panel">
          <h2>Practice</h2>
          <ScoreGraph history={history} successWord={level.successWord} />
        </section>
        <section className="panel">
          <h2>{level.name}'s brain</h2>
          <BrainView weights={shown?.weights ?? null} {...brain(settings)} />
        </section>
      </div>
    </main>
  )
}
