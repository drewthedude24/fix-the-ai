import { LESSONS } from '../../levels/lessons'
import { LEVELS } from '../../levels/levels'
import styles from './Learn.module.css'
import Picture from './Picture'

/** One Learn page, found by id: a few picture steps, then the small print. */
export default function Learn({ id }: { id: string }) {
  const lesson = LESSONS.find((lesson) => lesson.id === id)

  if (!lesson) {
    return (
      <main className={styles.page}>
        <h1>No such page</h1>
        <a href="#/">All levels</a>
      </main>
    )
  }

  const levels = LEVELS.filter((level) => level.learn === lesson.id)

  return (
    <main className={styles.page}>
      <a href="#/">← All levels</a>
      <h1>{lesson.title}</h1>
      <p className={styles.summary}>{lesson.summary}</p>

      <ol className={styles.steps}>
        {lesson.sections.map((section) => (
          <li key={section.heading} className={styles.step}>
            {section.picture && <Picture name={section.picture} />}
            <div>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>

      {levels.map((level) => (
        <a key={level.id} className={styles.play} href={`#/level/${level.id}`}>
          Play {level.name}
        </a>
      ))}

      <details className={styles.small}>
        <summary>What we simplified, and sources</summary>
        <p>{lesson.simplified}</p>
        <ul>
          {lesson.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </main>
  )
}
