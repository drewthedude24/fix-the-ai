import { LEVELS } from '../../levels/levels'
import { getStars } from '../stars'
import styles from './Home.module.css'
import LevelArt from './LevelArt'

/** Not playable yet. Delete an entry here when its real level is added to LEVELS. */
const COMING_SOON = [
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
        <span className={styles.count}>
          {fixed} of {LEVELS.length} fixed
        </span>
      </header>

      <div className={styles.grid}>
        {LEVELS.map((level, i) => (
          <a
            key={level.id}
            href={`#/level/${level.id}`}
            className={`${styles.card} ${stars[i] > 0 ? styles.done : ''}`}
          >
            <div className={styles.picture}>
              <LevelArt id={level.id} />
            </div>
            <div className={styles.words}>
              <p className={styles.name}>{level.name}</p>
              <p>{level.tagline}</p>
              {stars[i] > 0 ? (
                <p className={styles.fixed}>
                  <span
                    className={styles.stars}
                    role="img"
                    aria-label={`${stars[i]} of 3 stars`}
                  >
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={n <= stars[i] ? styles.earned : ''}
                      >
                        ★
                      </span>
                    ))}
                  </span>
                  Fixed: {level.concept.toLowerCase()}
                </p>
              ) : (
                <p className={styles.status}>Clue: {level.clue}</p>
              )}
            </div>
          </a>
        ))}
        {COMING_SOON.map((level) => (
          <div key={level.id} className={`${styles.card} ${styles.soon}`}>
            <div className={styles.picture}>
              <LevelArt id={level.id} />
            </div>
            <div className={styles.words}>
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
