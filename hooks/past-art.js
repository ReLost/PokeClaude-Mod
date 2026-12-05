// A day in the past as the scene draws it: every color in sepia, the scenery of that day's place,
// your trainer standing at the left as they looked that day, the mon you had out then beside
// them, and the day's mons echoing by in turn, half there, a pixel of two drawn. The lead keeps
// to their right meanwhile.

import { stamp } from './art.js'
import { echoNow, sepia, sepiaSvg } from './celebi.js'
import { SPRITES } from './frames.js'
import { lift, shrunk } from './rooms.js'
import { visitNow } from './routes.js'
import { S } from './state.js'
import { DEFAULT_LOOK, TRAINER_SIZE, trainerStamps } from './trainer-art.js'

// The most pixels across and down of the mon you had out, and of an echo, a little further off
const MON_MOST = 16
const ECHO_MOST = 14

// Whether a day in the past shows now
export const inPast = () => S.memoryView !== null
// A frame's colors, in sepia while a day in the past shows
export const pastAt = (at) => (inPast() ? (cx, py) => sepia(at(cx, py)) : at)
// A picture drawn apart from the frame, as the band's backdrop, in sepia too
export const pastSvg = (svg) => (inPast() && svg !== null ? sepiaSvg(svg) : svg)
// The place whose scenery the scene shows: the day in the past's, or the one you are at
export const scenePlace = () => (inPast() ? S.memoryView.scenery : visitNow())

const halfThere = (rows) => rows.map((row, y) => [...row].map((c, x) => ((x + y) % 2 === 0 ? c : '.')).join(''))
// A mon's shape shrunk to most, half there for an echo, worked out once
const shapes = new Map()
function shapeOf(mon, most, echo) {
  const key = mon + ' ' + most + ' ' + echo
  if (!shapes.has(key)) {
    const { rows, colors } = shrunk(mon, 'default', most)
    shapes.set(key, { rows: echo ? halfThere(rows) : rows, colors, lift: lift(rows) })
  }
  return shapes.get(key)
}
// A mon's shapes forgotten, as when Unown shows another letter
export function forgetShapes(mon) {
  for (const key of shapes.keys()) if (key.startsWith(mon + ' ')) shapes.delete(key)
}
// A mon standing on the ground at x, shrunk to most, half there for an echo
function standing(mon, x, pixels, most, echo) {
  const { rows, colors, lift: up } = shapeOf(mon, most, echo)
  return stamp(x, pixels - rows.length + up, rows, colors)
}

// The day in the past's own figures, left to right, each with its columns and its stamps at x on
// a scene pixels tall: your trainer, the mon you had out then, and the room an echo walks in;
// worked out again only for another day in the past, mon on show, or look
let figuresFor = { view: null, mon: null, look: null, figures: [] }
function pastFigures() {
  if (!inPast()) return []
  const view = S.memoryView
  if (figuresFor.view === view && figuresFor.mon === S.mon && figuresFor.look === S.look) return figuresFor.figures
  const look = view.look ?? S.look
  const figures = []
  if (look) figures.push({ width: TRAINER_SIZE[0], at: (x, pixels) => trainerStamps({ ...DEFAULT_LOOK, ...look }, 'small', x, pixels - TRAINER_SIZE[1]) })
  if (view.mon && view.mon !== S.mon && SPRITES[view.mon]) {
    figures.push({ width: shapeOf(view.mon, MON_MOST, false).rows[0].length, at: (x, pixels) => [standing(view.mon, x, pixels, MON_MOST, false)] })
  }
  if (view.echoes.length > 0) {
    figures.push({
      width: ECHO_MOST,
      at: (x, pixels) => {
        const echo = echoNow(view.echoes, S.celebi.memory, S.nowMs)
        return echo && SPRITES[echo.mon] ? [standing(echo.mon, x, pixels, ECHO_MOST, true)] : []
      },
    })
  }
  figuresFor = { view, mon: S.mon, look: S.look, figures }
  return figures
}

// The columns the day in the past's figures take, a column between each and on either side
export const pastWidth = () => pastFigures().reduce((sum, figure) => sum + figure.width + 1, 0) + (inPast() ? 1 : 0)

// The figures' stamps on a scene pixels tall, from column from on, right of the party mons
export function pastStamps(pixels, from) {
  let x = from + 1
  return pastFigures().flatMap((figure) => {
    const stamps = figure.at(x, pixels)
    x += figure.width + 1
    return stamps
  })
}
