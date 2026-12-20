import type { Progress } from '../../levels/types'
import { chartPoints, HEIGHT, LEFT, MAX_ROUND, TOP, WIDTH } from './chartPoints'
import styles from './ScoreGraph.module.css'

export default function ScoreGraph({ history }: { history: Progress[] }) {
  const points = chartPoints(history)
  const latest = history[history.length - 1]

  return (
    <div>
      <svg
        className={styles.graph}
        viewBox="0 0 300 130"
        aria-label="Score and percent parked by practice round"
      >
        <line
          className={styles.axis}
          x1={LEFT}
          y1={TOP}
          x2={LEFT}
          y2={TOP + HEIGHT}
        />
        <line
          className={styles.axis}
          x1={LEFT}
          y1={TOP + HEIGHT}
          x2={LEFT + WIDTH}
          y2={TOP + HEIGHT}
        />
        <text className={styles.tick} x={LEFT} y={TOP + HEIGHT + 12}>
          0
        </text>
        <text
          className={styles.tick}
          x={LEFT + WIDTH}
          y={TOP + HEIGHT + 12}
          textAnchor="end"
        >
          {MAX_ROUND} rounds
        </text>
        <polyline className={styles.scoreLine} points={points.score} />
        <polyline className={styles.parkedLine} points={points.parked} />
      </svg>
      <p className={styles.legend}>
        <span className={styles.scoreKey}>— Score</span>
        <span className={styles.parkedKey}>— Parked (0 to 100%)</span>
      </p>
      {latest && (
        <p className={styles.latest}>
          Round {latest.round}, score {latest.score.toFixed(1)}, parked{' '}
          {Math.round(latest.parked * 100)}%
        </p>
      )}
    </div>
  )
}
