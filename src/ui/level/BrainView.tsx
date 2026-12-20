import { LAYER_SIZES } from '../../sim/parkingLot'
import { lineLook, weightIndex } from './weightIndex'
import styles from './BrainView.module.css'

const WIDTH = 360
const HEIGHT = 230
const LEFT = 64 // room for the sense names
const RIGHT = 48 // room for the output names
const TOP = 12
const DRAWING_HEIGHT = 190

// Same order as `senses` in sim/parkingLot.ts.
const SENSES = [
  'ray -90°',
  'ray -45°',
  'ray -20°',
  'ray ahead',
  'ray +20°',
  'ray +45°',
  'ray +90°',
  'spot ahead',
  'spot beside',
  'sin',
  'cos',
  'speed',
]
const OUTPUTS = ['steering', 'gas']
const COLUMNS = ['senses', 'hidden 1', 'hidden 2', 'outputs']

function position(layer: number, neuron: number) {
  const gap = (WIDTH - LEFT - RIGHT) / (LAYER_SIZES.length - 1)
  return {
    x: LEFT + layer * gap,
    y: TOP + ((neuron + 0.5) * DRAWING_HEIGHT) / LAYER_SIZES[layer],
  }
}

/** The network as labelled columns of circles, with a line for every weight when a brain is given. */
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
              const look = lineLook(
                weights[weightIndex(LAYER_SIZES, layer, neuron, input)],
              )
              const from = position(layer, input)
              const to = position(layer + 1, neuron)
              return (
                <line
                  key={`${layer}-${neuron}-${input}`}
                  className={look.positive ? styles.positive : styles.negative}
                  strokeOpacity={look.opacity}
                  strokeWidth={look.width}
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
              r={2.5}
            />
          )
        }),
      )}
      {SENSES.map((name, neuron) => (
        <text
          key={name}
          className={styles.name}
          x={position(0, neuron).x - 7}
          y={position(0, neuron).y + 2.5}
          textAnchor="end"
        >
          {name}
        </text>
      ))}
      {OUTPUTS.map((name, neuron) => (
        <text
          key={name}
          className={styles.name}
          x={position(last, neuron).x + 7}
          y={position(last, neuron).y + 2.5}
        >
          {name}
        </text>
      ))}
      {COLUMNS.map((name, layer) => (
        <text
          key={name}
          className={styles.caption}
          x={position(layer, 0).x}
          y={HEIGHT - 6}
        >
          {name}
        </text>
      ))}
    </svg>
  )
}
