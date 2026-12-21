import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Level } from '../../levels/types'
import { WORLDS } from '../../levels/worlds'
import { trainedBrain } from '../../workers/history'
import { useTraining } from '../../workers/useTraining'
import { saveStars } from '../stars'
import BrainView from './BrainView'
import styles from './LevelScreen.module.css'
import ScoreGraph from './ScoreGraph'
import Sliders from './Sliders'
import { VIEWS } from './views'

const SPEEDS = [1, 2, 4]

/**
 * One level. Practice: change the AI's rewards, press Train, watch it learn.
 * Test: once it has practised, it plays a handful of starts it has never seen.
 */
export default function LevelScreen({ level }: { level: Level }) {
  const [settings, setSettings] = useState(level.settings)
  const [tries, setTries] = useState(0)
  const [speed, setSpeed] = useState(2)
  const [testing, setTesting] = useState(false)
  // One result per exam start from the last Test, or null if there is none to show.
  const [results, setResults] = useState<boolean[] | null>(null)
  const { history, running, start, stop } = useTraining(level.world)

  // On opening, the AI practices once with the broken rewards.
  useEffect(() => start(level.settings), [start, level])

  // While training, show the newest brain. Afterwards, the one training ended with.
  const shown = running ? history.at(-1) : trainedBrain(history)
  const passes = results?.filter(Boolean).length ?? 0
  const passed =
    results !== null && passes / results.length >= WORLDS[level.world].winAt
  const failed = results !== null && !passed
  const view = VIEWS[level.world]
  const { View, brain } = view
  const stars = tries <= 1 ? 3 : tries <= 3 ? 2 : 1

  useEffect(() => {
    if (passed) saveStars(level.id, stars)
  }, [passed, level, stars])

  // The line matches what the shown brain actually does.
  const behaviour = useMemo(
    () => (shown && view.behaviour ? view.behaviour(shown.weights) : 'broken'),
    [shown, view],
  )
  let line = level.lines[behaviour] ?? level.lines.broken
  if (failed && level.lines.failedTest) line = level.lines.failedTest
  if (running) line = 'Practicing...'
  if (passed) line = level.lines.fixed

  let status = 'Broken'
  if (running) status = 'Practicing'
  else if (testing) status = 'Testing'
  else if (passed) status = 'Fixed'
  else if (!failed && shown) status = 'Ready to test'

  function train() {
    setTries(tries + 1)
    setResults(null)
    start(settings)
  }

  function test() {
    setResults(null)
    setTesting(true)
  }

  const onTested = useCallback((results: boolean[]) => {
    setTesting(false)
    setResults(results)
  }, [])

  function changeSettings(next: Record<string, number>) {
    setSettings(next)
    setResults(null)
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
        <span
          className={`${styles.badge} ${styles[status.replaceAll(' ', '')]}`}
        >
          {status}
        </span>
      </header>

      <div className={styles.layout}>
        <section className={styles.stage}>
          <div className={styles.world}>
            <View
              weights={shown?.weights ?? null}
              settings={settings}
              speed={speed}
              testing={testing}
              onTested={onTested}
            />
            <div className={styles.speed} role="group" aria-label="Speed">
              {SPEEDS.map((n) => (
                <button
                  key={n}
                  className={n === speed ? styles.chosen : ''}
                  aria-pressed={n === speed}
                  onClick={() => setSpeed(n)}
                >
                  {n}x
                </button>
              ))}
            </div>
          </div>
          <div className={styles.speech}>
            <p key={line} className={styles.bubble}>
              {line}
            </p>
            {passed && (
              <div className={styles.stars} aria-label={`${stars} of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= stars ? styles.earned : ''}>
                    ★
                  </span>
                ))}
              </div>
            )}
          </div>
          {results && (
            <p className={passed ? styles.passed : styles.failed}>
              {passed
                ? `Passed ${passes} of ${results.length}`
                : `Failed: ${passes} of ${results.length}`}
            </p>
          )}
        </section>

        <section className={`panel ${styles.controls}`}>
          <h2>{level.controlsTitle}</h2>
          <Sliders
            settings={settings}
            controls={level.controls}
            disabled={running || testing}
            onChange={changeSettings}
          />
          {running ? (
            <button className={`primary ${styles.stop}`} onClick={stop}>
              Stop
            </button>
          ) : (
            <div className={styles.actions}>
              <button
                className={`primary ${shown ? styles.again : ''}`}
                disabled={testing}
                onClick={train}
              >
                Train
              </button>
              {shown && (
                <button className="primary" disabled={testing} onClick={test}>
                  {testing ? 'Testing...' : 'Test'}
                </button>
              )}
            </div>
          )}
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
