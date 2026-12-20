import { LEVELS } from '../../levels/levels'
import { getStars } from '../stars'
import styles from './Home.module.css'

/** Levels being made. Delete an entry here when its real level is added to LEVELS. */
const COMING_SOON = [
  { name: 'Espresso', concept: 'Learning rate' },
  { name: 'Crammer', concept: 'Overfitting' },
  { name: 'Professor Woof', concept: 'Class imbalance' },
]

function Stars({ count }: { count: number }) {
  return (
    <span className={styles.stars} aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (n <= count ? '★' : '☆'))}
    </span>
  )
}

/** The home page: every level to pick from. */
export default function Home() {
  return (
    <main className={styles.page}>
      <header>
        <h1>Fix the AI</h1>
        <p className={styles.intro}>
          Every AI here learned the wrong thing. Fix what it&apos;s rewarded for
          and watch it learn again.
        </p>
      </header>

      <div className={styles.grid}>
        {LEVELS.map((level) => (
          <a
            key={level.id}
            href={`#/level/${level.id}`}
            className={styles.card}
          >
            <h2>{level.name}</h2>
            <p>{level.goal}</p>
            <span className={styles.tag}>{level.concept}</span>
            <Stars count={getStars(level.id)} />
          </a>
        ))}
        {COMING_SOON.map((level) => (
          <div key={level.name} className={`${styles.card} ${styles.soon}`}>
            <h2>{level.name}</h2>
            <p>Coming soon</p>
            <span className={styles.tag}>{level.concept}</span>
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
