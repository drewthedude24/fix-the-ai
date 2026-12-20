import type { Progress } from '../../levels/types'
import { chartPoints, HEIGHT, LEFT, MAX_ROUND, TOP, WIDTH } from './chartPoints'
import styles from './ScoreGraph.module.css'

const RIGHT = LEFT + WIDTH
const BOTTOM = TOP + HEIGHT

export default function ScoreGraph({
  history,
  successWord,
}: {
  history: Progress[]
  successWord: string
}) {
  const { score, success, ticks, latest } = chartPoints(history)
  const newest = history.at(-1)

  return (
    <div>
      <svg
        className={styles.graph}
        viewBox="0 0 300 130"
        aria-label={`Score and percent ${successWord.toLowerCase()} by practice round`}
      >
        {ticks.map((tick) => (
          <g key={tick.value}>
            <line
              className={styles.grid}
              x1={LEFT}
              y1={tick.y}
              x2={RIGHT}
              y2={tick.y}
            />
            <text
              className={styles.scoreTick}
              x={LEFT - 4}
              y={tick.y + 3}
              textAnchor="end"
            >
              {tick.value}
            </text>
          </g>
        ))}
        {[0, 50, 100].map((percent) => (
          <text
            key={percent}
            className={styles.parkedTick}
            x={RIGHT + 4}
            y={BOTTOM - percent + 3}
          >
            {percent}%
          </text>
        ))}
        <line
          className={styles.axis}
          x1={LEFT}
          y1={BOTTOM}
          x2={RIGHT}
          y2={BOTTOM}
        />
        <text className={styles.tick} x={LEFT} y={BOTTOM + 12}>
          0
        </text>
        <text
          className={styles.tick}
          x={RIGHT}
          y={BOTTOM + 12}
          textAnchor="end"
        >
          {MAX_ROUND} rounds
        </text>
        <polyline className={styles.scoreLine} points={score} />
        <polyline className={styles.parkedLine} points={success} />
        {latest && (
          <>
            <circle
              className={styles.scoreDot}
              cx={latest.x}
              cy={latest.scoreY}
              r={3}
            />
            <circle
              className={styles.parkedDot}
              cx={latest.x}
              cy={latest.successY}
              r={3}
            />
          </>
        )}
      </svg>
      <p className={styles.legend}>
        <span className={styles.scoreKey}>● Score (left)</span>
        <span className={styles.parkedKey}>● {successWord} (right)</span>
      </p>
      {newest && (
        <p className={styles.latest}>
          Round {newest.round}, score {newest.score.toFixed(1)},{' '}
          {successWord.toLowerCase()} {Math.round(newest.success * 100)}%
        </p>
      )}
    </div>
  )
}
