import { useId } from 'react'
import styles from './RewardSliders.module.css'

const WORDS: Record<string, { label: string; hint: string }> = {
  moving: { label: 'Moving', hint: 'points for driving fast' },
  closer: {
    label: 'Getting closer',
    hint: 'points for getting nearer the spot',
  },
  inside: {
    label: 'Inside the lines',
    hint: 'points for stopping inside the lines',
  },
  crashing: { label: 'Crashing', hint: 'points for hitting something' },
}

interface Props {
  rewards: Record<string, number>
  controls: string[]
  disabled: boolean
  onChange: (rewards: Record<string, number>) => void
}

/** One slider for each reward the player may change. */
export default function RewardSliders({
  rewards,
  controls,
  disabled,
  onChange,
}: Props) {
  const id = useId()

  return (
    <div>
      {controls.map((name) => {
        const words = WORDS[name]
        const value = rewards[name]
        const sign = value > 0 ? 'positive' : value < 0 ? 'negative' : 'zero'
        // Colour the track from the middle (0) out to the thumb.
        const at = ((value + 10) / 20) * 100
        const from = Math.min(50, at)
        const to = Math.max(50, at)
        return (
          <div key={name} className={styles.slider}>
            <label className={styles.name} htmlFor={`${id}-${name}`}>
              {words?.label ?? name}
              <span className={`${styles.value} ${styles[sign]}`}>
                {value > 0 ? `+${value}` : value}
              </span>
            </label>
            {words && <p className={styles.hint}>{words.hint}</p>}
            <input
              id={`${id}-${name}`}
              className={`${styles.range} ${styles[sign]}`}
              type="range"
              min={-10}
              max={10}
              step={1}
              value={value}
              style={{
                background: `linear-gradient(to right, var(--panel-raised) ${from}%, var(--fill) ${from}%, var(--fill) ${to}%, var(--panel-raised) ${to}%)`,
              }}
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...rewards, [name]: Number(event.target.value) })
              }
            />
          </div>
        )
      })}
    </div>
  )
}
