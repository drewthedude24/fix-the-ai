import { LAYER_SIZES } from '../../sim/parkingLot'
import { weightIndex } from './weightIndex'
import styles from './BrainView.module.css'

const WIDTH = 300
const HEIGHT = 200
const SIDE = 40 // space left of the first column and right of the last
const TOP = 10
const DRAWING_HEIGHT = 160

function position(layer: number, neuron: number) {
  const gap = (WIDTH - 2 * SIDE) / (LAYER_SIZES.length - 1)
  const count = LAYER_SIZES[layer]
  return {
    x: SIDE + layer * gap,
    y: TOP + ((neuron + 0.5) * DRAWING_HEIGHT) / count,
  }
}

/** The network as columns of circles, with a line for every weight when a brain is given. */
export default function BrainView({
  weights,
}: {
  weights: Float64Array | null
}) {
  const last = LAYER_SIZES.length - 1

  return (
    <svg
      className={styles.brain}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-label="Spinny's brain"
    >
      {weights &&
        LAYER_SIZES.slice(0, last).map((inputs, layer) =>
          Array.from({ length: LAYER_SIZES[layer + 1] }, (_, neuron) =>
            Array.from({ length: inputs }, (_, input) => {
              const weight =
                weights[weightIndex(LAYER_SIZES, layer, neuron, input)]
              const from = position(layer, input)
              const to = position(layer + 1, neuron)
              return (
                <line
                  key={`${layer}-${neuron}-${input}`}
                  className={weight >= 0 ? styles.positive : styles.negative}
                  strokeOpacity={Math.min(Math.abs(weight) / 2, 1)}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              )
            }),
          ),
        )}
      {LAYER_SIZES.map((size, layer) =>
        Array.from({ length: size }, (_, neuron) => {
          const { x, y } = position(layer, neuron)
          return (
            <circle
              key={`${layer}-${neuron}`}
              className={styles.neuron}
              cx={x}
              cy={y}
              r={3}
            />
          )
        }),
      )}
      <text className={styles.caption} x={position(0, 0).x} y={HEIGHT - 8}>
        senses
      </text>
      <text className={styles.caption} x={position(last, 0).x} y={HEIGHT - 8}>
        steering, gas
      </text>
    </svg>
  )
}
