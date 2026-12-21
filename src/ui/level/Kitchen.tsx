import { useEffect, useRef } from 'react'
import { world } from '../../levels/worlds/kitchen'
import { makeRandom } from '../../ml/rng'
import {
  CHAIRS,
  CHEESE_SPOTS,
  COUNTER,
  FLOOR_HEIGHT,
  FLOOR_WIDTH,
  HOLE_Y,
  type Mouse,
  SMELL_RANGE,
  STEPS_PER_ATTEMPT,
  TABLE,
  think,
  WHISKER_ANGLES,
  whiskerDistance,
} from '../../sim/kitchen'
import styles from './Kitchen.module.css'
import type { ViewProps } from './views'

const PAUSE_MS = 900
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const PRINT_EVERY = 3 // ticks between footprints
const NOTE_MARKS = 8 // the note shows this many practice attempts, and all 8 Test spots
const INK = '#4a3324'
const HAND = "'Patrick Hand', ui-rounded, system-ui, sans-serif"

type Mood = 'run' | 'bump' | 'happy' | 'lost'

/** A rounded square chair seen from above, its back toward -x, centred on 0, 0. */
function drawChair(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = 'rgb(59 42 26 / 25%)'
  ctx.beginPath()
  ctx.roundRect(-1.05, -0.95, 2.3, 2.3, 0.4)
  ctx.fill()
  ctx.fillStyle = '#b97f48'
  ctx.beginPath()
  ctx.roundRect(-1.15, -1.15, 2.3, 2.3, 0.4)
  ctx.fill()
  ctx.fillStyle = '#e0c9a0'
  ctx.beginPath()
  ctx.roundRect(-0.92, -0.92, 1.84, 1.84, 0.3)
  ctx.fill()
  ctx.fillStyle = '#8f5e33' // the back rest
  ctx.beginPath()
  ctx.roundRect(-1.45, -1.2, 0.48, 2.4, 0.24)
  ctx.fill()
}

/** Everything that never moves: floor, walls, hole, rug, table, chairs and counter. */
function drawRoom(ctx: CanvasRenderingContext2D) {
  // Checker tiles, two units each.
  for (let x = 0; x < FLOOR_WIDTH; x += 2) {
    for (let y = 0; y < FLOOR_HEIGHT; y += 2) {
      ctx.fillStyle = (x + y) % 4 === 0 ? '#f5ecdb' : '#b9d0d4'
      ctx.fillRect(x, y, 2, 2)
    }
  }
  ctx.strokeStyle = 'rgb(160 140 110 / 25%)'
  ctx.lineWidth = 0.04
  ctx.beginPath()
  for (let x = 2; x < FLOOR_WIDTH; x += 2) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, FLOOR_HEIGHT)
  }
  for (let y = 2; y < FLOOR_HEIGHT; y += 2) {
    ctx.moveTo(0, y)
    ctx.lineTo(FLOOR_WIDTH, y)
  }
  ctx.stroke()

  // A warm lamp glow over the middle of the room.
  const lamp = ctx.createRadialGradient(15, 8, 0, 15, 8, 17)
  lamp.addColorStop(0, 'rgb(255 243 207 / 30%)')
  lamp.addColorStop(1, 'rgb(255 243 207 / 0%)')
  ctx.fillStyle = lamp
  ctx.fillRect(0, 0, FLOOR_WIDTH, FLOOR_HEIGHT)

  // Skirting board: the walls, seen from above.
  ctx.strokeStyle = '#7a5236'
  ctx.lineWidth = 0.5
  ctx.strokeRect(0, 0, FLOOR_WIDTH, FLOOR_HEIGHT)

  // Cheddar's hole in the left wall, with a little doormat.
  ctx.fillStyle = '#b5553f'
  ctx.beginPath()
  ctx.roundRect(0.35, HOLE_Y - 1, 0.55, 2, 0.1)
  ctx.fill()
  ctx.fillStyle = '#2a1c14'
  ctx.beginPath()
  ctx.arc(0, HOLE_Y, 1.05, -Math.PI / 2, Math.PI / 2)
  ctx.fill()
  ctx.fillStyle = '#150d08'
  ctx.beginPath()
  ctx.arc(0, HOLE_Y, 0.78, -Math.PI / 2, Math.PI / 2)
  ctx.fill()

  // Rug under the table.
  const [tableX, tableY, tableRadius] = TABLE
  ctx.fillStyle = '#b85f4a'
  ctx.beginPath()
  ctx.arc(tableX, tableY, tableRadius + 1.6, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#f1dcb6'
  ctx.lineWidth = 0.09
  ctx.setLineDash([0.06, 0.22])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(tableX, tableY, tableRadius + 1.3, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#c8725a'
  ctx.beginPath()
  ctx.arc(tableX, tableY, tableRadius + 0.95, 0, 2 * Math.PI)
  ctx.fill()

  // Chairs, angled as if pulled out.
  CHAIRS.forEach(([x, y], i) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(i === 0 ? -0.14 : 0.66 + Math.PI)
    drawChair(ctx)
    ctx.restore()
  })

  // The table with breakfast on it.
  ctx.fillStyle = 'rgb(59 42 26 / 30%)'
  ctx.beginPath()
  ctx.arc(tableX + 0.25, tableY + 0.45, tableRadius, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#9a6a3c'
  ctx.beginPath()
  ctx.arc(tableX, tableY + 0.06, tableRadius, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#cf9a62'
  ctx.beginPath()
  ctx.arc(tableX, tableY, tableRadius, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = 'rgb(191 136 80 / 80%)'
  ctx.lineWidth = 0.05
  for (const r of [2.6, 1.9, 1.1, 0.45]) {
    ctx.beginPath()
    ctx.arc(tableX - 0.25, tableY - 0.2, r, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.fillStyle = '#fbf8f1' // plate
  ctx.beginPath()
  ctx.arc(tableX - 0.6, tableY - 0.4, 1.05, 0, 2 * Math.PI)
  ctx.fill()
  ctx.save()
  ctx.translate(tableX - 0.6, tableY - 0.4)
  ctx.rotate(-0.25)
  ctx.fillStyle = '#c98b45' // toast
  ctx.beginPath()
  ctx.roundRect(-0.52, -0.46, 1.04, 0.92, 0.2)
  ctx.fill()
  ctx.fillStyle = '#f1d08e'
  ctx.beginPath()
  ctx.roundRect(-0.4, -0.34, 0.8, 0.68, 0.12)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = '#e8553f' // a cup of tea
  ctx.beginPath()
  ctx.arc(tableX + 1.4, tableY + 0.9, 0.62, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#a8672f'
  ctx.beginPath()
  ctx.arc(tableX + 1.4, tableY + 0.9, 0.44, 0, 2 * Math.PI)
  ctx.fill()

  // The counter along the top right: a worktop, then a sink.
  const [left, top, right, bottom] = COUNTER
  ctx.fillStyle = 'rgb(59 42 26 / 30%)'
  ctx.fillRect(left, top, right - left, bottom - top + 0.3)
  ctx.fillStyle = '#a7774a'
  ctx.fillRect(left, top, right - left, bottom - top)
  ctx.fillStyle = '#ece6da'
  ctx.fillRect(left, top, right - left, bottom - top - 0.25)
  ctx.fillStyle = '#c4ccd1' // sink
  ctx.beginPath()
  ctx.roundRect(26.3, 0.35, 3.3, 2.1, 0.35)
  ctx.fill()
  ctx.fillStyle = '#9aa5ac'
  ctx.beginPath()
  ctx.roundRect(26.55, 0.7, 2.8, 1.5, 0.3)
  ctx.fill()
  ctx.fillStyle = '#6f7b83'
  ctx.beginPath()
  ctx.arc(27.95, 1.45, 0.16, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#e8edf0' // tap
  ctx.beginPath()
  ctx.roundRect(27.8, 0.2, 0.3, 0.75, 0.15)
  ctx.fill()
}

/** The 8 marked spots. The ones practice uses are gold, the rest faint. */
function drawSpots(ctx: CanvasRenderingContext2D, practised: number) {
  ctx.lineWidth = 0.08
  ctx.setLineDash([0.22, 0.2])
  CHEESE_SPOTS.forEach(([x, y], i) => {
    const used = i < practised
    ctx.fillStyle = used ? 'rgb(246 196 69 / 22%)' : 'rgb(255 255 255 / 30%)'
    ctx.strokeStyle = used ? '#b07a1e' : 'rgb(138 106 74 / 55%)'
    ctx.beginPath()
    ctx.arc(x, y, 0.85, 0, 2 * Math.PI)
    ctx.fill()
    ctx.stroke()
  })
  ctx.setLineDash([])
}

/** The cheese, with a soft cloud of smell that fades with distance, as his nose senses it. */
function drawCheese(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  now: number,
) {
  const reach = SMELL_RANGE * 2
  const smell = ctx.createRadialGradient(x, y, 0, x, y, reach)
  smell.addColorStop(0, 'rgb(246 196 69 / 38%)')
  smell.addColorStop(1, 'rgb(246 196 69 / 0%)')
  ctx.fillStyle = smell
  ctx.beginPath()
  ctx.arc(x, y, reach, 0, 2 * Math.PI)
  ctx.fill()

  // Wavy smell lines drifting up.
  ctx.strokeStyle = 'rgb(176 122 30 / 55%)'
  ctx.lineWidth = 0.07
  ctx.lineCap = 'round'
  for (const dx of [-0.45, 0.45]) {
    const rise = CALM ? 0 : ((now / 900 + dx) % 1) * 0.5
    ctx.beginPath()
    for (let t = 0; t <= 1; t += 0.1) {
      const px = x + dx + 0.12 * Math.sin(t * 6 + now / 300)
      const py = y - 0.9 - rise - t * 0.9
      if (t === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }

  // The wedge.
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = 'rgb(59 42 26 / 25%)'
  ctx.beginPath()
  ctx.moveTo(-0.65, 0.45)
  ctx.lineTo(0.75, 0.45)
  ctx.lineTo(0.75, -0.35)
  ctx.fill()
  ctx.fillStyle = '#d9952a'
  ctx.fillRect(-0.7, 0.2, 1.4, 0.2)
  ctx.fillStyle = '#f8cd4f'
  ctx.beginPath()
  ctx.moveTo(-0.7, 0.2)
  ctx.lineTo(0.7, 0.2)
  ctx.lineTo(0.7, -0.6)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#e3a730'
  for (const [hx, hy, r] of [
    [0.38, -0.04, 0.13],
    [0.02, 0.1, 0.08],
    [0.52, -0.3, 0.06],
  ]) {
    ctx.beginPath()
    ctx.arc(hx, hy, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()
}

/** Little paw prints along the way he ran, older ones fainter. */
function drawPrints(ctx: CanvasRenderingContext2D, prints: number[][]) {
  prints.forEach(([x, y, angle, side], i) => {
    const age = (prints.length - i) / prints.length
    ctx.fillStyle = `rgb(91 70 54 / ${0.45 - age * 0.3})`
    const px = x - side * 0.22 * Math.sin(angle)
    const py = y + side * 0.22 * Math.cos(angle)
    ctx.beginPath()
    ctx.ellipse(px, py, 0.13, 0.09, angle, 0, 2 * Math.PI)
    ctx.fill()
  })
}

/** What his whiskers feel: three faint lines to the nearest wall or furniture. */
function drawWhiskers(ctx: CanvasRenderingContext2D, mouse: Mouse) {
  ctx.strokeStyle = 'rgb(74 51 36 / 22%)'
  ctx.lineWidth = 0.05
  ctx.setLineDash([0.12, 0.12])
  for (const a of WHISKER_ANGLES) {
    const d = whiskerDistance(mouse.x, mouse.y, mouse.angle + a)
    ctx.beginPath()
    ctx.moveTo(mouse.x, mouse.y)
    ctx.lineTo(
      mouse.x + d * Math.cos(mouse.angle + a),
      mouse.y + d * Math.sin(mouse.angle + a),
    )
    ctx.stroke()
  }
  ctx.setLineDash([])
}

/** Cheddar seen from above, facing +x, centred on 0, 0. A big head so his face reads. */
function drawMouse(ctx: CanvasRenderingContext2D, mood: Mood, now: number) {
  const wag = CALM ? 0 : Math.sin(now / 140) * 0.25
  // Tail.
  ctx.strokeStyle = '#e8a59c'
  ctx.lineWidth = 0.16
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-0.9, 0)
  ctx.bezierCurveTo(-1.5, 0.1 + wag, -1.7, -0.6 - wag, -2.2, -0.3 + wag)
  ctx.stroke()
  // Shadow, feet and body.
  ctx.fillStyle = 'rgb(59 42 26 / 22%)'
  ctx.beginPath()
  ctx.ellipse(-0.1, 0.15, 1.15, 0.72, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#e8a59c'
  for (const [fx, fy] of [
    [-0.6, -0.55],
    [-0.6, 0.55],
    [0.25, -0.5],
    [0.25, 0.5],
  ]) {
    ctx.beginPath()
    ctx.ellipse(fx, fy, 0.18, 0.11, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillStyle = '#8f7a69'
  ctx.beginPath()
  ctx.ellipse(-0.35, 0, 0.75, 0.55, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#a08b79'
  ctx.beginPath()
  ctx.ellipse(-0.45, -0.06, 0.48, 0.32, 0, 0, 2 * Math.PI)
  ctx.fill()

  // Big pink ears. They droop back when he is lost.
  const earX = mood === 'lost' ? 0.05 : 0.2
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#7f6b5b'
    ctx.beginPath()
    ctx.arc(earX, side * 0.6, 0.44, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#f2b8ae'
    ctx.beginPath()
    ctx.arc(earX + 0.03, side * 0.6, 0.3, 0, 2 * Math.PI)
    ctx.fill()
  }

  // Head and snout.
  ctx.fillStyle = '#9b8674'
  ctx.beginPath()
  ctx.ellipse(0.55, 0, 0.62, 0.52, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0.7, -0.38)
  ctx.quadraticCurveTo(1.35, -0.12, 1.42, 0)
  ctx.quadraticCurveTo(1.35, 0.12, 0.7, 0.38)
  ctx.fill()
  ctx.fillStyle = '#e77f86' // nose
  ctx.beginPath()
  ctx.arc(1.42, 0, 0.12, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = 'rgb(92 74 60 / 80%)' // whiskers
  ctx.lineWidth = 0.035
  ctx.beginPath()
  for (const side of [-1, 1]) {
    ctx.moveTo(1.3, side * 0.08)
    ctx.lineTo(1.75, side * 0.42)
    ctx.moveTo(1.32, side * 0.04)
    ctx.lineTo(1.82, side * 0.16)
  }
  ctx.stroke()

  // Eyes.
  ctx.strokeStyle = '#2b2622'
  ctx.lineWidth = 0.07
  for (const side of [-1, 1]) {
    const ex = 0.82
    const ey = side * 0.24
    if (mood === 'happy') {
      // Closed, smiling eyes.
      ctx.beginPath()
      ctx.arc(ex - 0.06, ey, 0.13, -1.3, 1.3)
      ctx.stroke()
      continue
    }
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(ex, ey, 0.2, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#2b2622'
    ctx.beginPath()
    const pupil = mood === 'lost' ? 0.07 : 0.1
    ctx.arc(ex + (mood === 'lost' ? 0 : 0.06), ey, pupil, 0, 2 * Math.PI)
    ctx.fill()
    if (mood !== 'run') {
      // Worried brows, raised in the middle.
      ctx.beginPath()
      ctx.moveTo(ex - 0.2, ey + side * 0.2)
      ctx.lineTo(ex - 0.05, ey + side * 0.05)
      ctx.stroke()
    }
  }
}

/** A short word or sign near Cheddar, drawn upright. */
function drawShout(
  ctx: CanvasRenderingContext2D,
  mouse: Mouse,
  text: string,
  colour: string,
) {
  const x = Math.min(FLOOR_WIDTH - 2.6, Math.max(2.6, mouse.x + 0.4))
  const y = mouse.y > 3.5 ? mouse.y - 1.9 : mouse.y + 2.4
  ctx.font = `1.5px ${HAND}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 0.3
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#fbf6e6'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = colour
  ctx.fillText(text, x, y)
}

/** A sweat drop beside his head when he is worried. */
function drawSweat(ctx: CanvasRenderingContext2D, mouse: Mouse) {
  const x = mouse.x - 0.9
  const y = mouse.y - 1.1
  ctx.fillStyle = '#8fd0ee'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 0.06
  ctx.beginPath()
  ctx.moveTo(x, y - 0.35)
  ctx.quadraticCurveTo(x + 0.25, y, x + 0.2, y + 0.12)
  ctx.arc(x, y + 0.12, 0.2, 0, Math.PI)
  ctx.quadraticCurveTo(x - 0.25, y, x, y - 0.35)
  ctx.fill()
  ctx.stroke()
}

/** The tally note lying on the counter: practice so far, or the Test, spot by spot. */
function drawNote(
  ctx: CanvasRenderingContext2D,
  title: string,
  marks: boolean[],
  total: number,
) {
  ctx.save()
  ctx.translate(19.9, 0.25)
  ctx.rotate(-0.03)
  ctx.fillStyle = 'rgb(59 42 26 / 30%)'
  ctx.fillRect(0.12, 0.18, 6, 2.55)
  ctx.fillStyle = '#fff8d8'
  ctx.fillRect(0, 0, 6, 2.55)
  ctx.fillStyle = 'rgb(243 227 165 / 85%)' // tape
  ctx.fillRect(2.3, -0.2, 1.4, 0.4)
  ctx.strokeStyle = '#f0a59a'
  ctx.lineWidth = 0.03
  ctx.beginPath()
  ctx.moveTo(0, 0.78)
  ctx.lineTo(6, 0.78)
  ctx.stroke()

  const found = marks.filter(Boolean).length
  const played = marks.length
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#6b5a45'
  ctx.font = `0.62px ${HAND}`
  ctx.fillText(title, 0.3, 0.6)
  ctx.fillStyle = found * 4 >= played * 3 ? '#3f9a6a' : '#d2452f'
  ctx.font = `1.25px ${HAND}`
  ctx.fillText(played ? `${found} of ${played}` : '...', 0.3, 2.15)

  // One small mark per attempt: a tick, a cross, or an empty ring still to come.
  ctx.lineWidth = 0.07
  ctx.lineCap = 'round'
  for (let i = 0; i < total; i++) {
    const x = 3.8 + (i % 4) * 0.55
    const y = 1.22 + Math.floor(i / 4) * 0.66
    const mark = marks[i]
    ctx.beginPath()
    if (mark === undefined) {
      ctx.strokeStyle = 'rgb(107 90 69 / 40%)'
      ctx.arc(x, y, 0.17, 0, 2 * Math.PI)
    } else if (mark) {
      ctx.strokeStyle = '#3f9a6a'
      ctx.moveTo(x - 0.18, y)
      ctx.lineTo(x - 0.05, y + 0.15)
      ctx.lineTo(x + 0.2, y - 0.2)
    } else {
      ctx.strokeStyle = '#d2452f'
      ctx.moveTo(x - 0.16, y - 0.16)
      ctx.lineTo(x + 0.16, y + 0.16)
      ctx.moveTo(x + 0.16, y - 0.16)
      ctx.lineTo(x - 0.16, y + 0.16)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * The kitchen, with Cheddar running the given brain from his hole over and over. With no brain he
 * waits at the hole. A new brain takes over at the start of the next run, so training never cuts
 * one short. While `testing`, he runs once with the cheese at each exam spot instead, and each
 * result is what he actually did there, judged by `found` as the trainer's `exam` judges it.
 */
export default function Kitchen({
  weights,
  settings,
  speed,
  testing,
  onTested,
}: ViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The animation reads the newest props through these, so it never restarts.
  const latest = useRef({ weights, settings, speed, testing, onTested })
  useEffect(() => {
    latest.current = { weights, settings, speed, testing, onTested }
  }, [weights, settings, speed, testing, onTested])

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d')!
    const room = document.createElement('canvas')
    let seed = 1
    const practiceStart = () =>
      world.newStart(makeRandom(++seed), latest.current.settings)
    let mouse = practiceStart()
    let prints: number[][] = []
    let bumped = false
    let brain = latest.current.weights
    let pauseUntil = 0
    let frame = 0
    let testing = false
    let examStarts: Mouse[] = []
    let results: boolean[] = []
    let practice: boolean[] = [] // the last few practice runs: found or not
    let tested: Float64Array | null = null // the brain the last finished Test was for
    let reported = false

    function begin(start: Mouse) {
      mouse = { ...start }
      prints = []
      bumped = false
    }

    function animate(now: number) {
      // Start the Test, or go back to practice, when the screen says so.
      if (latest.current.testing !== testing) {
        testing = latest.current.testing
        examStarts = testing ? world.examStarts(latest.current.settings) : []
        tested = testing ? null : brain
        if (testing) results = []
        practice = []
        reported = false
        brain = latest.current.weights
        begin(testing ? examStarts[0] : practiceStart())
        pauseUntil = 0
      }

      const over = mouse.found || mouse.ticks >= STEPS_PER_ATTEMPT
      if (!testing && (!brain || (over && now >= pauseUntil))) {
        brain = latest.current.weights
      }
      if (brain && now >= pauseUntil) {
        if (over && !testing) {
          begin(practiceStart())
        } else if (over && results.length < examStarts.length) {
          begin(examStarts[results.length])
        } else if (over && !reported) {
          // Every exam spot is played. Stays put until the screen ends the Test.
          reported = true
          latest.current.onTested(results)
        } else if (!over) {
          // `speed` ticks per frame.
          for (let i = 0; i < latest.current.speed; i++) {
            const bumpsBefore = mouse.bumps
            think(brain, mouse)
            bumped = mouse.bumps > bumpsBefore
            if (mouse.ticks % PRINT_EVERY === 0) {
              const side = (mouse.ticks / PRINT_EVERY) % 2 ? 1 : -1
              prints.push([mouse.x, mouse.y, mouse.angle, side])
            }
            if (mouse.found || mouse.ticks >= STEPS_PER_ATTEMPT) {
              pauseUntil = now + PAUSE_MS
              if (testing) results = [...results, mouse.found]
              else practice = [...practice, mouse.found].slice(-NOTE_MARKS)
              break
            }
          }
        }
      }

      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const width = Math.round(element.clientWidth * devicePixelRatio)
      const scale = width / FLOOR_WIDTH
      if (element.width !== width) {
        element.width = width
        element.height = Math.round(scale * FLOOR_HEIGHT)
        room.width = element.width
        room.height = element.height
        const roomCtx = room.getContext('2d')!
        roomCtx.setTransform(scale, 0, 0, scale, 0, 0)
        drawRoom(roomCtx)
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(room, 0, 0)
      ctx.setTransform(scale, 0, 0, scale, 0, 0) // draw in floor units

      drawSpots(ctx, testing ? 0 : latest.current.settings.spots)
      if (!mouse.found) drawCheese(ctx, mouse.cheeseX, mouse.cheeseY, now)
      drawPrints(ctx, prints)
      if (brain && !over) drawWhiskers(ctx, mouse)

      const lost = over && !mouse.found
      const mood: Mood = mouse.found
        ? 'happy'
        : lost
          ? 'lost'
          : bumped
            ? 'bump'
            : 'run'
      ctx.save()
      ctx.translate(mouse.x, mouse.y)
      ctx.rotate(mouse.angle)
      ctx.scale(1.05, 1.05)
      drawMouse(ctx, mood, brain && !over ? now : 0)
      ctx.restore()
      if (mouse.found) drawShout(ctx, mouse, 'Cheese!', '#3f9a6a')
      if (lost) drawShout(ctx, mouse, '?', INK)
      if (lost || bumped) drawSweat(ctx, mouse)

      // The last Test's result stays on the note until a new brain takes over.
      if (testing || (tested && tested === latest.current.weights)) {
        drawNote(ctx, 'Test: found cheese', results, CHEESE_SPOTS.length)
      } else drawNote(ctx, 'Practice: found cheese', practice, NOTE_MARKS)
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvas}
      className={styles.canvas}
      role="img"
      aria-label="Cheddar the mouse running from his hole across a checker tiled kitchen, around a table and chairs, looking for a piece of cheese at one of 8 marked spots"
    />
  )
}
