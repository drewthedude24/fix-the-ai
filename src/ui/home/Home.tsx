import { LEVELS } from '../../levels/levels'

/** The home page: every level to pick from. */
export default function Home() {
  return (
    <main>
      <h1>Fix the AI</h1>
      {LEVELS.map((level) => (
        <p key={level.id}>
          <a href={`#/level/${level.id}`}>{level.name}</a>
        </p>
      ))}
    </main>
  )
}
