import { LEVELS } from '../../levels/levels'
import { getStars } from '../stars'
import styles from './Home.module.css'
import LevelArt from './LevelArt'

/** Not playable yet. Delete an entry here when its real level is added to LEVELS. */
const COMING_SOON = [
  { id: 'woof', name: 'Professor Woof', tagline: 'Calls every animal a dog.' },
  {
    id: 'espresso',
    name: 'Espresso',
    tagline: 'Learns too fast. Forgets everything.',
  },
  {
    id: 'crammer',
    name: 'Crammer',
    tagline: 'Aces practice. Fails every real test.',
  },
  {
    id: 'maker',
    name: 'Your broken AI',
    tagline: 'Build a level and share it.',
  },
]

/** The home page: every broken AI to pick from. */
export default function Home() {
  const stars = LEVELS.map((level) => getStars(level.id))
  const fixed = stars.filter((count) => count > 0).length

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Choose a broken AI</h1>
        <span>
          {fixed} of {LEVELS.length} fixed
        </span>
      </header>

      <div className={styles.grid}>
        {LEVELS.map((level, i) => (
          <a
            key={level.id}
            href={`#/level/${level.id}`}
            className={styles.card}
          >
            <LevelArt id={level.id} />
            <div>
              <p className={styles.name}>{level.name}</p>
              <p>{level.tagline}</p>
              {stars[i] > 0 ? (
                <p className={styles.fixed}>
                  {'★'.repeat(stars[i])} Fixed: {level.concept.toLowerCase()}
                </p>
              ) : (
                <p className={styles.status}>Clue: {level.clue}</p>
              )}
            </div>
          </a>
        ))}
        {COMING_SOON.map((level) => (
          <div key={level.id} className={`${styles.card} ${styles.soon}`}>
            <LevelArt id={level.id} />
            <div>
              <p className={styles.name}>{level.name}</p>
              <p>{level.tagline}</p>
              <p className={styles.status}>Coming soon</p>
            </div>
          </div>
        ))}
      </div>

      <footer className={styles.footer}>
        <a href="https://github.com/drewthedude24/fix-the-ai">
          Source on GitHub
        </a>
      </footer>
    </main>
  )
}
