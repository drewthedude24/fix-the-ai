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
        return (
          <div key={name} className={styles.slider}>
            <label className={styles.name} htmlFor={`${id}-${name}`}>
              {words?.label ?? name}
              <span className={styles.value}>{rewards[name]}</span>
            </label>
            {words && <p className={styles.hint}>{words.hint}</p>}
            <input
              id={`${id}-${name}`}
              className={styles.range}
              type="range"
              min={-10}
              max={10}
              step={1}
              value={rewards[name]}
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
