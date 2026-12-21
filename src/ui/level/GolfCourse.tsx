import { useEffect, useRef } from 'react'
import { nextLanding, world } from '../../levels/worlds/golf'
import { makeRandom } from '../../ml/rng'
import {
  type Ball,
  type Circle,
  COURSE_HEIGHT as H,
  COURSE_WIDTH as W,
  CUP_RADIUS,
  distanceToHole,
  type Events,
  type Hole,
  isOver,
  land,
  madePar,
  newHole,
  onFairway,
  PAR,
  teeUp,
} from '../../sim/golf'
import type { ViewProps } from './views'
import styles from './GolfCourse.module.css'

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const AIMING_TICKS = 22 // Chip lines up each shot for this many ticks
const PAUSE_MS = 1300 // after a hole, so the result can be read
const CHIP_SIZE = 1 / 19 // Chip is drawn in pixels of the mockup, this many units each
const HAND = 'Patrick Hand, ui-rounded, system-ui, sans-serif'
const ROUNDED = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif'

type Mood = 'ready' | 'pleased' | 'oops' | 'splash' | 'holed' | 'tired'

interface Shot {
  fromX: number
  fromY: number
  toX: number
  toY: number
  ticks: number // how long the ball is in the air
}

interface Round {
  hole: Hole
  ball: Ball
  random: () => number
  points: number
  mood: Mood
  shot: Shot | null // the shot in the air, if any
  tick: number // ticks into aiming, or into the flight
  chipX: number
  chipY: number
  spots: number[][] // where the ball came to rest: x, y, stroke number
  splashes: number[][] // x, y, time it splashed
  popups: { x: number; y: number; text: string; good: boolean; born: number }[]
}

function newRound(hole: Hole): Round {
  const ball = teeUp(hole)
  const [chipX, chipY] = chipSpot(ball)
  return {
    hole,
    ball,
    random: makeRandom(hole.seed), // the same wobble as the trainer's attempt
    points: 0,
    mood: 'ready',
    shot: null,
    tick: 0,
    chipX,
    chipY,
    spots: [[ball.x, ball.y, 0]],
    splashes: [],
    popups: [],
  }
}

/** Chip parks just behind and left of the ball, so the ball stays in sight, and on the course. */
function chipSpot(ball: Ball): [number, number] {
  return [
    Math.max(2.3, ball.x - 3.4),
    Math.min(H - 0.4, Math.max(5.6, ball.y - 0.7)),
  ]
}

function pointsFor(events: Events, settings: Record<string, number>) {
  let points = 0
  for (const [name, amount] of Object.entries(events)) {
    points += (settings[name] ?? 0) * amount
  }
  return points
}

/** What golfers call a score on one hole. */
function resultWord(ball: Ball) {
  if (!ball.holed) return 'Out of strokes!'
  const over = ball.strokes - PAR
  if (ball.strokes === 1) return 'Hole in one!'
  if (over === -2) return 'Eagle!'
  if (over === -1) return 'Birdie!'
  if (over === 0) return 'Par!'
  if (over === 1) return 'Bogey'
  return `${ball.strokes} strokes`
}

// ---- The course, drawn once per hole into its own canvas. ----

/** A wobbly round shape around a circle, so ponds and bunkers look dug by hand. */
function blob(
  ctx: CanvasRenderingContext2D,
  [x, y, r]: Circle,
  grow: number,
  phase: number,
) {
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * 2 * Math.PI
    const radius = (r + grow) * (1 + 0.07 * Math.sin(3 * a + phase))
    const px = x + radius * Math.cos(a)
    const py = y + radius * Math.sin(a) * 0.92
    if (i) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
  }
  ctx.closePath()
}

function fairwayPath(ctx: CanvasRenderingContext2D, hole: Hole) {
  ctx.beginPath()
  ctx.moveTo(hole.teeX, hole.teeY)
  ctx.quadraticCurveTo(hole.bendX, hole.bendY, hole.flagX, hole.flagY)
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  dark: boolean,
) {
  ctx.fillStyle = 'rgb(18 48 28 / 32%)'
  ctx.beginPath()
  ctx.ellipse(
    x + 0.35 * size,
    y + 1.1 * size,
    1.35 * size,
    0.5 * size,
    0,
    0,
    2 * Math.PI,
  )
  ctx.fill()
  ctx.fillStyle = '#5f432b'
  ctx.fillRect(x - 0.16 * size, y + 0.5 * size, 0.32 * size, 0.7 * size)
  const leaves = dark
    ? ['#1f4d33', '#2a6341', '#37794d']
    : ['#255532', '#2f6b3d', '#3f8349']
  ctx.fillStyle = leaves[0]
  for (const [cx, cy, r] of [
    [0.48, 0.03, 1],
    [-0.52, 0.09, 0.95],
    [0, -0.43, 1.17],
  ]) {
    ctx.beginPath()
    ctx.arc(x + cx * size, y + cy * size, r * size, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillStyle = leaves[1]
  ctx.beginPath()
  ctx.arc(x - 0.26 * size, y - 0.6 * size, 0.88 * size, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = leaves[2]
  ctx.beginPath()
  ctx.arc(x - 0.46 * size, y - 0.86 * size, 0.43 * size, 0, 2 * Math.PI)
  ctx.fill()
}

/** Trees and tufts go where the ball does not: away from the fairway, green, pond and tee. */
function scenery(hole: Hole) {
  const random = makeRandom(hole.seed ^ 0x5eed) // only for looks, never for the game
  const fairway = Array.from({ length: 21 }, (_, i) => onFairway(hole, i / 20))
  const clear = (x: number, y: number, room: number) =>
    fairway.every(([fx, fy]) => Math.hypot(x - fx, y - fy) > 3.4 + room) &&
    Math.hypot(x - hole.pond[0], y - hole.pond[1]) >
      hole.pond[2] + 1.4 + room &&
    Math.hypot(x - hole.flagX, y - hole.flagY) > 4.6 + room
  const trees: number[][] = []
  for (let i = 0; i < 120 && trees.length < 18; i++) {
    const x = random() * W
    const y = random() * (H + 1)
    const size = 0.8 + random() * 0.4
    if (
      clear(x, y, size) &&
      trees.every(([tx, ty]) => Math.hypot(x - tx, y - ty) > 2.6)
    ) {
      trees.push([x, y, size, random() < 0.5 ? 1 : 0])
    }
  }
  const tufts: number[][] = []
  for (let i = 0; i < 60 && tufts.length < 26; i++) {
    const x = random() * W
    const y = random() * H
    if (clear(x, y, -1)) tufts.push([x, y])
  }
  return { trees: trees.sort((a, b) => a[1] - b[1]), tufts }
}

function drawCourse(ctx: CanvasRenderingContext2D, hole: Hole) {
  // Rough, with darker patches in two corners.
  ctx.fillStyle = '#3f8347'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#377a41'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(18, 0)
  ctx.bezierCurveTo(14, 4, 6, 3, 4, 6)
  ctx.bezierCurveTo(2, 9, 1, 10, 0, 11)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(W, H)
  ctx.lineTo(23, H)
  ctx.bezierCurveTo(27, 20, 33, 21, 36, 19)
  ctx.bezierCurveTo(38, 17, 39, 15, W, 14)
  ctx.fill()

  const { trees, tufts } = scenery(hole)
  ctx.strokeStyle = 'rgb(47 107 58 / 80%)'
  ctx.lineWidth = 0.07
  ctx.lineCap = 'round'
  for (const [x, y] of tufts) {
    ctx.beginPath()
    for (const dx of [-0.16, 0, 0.16]) {
      ctx.moveTo(x + dx * 0.4, y)
      ctx.lineTo(x + dx, y - 0.3)
    }
    ctx.stroke()
  }

  // First cut, then the fairway mown in bands across it.
  fairwayPath(ctx, hole)
  ctx.strokeStyle = '#57a04d'
  ctx.lineWidth = 5.8
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.strokeStyle = '#73b552'
  ctx.lineWidth = 4.6
  ctx.stroke()
  ctx.strokeStyle = '#69ab4a'
  ctx.lineCap = 'butt'
  const bands = 18
  for (let i = 0; i < bands; i += 2) {
    ctx.beginPath()
    for (let k = 0; k <= 6; k++) {
      const [x, y] = onFairway(hole, (i + k / 6) / bands)
      if (k) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    ctx.stroke()
  }
  ctx.lineCap = 'round'

  // Tee box with its two red markers.
  ctx.save()
  ctx.translate(hole.teeX, hole.teeY)
  ctx.rotate(-0.12)
  ctx.fillStyle = 'rgb(47 107 58 / 45%)'
  ctx.beginPath()
  ctx.roundRect(-1.8, -1.4, 3.8, 3.2, 0.5)
  ctx.fill()
  ctx.fillStyle = '#86c460'
  ctx.strokeStyle = '#9dd476'
  ctx.lineWidth = 0.1
  ctx.beginPath()
  ctx.roundRect(-2, -1.6, 3.8, 3.2, 0.5)
  ctx.fill()
  ctx.stroke()
  for (const y of [-1.1, 1.1]) {
    ctx.fillStyle = '#e4553e'
    ctx.beginPath()
    ctx.arc(1.2, y, 0.22, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#ffb3a6'
    ctx.beginPath()
    ctx.arc(1.14, y - 0.06, 0.08, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()

  // Bunker: a darker lip, the sand, and rake lines.
  const [bx, by, br] = hole.bunker
  ctx.fillStyle = '#c9b27a'
  blob(ctx, hole.bunker, 0.15, hole.seed % 7)
  ctx.fill()
  ctx.fillStyle = '#f4e5b8'
  blob(ctx, hole.bunker, 0, hole.seed % 7)
  ctx.fill()
  ctx.strokeStyle = '#e2cf9a'
  ctx.lineWidth = 0.1
  for (const dy of [-0.3, 0.35]) {
    ctx.beginPath()
    ctx.moveTo(bx - br * 0.55, by + dy * br)
    ctx.quadraticCurveTo(bx, by + dy * br - 0.45, bx + br * 0.55, by + dy * br)
    ctx.stroke()
  }

  // Green, with fine stripes and a pale rim.
  ctx.save()
  ctx.translate(hole.flagX, hole.flagY)
  ctx.rotate(-0.14)
  ctx.fillStyle = '#8ccb62'
  ctx.beginPath()
  ctx.ellipse(0, 0, 3.8, 2.9, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, 0, 3.2, 2.35, 0, 0, 2 * Math.PI)
  ctx.save()
  ctx.clip()
  for (let x = -3.2; x < 3.2; x += 0.76) {
    ctx.fillStyle = '#a9db78'
    ctx.fillRect(x, -2.4, 0.38, 4.8)
    ctx.fillStyle = '#a0d470'
    ctx.fillRect(x + 0.38, -2.4, 0.38, 4.8)
  }
  ctx.restore()
  ctx.strokeStyle = 'rgb(196 236 152 / 60%)'
  ctx.lineWidth = 0.08
  ctx.stroke()
  ctx.restore()

  // Pond: bank, water, a lighter shallow edge and a lily pad.
  const [px, py, pr] = hole.pond
  ctx.fillStyle = '#2c6436'
  blob(ctx, [px, py - 0.15, pr], 0.12, hole.seed % 5)
  ctx.fill()
  ctx.fillStyle = '#4fa6d6'
  blob(ctx, hole.pond, 0, hole.seed % 5)
  ctx.fill()
  ctx.fillStyle = 'rgb(124 196 232 / 55%)'
  ctx.beginPath()
  ctx.ellipse(
    px - pr * 0.1,
    py - pr * 0.42,
    pr * 0.7,
    pr * 0.28,
    -0.1,
    0,
    2 * Math.PI,
  )
  ctx.fill()
  ctx.fillStyle = '#3f8e4c'
  ctx.beginPath()
  ctx.arc(px + pr * 0.55, py + pr * 0.45, 0.45, 0.4, 2 * Math.PI - 0.1)
  ctx.lineTo(px + pr * 0.55, py + pr * 0.45)
  ctx.fill()
  ctx.fillStyle = '#ffc9d6'
  ctx.beginPath()
  ctx.arc(px + pr * 0.5, py + pr * 0.42, 0.16, 0, 2 * Math.PI)
  ctx.fill()
  // Reeds on the left bank.
  ctx.strokeStyle = '#2f6b3a'
  ctx.lineWidth = 0.1
  for (const k of [0, 1, 2]) {
    const x = px - pr * 0.86 + k * 0.3
    const y = py + pr * 0.25 + k * 0.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y - 1 - (k % 2) * 0.4)
    ctx.stroke()
    ctx.fillStyle = '#7a5230'
    ctx.beginPath()
    ctx.roundRect(x - 0.08, y - 1.2 - (k % 2) * 0.4, 0.16, 0.5, 0.08)
    ctx.fill()
  }

  for (const [x, y, size, dark] of trees) drawTree(ctx, x, y, size, dark === 1)

  // Soft sunlight from the top left.
  const sun = ctx.createRadialGradient(W * 0.3, H * 0.1, 0, W * 0.3, H * 0.1, W)
  sun.addColorStop(0, 'rgb(255 247 194 / 20%)')
  sun.addColorStop(0.6, 'rgb(255 247 194 / 0%)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, W, H)
}

// ---- Things that move. ----

function drawFlag(ctx: CanvasRenderingContext2D, hole: Hole, now: number) {
  const x = hole.flagX
  const y = hole.flagY
  ctx.fillStyle = '#173a20'
  ctx.beginPath()
  ctx.ellipse(x, y, CUP_RADIUS * 0.55, CUP_RADIUS * 0.33, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = 'rgb(18 48 28 / 30%)' // the pole's shadow
  ctx.lineWidth = 0.16
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + 1.5, y + 0.65)
  ctx.stroke()
  ctx.strokeStyle = '#f4f1e6'
  ctx.beginPath()
  ctx.moveTo(x, y - 0.05)
  ctx.lineTo(x, y - 2.9)
  ctx.stroke()
  const wave = CALM ? 0 : Math.sin(now / 260) * 0.18
  ctx.fillStyle = '#e4553e'
  ctx.beginPath()
  ctx.moveTo(x + 0.05, y - 2.9)
  ctx.bezierCurveTo(
    x + 0.7,
    y - 3.1 + wave,
    x + 1.1,
    y - 2.5 - wave,
    x + 1.75,
    y - 2.7 + wave,
  )
  ctx.lineTo(x + 1.75, y - 1.75 + wave)
  ctx.bezierCurveTo(
    x + 1.1,
    y - 1.55 - wave,
    x + 0.7,
    y - 2.2 + wave,
    x + 0.05,
    y - 1.95,
  )
  ctx.fill()
}

/** The duck paddles round the pond, minding its own business. */
function drawDuck(ctx: CanvasRenderingContext2D, pond: Circle, now: number) {
  const [px, py, pr] = pond
  const a = CALM ? 2 : now / 4000
  const x = px + Math.cos(a) * pr * 0.45
  const y = py + Math.sin(a) * pr * 0.3
  const facing = Math.sin(a) > 0 ? -1 : 1 // heads the way it swims
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(facing * 0.055, 0.055)
  ctx.fillStyle = 'rgb(47 134 184 / 50%)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 11, 5, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.ellipse(0, -2, 9, 6, 0, 0, 2 * Math.PI)
  ctx.arc(8, -8, 5, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#f2a03d'
  ctx.beginPath()
  ctx.moveTo(12, -8)
  ctx.lineTo(18, -6.5)
  ctx.lineTo(12, -4.5)
  ctx.fill()
  ctx.fillStyle = '#2b2622'
  ctx.beginPath()
  ctx.arc(9.5, -9, 1, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()
}

function drawBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
) {
  ctx.fillStyle = 'rgb(18 48 28 / 40%)'
  ctx.beginPath()
  ctx.ellipse(x + 0.08 + height * 0.3, y + 0.15, 0.32, 0.14, 0, 0, 2 * Math.PI)
  ctx.fill()
  const r = 0.27 * (1 + height * 0.12)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(x, y - height, r, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#dfe5e8'
  ctx.beginPath()
  ctx.arc(x + r * 0.3, y - height + r * 0.3, r * 0.45, 0, 2 * Math.PI)
  ctx.fill()
}

/** Where the ball has been this hole: a dotted path, a dot at each stop, every 5th numbered. */
function drawTrail(ctx: CanvasRenderingContext2D, round: Round, now: number) {
  ctx.strokeStyle = 'rgb(255 255 255 / 75%)'
  ctx.lineWidth = 0.09
  ctx.setLineDash([0.05, 0.22])
  ctx.beginPath()
  round.spots.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
  ctx.setLineDash([])
  ctx.font = `700 0.72px ${ROUNDED}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [x, y, stroke] of round.spots) {
    ctx.fillStyle = 'rgb(255 255 255 / 55%)'
    ctx.beginPath()
    ctx.arc(x, y, 0.13, 0, 2 * Math.PI)
    ctx.fill()
    if (stroke > 0 && stroke % 5 === 0) {
      ctx.fillStyle = '#e8f6dc'
      ctx.fillText(String(stroke), x, y + 0.75)
    }
  }
  // Rings where the ball went in the water, fading out.
  for (const [x, y, when] of round.splashes) {
    const age = (now - when) / 900
    if (age > 1) continue
    ctx.strokeStyle = `rgb(255 255 255 / ${(1 - age) * 80}%)`
    ctx.lineWidth = 0.1
    for (const r of [0.4, 0.8]) {
      ctx.beginPath()
      ctx.ellipse(x, y, r + age, (r + age) * 0.55, 0, 0, 2 * Math.PI)
      ctx.stroke()
    }
  }
}

/** Chip, a little golf cart, drawn from the front with his feet at (0, 0), in mockup pixels. */
function drawChip(
  ctx: CanvasRenderingContext2D,
  mood: Mood,
  lookX: number,
  now: number,
) {
  ctx.fillStyle = 'rgb(18 48 28 / 38%)'
  ctx.beginPath()
  ctx.ellipse(2, 3, 44, 9, 0, 0, 2 * Math.PI)
  ctx.fill()
  // Golf bag on the back.
  ctx.strokeStyle = '#cfd6dc'
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-44, -56)
  ctx.lineTo(-48, -80)
  ctx.moveTo(-40, -56)
  ctx.lineTo(-39, -84)
  ctx.stroke()
  ctx.fillStyle = '#9aa6b0'
  ctx.beginPath()
  ctx.roundRect(-53, -85, 9, 6, 3)
  ctx.roundRect(-42, -89, 9, 6, 3)
  ctx.fill()
  ctx.fillStyle = '#3d6fb0'
  ctx.beginPath()
  ctx.roundRect(-49, -62, 14, 40, 6)
  ctx.fill()
  ctx.fillStyle = '#2c548a'
  ctx.fillRect(-49, -50, 14, 5)
  // Wheels.
  ctx.fillStyle = '#232b30'
  ctx.beginPath()
  ctx.roundRect(-38, -19, 17, 23, 7)
  ctx.roundRect(21, -19, 17, 23, 7)
  ctx.fill()
  ctx.fillStyle = '#59646b'
  ctx.beginPath()
  ctx.roundRect(-33, -12, 7, 9, 3)
  ctx.roundRect(26, -12, 7, 9, 3)
  ctx.fill()
  // Awning posts and seat.
  ctx.strokeStyle = '#8b98a1'
  ctx.lineWidth = 3.6
  ctx.beginPath()
  ctx.moveTo(-27, -46)
  ctx.lineTo(-29, -72)
  ctx.moveTo(27, -46)
  ctx.lineTo(29, -72)
  ctx.stroke()
  ctx.fillStyle = '#2f6e63'
  ctx.beginPath()
  ctx.roundRect(-19, -62, 38, 20, 7)
  ctx.fill()
  // Body.
  ctx.fillStyle = '#dcc99c'
  ctx.beginPath()
  ctx.roundRect(-34, -45, 68, 39, 14)
  ctx.fill()
  ctx.fillStyle = '#fff5dc'
  ctx.beginPath()
  ctx.roundRect(-34, -48, 68, 39, 14)
  ctx.fill()
  ctx.fillStyle = '#e4553e'
  ctx.beginPath()
  ctx.roundRect(-28, -16, 56, 6, 3)
  ctx.fill()
  // Cheeks.
  ctx.fillStyle = 'rgb(246 167 154 / 75%)'
  for (const x of [-23, 23]) {
    ctx.beginPath()
    ctx.arc(x, -25, 5.5, 0, 2 * Math.PI)
    ctx.fill()
  }
  drawFace(ctx, mood, lookX)
  // Striped awning with a scalloped edge.
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(-46, -88, 92, 16, [6, 6, 0, 0])
  ctx.clip()
  ctx.fillStyle = '#fff5dc'
  ctx.fillRect(-46, -88, 92, 16)
  ctx.fillStyle = '#e4553e'
  for (const x of [-46, -23, 0, 23]) ctx.fillRect(x, -88, 11.5, 16)
  ctx.restore()
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#fff5dc' : '#e4553e'
    ctx.beginPath()
    ctx.arc(-40.25 + i * 11.5, -72, 5.75, 0, Math.PI)
    ctx.fill()
  }
  // Pennant on top, waving.
  const wave = CALM ? 0 : Math.sin(now / 200) * 1.5
  ctx.strokeStyle = '#8b98a1'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(20, -88)
  ctx.lineTo(20, -103)
  ctx.stroke()
  ctx.fillStyle = '#fac775'
  ctx.beginPath()
  ctx.moveTo(20, -103)
  ctx.lineTo(33, -98.5 + wave)
  ctx.lineTo(20, -94)
  ctx.fill()
  if (mood === 'holed' && !CALM) {
    ctx.fillStyle = '#fff8d2'
    for (const [x, y, s] of [
      [-58, -70, 1],
      [54, -96, 0.7],
      [62, -52, 0.8],
    ]) {
      const twinkle = s * (0.7 + 0.3 * Math.sin(now / 120 + x))
      sparkle(ctx, x, y, 9 * twinkle)
    }
  }
}

function sparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r * 0.28, y - r * 0.28)
  ctx.lineTo(x + r, y)
  ctx.lineTo(x + r * 0.28, y + r * 0.28)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r * 0.28, y + r * 0.28)
  ctx.lineTo(x - r, y)
  ctx.lineTo(x - r * 0.28, y - r * 0.28)
  ctx.fill()
}

/** Chip's eyes and mouth. lookX, from -1 to 1, is where his eyes point while he aims. */
function drawFace(ctx: CanvasRenderingContext2D, mood: Mood, lookX: number) {
  ctx.strokeStyle = '#2b2622'
  ctx.fillStyle = '#2b2622'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const x of [-12.5, 12.5]) {
    ctx.beginPath()
    if (mood === 'pleased' || mood === 'holed') {
      ctx.moveTo(x - 6.5, -32) // happy arches
      ctx.quadraticCurveTo(x, -41, x + 6.5, -32)
      ctx.stroke()
    } else if (mood === 'tired') {
      ctx.moveTo(x - 6, -32) // droopy lids
      ctx.lineTo(x + 6, -32)
      ctx.stroke()
    } else if (mood === 'oops') {
      ctx.moveTo(x - 6, x < 0 ? -33 : -36) // worried brows, raised in the middle
      ctx.lineTo(x + 6, x < 0 ? -36 : -33)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, -29, 2.6, 0, 2 * Math.PI)
      ctx.fill()
    } else {
      const r = mood === 'splash' ? 6 : 5
      ctx.fillStyle = '#fff'
      ctx.arc(x, -32, r, 0, 2 * Math.PI)
      ctx.fill()
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.fillStyle = '#2b2622'
      ctx.beginPath()
      ctx.arc(x + lookX * 2, -32, mood === 'splash' ? 2 : 2.8, 0, 2 * Math.PI)
      ctx.fill()
      ctx.lineWidth = 3.2
    }
  }
  ctx.beginPath()
  if (mood === 'splash') {
    ctx.ellipse(0, -21, 4, 5, 0, 0, 2 * Math.PI) // "o!"
    ctx.fillStyle = '#8a2f2b'
    ctx.fill()
    ctx.lineWidth = 2.6
    ctx.stroke()
  } else if (mood === 'pleased' || mood === 'holed') {
    const w = mood === 'holed' ? 11 : 8
    ctx.moveTo(-w, -26)
    ctx.quadraticCurveTo(0, -26 + w * 1.4, w, -26)
    ctx.closePath()
    ctx.fillStyle = '#8a2f2b'
    ctx.fill()
    ctx.lineWidth = 2.6
    ctx.stroke()
  } else if (mood === 'oops' || mood === 'tired') {
    ctx.moveTo(-6, -20)
    ctx.quadraticCurveTo(0, -25, 6, -20)
    ctx.stroke()
  } else {
    ctx.moveTo(-6, -24)
    ctx.quadraticCurveTo(0, -19, 6, -24)
    ctx.stroke()
  }
}

/** A word in a white bubble above Chip, in world units. */
function drawShout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
) {
  ctx.font = `800 1px ${ROUNDED}`
  const width = ctx.measureText(text).width + 1.4
  const left = Math.min(W - width - 0.4, Math.max(0.4, x - width / 2))
  const top = Math.max(0.4, y)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(left, top, width, 1.6, 0.8)
  ctx.fill()
  ctx.fillStyle = '#1f2937'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, left + width / 2, top + 0.85)
}

/** Points earned by each shot, floating up from where the ball stopped. */
function drawPopups(ctx: CanvasRenderingContext2D, round: Round, now: number) {
  ctx.font = `800 0.85px ${ROUNDED}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 0.2
  for (const p of round.popups) {
    const age = (now - p.born) / 1400
    if (age > 1) continue
    const rise = CALM ? 0.6 : 0.6 + age * 1.6
    ctx.globalAlpha = 1 - age * age
    ctx.strokeStyle = p.good ? '#235a2c' : '#5a2323'
    ctx.fillStyle = p.good ? '#fff3a8' : '#ffc2b6'
    ctx.strokeText(p.text, p.x + 0.6, p.y - rise)
    ctx.fillText(p.text, p.x + 0.6, p.y - rise)
  }
  ctx.globalAlpha = 1
}

/**
 * The corner for the scorecard (top left, top right or bottom right) that hides none of the tee,
 * the flag and the pond. Sizes and the answer are in course units.
 */
function cardCorner(hole: Hole, cardWidth: number, cardHeight: number) {
  const corners = [
    [0, 0],
    [W - cardWidth, 0],
    [W - cardWidth, H - cardHeight],
  ]
  const keepClear = [
    [hole.teeX, hole.teeY],
    [hole.flagX, hole.flagY],
    [hole.flagX + 1, hole.flagY - 3], // the top of the flag
    [hole.pond[0], hole.pond[1]],
  ]
  const clear = ([left, top]: number[]) =>
    keepClear.every(
      ([x, y]) =>
        x < left - 1.2 ||
        x > left + cardWidth + 1.2 ||
        y < top - 1.2 ||
        y > top + cardHeight + 1.2,
    )
  return corners.find(clear) ?? corners[0]
}

/** The scorecard, at (x, y). Drawn in screen pixels times `k`, so it stays readable. */
function drawScorecard(
  ctx: CanvasRenderingContext2D,
  k: number,
  x: number,
  y: number,
  round: Round,
  title: string,
) {
  const strokes = round.ball.strokes
  ctx.save()
  ctx.scale(k, k)
  ctx.translate(x, y)
  ctx.rotate(-0.04)
  ctx.fillStyle = 'rgb(13 36 20 / 35%)'
  ctx.beginPath()
  ctx.roundRect(3, 5, 150, 100, 6)
  ctx.fill()
  ctx.fillStyle = '#fbf6e6'
  ctx.beginPath()
  ctx.roundRect(0, 0, 150, 100, 6)
  ctx.fill()
  ctx.fillStyle = '#2f6b3a'
  ctx.beginPath()
  ctx.roundRect(0, 0, 150, 24, [6, 6, 0, 0])
  ctx.fill()
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#fbf6e6'
  ctx.font = `700 12px ${ROUNDED}`
  ctx.fillText(title, 11, 17)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#cfe8c4'
  ctx.font = `600 12px ${ROUNDED}`
  ctx.fillText(`par ${PAR}`, 139, 17)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#6b6253'
  ctx.font = '600 11px system-ui, sans-serif'
  ctx.fillText('Stroke', 11, 44)
  const over = strokes > PAR
  ctx.fillStyle = over ? '#d2452f' : '#2f6b3a'
  ctx.font = `40px ${HAND}`
  ctx.fillText(String(strokes), 11, 78)
  // Tally marks, five to a gate, three gates a row.
  ctx.strokeStyle = over ? '#d2452f' : '#2f6b3a'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < strokes; i++) {
    const gate = Math.floor(i / 5)
    const x = 62 + (gate % 3) * 25
    const y = 34 + Math.floor(gate / 3) * 22
    if (i % 5 === 4) {
      ctx.moveTo(x - 2, y + 13)
      ctx.lineTo(x + 15, y + 2)
    } else {
      ctx.moveTo(x + (i % 5) * 4.2, y)
      ctx.lineTo(x + (i % 5) * 4.2 + 0.8, y + 15)
    }
  }
  ctx.stroke()
  ctx.fillStyle = '#6b6253'
  ctx.font = '600 11px system-ui, sans-serif'
  const points = Math.round(round.points)
  ctx.fillText(`Points ${points > 0 ? '+' : ''}${points}`, 11, 93)
  ctx.restore()
}

/** The Test's progress under the scorecard: a tick or cross per hole played, a ring per hole to come. */
function drawMarks(
  ctx: CanvasRenderingContext2D,
  k: number,
  x: number,
  y: number,
  results: boolean[],
  total: number,
) {
  const pill = 54 + total * 22
  ctx.save()
  ctx.scale(k, k)
  ctx.translate(x, y)
  ctx.fillStyle = 'rgb(17 24 39 / 80%)'
  ctx.beginPath()
  ctx.roundRect(0, 0, pill, 30, 15)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = `700 13px ${ROUNDED}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('Test', 12, 15.5)
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  for (let i = 0; i < total; i++) {
    const x = 56 + i * 22
    const result = results[i]
    ctx.beginPath()
    ctx.arc(x, 15, 8, 0, 2 * Math.PI)
    if (result === undefined) {
      ctx.strokeStyle = 'rgb(255 255 255 / 50%)'
      ctx.stroke()
      continue
    }
    ctx.fillStyle = result ? '#5dcaa5' : '#e8705f'
    ctx.fill()
    ctx.strokeStyle = '#111827'
    ctx.beginPath()
    if (result) {
      ctx.moveTo(x - 3.6, 15)
      ctx.lineTo(x - 0.8, 18.5)
      ctx.lineTo(x + 4, 11.5)
    } else {
      ctx.moveTo(x - 3.2, 11.8)
      ctx.lineTo(x + 3.2, 18.2)
      ctx.moveTo(x - 3.2, 18.2)
      ctx.lineTo(x + 3.2, 11.8)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * One hole after another, with Chip playing the given brain. With no brain he waits on the tee.
 * A new brain takes over at the next hole, so training never cuts a hole short.
 * While `testing`, he plays each exam hole once instead. Each result is what he actually did
 * there, judged by `madePar` as the trainer's `exam` judges it.
 */
export default function GolfCourse({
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
    const course = document.createElement('canvas')
    let courseHole: Hole | null = null
    let practiceSeed = 1
    let practiceHoles = 0 // holes played in practice, for the scorecard
    let round = newRound(newHole(makeRandom(practiceSeed)))
    let brain = latest.current.weights
    let pauseUntil = 0
    let frame = 0
    let testing = false
    let examHoles: Hole[] = []
    let results: boolean[] = []
    let reported = false

    function nextHole() {
      if (testing) {
        round = newRound(examHoles[results.length])
      } else {
        practiceHoles++
        round = newRound(newHole(makeRandom(++practiceSeed)))
      }
    }

    /** One tick of play: Chip aims for a while, then the ball flies, then it lands. */
    function tick(now: number) {
      const { hole, ball } = round
      if (!round.shot) {
        round.tick++
        if (round.tick < AIMING_TICKS) return
        const [toX, toY] = nextLanding(brain!, hole, ball, round.random)
        const length = Math.hypot(toX - ball.x, toY - ball.y)
        round.shot = {
          fromX: ball.x,
          fromY: ball.y,
          toX,
          toY,
          ticks: Math.round(10 + length * 2.2),
        }
        round.tick = 0
        return
      }
      round.tick++
      if (round.tick < round.shot.ticks) return

      // The ball comes down. The game's rules decide what that means.
      const { toX, toY } = round.shot
      const before = distanceToHole(hole, ball)
      const events = land(hole, ball, toX, toY)
      const points = pointsFor(events, latest.current.settings)
      round.points += points
      round.shot = null
      round.tick = 0
      if (events.water) {
        round.splashes.push([toX, toY, now])
      } else {
        round.spots.push([ball.x, ball.y, ball.strokes])
      }
      if (points !== 0) {
        round.popups.push({
          x: events.water ? toX : ball.x,
          y: events.water ? toY : ball.y,
          text: `${points > 0 ? '+' : ''}${Math.round(points)}`,
          good: points > 0,
          born: now,
        })
      }
      if (ball.holed) round.mood = 'holed'
      else if (events.water) round.mood = 'splash'
      else if (distanceToHole(hole, ball) >= before) round.mood = 'oops'
      else if (points > 0) round.mood = 'pleased'
      else round.mood = 'ready'
      if (isOver(ball)) {
        if (!ball.holed) round.mood = 'tired'
        pauseUntil = now + PAUSE_MS
        if (testing) results = [...results, madePar(ball)]
      }
    }

    function animate(now: number) {
      // Start the Test, or go back to practice, when the screen says so.
      if (latest.current.testing !== testing) {
        testing = latest.current.testing
        examHoles = testing ? world.examStarts(latest.current.settings) : []
        results = []
        reported = false
        brain = latest.current.weights
        round = testing
          ? newRound(examHoles[0])
          : newRound(newHole(makeRandom(++practiceSeed)))
        pauseUntil = 0
      }

      const over = isOver(round.ball)
      if (!testing && (!brain || (over && now >= pauseUntil))) {
        brain = latest.current.weights
      }
      if (brain && now >= pauseUntil) {
        if (over && (!testing || results.length < examHoles.length)) {
          nextHole()
        } else if (over && !reported) {
          // Every exam hole is played. Stays put until the screen ends the Test.
          reported = true
          latest.current.onTested(results)
        } else if (!over) {
          for (let i = 0; i < latest.current.speed && !isOver(round.ball); i++)
            tick(now)
        }
      }

      // Chip drives after the ball while it flies.
      const [targetX, targetY] = chipSpot(
        round.shot
          ? { ...round.ball, x: round.shot.toX, y: round.shot.toY }
          : round.ball,
      )
      const follow = CALM ? 1 : 0.12
      round.chipX += (targetX - round.chipX) * follow
      round.chipY += (targetY - round.chipY) * follow

      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const width = Math.round(element.clientWidth * devicePixelRatio)
      if (element.width !== width) {
        element.width = width
        element.height = Math.round((width * H) / W)
        courseHole = null
      }
      if (courseHole !== round.hole) {
        courseHole = round.hole
        course.width = element.width
        course.height = element.height
        const courseCtx = course.getContext('2d')!
        courseCtx.setTransform(width / W, 0, 0, width / W, 0, 0)
        drawCourse(courseCtx, round.hole)
      }
      draw(now, width)
      frame = requestAnimationFrame(animate)
    }

    function draw(now: number, width: number) {
      const scale = width / W
      const { hole, ball, shot } = round
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(course, 0, 0)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      drawDuck(ctx, hole.pond, now)
      drawTrail(ctx, round, now)
      drawFlag(ctx, hole, now)

      // Chip, with his club reaching down to the ball while he aims.
      const lookX = Math.max(-1, Math.min(1, (hole.flagX - round.chipX) / 8))
      ctx.save()
      ctx.translate(round.chipX, round.chipY)
      ctx.scale(CHIP_SIZE, CHIP_SIZE)
      if (!shot && !ball.holed) {
        const ballX = (ball.x - round.chipX) / CHIP_SIZE
        const ballY = (ball.y - round.chipY) / CHIP_SIZE
        ctx.strokeStyle = '#8b98a1'
        ctx.lineWidth = 5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(33, -31)
        ctx.quadraticCurveTo(43, -34, 48, -26)
        ctx.stroke()
        ctx.strokeStyle = '#e6eaee'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(49, -25)
        ctx.lineTo(ballX - 6, ballY - 2)
        ctx.stroke()
        ctx.fillStyle = '#aeb7bf'
        ctx.beginPath()
        ctx.roundRect(ballX - 12, ballY - 5, 11, 6, 2.5)
        ctx.fill()
      }
      drawChip(ctx, round.mood, lookX, now)
      ctx.restore()

      if (shot) {
        const t = round.tick / shot.ticks
        const length = Math.hypot(shot.toX - shot.fromX, shot.toY - shot.fromY)
        const height = Math.sin(Math.PI * t) * Math.min(2.2, 0.3 + length * 0.1)
        drawBall(
          ctx,
          shot.fromX + (shot.toX - shot.fromX) * t,
          shot.fromY + (shot.toY - shot.fromY) * t,
          height,
        )
      } else if (!ball.holed) {
        drawBall(ctx, ball.x, ball.y, 0)
      }
      drawPopups(ctx, round, now)

      if (isOver(ball)) {
        drawShout(ctx, round.chipX, round.chipY - 7.4, resultWord(ball))
      } else if (round.mood === 'splash' && !shot) {
        drawShout(ctx, round.chipX, round.chipY - 7.4, 'Splash!')
      }

      // Screen-pixel overlays: big enough to read on a phone, never bigger than the mockup.
      const k =
        Math.max(0.68, Math.min(1, element.clientWidth / 730)) *
        devicePixelRatio
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const title = testing
        ? `Test ${Math.min(results.length + (isOver(ball) ? 0 : 1), examHoles.length)} of ${examHoles.length}`
        : `Hole ${practiceHoles + 1}`
      const [left, top] = cardCorner(
        hole,
        (178 * k) / scale,
        ((testing ? 156 : 120) * k) / scale,
      )
      const x = (left * scale) / k + 14
      const y = (top * scale) / k + 12
      drawScorecard(ctx, k, x, y, round, title)
      if (testing) drawMarks(ctx, k, x, y + 112, results, examHoles.length)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvas}
      className={styles.canvas}
      role="img"
      aria-label="Chip the golf cart playing a golf hole seen from above, with a fairway, a bunker, a pond with a duck, trees and a green with a flag"
    />
  )
}
