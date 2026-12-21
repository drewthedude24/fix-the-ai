import { useId } from 'react'
import type { Control } from '../../levels/types'
import styles from './Sliders.module.css'

interface Props {
  settings: Record<string, number>
  controls: Control[]
  disabled: boolean
  onChange: (settings: Record<string, number>) => void
}

/** One slider for each setting the player may change. */
export default function Sliders({
  settings,
  controls,
  disabled,
  onChange,
}: Props) {
  const id = useId()

  return (
    <div>
      {controls.map(({ name, label, hint, min, max, step, signed }) => {
        const value = settings[name]
        const sign = value < 0 ? 'negative' : value > 0 ? 'positive' : 'zero'
        // Colour the track from where 0 sits (the left end for points, the right end
        // for penalties) out to the thumb.
        const at = ((value - min) / (max - min)) * 100
        const origin = Math.min(100, Math.max(0, (-min / (max - min)) * 100))
        const from = Math.min(origin, at)
        const to = Math.max(origin, at)
        return (
          <div key={name} className={styles.slider}>
            <label className={styles.name} htmlFor={`${id}-${name}`}>
              {label}
              <span className={`${styles.value} ${styles[sign]}`}>
                {value > 0 && signed ? `+${value}` : value}
              </span>
            </label>
            <p className={styles.hint}>{hint}</p>
            <input
              id={`${id}-${name}`}
              className={`${styles.range} ${styles[sign]}`}
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              style={{
                background: `linear-gradient(to right, var(--panel-raised) ${from}%, var(--fill) ${from}%, var(--fill) ${to}%, var(--panel-raised) ${to}%)`,
              }}
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...settings, [name]: Number(event.target.value) })
              }
            />
          </div>
        )
      })}
    </div>
  )
}
