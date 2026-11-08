// Your trainer's gestures on the Trainer Card, played one at a time as you click them: a wave,
// a clap, a jump, a tip of the cap, and a Poké Ball raised overhead, each a few frames of the
// big trainer with the arms drawn where the gesture puts them, the hands at the sides taken
// away. The card draws the trainer with room over the head for a jump and a raised ball, and to
// the right for the waving arm, at rest as in a gesture, so the picture keeps its size. The
// wave's elbow goes out and its hand opens, beside the head, never an arm held straight up.

import { SPARKLE, stamp } from './art.js'
import { stampsSvg } from './paint.js'
import { BALL, BALL_COLORS } from './party.js'
import { BIG_TRAINER_SIZE, handFreed, inks, trainerStamps } from './trainer-art.js'

// The rows over the head, and the picture's size with them
const HEADROOM = 4
const SIDEROOM = 5
export const poseSize = () => [BIG_TRAINER_SIZE[0] + SIDEROOM, BIG_TRAINER_SIZE[1] + HEADROOM]
// How long each frame shows
export const POSE_FRAME_TICKS = 4
const SPARK = ['.s.', 'sws', '.s.']

// The right arm's pieces, at x, y from the trainer's top left: j the sleeve, J its shade, H the
// hand, in skin or the mittens' color
const ARM_UP = { x: 20, y: 6, rows: ['..HH', '..HH', '..HH', '.jj.', '.jj.', '.jj.', '.jj.', 'jj..', 'jj..'] }
// The wave: the elbow out to the side, the forearm up, the hand open with its thumb out, swaying
const WAVE_OUT = { x: 21, y: 4, rows: ['....HHH.', '...HHHH.', '....HHH.', '....jj..', '....jj..', '....jj..', '...jjj..', '.jjjjj..', 'jjjj....', 'jj......'] }
const WAVE_AWAY = { x: 21, y: 4, rows: ['.....HHH', '....HHHH', '.....HHH', '.....jj.', '....jj..', '....jj..', '...jjj..', '.jjjjj..', 'jjjj....', 'jj......'] }
const ARM_HALF = { x: 20, y: 9, rows: ['..HH', '..HH', '..HH', '.jj.', '.jj.', '.jj.', 'jj..'] }
// The clap: both forearms across the jacket, the hands apart, then together in front of it
const CLAP_APART = [
  { x: 3, y: 16, rows: ['....HH', '...JHH', '.JJ...', 'JJ....'] },
  { x: 15, y: 16, rows: ['HH....', 'HHJ...', '...JJ.', '....JJ'] },
]
const CLAP_TOGETHER = [
  { x: 3, y: 16, rows: ['.......HH', '......JHH', '..JJJJ...', 'JJ.......'] },
  { x: 12, y: 16, rows: ['HH.......', 'HHJ......', '...JJJJ..', '.......JJ'] },
]
const AT_BRIM = { x: 18, y: 4, rows: ['HHH.', 'HHH.', '.HHj', '..jj', '..j.', '..j.', '..j.', '..j.', '..j.', '..j.', '.jj.'] }
const BALL_UP = { x: 17, y: -HEADROOM, art: BALL }
const BALL_HALF = { x: 17, y: 4, art: BALL }

// Each gesture's frames in turn: the arm, the ball, the sparkles, and how far up the trainer is
const WAVE = [{ arm: WAVE_OUT }, { arm: WAVE_AWAY }]
const CLAP = [{ arms: CLAP_APART }, { arms: CLAP_TOGETHER }]
const BRIM = { arm: AT_BRIM }
const RAISED = { arm: ARM_UP, ball: BALL_UP }
export const GESTURES = {
  wave: [...WAVE, ...WAVE, ...WAVE, ...WAVE],
  clap: [...CLAP, ...CLAP, ...CLAP, ...CLAP],
  jump: [1, 3, 4, 4, 3, 1, 0, 0].map((lift) => ({ lift })),
  cap: [{ arm: ARM_HALF }, BRIM, BRIM, BRIM, BRIM, BRIM, { arm: ARM_HALF }],
  ball: [{ arm: ARM_HALF, ball: BALL_HALF }, RAISED, { ...RAISED, sparks: [[13, -3], [21, 2]] }, RAISED, { ...RAISED, sparks: [[14, 1], [19, -4]] }, RAISED, RAISED],
}
export const GESTURE_ORDER = ['wave', 'clap', 'jump', 'cap', 'ball']

// The trainer's stamps in a gesture's frame, or at rest with none, the one in front first
export function poseStamps(look, gesture = null, frame = 0) {
  const pose = (gesture && GESTURES[gesture][frame]) || {}
  const top = HEADROOM - (pose.lift ?? 0)
  const body = trainerStamps(look, 'big', 0, top)
  const ink = inks(look)
  const colors = { ...ink, H: look.extra === 'mittens' ? ink.c : ink.s }
  const arms = [...(pose.arm ? [pose.arm] : []), ...(pose.arms ?? [])].map((arm) => stamp(arm.x, top + arm.y, arm.rows, colors))
  const ball = pose.ball ? [stamp(pose.ball.x, top + pose.ball.y, pose.ball.art, BALL_COLORS)] : []
  const sparks = (pose.sparks ?? []).map(([x, y]) => stamp(x, top + y, SPARK, SPARKLE))
  const freed = pose.arms ? handFreed(body, 'big', 0, top, 'left') : pose.arm ? handFreed(body, 'big', 0, top) : body
  return [...sparks, ...ball, ...arms, ...freed]
}

// The same as SVG, for the card
export function poseSvg(look, gesture = null, frame = 0) {
  const [width, height] = poseSize()
  return stampsSvg(poseStamps(look, gesture, frame), width, height)
}
