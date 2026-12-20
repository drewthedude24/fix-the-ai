import { lineLook, weightIndex } from './weightIndex'
import styles from './BrainView.module.css'

const WIDTH = 360
const HEIGHT = 230
const LEFT = 64 // room for the sense names
const RIGHT = 48 // room for the output names
const TOP = 12
const DRAWING_HEIGHT = 190

interface Props {
  weights: Float64Array | null
  layerSizes: number[]
  inputNames: string[]
  outputNames: string[]
}

/** The network as labelled columns of circles, with a line for every weight when a brain is given. */
export default function BrainView({
  weights,
  layerSizes,
  inputNames,
  outputNames,
}: Props) {
  const last = layerSizes.length - 1
  const columns = layerSizes.map((_, layer) =>
    layer === 0 ? 'senses' : layer === last ? 'outputs' : `hidden ${layer}`,
  )

  function position(layer: number, neuron: number) {
    const gap = (WIDTH - LEFT - RIGHT) / last
    return {
      x: LEFT + layer * gap,
      y: TOP + ((neuron + 0.5) * DRAWING_HEIGHT) / layerSizes[layer],
    }
  }

  return (
    <svg
      className={styles.brain}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-label="Spinny's brain"
    >
      {weights &&
        layerSizes.slice(0, last).map((inputs, layer) =>
          Array.from({ length: layerSizes[layer + 1] }, (_, neuron) =>
            Array.from({ length: inputs }, (_, input) => {
              const look = lineLook(
                weights[weightIndex(layerSizes, layer, neuron, input)],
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
      {layerSizes.map((size, layer) =>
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
      {inputNames.map((name, neuron) => (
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
      {outputNames.map((name, neuron) => (
        <text
          key={name}
          className={styles.name}
          x={position(last, neuron).x + 7}
          y={position(last, neuron).y + 2.5}
        >
          {name}
        </text>
      ))}
      {columns.map((name, layer) => (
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
