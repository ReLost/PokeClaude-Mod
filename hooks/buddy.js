import { BERRY_SIZE, PLAY_BALL } from './art.js'
import { prepareAttack } from './attacks.js'
import { FLINCH_TICKS, MOVE_TICKS, PET_TICKS, TICK_MS } from './constants.js'
import { cheerCrew, CREW_GAP, crewLanes, crewPhase, joinCrew, stepCrew } from './crew.js'
import { SPRITES } from './frames.js'
import { bandRows, homeX, leadFloor } from './layout.js'
import { dropFor } from './items.js'
import { FEED_FOOD, FEED_HAPPINESS, meterColumns } from './meters.js'
import { berrySharers, berryTop, berryWorth, eatTicksOf, fedOwed, moveTicksFor, newHearts, nextAttackTick, nextJoyHop, stillRising, takeBerry } from './motion.js'
import { friendshipOf, levelOf } from './records.js'
import { idleBox, MONS, rowsOf } from './sprites.js'
import { S } from './state.js'
import { isAsleep, isDown, isDrowsy, isFainted, isFree, isGone, isHealing, isTuckedIn } from './status.js'
import { crewVariant } from './team.js'
import { MON_TYPES } from './types.js'
import { battleColumns, foeSpotX, isAtBuddy, isOnStage } from './wild.js'
import { visitorAt, walkInTicks } from './friends.js'

// The buddies: mons from the box picked with /pokemon buddy, each drawn in a row of its
// own under the lead, one under the other while the pane has room. Each is a crew of one,
// as in crew.js: it comes out of its ball in a flash, strolls its row, and hops along with
// the lead. Petted, it holds still with hearts rising around it; fed, it walks to the
// berry, eats it, and hops, as the lead does. It sleeps while the lead does, hops for joy
// when happy, and drags its feet when hungry. Now and then a wild mon comes to one's row
// instead of the lead's strip: it goes home to the row's right end and fights it with its
// own moves, as the lead does. A buddy never evolves, and earns a share of the lead's XP.
// With the lead it plays now and then, the two hopping in turn with hearts; it gets half
// of each berry the lead eats; it walks home under the lead before it naps with it; and
// while the lead fights it cheers it on, each buddy's Helping Hand adding to the lead's hits.

// The level a mon needs to become a buddy, and the share of the lead's XP each buddy earns
export const BUDDY_LEVEL = 30
export const BUDDY_XP_SHARE = 0.1

const boxOf = (m) => idleBox(m.mon, m.variant)

// The buddy picked as name, or undefined
export const buddyNamed = (name) => S.buddies.find((b) => b.name === name)

// A buddy that can show: in the box, still around, and not the mon on show
export const canShowBuddy = (b) => b.name !== S.mon && MONS.includes(b.name) && Boolean(S.stats[b.name]) && !isGone(b.name)

// The buddy a wild mon came to, while its visit is to a buddy's row
export const visitedBuddy = () => (isAtBuddy(S.wild) ? (buddyNamed(S.wild.buddy) ?? null) : null)

// A wild mon in the buddy's row, from walking in to walking off
const foeInRow = (b) => isOnStage(S.wild) && visitedBuddy() === b

// The buddy's rows, as tall as its sprite, and as the foe in its row
export const buddyRows = (b) => Math.max(rowsOf(b.name), foeInRow(b) ? rowsOf(S.wild.mon) : 0)

// It sleeps while the lead sleeps, unless it has a berry to eat, walking home under the lead
// first and drawn asleep once there
export const isBuddyAsleep = (b) => isAsleep() && b.food === null
export const isBuddyNapping = (b) => isBuddyAsleep(b) && b.crew[0]?.x === buddyHomeX(b)

// Puts a buddy back in its ball, to come out again the next time its row shows
export function resetBuddy(b) {
  b.crew = joinCrew([], 'buddy-' + b.name, [b.name], (name) => crewVariant(name, null))
  b.food = null
  b.hearts = []
  b.attack = null
  b.sentCells = null
  b.sentSvg = null
  b.cheeredAt = S.hopStart
  b.joyHopAt = null
  b.play = null
  b.helpHopAt = 0
  return b
}

// A buddy for the mon picked as name, in its ball, its row not drawn yet
export const newBuddy = (name) => resetBuddy({ name, shown: false, columns: 0, drawnRows: 0, svgFrame: 0 })

// The buddy's idle box, in the colors it shows in
const homeBox = (b) => (b.crew[0] ? boxOf(b.crew[0]) : idleBox(b.name, crewVariant(b.name, null)))

// The frame columns the buddy may stand at in its row, as crew.js gives a mon alone. Its
// home, where it stands to fight, is the last of them, at the row's right end.
export function buddyReach(b) {
  const box = homeBox(b)
  return { lo: -box.left, hi: b.columns - CREW_GAP - 1 - box.right }
}
export const buddyHomeX = (b) => buddyReach(b).hi

// The row columns a battle with this foe takes: the foe's room, the foe, the gap, and
// the buddy's body at home with the gap past it
export function buddyBattleNeeds(b, foe, foeVariant) {
  const box = homeBox(b)
  return battleColumns(box.right - box.left + 1 + CREW_GAP, idleBox(foe, foeVariant))
}

// The foe's spot facing the visited buddy at home, and the column just out of sight past
// the row's left edge
export function buddyWildAt() {
  const b = visitedBuddy()
  return { spot: foeSpotX(buddyHomeX(b) + homeBox(b).left, idleBox(S.wild.mon, S.wild.variant)), offLeft: -SPRITES[S.wild.mon].width }
}

// Whether a battle with this foe fits a buddy's row: the row shows, the battle is no wider
// than the row can grow beside its meters, and the pane still has the rows for every row
// shown, this one grown as tall as the foe, each under a row between
export function buddyBattleFits(b, foe, foeVariant) {
  if (!b.shown || !canShowBuddy(b) || b.play) return false
  const room = S.lastBodyColumns - meterColumns() - 1
  const rowsWithFoe = (o) => (o === b ? Math.max(rowsOf(b.name), rowsOf(foe)) : buddyRows(o))
  const rows = S.buddies.filter((o) => o.shown).reduce((sum, o) => sum + 1 + rowsWithFoe(o), 0)
  return buddyBattleNeeds(b, foe, foeVariant) <= room && bandRows() + rows <= S.maxRows
}

// Standing at home, out of its ball and done with any move, so a foe can walk in or be fought
export function isBuddyHome(b) {
  const m = b.crew[0]
  return Boolean(m) && crewPhase(m, S.tick) === 'out' && m.x === buddyHomeX(b) && !b.attack
}

// How far right of its frame's left edge a berry lies under the middle of its body
function berryUnder(b) {
  const box = homeBox(b)
  return Math.round((box.left + box.right + 1 - BERRY_SIZE) / 2)
}

// It stands where it is for a few more ticks, past any spot it was walking to
const held = (m, ticks) => ({ ...m, target: null, restUntil: Math.max(m.restUntil, S.tick + ticks) })

// Petted, it holds still with hearts rising around it, and hops unless it's asleep
export function petBuddy(b) {
  const m = b.crew[0]
  if (!m) return
  b.hearts.push(...newHearts(m.x, SPRITES[m.mon].width, buddyRows(b) * 2 - 6))
  b.crew = [{ ...held(m, PET_TICKS), hopAt: isBuddyAsleep(b) ? m.hopAt : S.tick }]
}

// Fed, a random berry drops a few columns from it, on whichever side has room, where it
// can stand over it. Returns the berry.
export function feedBuddy(b, berry = takeBerry(b.name)) {
  const m = b.crew[0]
  if (!m) return berry
  const { lo, hi } = buddyReach(b)
  const under = berryUnder(b)
  const gap = 3 + Math.floor(Math.random() * 6)
  const lowest = lo + under
  const highest = Math.min(b.columns - BERRY_SIZE, hi + under)
  const right = m.x + SPRITES[m.mon].width + gap
  b.food = { x: Math.max(lowest, Math.min(highest, right <= highest ? right : m.x - gap - BERRY_SIZE)), born: S.tick, eatStart: null, berry }
  return berry
}

// Once the berry lands it walks over, eats it bite by bite, then hops. A berry that fills
// its meters pays them once eaten, as the mon's does, and the lead's half its share.
function stepFood(b, m) {
  const food = b.food
  if (food.eatStart !== null) {
    if (S.tick - food.eatStart < eatTicksOf(food)) return held(m, 1)
    if (food.fills) S.owed.push(fedOwed(food.fills, berryWorth(food.berry), food.upTo, food.berry.name))
    if (food.share) S.owed.push({ name: b.name, food: (FEED_FOOD * food.share.times) / 2, happiness: (FEED_HAPPINESS * food.share.times) / 2, upTo: food.share.upTo })
    b.food = null
    return { ...held(m, 1), hopAt: S.tick }
  }
  const ground = buddyRows(b) * 2
  if (berryTop(food, ground) !== ground - BERRY_SIZE || crewPhase(m, S.tick) !== 'out') return held(m, 1)
  const { lo, hi } = buddyReach(b)
  const target = Math.max(lo, Math.min(hi, food.x - berryUnder(b)))
  if (m.x !== target) return { ...m, target }
  b.food = { ...food, eatStart: S.tick }
  return held(m, 1)
}

// A happy buddy hops for joy now and then, by its own happiness, as the lead does
function hopForJoy(b, m) {
  b.joyHopAt = nextJoyHop(m.mon, b.joyHopAt)
  if (b.joyHopAt === null || S.tick < b.joyHopAt) return m
  b.joyHopAt = null
  return { ...m, hopAt: S.tick }
}

// While a foe is on its way or here to fight, it walks home and stands there facing it
function goHome(b, m) {
  const home = buddyHomeX(b)
  return m.x === home ? held(m, 1) : { ...m, target: home }
}

// A move at the foe in its row, from home and facing it, as the lead's moves at a foe are
// set up in motion.js. It plays where the buddy stands, so it needs a move that reaches
// ahead, as foeMoves picks.
export function startBuddyAttack(b, move) {
  playBuddyMove(b, move, buddyHomeX(b), true)
  S.wild = { ...S.wild, nextAttackAt: nextAttackTick() }
}
function playBuddyMove(b, move, x, atFoe) {
  const seed = Math.floor(Math.random() * 0x7fffffff)
  const prepared = prepareAttack(move, { side: 'left', seed, x, home: buddyHomeX(b) })
  b.attack = { ...prepared, move, start: S.tick, atFoe, landed: false }
}

// Out of battle, a buddy free in its row now and then copies the move the lead just used, a
// moment after; one try in MIMIC_FLOPS runs out of steam halfway, and it shakes itself off
const MIMIC_DELAY = 1000 / TICK_MS
const MIMIC_FLOPS = 3
const MIMIC_SHARE = 0.4
const isFreeInRow = (b) => b.shown && b.crew.length > 0 && canShowBuddy(b) && !b.attack && !b.food && !b.play && !isBuddyAsleep(b) && !isFainted(b.name) && !isHealing(b.name) && visitedBuddy() !== b
export function mimicLead(move) {
  if (move.effect !== 'transform') S.mimic = { move, at: S.tick + MIMIC_DELAY }
}
function stepMimic() {
  if (!S.mimic || S.tick < S.mimic.at) return
  const { move } = S.mimic
  S.mimic = null
  const free = S.buddies.filter(isFreeInRow)
  if (free.length === 0) return
  const b = free[Math.floor(Math.random() * free.length)]
  playBuddyMove(b, move, b.crew[0].x, false)
  // A flop stops partway, its move drawn on its own timeline till then, never squeezed into a
  // shorter one its fades and phases weren't made for
  if (Math.random() < 1 / MIMIC_FLOPS) b.attack = { ...b.attack, stopsAt: Math.round(b.attack.ticks * MIMIC_SHARE), flop: true }
}
// The ticks a buddy's move plays for: all of them, or till a flop stops it
const playsFor = (a) => a.stopsAt ?? a.ticks

// Combo: once a battle, a buddy cheering the lead on, both of them COMBO_FRIENDSHIP friends
// with you or more, joins its move in from its row, and the lead's hit lands COMBO_POWER times
// as hard
const COMBO_FRIENDSHIP = 200
export const COMBO_POWER = 1.5
export const comboBuddy = () =>
  S.cozy || S.wild?.combo || friendshipOf(S.mon) < COMBO_FRIENDSHIP ? null : (helpers().find((b) => !b.attack && !b.food && friendshipOf(b.name) >= COMBO_FRIENDSHIP) ?? null)
export function joinCombo(b, move) {
  S.wild = { ...S.wild, combo: b.name }
  playBuddyMove(b, move, b.crew[0]?.x ?? buddyHomeX(b), false)
}

// One tick of a buddy across its row: out of its ball first, then strolling it, going for
// its berry, hopping for joy and along when the lead hops, asleep where it stands, or at
// home facing a foe, holding still while its move plays
function stepBuddy(b) {
  if (!b.shown || b.crew.length === 0) return
  b.hearts = stillRising(b.hearts)
  const m = b.crew[0]
  const facing = visitedBuddy() === b && S.wild.phase !== 'fleeing'
  if (b.play && !keepsVisiting(b)) b.play = null
  if (b.attack) {
    const done = S.tick - b.attack.start >= playsFor(b.attack)
    const flopped = done && b.attack.flop
    // A move that moves the mover, as Teleport and Dig do, leaves the buddy where it took it
    const at = done && !flopped && Number.isFinite(b.attack.toX) ? { ...m, x: b.attack.toX } : m
    if (done) b.attack = null
    b.crew = [flopped ? { ...held(at, FLINCH_TICKS), flinchAt: S.tick } : held(at, 1)]
  } else if (b.food) b.crew = [stepFood(b, m)]
  else if (isBuddyAsleep(b)) b.crew = [goHome(b, m)]
  else if (facing) b.crew = [goHome(b, m)]
  else if (b.play) {
    const played = stepPlay(b, m)
    if (!played) return
    b.crew = [played]
  }
  else if (isHelping(b)) b.crew = [cheerOn(b, m)]
  else b.crew = [hopForJoy(b, m)]
  if (S.hopStart > b.cheeredAt) {
    b.cheeredAt = S.hopStart
    if (!b.attack) b.crew = cheerCrew(b.crew, S.tick)
  }
  // It goes for a berry, or home to face a foe, at full pace, however hungry
  const moveTicks = b.food || facing ? MOVE_TICKS : moveTicksFor(b.name)
  const lanes = crewLanes(b.crew, boxOf, b.columns)
  b.crew = stepCrew(b.crew, {
    tick: S.tick, lanes, width: b.columns, ready: () => true, boxOf, moveTicks, flinchTicks: FLINCH_TICKS, rand: Math.random,
  }).crew
}

export function stepBuddies() {
  shareBerry()
  stepMimic()
  // A buddy over that was put away, made the lead, or reset with its row leaves no visitor
  if (S.visitor?.buddy && !S.buddies.some((b) => b.name === S.visitor.buddy && b.play?.away)) S.visitor = null
  startVisits()
  for (const b of S.buddies) {
    if (b.play?.away) stepAway(b)
    else stepBuddy(b)
  }
  if (!S.visitor?.buddy) {
    S.leadLift = 0
    S.reactionUntil = Math.min(S.reactionUntil, S.tick)
  }
}

// Visits: a buddy walks off its row and into the lead's strip, as a friend's partner visits,
// for a reason, and back out to come out of its ball in its own row. Now and then, after
// PLAY_MS or so of the lead free and awake, to play a game of its types or the lead's, or now
// and then to spar, or once a day to bring a gift; and called, to celebrate the lead's level, a
// catch, a badge, or an evolution, to comfort it after failed calls or a faint, or to greet you
// back. Hearts rise over both as it gets there.
const PLAY_MS = 10 * 60 * 1000
const PLAY_HAPPINESS = 5
// How long each visit stays, a comfort while the lead needs it, up to its stay
// a race's is how long the race takes, the stay here only its least
const STAYS = { play: 10000, spar: 6000, cheer: 4000, comfort: 30000, greet: 4000, gift: 4000, race: 4000, feed: 3000, cake: 4000 }
const stayOf = (kind) => STAYS[kind] / TICK_MS
// One play in SPAR_ODDS is a spar, Cozy mode leaving them out, as it does gifts, and one in
// RACE_ODDS a race
const SPAR_ODDS = 4
const RACE_ODDS = 5
// The ticks a kick takes across, and the room between them: half the strip's room left of
// the lead, BALL_ROOM at least and FAR_ROOM at most
export const KICK_TICKS = 16
const BALL_ROOM = 6
const FAR_ROOM = 18
// How long a call waits for a buddy free to answer it, as one over for another visit walks back
const CALL_TICKS = 30000 / TICK_MS
const nextPlayIn = () => Math.round(((0.7 + Math.random() * 0.6) * PLAY_MS) / TICK_MS)

// The games a play can be: ball, one two of their types make together, and those of the
// buddy's types and the lead's that have one of their own; each play picks one at random, a
// game of their types TYPE_GAME_WEIGHT times as likely as ball or a bond's, so the games only
// some mons have show the most
const GAMES = { Psychic: 'float', Ghost: 'hide', Water: 'splash', Electric: 'spark' }
const DUETS = [
  { types: ['Fire', 'Water'], game: 'steam' },
  { types: ['Electric', 'Water'], game: 'storm' },
  { types: ['Grass', 'Water'], game: 'bloom' },
]
function duetOf(buddy, lead) {
  const [a, b] = [MON_TYPES[buddy] ?? [], MON_TYPES[lead] ?? []]
  return DUETS.find(({ types: [x, y] }) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)))?.game ?? null
}
export const gamesOf = (buddy, lead) =>
  [...new Set(['ball', duetOf(buddy, lead), ...[...(MON_TYPES[buddy] ?? []), ...(MON_TYPES[lead] ?? [])].map((t) => GAMES[t])].filter(Boolean))]
const TYPE_GAME_WEIGHT = 3
function gameOf(buddy, lead) {
  const own = gamesOf(buddy, lead).filter((game) => game !== 'ball')
  const games = ['ball', ...bondGames(buddy), ...own.flatMap((game) => Array(TYPE_GAME_WEIGHT).fill(game))]
  return games[Math.floor(Math.random() * games.length)]
}

// Out, awake, idle, no friend over, and small enough for the strip; to play, spar, or bring a
// gift, the lead free too, and for the rest, no foe in sight
const canVisit = (b, kind) =>
  !(S.cozy && COZY_ASIDE.includes(kind)) &&
  b.shown &&
  canShowBuddy(b) &&
  !isFainted(b.name) &&
  !isHealing(b.name) &&
  !isBuddyAsleep(b) &&
  !b.food &&
  !b.attack &&
  !S.buddies.some((o) => o.play) &&
  !S.visitor &&
  !isHealing(S.mon) &&
  !isDrowsy() &&
  !isTuckedIn() &&
  fitsStrip(b) &&
  (FREE_KINDS.includes(kind) ? isFree() : !S.wild)
const FREE_KINDS = ['play', 'spar', 'gift', 'race']
// Whether a buddy could come over for kind now
export const canCome = (kind) => S.buddies.some((b) => canVisit(b, kind))
// Cozy mode sets spars and gifts aside
const COZY_ASIDE = ['spar', 'gift']
// Once on its way it visits on, Claude starting work or not, unless a foe comes, it's fed, or
// it fights
const keepsVisiting = (b) => b.shown && canShowBuddy(b) && !b.food && !b.attack && !S.wild && !isBuddyAsleep(b) && !(S.visitor && !S.visitor.buddy)
// Small enough for the strip, and with room for its body left of the lead's at home
function fitsStrip(b) {
  const own = idleBox(b.name, crewVariant(b.name, null))
  const lead = idleBox(S.mon, S.variant)
  return SPRITES[b.name].height <= bandRows() * 2 && homeX() + lead.left >= own.right - own.left + 1
}

// A reason for a buddy to come over, as the lead's level, a catch, a badge, an evolution, failed
// calls, a faint, a greeting, or an anniversary give it; the first one waiting wins
export function callBuddy(kind) {
  // An anniversary's cake comes before whatever else was waiting
  if (!S.buddyCall || kind === 'cake') S.buddyCall = { kind, at: S.tick }
}

function startVisits() {
  if (S.buddyCall) {
    const called = S.buddyCall
    if (visitNow(called.kind) || S.tick - called.at > CALL_TICKS) S.buddyCall = null
    return
  }
  if (!isFree() || S.buddies.some((b) => b.play)) return
  S.playIn ??= nextPlayIn()
  S.playIn -= 1
  if (S.playIn > 0) return
  S.playIn = nextPlayIn()
  const kind = !S.cozy && S.buddyGiftDue && Math.random() < 0.5 ? 'gift' : !S.cozy && Math.random() < 1 / SPAR_ODDS ? 'spar' : Math.random() < 1 / RACE_ODDS ? 'race' : 'play'
  visitNow(kind)
}

// A buddy free to come over for kind comes now, as debug calls one to play; the buddy, or
// null for none
export function visitNow(kind = 'play', game = null) {
  const ready = S.buddies.filter((b) => canVisit(b, kind))
  if (ready.length === 0) return null
  const b = ready[Math.floor(Math.random() * ready.length)]
  b.play = { kind, game: game ?? (kind === 'play' ? gameOf(b.name, S.mon) : null), away: false, x: null, since: S.tick }
  return b
}
export const VISIT_KINDS = Object.keys(STAYS)
export const PLAY_GAMES = ['ball', ...Object.values(GAMES), ...DUETS.map((d) => d.game), 'dance', 'ride']
// What each game has a buddy come to do with the lead, as a play says
export const GAME_WORDS = {
  ball: 'kick a ball around',
  float: 'play catch with a floating ball',
  hide: 'play hide-and-seek',
  splash: 'splash about',
  spark: 'trade sparking high fives',
  steam: 'make clouds of steam',
  storm: 'make a little storm',
  bloom: 'grow a flower',
  dance: 'dance',
  ride: 'go for a piggyback ride',
}

// Off its row: it walks to the row's left end, as far as its row lets it, a bubble's room
// kept, and once it's stood there STALL_TICKS, gone from there, walks into the lead's strip
// from its left edge to a spot left of the lead's home, the lead going home for it
const STALL_TICKS = 20
function stepPlay(b, m) {
  const { lo } = buddyReach(b)
  if (b.play.x !== m.x) b.play = { ...b.play, x: m.x, since: S.tick }
  if (m.x !== lo && S.tick - b.play.since < STALL_TICKS) return { ...m, target: lo }
  // Their bodies apart, not their pictures' clear edges, by the room they have, or in a narrow
  // strip as close as its left edge lets them
  const own = idleBox(b.name, m.variant)
  const lead = idleBox(S.mon, S.variant)
  const spare = homeX() + lead.left - (own.right - own.left + 1)
  const room = Math.max(BALL_ROOM, Math.min(FAR_ROOM, Math.floor(spare / 2)))
  const stop = Math.max(-own.left, homeX() + lead.left - room - own.right - 1)
  const race = b.play.kind === 'race' ? planRace(b, stop) : null
  // A strip too short to race in has them play instead
  const kind = b.play.kind === 'race' && !race ? 'play' : b.play.kind
  const game = kind === 'play' ? (b.play.game ?? gameOf(b.name, S.mon)) : null
  const what = game ? { game, ...(game === 'hide' ? { hideSides: hideSidesNow() } : {}) } : kind === 'gift' ? { item: dropFor('visit', 'common', Math.random) } : {}
  // For hide-and-seek the lead stands far enough from the strip's right end for the buddy to pop
  // up behind it, if the strip has the room
  const leadAt = what.game === 'hide' ? Math.min(homeX(), Math.max(stop + own.right - lead.left + 2, hideRoom(own, lead))) : null
  const planned = what.game === 'ride' ? planRide(b.name, own, lead) : null
  // Too short a pane for the two of them, they kick a ball instead
  const ride = planned && roomFor(planned.rows) ? planned : null
  if (planned && !ride) what.game = 'ball'
  const lifting = what.game === 'float' ? planLift(b.name, own) : null
  const float = lifting && roomFor(lifting.rows) ? lifting : null
  const extra = { ...(race ? { race } : {}), ...(leadAt !== null ? { leadAt } : {}), ...(ride ?? {}), ...(float ?? {}) }
  S.visitor = { mon: b.name, variant: m.variant, start: S.tick, stop, stay: race?.stay ?? ride?.stay ?? stayOf(kind), buddy: b.name, lead: S.mon, kind, ...what, ...extra }
  b.play = { kind, away: true }
  b.crew = []
  return null
}

// Whether the pane has the rows for the band to grow to rows, every buddy's row still in it
function roomFor(rows) {
  if (!Number.isFinite(S.maxRows)) return true
  const below = S.buddies.filter((o) => o.shown).reduce((n, o) => n + 1 + buddyRows(o), 0)
  return Math.max(bandRows(), rows) + below <= S.maxRows
}

// Where the lead stands for a game, and how long a game waits for it to get there
const leadSpot = (v) => v.leadAt ?? homeX()
const LEAD_WAIT_TICKS = 5000 / TICK_MS

// A game moves the lead to x, facing, no farther right than home, nor left than the strip's
// edge, or the party mons' room while any are out
function moveLead(x, facing) {
  const out = S.crew.some((m) => m.outAt !== null)
  S.x = Math.max(out ? leadFloor() : -idleBox(S.mon, S.variant).left, Math.min(homeX(), x))
  S.facing = facing
}

// While it's over: hearts as it gets there, a gift brought, the lead hopping to the game, or
// with the buddy as they celebrate, a comfort leaving once the lead is better, and once it's
// walked back out, it's out of its ball in its row again, the visit told to the play layer
function stepAway(b) {
  const v = S.visitor
  const width = SPRITES[b.name].width
  const age = v?.buddy === b.name ? S.tick - v.start : null
  const walk = walkInTicks(width, v?.stop ?? 0)
  // A foe coming sends it back to its row, the visit cut short and nothing paid for it
  if (age !== null && (S.wild || isAsleep() || isFainted(b.name) || isHealing(b.name))) {
    S.visitor = null
    resetBuddy(b)
    return
  }
  // Its visit taken over by another, as a friend's partner's, or cleared, it goes back unpaid
  if (age === null) {
    resetBuddy(b)
    return
  }
  if (!visitorAt(age, width, v.stop, v.stay)) {
    S.visitor = null
    S.leadLift = 0
    const kind = b.play.kind
    if (kind === 'cake') S.cakeDue = false
    if (['play', 'spar', 'race'].includes(kind)) S.owed.push({ name: S.mon, happiness: PLAY_HAPPINESS }, { name: b.name, happiness: PLAY_HAPPINESS })
    S.buddyVisits.push({ kind, game: v?.game ?? null, name: b.name, winner: v?.race?.winner ?? null, lead: v?.lead ?? null })
    resetBuddy(b)
    return
  }
  const stayed = age - walk
  if (stayed === 0 && S.x !== leadSpot(v) && (v.waited = (v.waited ?? 0) + 1) < LEAD_WAIT_TICKS) {
    v.start += 1
    return
  }
  // A game's reaction ends with the game
  if (stayed === v.stay) S.reactionUntil = 0
  if (stayed === 0) {
    S.hearts.push(...newHearts(v.stop, width, bandRows() * 2 - 6), ...newHearts(S.x, SPRITES[S.mon].width, bandRows() * 2 - 6))
    if (v.kind === 'gift') S.buddyVisits.push({ kind: 'brought', name: b.name, item: v.item })
  }
  // The berry it carried over, dropped for the lead, as auto feed would toss it
  if (v.kind === 'feed' && stayed === FEED_DROP) S.buddyVisits.push({ kind: 'fed', name: b.name })
  if (v.game === 'hide' && stayed >= 0 && stayed < v.stay) seekLead(v, stayed)
  const leading = stayed >= 0 && stayed < v.stay && !S.attack
  if (v.game === 'dance' && leading) S.facing = danceAt(stayed).lead
  if (v.game === 'ride' && leading) {
    const { lead } = rideAt(v, stayed)
    moveLead(lead.x, lead.facing)
  }
  if (v.game === 'float') S.leadLift = v.lift === 'lead' ? liftAt(stayed) : 0
  if (v.game === 'ball' && stayed === 0) planBall(v)
  if (v.ball && leading) {
    const { chaser } = ballAt(v.ball, stayed)
    if (chaser?.who === 'lead') moveLead(v.ball.home + chaser.gone, chaser.facing)
  }
  if (v.kind === 'race' && leading) {
    const { lead } = raceAt(v.race, stayed)
    moveLead(lead.x, lead.facing)
  }
  if (stayed < 0 || stayed >= v.stay) return
  // A comfort stays while the failed calls' heart shows or the lead is down, a few seconds at
  // least, and an evolution is watched to its end
  if (v.kind === 'comfort' && stayed > 3000 / TICK_MS && S.tick >= S.comfortUntil && !isDown()) v.stay = stayed + 1
  if (v.kind === 'cheer' && S.evolving && stayed === v.stay - 1) v.stay += 1
  if (leadHops(v, stayed)) S.hopStart = S.tick
}

// When the lead hops with a buddy over: back at each kick or turn of a game, along as they
// celebrate or greet, and as the hidden buddy pops up beside it
function leadHops(v, stayed) {
  if (v.kind === 'race') return raceAt(v.race, stayed).lead.hop
  if (v.game === 'dance') return danceAt(stayed).leadHop
  if (v.game === 'ride') return stayed === RIDE_ON || stayed === v.stay - RIDE_ON
  if (v.kind === 'feed') return false
  if (v.kind === 'cheer') return !S.evolving && stayed % 12 === 6
  if (v.kind === 'greet' || v.kind === 'gift' || v.kind === 'cake') return stayed === 6
  if (v.kind === 'comfort') return false
  if (v.game === 'float') return false
  if (v.game === 'hide') return hideAt(stayed).phase === 'behind' && hideAt(stayed).age === 2
  if (v.ball) {
    const kick = ballAt(v.ball, stayed)
    return kick.kicker === 'lead' && stayed === kick.kickedAt
  }
  return stayed % (2 * KICK_TICKS) === KICK_TICKS
}

// The turn a buddy over and the lead are at, stayed ticks into a stay of stay: the ball's,
// the drops', the spark's, or the spar's, back and forth between from and to, its column, how
// high it flies, whose turn it is, and when that turn began; or null before it's there or once
// it's going
export function kickAt(stayed, from, to, stay) {
  if (stayed < 0 || stayed >= stay) return null
  const kick = Math.floor(stayed / KICK_TICKS)
  const t = (stayed % KICK_TICKS) / KICK_TICKS
  const [a, z] = kick % 2 === 0 ? [from, to] : [to, from]
  return { x: Math.round(a + (z - a) * t), rise: Math.round(4 * Math.sin(Math.PI * t)), kicker: kick % 2 === 0 ? 'buddy' : 'lead', kickedAt: kick * KICK_TICKS, t }
}

// Hide-and-seek, in rounds of HIDE_ROUND ticks: the buddy stands in sight, then fades away pixel
// by pixel over its last VANISH_TICKS, the lead looking about with a "?"; it pops up behind the
// lead, on a side picked for the round, the lead starting with a "!", turning to it, and
// hopping; then it fades away again and slips back to its spot unseen for the next round
const VANISH_TICKS = 12
const HIDE_SEEN = 16 + VANISH_TICKS
const HIDE_GONE = 24
const HIDE_BEHIND = 20 + VANISH_TICKS
const HIDE_BACK = 8
const HIDE_ROUND = HIDE_SEEN + HIDE_GONE + HIDE_BEHIND + HIDE_BACK
// Sides for more rounds than any stay holds
const HIDE_ROUNDS = 4
// The farthest right the lead may stand with a buddy, own its box, popping up behind it: a
// third into the lead's body, its own right edge on the strip's last column
export const hideBehind = (x, own, lead) => x + lead.right - Math.floor((lead.right - lead.left) / 3) - own.left
// On the left, as far into the lead's body from its left side, the buddy's right edge there
export const hideBefore = (x, own, lead) => x + lead.left + Math.floor((lead.right - lead.left) / 3) - own.right
const hideRoom = (own, lead) => S.columns - 1 - own.right - (hideBehind(0, own, lead))
// The round stayed ticks into a game, its phase and the ticks into it, and how far the buddy has
// faded, 0 in full sight to 1 gone
export function hideAt(stayed) {
  const round = Math.floor(stayed / HIDE_ROUND)
  const t = stayed % HIDE_ROUND
  const fade = (age, span) => Math.max(0, (age - (span - VANISH_TICKS)) / VANISH_TICKS)
  if (t < HIDE_SEEN) return { round, phase: 'seen', age: t, fade: fade(t, HIDE_SEEN) }
  if (t < HIDE_SEEN + HIDE_GONE) return { round, phase: 'gone', age: t - HIDE_SEEN, fade: 1 }
  const behind = t - HIDE_SEEN - HIDE_GONE
  if (behind < HIDE_BEHIND) return { round, phase: 'behind', age: behind, fade: fade(behind, HIDE_BEHIND) }
  return { round, phase: 'back', age: behind - HIDE_BEHIND, fade: 1 }
}
export const hideSidesNow = () => Array.from({ length: HIDE_ROUNDS }, () => (Math.random() < 0.5 ? 'left' : 'right'))
function seekLead(v, stayed) {
  const { round, phase, age } = hideAt(stayed)
  if (phase === 'gone') {
    S.facing = Math.floor(age / 8) % 2 === 0 ? 'right' : 'left'
    S.reaction = 'search'
    S.reactionUntil = S.tick + 1
  } else if (phase === 'behind') {
    S.facing = v.hideSides[round % HIDE_ROUNDS]
    if (age === 0) {
      S.reaction = 'surprise'
      S.reactionUntil = S.tick + HIDE_BEHIND
    }
  }
}

// The bond between the lead and a buddy, one a game they finished together outside Cozy mode:
// at BOND_DANCE they dance, at BOND_RIDE one gives the other a piggyback ride, and at
// BOND_TEACH the buddy teaches the lead one of its moves now and then
export const BOND_DANCE = 10
export const BOND_RIDE = 25
export const BOND_TEACH = 50
export const pairKey = (a, b) => [a, b].sort().join('+')
export const bondOf = (name) => S.pairBonds[pairKey(S.mon, name)] ?? 0
const bondGames = (name) => (S.cozy ? [] : [...(bondOf(name) >= BOND_DANCE ? ['dance'] : []), ...(bondOf(name) >= BOND_RIDE ? ['ride'] : [])])

// Ball along the ground: one kick, MISS_AT[0] to MISS_AT[1] in, falls short, MISS_SHARE of the
// way; its kicker runs after it, a column every MISS_PACE ticks, kicks it on from there, and walks
// back, the game going on after, the stay longer for it. A strip too narrow has no short kicks.
const MISS_AT = [2, 5]
const MISS_SHARE = 0.4
const MISS_PACE = 2
const MISS_ROOM = 8
function planBall(v) {
  const own = idleBox(v.mon, v.variant)
  const lead = idleBox(S.mon, S.variant)
  const from = v.stop + own.right + 1
  const to = S.x + lead.left - PLAY_BALL[0].length
  if (to - from < MISS_ROOM) return
  const dist = Math.round((to - from) * MISS_SHARE)
  const missAt = MISS_AT[0] + Math.floor(Math.random() * (MISS_AT[1] - MISS_AT[0] + 1))
  v.ball = { from, to, home: S.x, dist, missAt, block: 2 * KICK_TICKS + 2 * dist * MISS_PACE }
  v.stay += v.ball.block - KICK_TICKS
}
// The ball stayed ticks in: its column, how high it flies, whose kick it is and when that kick
// began, and the one chasing a short kick, how far it has gone and which way it faces
export function ballAt(ball, stayed) {
  const missStart = ball.missAt * KICK_TICKS
  if (stayed < missStart) return { ...kickAt(stayed, ball.from, ball.to, Infinity), chaser: null }
  const t = stayed - missStart
  const kicker = ball.missAt % 2 === 0 ? 'buddy' : 'lead'
  const [a, z] = kicker === 'buddy' ? [ball.from, ball.to] : [ball.to, ball.from]
  const sign = Math.sign(z - a)
  const short = a + sign * ball.dist
  const walk = ball.dist * MISS_PACE
  const out = sign > 0 ? 'right' : 'left'
  const home = sign > 0 ? 'left' : 'right'
  if (t < KICK_TICKS) {
    const p = t / KICK_TICKS
    return { x: Math.round(a + (short - a) * p), rise: Math.round(2 * Math.sin(Math.PI * p)), kicker, kickedAt: missStart, chaser: null }
  }
  if (t < KICK_TICKS + walk) {
    const gone = sign * Math.round((ball.dist * (t - KICK_TICKS)) / walk)
    return { x: short, rise: 0, kicker, kickedAt: missStart, chaser: { who: kicker, gone, facing: out } }
  }
  if (t < 2 * KICK_TICKS + walk) {
    const p = (t - KICK_TICKS - walk) / KICK_TICKS
    return { x: Math.round(short + (z - short) * p), rise: Math.round(4 * Math.sin(Math.PI * p)), kicker, kickedAt: missStart + KICK_TICKS + walk, chaser: { who: kicker, gone: sign * ball.dist, facing: out } }
  }
  if (t < ball.block) {
    const gone = sign * Math.round((ball.dist * (ball.block - t)) / walk)
    return { x: z, rise: 0, kicker, kickedAt: missStart + KICK_TICKS + walk, chaser: { who: kicker, gone, facing: home } }
  }
  // Back to kicking, the next kick the other's
  const shift = ball.block - KICK_TICKS
  const kick = kickAt(stayed - shift, ball.from, ball.to, Infinity)
  return { ...kick, kickedAt: kick.kickedAt + shift, chaser: null }
}

// A dance: they turn about every DANCE_STEP ticks, the lead one way and the buddy the other,
// hopping in turn
const DANCE_STEP = 8
export function danceAt(stayed) {
  const step = Math.floor(stayed / DANCE_STEP)
  const beat = stayed % (2 * DANCE_STEP)
  return { lead: step % 2 === 0 ? 'left' : 'right', buddy: step % 2 === 0 ? 'right' : 'left', leadHop: beat === 0, buddyHop: beat >= DANCE_STEP && beat < DANCE_STEP + 4 }
}

// A piggyback ride: the buddy hops onto the lead RIDE_ON ticks in, sitting RIDE_SINK pixels into
// its top, or a Ghost floating RIDE_HOVER over it; the lead walks up to RIDE_WAY columns left and
// back, a column every RIDE_PACE ticks, and the buddy hops off RIDE_ON before the end. The band
// grows for the two of them while it lasts.
const RIDE_ON = 8
const RIDE_SINK = 3
const RIDE_HOVER = 3
const RIDE_WAY = 10
const RIDE_PACE = 3
const isFloater = (name) => (MON_TYPES[name] ?? []).includes('Ghost')
function planRide(name, own, lead) {
  const way = Math.max(0, Math.min(RIDE_WAY, homeX() + lead.left))
  const seat = SPRITES[S.mon].height - lead.top + (isFloater(name) ? RIDE_HOVER + 1 : -RIDE_SINK)
  return { ride: { from: homeX(), way }, stay: 4 * RIDE_ON + 2 * way * RIDE_PACE, rows: Math.ceil((seat + own.bottom + 1) / 2) }
}
// The ride stayed ticks in: whether the buddy is on, and where the lead walks
export function rideAt(v, stayed) {
  const { from, way } = v.ride
  const riding = stayed >= RIDE_ON && stayed < v.stay - RIDE_ON
  const walked = stayed - 2 * RIDE_ON
  const span = 2 * way * RIDE_PACE
  const p = span > 0 ? Math.max(0, Math.min(1, walked / span)) : 1
  const back = Math.round(way * (p < 0.5 ? 2 * p : 2 - 2 * p))
  const walking = p > 0 && p < 1
  return { riding, lead: { x: from - back, facing: walking && p >= 0.5 ? 'right' : 'left' } }
}
// How far up the rider sits from where it would stand: its body's bottom RIDE_SINK into the
// lead's top, or a Ghost's RIDE_HOVER over it, bobbing
export function rideRise(name, own, lead, stayed) {
  const seat = SPRITES[S.mon].height - lead.top + (isFloater(name) ? RIDE_HOVER + Math.round(Math.sin(stayed / 5)) : -RIDE_SINK)
  return seat + own.bottom + 1 - SPRITES[name].height
}

// The floating ball's game: the Psychic of the two, the lead first, now and then lifts the other
// LIFT pixels off the ground for LIFT_TICKS, from LIFT_FROM ticks in; the band grows for it
const LIFT = 5
const LIFT_FROM = 60
const LIFT_TICKS = 50
function planLift(name, own) {
  const lift = (MON_TYPES[S.mon] ?? []).includes('Psychic') || !(MON_TYPES[name] ?? []).includes('Psychic') ? 'buddy' : 'lead'
  const tallest = Math.max(SPRITES[S.mon].height, SPRITES[name].height)
  return { lift, rows: Math.ceil((tallest + LIFT + 1) / 2) }
}
export function liftAt(stayed) {
  const p = (stayed - LIFT_FROM) / LIFT_TICKS
  return p > 0 && p < 1 ? Math.round(LIFT * Math.sin(Math.PI * p)) : 0
}

// A buddy bringing a berry holds it up for FEED_DROP ticks once there, then drops it for the lead
export const FEED_DROP = 10
// Whether a buddy is on its way with a berry, or there with it, so none other is tossed
export const bringsBerry = () => S.buddies.some((b) => b.play?.kind === 'feed')

// A race: they stand ready RACE_READY ticks, then each runs to where the other stood, past it,
// and back, the course the room between them, a column every RACE_PACE ticks for the slower,
// the winner, picked by their levels, home LOST_BY ticks ahead; it hops till RACE_CHEER on
const RACE_READY = 20
const RACE_PACE = 2
const LOST_BY = 10
const RACE_CHEER = 30
// The least course for a race, else they play
const RACE_WAY = 6
function planRace(b, stop) {
  const way = homeX() - stop
  if (way < RACE_WAY) return null
  const winner = Math.random() < levelOf(S.mon) / (levelOf(S.mon) + levelOf(b.name)) ? 'lead' : 'buddy'
  const won = RACE_READY + way * 2 * RACE_PACE
  const end = (who) => (winner === who ? won : won + LOST_BY)
  return { winner, won, lead: { from: homeX(), way: -way, end: end('lead') }, buddy: { from: stop, way, end: end('buddy') }, stay: won + LOST_BY + RACE_CHEER }
}
// Where a runner is stayed ticks in: how far it has gone from where it stood, which way it
// faces, and whether it runs
function runnerAt(runner, stayed, after) {
  const p = Math.max(0, Math.min(1, (stayed - RACE_READY) / (runner.end - RACE_READY)))
  const running = p > 0 && p < 1
  const gone = Math.round(runner.way * (p < 0.5 ? 2 * p : 2 - 2 * p))
  const out = runner.way > 0 ? 'right' : 'left'
  return { gone, running, facing: running ? (p < 0.5 ? out : out === 'right' ? 'left' : 'right') : after }
}
// The race stayed ticks in: the lead's column and facing, the buddy's offset, facing, and
// whether it runs, and each one's hop as the winner celebrates
export function raceAt(race, stayed) {
  const cheers = (who) => race.winner === who && stayed >= race.won
  const lead = runnerAt(race.lead, stayed, 'left')
  const buddy = runnerAt(race.buddy, stayed, 'right')
  return {
    lead: { x: race.lead.from + lead.gone, facing: lead.facing, hop: cheers('lead') && (stayed - race.won) % 12 === 0 },
    buddy: { dx: buddy.gone, facing: buddy.facing, running: buddy.running, hop: cheers('buddy') && (stayed - race.won) % 12 < 4 },
  }
}

// The half of a berry the lead shared, counted as a feed, drops into each buddy's row out,
// awake, and with no berry of its own, for it to walk over and eat, the half split among them,
// as drawn and as filled: one buddy's piece half of what the whole berry gave the lead, two
// buddies' a quarter each
function shareBerry() {
  const shared = S.sharedBerry
  if (!shared) return
  S.sharedBerry = null
  const sharers = berrySharers()
  for (const b of sharers) {
    feedBuddy(b, shared.berry)
    b.food = { ...b.food, piece: 0.5 / sharers.length, share: { times: shared.times / sharers.length, upTo: shared.upTo } }
  }
}

// Helping Hand: while the lead fights a foe in its own strip, each buddy out and awake
// cheers it on, hopping every HELP_HOP_MS, and adds HELP_SHARE to the lead's hits
const HELP_SHARE = 0.1
const HELP_HOP_TICKS = 1500 / TICK_MS
const leadFighting = () => isOnStage(S.wild) && !isAtBuddy(S.wild) && S.wild.phase !== 'fleeing'
const isHelping = (b) => leadFighting() && b.shown && canShowBuddy(b) && !isFainted(b.name) && !isBuddyAsleep(b)
export const helpers = () => S.buddies.filter(isHelping)
export const helpingHand = () => 1 + HELP_SHARE * helpers().length

function cheerOn(b, m) {
  if (S.tick - b.helpHopAt < HELP_HOP_TICKS) return m
  b.helpHopAt = S.tick
  return { ...m, hopAt: S.tick }
}
