import { useEffect, useRef } from 'react'
import { world } from '../../levels/worlds/hoops'
import { makeRandom } from '../../ml/rng'
import {
  BALL_RADIUS,
  BOARD_BOTTOM,
  BOARD_TOP,
  BOARD_X,
  HAND_HEIGHT,
  HOOP_X,
  HOOP_Y,
  MADE_TO_PASS,
  newSpot,
  RING_RADIUS,
  type Shot,
  shootAttempt,
  type Spot,
} from '../../sim/hoops'
import type { ViewProps } from './views'
import styles from './Gym.module.css'

// The picture, in metres: the gym from x = 0 to WIDTH, from TOP above the floor to FLOOR_DEPTH below it.
const WIDTH = 11
const TOP = 5.2
const FLOOR_DEPTH = 0.9
const SEAM = 0.45 // where the wall meets the floor, drawn this high behind the players

const TICKS_PER_FRAME = 2 // ball steps of 0.01 s per frame at 1x: a little faster than life
const AIM_MS = 380
const RESULT_MS = 700
const OLD_ARCS = 3
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

const ORANGE = '#e9763a'
const SEAMS = '#7d3512'
const CREAM = '#f3ead8'
const RED = '#e5533d'
const VISOR = '#1d2a30'
const EYES = '#7fe0d0'

/** Screen height for a height above the floor, both in metres. */
const Y = (y: number) => TOP - y

/** How Brick looks: getting ready, watching the ball, or reacting to how it ended. */
type Mood = 'aim' | 'watch' | 'made' | 'brick' | 'airball'

/** A penalty this big makes him nervous: sweat, shifty eyes, a shaky hand. */
const NERVOUS_AT = -5

/** How one shot ended: in, off the rim or board without going in, or touching nothing at all. */
function ending(shot: Shot): 'made' | 'brick' | 'airball' {
  if (shot.made) return 'made'
  return shot.touched ? 'brick' : 'airball'
}

/** The word that pops up where a shot came down. */
function verdict(shot: Shot): string {
  if (shot.made) return shot.touched ? 'In!' : 'Swish!'
  return shot.touched ? 'Clank!' : 'Airball!'
}

/** The colour of a shot's arc: green for a basket, red for a brick, pale for an airball. */
const ARC_COLOUR = {
  made: '93 202 165',
  brick: '232 112 95',
  airball: '232 244 239',
}

/** The ball's path to show: a basket keeps falling through the net to the floor. */
function shownPath(shot: Shot): number[][] {
  if (!shot.made) return shot.path
  const path = [...shot.path]
  let [x, y] = path.at(-1)!
  const [px, py] = path.at(-2)!
  const vx = (x - px) * 0.3 // the net slows it
  let vy = y - py
  while (y > BALL_RADIUS) {
    vy -= 0.00098 // gravity per tick, in metres per tick per tick
    x += vx
    y += vy
    path.push([x, y])
  }
  return path
}

function drawBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spin: number,
) {
  ctx.save()
  ctx.translate(x, Y(y))
  ctx.rotate(spin)
  const r = BALL_RADIUS
  ctx.fillStyle = ORANGE
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = SEAMS
  ctx.lineWidth = 0.018
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-r, 0)
  ctx.lineTo(r, 0)
  ctx.moveTo(0, -r)
  ctx.lineTo(0, r)
  ctx.moveTo(-r * 0.72, -r * 0.7)
  ctx.quadraticCurveTo(0, -r * 0.1, r * 0.72, -r * 0.7)
  ctx.moveTo(-r * 0.72, r * 0.7)
  ctx.quadraticCurveTo(0, r * 0.1, r * 0.72, r * 0.7)
  ctx.stroke()
  ctx.restore()
}

/** The gym behind the action: wall, windows, pads, floor, lines and the ball rack. */
function drawGym(ctx: CanvasRenderingContext2D, now: number) {
  const wall = ctx.createLinearGradient(0, 0, 0, Y(SEAM))
  wall.addColorStop(0, '#2f6470')
  wall.addColorStop(1, '#28545f')
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, WIDTH, Y(SEAM))

  // Faint bricks.
  ctx.strokeStyle = 'rgb(255 255 255 / 4.5%)'
  ctx.lineWidth = 0.02
  ctx.beginPath()
  for (let row = 0, y = 0.27; y < Y(1.7); row++, y += 0.27) {
    ctx.moveTo(0, y)
    ctx.lineTo(WIDTH, y)
    for (let x = row % 2 ? 0.27 : 0; x < WIDTH; x += 0.54) {
      ctx.moveTo(x, y - 0.27)
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()

  // A dark band low on the wall with a cream stripe on top, and blue pads behind the hoop.
  ctx.fillStyle = '#1f444e'
  ctx.fillRect(0, Y(1.7), WIDTH, Y(SEAM) - Y(1.7))
  ctx.fillStyle = 'rgb(241 220 160 / 75%)'
  ctx.fillRect(0, Y(1.74), WIDTH, 0.07)
  for (let x = 9.2; x < WIDTH; x += 0.62) {
    ctx.fillStyle = '#3d73ad'
    ctx.beginPath()
    ctx.roundRect(x, Y(1.65), 0.58, Y(SEAM) - Y(1.65), 0.06)
    ctx.fill()
    ctx.fillStyle = '#5a90c8'
    ctx.fillRect(x, Y(1.65), 0.58, 0.08)
  }

  // High windows, each throwing a soft shaft of light onto the floor.
  const shimmer = CALM ? 1 : 1 + 0.08 * Math.sin(now / 1300)
  for (const x of [3.9, 5.5, 7.1]) {
    const shaft = ctx.createLinearGradient(0, Y(4.1), 0, TOP + FLOOR_DEPTH)
    shaft.addColorStop(0, `rgb(255 246 214 / ${14 * shimmer}%)`)
    shaft.addColorStop(1, 'rgb(255 246 214 / 0%)')
    ctx.fillStyle = shaft
    ctx.beginPath()
    ctx.moveTo(x + 0.05, Y(4.1))
    ctx.lineTo(x + 1.05, Y(4.1))
    ctx.lineTo(x + 0.2, TOP + FLOOR_DEPTH)
    ctx.lineTo(x - 1.4, TOP + FLOOR_DEPTH)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#16323a'
    ctx.beginPath()
    ctx.roundRect(x, Y(4.95), 1.1, 0.85, 0.07)
    ctx.fill()
    ctx.fillStyle = 'rgb(191 227 223 / 50%)'
    ctx.fillRect(x + 0.06, Y(4.89), 0.46, 0.73)
    ctx.fillRect(x + 0.58, Y(4.89), 0.46, 0.73)
  }

  // A pennant.
  ctx.fillStyle = '#f1dca0'
  ctx.beginPath()
  ctx.moveTo(8.7, Y(4.85))
  ctx.lineTo(9.95, Y(4.85))
  ctx.lineTo(9.62, Y(4.63))
  ctx.lineTo(9.95, Y(4.41))
  ctx.lineTo(8.7, Y(4.41))
  ctx.fill()
  ctx.fillStyle = '#b93d2b'
  ctx.fillRect(8.66, Y(4.88), 0.07, 0.5)
  ctx.fillStyle = '#1f444e'
  ctx.font = '800 0.2px ui-rounded, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('Go bots', 8.82, Y(4.63))

  // The wooden floor, its planks, and a shadow where it meets the wall.
  const wood = ctx.createLinearGradient(0, Y(SEAM), 0, TOP + FLOOR_DEPTH)
  wood.addColorStop(0, '#cf9a52')
  wood.addColorStop(1, '#e2b068')
  ctx.fillStyle = wood
  ctx.fillRect(0, Y(SEAM), WIDTH, FLOOR_DEPTH + SEAM)
  ctx.strokeStyle = 'rgb(185 129 63 / 55%)'
  ctx.lineWidth = 0.02
  ctx.beginPath()
  const rows = 6
  for (let row = 0; row < rows; row++) {
    const top = Y(SEAM) + ((FLOOR_DEPTH + SEAM) * row) / rows
    const bottom = top + (FLOOR_DEPTH + SEAM) / rows
    ctx.moveTo(0, bottom)
    ctx.lineTo(WIDTH, bottom)
    for (let x = (row * 1.37) % 2.6; x < WIDTH; x += 2.6) {
      ctx.moveTo(x, top)
      ctx.lineTo(x, bottom)
    }
  }
  ctx.stroke()
  ctx.fillStyle = 'rgb(92 58 23 / 35%)'
  ctx.fillRect(0, Y(SEAM), WIDTH, 0.06)

  // The painted lane under the hoop and the three point line.
  const near = TOP + FLOOR_DEPTH - 0.12
  ctx.fillStyle = 'rgb(201 87 63 / 70%)'
  ctx.beginPath()
  ctx.moveTo(5.15, Y(SEAM) + 0.2)
  ctx.lineTo(WIDTH, Y(SEAM) + 0.2)
  ctx.lineTo(WIDTH, near)
  ctx.lineTo(4.6, near)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgb(255 246 224 / 85%)'
  ctx.lineWidth = 0.05
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(2.5, Y(SEAM) + 0.05)
  ctx.quadraticCurveTo(1.6, Y(0) + 0.1, 2.1, TOP + FLOOR_DEPTH)
  ctx.stroke()

  // The ball rack.
  ctx.strokeStyle = '#1d2a30'
  ctx.lineWidth = 0.06
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const x of [0.25, 0.95]) {
    ctx.moveTo(x, Y(0.05))
    ctx.lineTo(x, Y(1.05))
  }
  for (const y of [0.1, 0.55, 1.0]) {
    ctx.moveTo(0.25, Y(y))
    ctx.lineTo(0.95, Y(y))
  }
  ctx.stroke()
  for (const [x, y, spin] of [
    [0.43, 0.7, 0.3],
    [0.77, 0.7, -0.5],
    [0.43, 0.25, 1],
    [0.77, 0.25, 2],
  ]) {
    drawBall(ctx, x, y, spin)
  }
}

/** The hoop's pole, arm and backboard. The ring and net come later, in front of the ball. */
function drawBackboard(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = 'rgb(0 0 0 / 22%)'
  ctx.beginPath()
  ctx.ellipse(10.35, Y(0) + 0.05, 0.6, 0.12, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#1d2a30' // padded base
  ctx.beginPath()
  ctx.roundRect(9.95, Y(0.75), 0.8, 0.75, 0.08)
  ctx.fill()
  ctx.strokeStyle = '#c9d1d4'
  ctx.lineWidth = 0.16
  ctx.lineCap = 'butt'
  ctx.beginPath()
  ctx.moveTo(10.35, Y(0.7))
  ctx.lineTo(10.35, Y(3.3))
  ctx.lineTo(BOARD_X + 0.1, Y(3.55))
  ctx.stroke()
  // The board, seen nearly edge on, so its white face shows as a slanted strip.
  ctx.fillStyle = '#f4f6f6'
  ctx.beginPath()
  ctx.moveTo(BOARD_X, Y(BOARD_BOTTOM))
  ctx.lineTo(BOARD_X + 0.12, Y(BOARD_BOTTOM) - 0.1)
  ctx.lineTo(BOARD_X + 0.12, Y(BOARD_TOP) - 0.1)
  ctx.lineTo(BOARD_X, Y(BOARD_TOP))
  ctx.fill()
  ctx.strokeStyle = RED
  ctx.lineWidth = 0.03
  ctx.strokeRect(BOARD_X + 0.03, Y(HOOP_Y + 0.45), 0.06, 0.4)
}

/** The ring and its net. A basket makes the net swish for a moment. */
function drawRing(ctx: CanvasRenderingContext2D, swish: number) {
  const left = HOOP_X - RING_RADIUS
  const right = HOOP_X + RING_RADIUS
  const sway = CALM ? 0 : Math.sin(swish * 18) * 0.06 * (1 - swish)
  const drop = CALM ? 0 : 0.08 * (1 - swish) * (swish < 1 ? 1 : 0)
  ctx.strokeStyle = 'rgb(255 255 255 / 85%)'
  ctx.lineWidth = 0.02
  ctx.beginPath()
  const strands = 6
  for (let i = 0; i <= strands; i++) {
    const t = i / strands
    const topX = left + (right - left) * t
    const bottomX = HOOP_X - RING_RADIUS * 0.55 + RING_RADIUS * 1.1 * t + sway
    ctx.moveTo(topX, Y(HOOP_Y))
    ctx.lineTo(bottomX, Y(HOOP_Y - 0.45 - drop))
  }
  for (const depth of [0.15, 0.3, 0.45]) {
    const squeeze = 1 - 0.45 * (depth / 0.45)
    ctx.moveTo(
      HOOP_X - RING_RADIUS * squeeze + sway * (depth / 0.45),
      Y(HOOP_Y - depth),
    )
    ctx.lineTo(
      HOOP_X + RING_RADIUS * squeeze + sway * (depth / 0.45),
      Y(HOOP_Y - depth),
    )
  }
  ctx.stroke()
  // The ring, seen a little from above.
  ctx.strokeStyle = RED
  ctx.lineWidth = 0.05
  ctx.beginPath()
  ctx.ellipse(HOOP_X, Y(HOOP_Y), RING_RADIUS, 0.06, 0, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(right, Y(HOOP_Y))
  ctx.lineTo(BOARD_X, Y(HOOP_Y))
  ctx.stroke()
}

/** The scoreboard in the top left corner: baskets made and shots taken. */
function drawScoreboard(
  ctx: CanvasRenderingContext2D,
  made: number,
  shots: number,
) {
  ctx.fillStyle = 'rgb(0 0 0 / 30%)'
  ctx.beginPath()
  ctx.roundRect(0.3, 0.32, 2.35, 1.1, 0.12)
  ctx.fill()
  ctx.fillStyle = '#10191c'
  ctx.beginPath()
  ctx.roundRect(0.25, 0.22, 2.35, 1.1, 0.12)
  ctx.fill()
  ctx.strokeStyle = '#3b4c52'
  ctx.lineWidth = 0.04
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [x, label, value, colour] of [
    [0.85, 'Made', made, '#ff6b57'],
    [2.0, 'Shots', shots, '#ffc24a'],
  ] as const) {
    ctx.fillStyle = '#9fb3b8'
    ctx.font = '700 0.17px ui-rounded, system-ui, sans-serif'
    ctx.fillText(label, x, 0.43)
    ctx.fillStyle = '#0a0f11'
    ctx.beginPath()
    ctx.roundRect(x - 0.5, 0.58, 1, 0.6, 0.07)
    ctx.fill()
    ctx.fillStyle = colour
    ctx.shadowColor = colour
    ctx.shadowBlur = 8
    ctx.font = '800 0.42px ui-rounded, system-ui, sans-serif'
    ctx.fillText(String(Math.min(value, 999)), x, 0.9)
    ctx.shadowBlur = 0
  }
}

/**
 * Brick, a small cream robot in a red number 0 jersey, standing with his feet at x.
 * When `nervous`, a big penalty hangs over him: he sweats, his eyes dart and his hands shake.
 */
function drawBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  mood: Mood,
  look: number[],
  now: number,
  holding: boolean,
  nervous: boolean,
) {
  const hop =
    mood === 'made' && !CALM ? Math.abs(Math.sin(now / 120)) * 0.12 : 0
  // A wince makes him flinch back from the clang. Nerves make him tremble while he aims.
  const flinch = mood === 'brick' ? -0.05 : 0
  const shake =
    nervous && mood === 'aim' && !CALM ? Math.sin(now / 28) * 0.012 : 0
  const handX = x + 0.18 // the shooting hand is where the ball is let go
  ctx.save()
  ctx.translate(flinch + shake, -hop)

  ctx.fillStyle = 'rgb(92 58 23 / 30%)'
  ctx.beginPath()
  ctx.ellipse(x, Y(0) + hop + 0.02, 0.42, 0.07, 0, 0, 2 * Math.PI)
  ctx.fill()

  // Sneakers and legs.
  ctx.fillStyle = '#9aa4a8'
  ctx.fillRect(x - 0.15, Y(0.38), 0.09, 0.3)
  ctx.fillRect(x + 0.06, Y(0.38), 0.09, 0.3)
  ctx.fillStyle = RED
  for (const foot of [-0.13, 0.08]) {
    ctx.beginPath()
    ctx.roundRect(x + foot - 0.04, Y(0.11), 0.2, 0.11, 0.04)
    ctx.fill()
  }
  ctx.fillStyle = '#fff'
  ctx.fillRect(x - 0.17, Y(0.03), 0.2, 0.03)
  ctx.fillRect(x + 0.04, Y(0.03), 0.2, 0.03)

  // Arms, drawn before the body so they come out from behind it.
  const shoulderL = [x - 0.2, 0.78]
  const shoulderR = [x + 0.2, 0.78]
  let hands: number[][]
  if (mood === 'aim')
    hands = [
      [handX - 0.16, HAND_HEIGHT - 0.12],
      [handX, HAND_HEIGHT - 0.05],
    ]
  else if (mood === 'watch')
    hands = [
      [x - 0.32, 1.05],
      [handX + 0.12, HAND_HEIGHT + 0.08],
    ]
  else if (mood === 'made')
    hands = [
      [x - 0.42, 1.55],
      [x + 0.42, 1.55],
    ]
  else if (mood === 'brick')
    hands = [
      [x - 0.3, 1.2],
      [x + 0.3, 1.2],
    ] // hands up by his face at the clang
  else
    hands = [
      [x - 0.58, 0.98],
      [x + 0.58, 0.98],
    ] // a shrug, palms up
  ctx.strokeStyle = '#9aa4a8'
  ctx.lineWidth = 0.08
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [shoulder, hand, out] of [
    [shoulderL, hands[0], -1],
    [shoulderR, hands[1], 1],
  ] as const) {
    // A bent elbow, pushed outwards, makes the shrug read as a shrug.
    const elbowX =
      (shoulder[0] + hand[0]) / 2 + (mood === 'airball' ? out * 0.12 : 0)
    const elbowY =
      Math.min(shoulder[1], hand[1]) - (mood === 'airball' ? 0.12 : 0)
    ctx.beginPath()
    ctx.moveTo(shoulder[0], Y(shoulder[1]))
    ctx.quadraticCurveTo(elbowX, Y(elbowY), hand[0], Y(hand[1]))
    ctx.stroke()
    ctx.fillStyle = CREAM
    ctx.beginPath()
    ctx.arc(hand[0], Y(hand[1]), 0.07, 0, 2 * Math.PI)
    ctx.fill()
  }

  // Jersey with a big 0.
  ctx.fillStyle = RED
  ctx.beginPath()
  ctx.roundRect(x - 0.22, Y(0.88), 0.44, 0.52, 0.08)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 0.025
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.font = '800 0.3px ui-rounded, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('0', x, Y(0.6))

  // Head: cream, a red sweatband, an antenna and a dark visor.
  ctx.strokeStyle = '#9aa4a8'
  ctx.lineWidth = 0.03
  ctx.beginPath()
  ctx.moveTo(x, Y(1.32))
  ctx.lineTo(x, Y(1.44))
  ctx.stroke()
  ctx.fillStyle = '#ffc24a'
  ctx.beginPath()
  ctx.arc(x, Y(1.46), 0.045, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = CREAM
  ctx.beginPath()
  ctx.roundRect(x - 0.27, Y(1.33), 0.54, 0.42, 0.12)
  ctx.fill()
  ctx.fillStyle = RED
  ctx.fillRect(x - 0.27, Y(1.27), 0.54, 0.07)
  ctx.fillStyle = VISOR
  ctx.beginPath()
  ctx.roundRect(x - 0.21, Y(1.17), 0.42, 0.24, 0.08)
  ctx.fill()

  // The face on the visor. Eyes follow the ball while it flies.
  ctx.strokeStyle = EYES
  ctx.fillStyle = EYES
  ctx.lineWidth = 0.028
  const faceY = Y(1.05)
  // Nervous eyes dart from side to side instead of following the ball.
  const dart = nervous && !CALM ? Math.sign(Math.sin(now / 420)) * 0.6 : 0
  const dx =
    (nervous && mood === 'aim'
      ? dart
      : Math.max(-1, Math.min(1, look[0] - x))) * 0.03
  const dy = Math.max(-1, Math.min(1, look[1] - 1.05)) * -0.025
  for (const side of [-1, 1]) {
    const eyeX = x + side * 0.09
    ctx.beginPath()
    if (mood === 'made') {
      ctx.arc(eyeX, faceY + 0.02, 0.04, Math.PI * 1.1, Math.PI * 1.9) // happy ^ ^
      ctx.stroke()
    } else if (mood === 'brick') {
      ctx.moveTo(eyeX - side * 0.04, faceY - 0.04) // squeezed shut > <
      ctx.lineTo(eyeX + side * 0.03, faceY - 0.01)
      ctx.lineTo(eyeX - side * 0.04, faceY + 0.02)
      ctx.stroke()
    } else if (mood === 'airball') {
      ctx.moveTo(eyeX - 0.04, faceY - 0.01 + side * 0.012) // worried, sloping eyes
      ctx.lineTo(eyeX + 0.04, faceY - 0.01 - side * 0.012)
      ctx.stroke()
    } else {
      ctx.arc(eyeX + dx, faceY + dy - 0.01, 0.032, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.beginPath()
  if (mood === 'made') {
    ctx.arc(x, faceY + 0.035, 0.05, 0.15 * Math.PI, 0.85 * Math.PI)
  } else if (mood === 'brick') {
    ctx.moveTo(x - 0.06, faceY + 0.07) // gritted teeth
    for (let i = 1; i <= 6; i++) {
      ctx.lineTo(x - 0.06 + i * 0.02, faceY + (i % 2 ? 0.05 : 0.08))
    }
  } else if (mood === 'airball' || nervous) {
    ctx.moveTo(x - 0.05, faceY + 0.07) // a wobbly line
    ctx.quadraticCurveTo(x - 0.025, faceY + 0.045, x, faceY + 0.07)
    ctx.quadraticCurveTo(x + 0.025, faceY + 0.095, x + 0.05, faceY + 0.07)
  } else {
    ctx.moveTo(x - 0.03, faceY + 0.065)
    ctx.lineTo(x + 0.03, faceY + 0.065)
  }
  ctx.stroke()

  // Nerves: a drop of sweat rolling down the side of his head.
  if (nervous && mood !== 'made') {
    const roll = CALM ? 0.5 : (now / 1400) % 1
    ctx.fillStyle = '#9fd8f0'
    ctx.beginPath()
    const dropX = x + 0.3
    const dropY = Y(1.25 - roll * 0.25)
    ctx.moveTo(dropX, dropY - 0.07)
    ctx.quadraticCurveTo(dropX + 0.05, dropY, dropX, dropY + 0.03)
    ctx.quadraticCurveTo(dropX - 0.05, dropY, dropX, dropY - 0.07)
    ctx.fill()
  }
  ctx.restore()

  if (holding) drawBall(ctx, handX, HAND_HEIGHT - hop, 0)
}

/** A dotted arc, coloured by how the shot ended. Old ones are fainter. */
function drawArc(
  ctx: CanvasRenderingContext2D,
  path: number[][],
  upTo: number,
  alpha: number,
  colour: string,
) {
  ctx.strokeStyle = `rgb(${colour} / ${alpha})`
  ctx.lineWidth = 0.035
  ctx.lineCap = 'round'
  ctx.setLineDash([0.01, 0.13])
  ctx.beginPath()
  for (let i = 0; i <= upTo && i < path.length; i += 2) {
    const [x, y] = path[i]
    if (i === 0) ctx.moveTo(x, Y(y))
    else ctx.lineTo(x, Y(y))
  }
  ctx.stroke()
  ctx.setLineDash([])
}

/** A short word where the shot came down, like "Swish!" or "Short!". */
function drawWord(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  good: boolean,
) {
  ctx.font = '700 0.32px ui-rounded, system-ui, sans-serif'
  const width = ctx.measureText(text).width + 0.3
  const left = Math.min(WIDTH - width - 0.1, Math.max(0.1, x - width / 2))
  ctx.fillStyle = good ? '#5dcaa5' : '#fff6e0'
  ctx.beginPath()
  ctx.roundRect(left, Y(y) - 0.25, width, 0.46, 0.2)
  ctx.fill()
  ctx.fillStyle = good ? '#0b2e25' : '#1f2937'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, left + width / 2, Y(y) - 0.01)
}

/** The Test's progress, top middle: a tick or a cross per spot played, a ring per spot to come. */
function drawMarks(
  ctx: CanvasRenderingContext2D,
  results: boolean[],
  total: number,
  distance: number,
) {
  const width = 1.25 + total * 0.42
  const left = (WIDTH - width) / 2 - 0.6
  ctx.fillStyle = 'rgb(17 24 39 / 82%)'
  ctx.beginPath()
  ctx.roundRect(left, 0.25, width, 0.56, 0.28)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '700 0.24px ui-rounded, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('Test', left + 0.2, 0.54)
  ctx.lineWidth = 0.035
  for (let i = 0; i < total; i++) {
    const cx = left + 1.0 + i * 0.42
    const result = results[i]
    ctx.beginPath()
    ctx.arc(cx, 0.53, 0.15, 0, 2 * Math.PI)
    if (result === undefined) {
      ctx.strokeStyle =
        i === results.length ? '#ffc24a' : 'rgb(255 255 255 / 45%)'
      ctx.stroke()
      continue
    }
    ctx.fillStyle = result ? '#5dcaa5' : '#e8705f'
    ctx.fill()
    ctx.strokeStyle = '#111827'
    ctx.beginPath()
    if (result) {
      ctx.moveTo(cx - 0.07, 0.53)
      ctx.lineTo(cx - 0.015, 0.6)
      ctx.lineTo(cx + 0.08, 0.46)
    } else {
      ctx.moveTo(cx - 0.06, 0.47)
      ctx.lineTo(cx + 0.06, 0.59)
      ctx.moveTo(cx - 0.06, 0.59)
      ctx.lineTo(cx + 0.06, 0.47)
    }
    ctx.stroke()
  }
  if (results.length < total) {
    ctx.fillStyle = '#fff6e0'
    ctx.font = '600 0.2px ui-rounded, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(
      `New spot ${results.length + 1} of ${total}: ${distance.toFixed(1)} m`,
      left + width / 2,
      1.05,
    )
  }
}

/** The tape mark where Brick stands, with how far it is from the hoop. */
function drawSpot(ctx: CanvasRenderingContext2D, distance: number) {
  const x = HOOP_X - distance
  ctx.strokeStyle = 'rgb(255 246 224 / 90%)'
  ctx.lineWidth = 0.05
  ctx.beginPath()
  ctx.moveTo(x - 0.12, Y(0) + 0.28)
  ctx.lineTo(x + 0.12, Y(0) + 0.4)
  ctx.moveTo(x - 0.12, Y(0) + 0.4)
  ctx.lineTo(x + 0.12, Y(0) + 0.28)
  ctx.stroke()
  ctx.fillStyle = 'rgb(61 37 12 / 80%)'
  ctx.font = '700 0.2px ui-rounded, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${distance.toFixed(1)} m`, x, Y(0) + 0.62)
}

/**
 * The gym, with Brick shooting the given brain's shots over and over from new spots.
 * With no brain he just stands at a spot holding the ball. A new brain takes over at the next
 * spot, so training never cuts an attempt short. While `testing`, he shoots from each exam spot
 * once instead, and each spot passes if at least MADE_TO_PASS of its shots went in, as `play` judges it.
 */
export default function Gym({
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
    let seed = 1
    let spot: Spot = newSpot(makeRandom(seed))
    let brain = latest.current.weights
    let shots: Shot[] = []
    let shot = 0 // which of this attempt's shots is up
    let phase: 'aim' | 'flight' | 'result' = 'aim'
    let phaseStart = 0
    let tick = 0
    let path: number[][] = []
    let arcs: { path: number[][]; colour: string }[] = [] // the last few finished shots, newest first
    let made = 0
    let taken = 0
    let swishAt = -Infinity
    let frame = 0
    let testing = false
    let examSpots: Spot[] = []
    let results: boolean[] = []
    let reported = false

    function begin(next: Spot, now: number) {
      spot = next
      shots = brain ? shootAttempt(brain, spot) : []
      shot = 0
      phase = 'aim'
      phaseStart = now
    }

    function animate(now: number) {
      const { speed } = latest.current
      // Start the Test, or go back to practice, when the screen says so.
      if (latest.current.testing !== testing) {
        testing = latest.current.testing
        examSpots = testing ? world.examStarts(latest.current.settings) : []
        results = []
        reported = false
        made = 0
        taken = 0
        arcs = []
        brain = latest.current.weights
        begin(testing ? examSpots[0] : newSpot(makeRandom(++seed)), now)
      }
      if (!testing && !brain && latest.current.weights) {
        brain = latest.current.weights
        begin(spot, now)
      }

      if (brain && shots.length) {
        if (phase === 'aim' && now - phaseStart > AIM_MS / speed) {
          phase = 'flight'
          tick = 0
          path = shownPath(shots[shot])
        } else if (phase === 'flight') {
          tick += TICKS_PER_FRAME * speed
          if (tick >= path.length - 1) {
            tick = path.length - 1
            phase = 'result'
            phaseStart = now
            taken++
            if (shots[shot].made) {
              made++
              swishAt = now
            }
          }
        } else if (phase === 'result' && now - phaseStart > RESULT_MS / speed) {
          arcs = [
            { path, colour: ARC_COLOUR[ending(shots[shot])] },
            ...arcs,
          ].slice(0, OLD_ARCS)
          shot++
          phase = 'aim'
          phaseStart = now
          if (shot === shots.length) {
            const passed = shots.filter((s) => s.made).length >= MADE_TO_PASS
            if (!testing) {
              brain = latest.current.weights
              begin(newSpot(makeRandom(++seed)), now)
            } else if (!reported) {
              results = [...results, passed]
              if (results.length < examSpots.length) {
                begin(examSpots[results.length], now)
              } else {
                // Every exam spot is played. Stays put until the screen ends the Test.
                reported = true
                shots = []
                latest.current.onTested(results)
              }
            }
          }
        }
      }

      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const width = Math.round(element.clientWidth * devicePixelRatio)
      if (element.width !== width) {
        element.width = width
        element.height = Math.round((width * (TOP + FLOOR_DEPTH)) / WIDTH)
      }
      ctx.setTransform(width / WIDTH, 0, 0, width / WIDTH, 0, 0) // draw in metres
      draw(now)
      frame = requestAnimationFrame(animate)
    }

    function draw(now: number) {
      const { speed } = latest.current
      drawGym(ctx, now)
      drawScoreboard(ctx, made, taken)
      drawBackboard(ctx)
      drawSpot(ctx, spot.distance)

      // Only the last few shots stay, fading fast, so the newest arc is easy to read.
      arcs.forEach((arc, i) =>
        drawArc(ctx, arc.path, arc.path.length, 0.32 - i * 0.12, arc.colour),
      )
      const flying = phase === 'flight' || phase === 'result'
      const current = shots[shot]
      if (flying) {
        // The arc in flight stays pale until the shot is over.
        const colour =
          phase === 'result' ? ARC_COLOUR[ending(current)] : ARC_COLOUR.airball
        drawArc(ctx, path, tick, 0.8, colour)
      }

      let mood: Mood = 'aim'
      if (phase === 'flight') mood = 'watch'
      if (phase === 'result' && current) mood = ending(current)
      if (!brain) mood = 'aim'
      const ball = flying ? path[Math.floor(tick)] : [HOOP_X, HOOP_Y]
      drawBrick(
        ctx,
        HOOP_X - spot.distance - 0.18,
        mood,
        ball,
        now,
        (!flying && shots.length > 0) || !brain,
        latest.current.settings.airball <= NERVOUS_AT,
      )
      if (flying) drawBall(ctx, ball[0], ball[1], tick * 0.08)
      drawRing(ctx, Math.min(1, ((now - swishAt) * speed) / 900))

      if (phase === 'result' && current) {
        const word = verdict(current)
        const wordX = current.made
          ? HOOP_X - 0.2
          : Math.min(HOOP_X + current.miss, WIDTH - 0.5)
        drawWord(
          ctx,
          word,
          wordX,
          current.made ? HOOP_Y + 0.75 : HOOP_Y + 0.5,
          current.made,
        )
      }
      if (testing) drawMarks(ctx, results, examSpots.length, spot.distance)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvas}
      className={styles.canvas}
      role="img"
      aria-label="Brick the robot shooting baskets in a gym, with a scoreboard of shots made"
    />
  )
}
