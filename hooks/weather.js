import { stamp } from './art.js'
import { TICK_MS } from './constants.js'
import { activeCalendarEvent, activeEvent, HEAT_RUNS } from './events.js'
import { MOON_WIDTH, moonStamp } from './moon.js'
import { S } from './state.js'

// The sky behind the scene, only drawn: stars and the moon at night, warm clouds at dawn and
// dusk, by the computer's clock as Eevee's evolutions go, rain after a run of failed tool
// calls, a rainbow when the tests pass again, and a heat haze after a long run of tests passing.
// An event dresses it: an orange moon and bats for Halloween, snow for the rain in Winter,
// fireworks at New Year's midnight, and bits falling all day on Programmers' Day.
// Nothing in it changes how the mon does.

const DAWN = [6, 7]
const DUSK = [18, 19]
export function skyOf(ms) {
  const hour = new Date(ms).getHours()
  if (hour >= DAWN[0] && hour < DAWN[1]) return 'dawn'
  if (hour >= DUSK[0] && hour < DUSK[1]) return 'dusk'
  return hour >= DAWN[1] && hour < DUSK[0] ? 'day' : 'night'
}

// Stars where the strip's width puts them, each at a pixel row from the top, twinkling in
// turn: a cross, then a single pixel
const STARS = [[0.06, 1], [0.19, 4], [0.31, 0], [0.44, 3], [0.57, 1], [0.69, 5], [0.81, 2], [0.94, 4]]
const BIG_STAR = ['.s.', 'sss', '.s.']
const CLOUD = ['..cccc..', 'cccccccc']
const CLOUDS = [[0.12, 1], [0.55, 3]]
const TWINKLE_TICKS = 40

const at = (share, columns, width) => Math.max(0, Math.min(columns - width, Math.round(share * columns)))

// The moon left out where the scene's sky already has one, and the sky of the hour, or the
// one a place's mood gives it
// The event's sky, as activeEvent has it, kept for a minute, as every frame asks, and looked up
// again as events are turned on or off
let eventSkyKept = { minute: null, sky: null, calendar: null }
const skiesKept = (ms) => {
  const minute = Math.floor(ms / 60000) + ' ' + S.eventsOn
  if (eventSkyKept.minute !== minute) eventSkyKept = { minute, sky: activeEvent(ms)?.sky ?? null, calendar: activeCalendarEvent(ms)?.sky ?? null }
  return eventSkyKept
}
const eventSky = (ms) => skiesKept(ms).sky

export function skyStamps(columns, ms, tick, withMoon = true, sky = skyOf(ms)) {
  const event = eventSky(ms)
  const bits = event === 'bits' ? bitStamps(columns, tick) : []
  if (sky === 'day') return bits
  const clouds = sky === 'night' ? [] : CLOUDS.map(([x, y]) => stamp(at(x, columns, CLOUD[0].length), y, CLOUD, { c: S.ink.cloud }))
  const stars = (sky === 'night' ? STARS : STARS.filter((_, k) => k % 3 === 0)).map(([x, y], k) => {
    const big = (tick + k * 11) % TWINKLE_TICKS < 6
    return big ? stamp(at(x, columns, 3) - 1, Math.max(0, y - 1), BIG_STAR, { s: S.ink.star }) : stamp(at(x, columns, 1), y, ['s'], { s: S.ink.skyStar })
  })
  // The moon in its phase tonight, Halloween's orange
  const moon = sky === 'night' && withMoon ? [moonStamp(at(0.25, columns, MOON_WIDTH), ms, event === 'halloween' ? HALLOWEEN_MOON : S.ink.moon, S.ink.moonShade)] : []
  const bats = event === 'halloween' ? batStamps(columns, tick) : []
  const bursts = fireworksNow(ms) ? fireworkStamps(columns, tick) : []
  return [...bits, ...bursts, ...bats, ...moon, ...clouds, ...stars]
}

// Programmers' Day's bits: a zero or a one falling down each of a few columns of the sky, each
// column at its own pace, the digit turning over with each fall, BIT_FALL_ROWS down or as far as
// asked, as the Ranch's whole meadow
const BITS = [['bbb', 'b.b', 'bbb'], ['bb.', '.b.', 'bbb']]
const BIT_COLUMNS = [0.08, 0.27, 0.46, 0.65, 0.84]
const BIT_FALL_ROWS = 5
const BIT_COLOR = 0x5ee08a
export function bitStamps(columns, tick, fallRows = BIT_FALL_ROWS) {
  return BIT_COLUMNS.map((x, k) => {
    const fallen = Math.floor(tick / (3 + (k % 3))) + k * 7
    const digit = BITS[(Math.floor(fallen / fallRows) + k) % 2]
    return stamp(at(x, columns, 3), fallen % fallRows, digit, { b: BIT_COLOR })
  })
}

// Halloween's moon and the bats that flap across in front of it, wings up and down in turn
export const HALLOWEEN_MOON = 0xf08a2a
const BATS = [['b...b', '.bbb.'], ['.b.b.', 'b.b.b']]
const BAT_ROWS = [2, 5]
function batStamps(columns, tick) {
  return BAT_ROWS.map((y, k) => {
    const x = columns - 1 - ((Math.floor(tick / 2) + k * 23) % (columns + 6))
    return stamp(x, y + (Math.floor(tick / 6 + k) % 2), BATS[Math.floor(tick / 4) % 2], { b: S.ink.bat })
  })
}

// New Year's fireworks, from 23:00 to 1:00 on the night of the year's turn: a burst somewhere
// in the sky every FIREWORK_TICKS, a dot that opens into a ring of sparks and fades
const FIREWORK_TICKS = 16
const FIREWORK_COLORS = [0xff6a6a, 0xffd54f, 0x6ae0ff, 0xc89aff, 0x8ef07a]
// A birthday on the night leaves them going up too
export function fireworksNow(ms) {
  if (skiesKept(ms).calendar !== 'fireworks') return false
  const date = new Date(ms)
  const [month, day, hour] = [date.getMonth() + 1, date.getDate(), date.getHours()]
  return (month === 12 && day === 31 && hour === 23) || (month === 1 && day === 1 && hour === 0)
}
// Fireworks for a celebration, as becoming Champion, whatever the sky and the weather
export const celebrationStamps = (columns, tick) => (S.tick < S.celebrateUntil ? fireworkStamps(columns, tick) : [])

export function fireworkStamps(columns, tick) {
  const n = Math.floor(tick / FIREWORK_TICKS)
  const age = tick % FIREWORK_TICKS
  const x = 3 + ((n * 37) % Math.max(1, columns - 6))
  const y = 2 + ((n * 5) % 3)
  const color = FIREWORK_COLORS[n % FIREWORK_COLORS.length]
  const r = Math.min(3, Math.floor(age / 3))
  if (age >= 13) return []
  const sparks = r === 0 ? [[0, 0]] : [[-r, 0], [r, 0], [0, -r], [0, r], [-r + 1, -r + 1], [r - 1, -r + 1], [-r + 1, r - 1], [r - 1, r - 1]]
  return sparks.map(([dx, dy]) => stamp(x + dx, Math.max(0, y + dy), ['f'], { f: color }))
}

// Rain: RAIN_FAILS failed calls within RAIN_WINDOW_MS start it for RAIN_MS, and a test run
// that passes stops it with a rainbow for RAINBOW_MS
const RAIN_FAILS = 3
const RAIN_WINDOW_MS = 5 * 60 * 1000
const RAIN_MS = 3 * 60 * 1000
const RAINBOW_MS = 10 * 1000

// A failed call counts toward rain, starting it once enough came close together
export function failedCall() {
  S.failedAt = [...S.failedAt.filter((t) => S.tick - t < RAIN_WINDOW_MS / TICK_MS), S.tick]
  if (S.failedAt.length >= RAIN_FAILS) S.rainUntil = S.tick + RAIN_MS / TICK_MS
}

// Tests passing clear the sky, with a rainbow if it was raining
export function clearSky() {
  if (S.tick < S.rainUntil) S.rainbowUntil = S.tick + RAINBOW_MS / TICK_MS
  S.rainUntil = 0
  S.failedAt = []
}

// A heat wave: HEAT_RUNS test runs passing in a row in a session, none failing between, may bring
// it for HEAT_MS, once a day as play/birds.js has it; a test run failing starts the count over
const HEAT_MS = 10 * 60 * 1000
export function testsPassed() {
  S.passStreak += 1
  if (S.passStreak < HEAT_RUNS) return false
  S.passStreak = 0
  return true
}
export function startHeat() {
  S.heatUntil = S.tick + HEAT_MS / TICK_MS
}
export function testsFailed() {
  S.passStreak = 0
}
export const isHot = () => S.weatherOn && S.tick < S.heatUntil

// Heat haze: short wavy streaks rising off the ground every HEAT_GAP columns
const HEAT_GAP = 5
const HAZE = [['h.', '.h', 'h.'], ['.h', 'h.', '.h']]
const HAZE_COLOR = 0xf0b070
export function heatStamps(columns, pixels, tick) {
  if (!isHot()) return []
  const rise = Math.max(1, Math.floor(pixels / 2))
  const haze = []
  for (let x = 2; x < columns; x += HEAT_GAP) {
    const y = pixels - 3 - ((Math.floor(tick / 3) + x * 3) % rise)
    haze.push(stamp(x, y, HAZE[(Math.floor(tick / 4) + x) % 2], { h: HAZE_COLOR }))
  }
  return haze
}

// The season by the month: winter December to February, spring, summer, autumn
const SEASONS = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']
export const seasonOf = (ms) => SEASONS[new Date(ms).getMonth()]

// With /pokemon weather off it never rains, drawn or bringing a mon
export const isRaining = () => S.weatherOn && S.tick < S.rainUntil
// A downpour: rain with the errors still coming, DOWNPOUR_FAILS of them close together
const DOWNPOUR_FAILS = 6
export const isDownpour = () => isRaining() && S.failedAt.length >= DOWNPOUR_FAILS
// In Winter the rain falls as snow
export const isSnowing = (ms) => isRaining() && activeEvent(ms)?.sky === 'snow'

// Drops two pixels long, every third column, falling a pixel a tick from starts scattered by
// column, so neighbors never line up into slanting rows as a stagger growing along them would
const RAIN_GAP = 3
const startOf = (x) => {
  let h = Math.imul(x + 1, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return (h ^ (h >>> 13)) >>> 0
}
export function rainStamps(columns, pixels, tick, ms) {
  if (!isRaining()) return []
  const snow = isSnowing(ms)
  const drops = []
  for (let x = 1; x < columns; x += RAIN_GAP) {
    // Snow drifts down at half the pace, a flake a pixel wide swaying a column either way
    const y = ((Math.floor(snow ? tick / 2 : tick) + startOf(x)) % (pixels + 2)) - 2
    drops.push(snow ? stamp(x + (Math.floor((tick + x) / 6) % 2), y, ['s'], { s: S.ink.snow }) : stamp(x, y, ['r', 'r'], { r: S.ink.rain }))
  }
  return drops
}

// The drops but those falling where a bubble stands, its outline hollow, so none falls through it
export function dryUnder(drops, covers) {
  const boxes = covers.map((cover) => ({ left: cover.x, right: cover.x + cover.rows[0].length, top: cover.y, base: cover.y + cover.rows.length }))
  return drops.filter((drop) => !boxes.some((box) => drop.x >= box.left && drop.x < box.right && drop.y + drop.rows.length > box.top && drop.y < box.base))
}

// A rainbow arching over the left of the strip, red outside to violet inside
const RAINBOW_COLORS = [0xe8504a, 0xf2a33a, 0xf4d44a, 0x5fc35a, 0x4a8fe0, 0x8a5ac8]
export function rainbowStamps(columns, pixels) {
  if (S.tick >= S.rainbowUntil) return []
  const width = Math.min(columns, 24)
  const radius = width / 2
  const rows = []
  for (let y = 0; y < Math.min(pixels, RAINBOW_COLORS.length + 4); y++) {
    let row = ''
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x + 0.5 - radius, radius - y)
      const band = Math.floor(radius - d)
      row += band >= 0 && band < RAINBOW_COLORS.length ? String(band) : '.'
    }
    rows.push(row)
  }
  return [stamp(0, 0, rows, Object.fromEntries(RAINBOW_COLORS.map((c, i) => [String(i), c])))]
}
