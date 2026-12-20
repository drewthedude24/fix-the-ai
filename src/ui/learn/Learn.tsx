import { LESSONS } from '../../levels/lessons'
import { LEVELS } from '../../levels/levels'
import styles from './Learn.module.css'

/** One Learn page, found by id. */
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
      <a href="#/">All levels</a>
      <h1>{lesson.title}</h1>
      <p className={styles.summary}>{lesson.summary}</p>
      {lesson.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      ))}
      <aside className={styles.simplified}>
        <h2>What we simplified</h2>
        <p>{lesson.simplified}</p>
      </aside>
      <section>
        <h2>Sources</h2>
        <ul>
          {lesson.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
      {levels.map((level) => (
        <a key={level.id} className={styles.play} href={`#/level/${level.id}`}>
          Play the level: {level.name}
        </a>
      ))}
    </main>
  )
}
