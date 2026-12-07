import { BERRY_SIZE, PLAY_BALL } from './art.js'
import { prepareAttack } from './attacks.js'
import { FLINCH_TICKS, MOVE_TICKS, PET_TICKS, TICK_MS } from './constants.js'
import { cheerCrew, CREW_GAP, crewLanes, crewPhase, joinCrew, stepCrew } from './crew.js'
import { SPRITES } from './frames.js'
import { bandRows, homeX, leadFloor } from './layout.js'
import { dropFor } from './items.js'
import { FEED_FOOD, FEED_HAPPINESS, meterColumns } from './meters.js'
import { berrySharers, berrySpan, berryTop, dropColumn, berryWorth, eatTicksOf, fedOwed, letGo, moveTicksFor, newHearts, nextAttackTick, nextJoyHop, stillRising, takeBerry } from './motion.js'
import { friendshipOf, levelOf } from './records.js'
import { idleBox, MONS, rowsOf } from './sprites.js'
import { S } from './state.js'
import { sawMove } from './research.js'
import { inBox, isAsleep, isDown, isDrowsy, isFainted, isFree, isGone, isHealing, isTuckedIn } from './status.js'
import { crewVariant } from './team.js'
import { MON_TYPES } from './types.js'
import { wildDrawn } from './unown-art.js'
import { battleColumns, foeSpotX, isAtBuddy, isOnStage } from './wild.js'
import { visitorAt, walkInTicks } from './friends.js'
import { walkRows } from './trainerwalk.js'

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
export const canShowBuddy = (b) => b.name !== S.mon && MONS.includes(b.name) && inBox(b.name) && !isGone(b.name)

// The buddy a wild mon came to, while its visit is to a buddy's row
export const visitedBuddy = () => (isAtBuddy(S.wild) ? (buddyNamed(S.wild.buddy) ?? null) : null)

// A wild mon in the buddy's row, from walking in to walking off
const foeInRow = (b) => isOnStage(S.wild) && visitedBuddy() === b

// The buddy's rows, as tall as its sprite, as the foe in its row, and as you walking in with
// its berry
export const buddyRows = (b) => Math.max(rowsOf(b.name), foeInRow(b) ? rowsOf(wildDrawn(S.wild)) : 0, S.trainerWalk?.buddy === b.name ? walkRows() : 0)

// It sleeps while the lead sleeps, unless it has a berry to eat, walking home under the lead
// first and drawn asleep once there
export const isBuddyAsleep = (b) => isAsleep() && b.food === null
export const isBuddyNapping = (b) => isBuddyAsleep(b) && b.crew[0]?.x === buddyHomeX(b)

// Puts a buddy back in its ball, to come out again the next time its row shows
export function resetBuddy(b) {
  b.crew = joinCrew([], 'buddy-' + b.name, [b.name], (name) => crewVariant(name, S.dexShiny))
  // A berry given and not eaten yet, its row gone from the band, still pays the feed
  if (b.food) payBerry(b, b.food)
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

// Every buddy's visit ended, as the scene moves between the pane and the band: the one over cut
// short, as a foe coming cuts it, nothing paid or told, and the plays still waiting to set off,
// two together's too, let go, each buddy back in its ball. A berry one carried falls from the sky.
export function endBuddyVisits() {
  if (S.visitor?.buddy) S.visitor = null
  for (const b of S.buddies) if (b.play) resetBuddy(b)
}

// A buddy for the mon picked as name, in its ball, its row not drawn yet
export const newBuddy = (name) => resetBuddy({ name, shown: false, columns: 0, drawnRows: 0, svgFrame: 0 })

// The buddy's idle box, in the colors it shows in
const homeBox = (b) => (b.crew[0] ? boxOf(b.crew[0]) : idleBox(b.name, crewVariant(b.name, S.dexShiny)))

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
  return { spot: foeSpotX(buddyHomeX(b) + homeBox(b).left, idleBox(wildDrawn(S.wild), S.wild.variant)), offLeft: -SPRITES[wildDrawn(S.wild)].width }
}

// Whether a battle with this foe fits a buddy's row: the row shows, its buddy standing, the
// battle is no wider than the row can grow beside its meters, and the pane still has the rows
// for every row shown, this one grown as tall as the foe, each under a row between
export function buddyBattleFits(b, foe, foeVariant) {
  if (!b.shown || !canShowBuddy(b) || b.play || isFainted(b.name)) return false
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
  b.food = { x: dropColumn(m.x, SPRITES[m.mon].width, buddyBerrySpan(b)), born: S.tick, eatStart: null, berry }
  return berry
}

// The columns a berry may lie at in the buddy's row for it to stand over it
export function buddyBerrySpan(b) {
  const { lo, hi } = buddyReach(b)
  const under = berryUnder(b)
  return [lo + under, Math.min(b.columns - BERRY_SIZE, hi + under)]
}

// A buddy's berry paid: the meters it fills, and the lead's half of a share
function payBerry(b, food) {
  if (food.fills) S.owed.push(fedOwed(food.fills, berryWorth(food.berry), food.upTo, food.berry.name))
  if (food.share) S.owed.push({ name: b.name, food: (FEED_FOOD * food.share.times) / 2, happiness: (FEED_HAPPINESS * food.share.times) / 2, upTo: food.share.upTo })
}

// Once the berry lands it walks over, eats it bite by bite, then hops. A berry that fills
// its meters pays them once eaten, as the mon's does, and the lead's half its share.
function stepFood(b, m) {
  const food = b.food
  if (food.eatStart !== null) {
    if (S.tick - food.eatStart < eatTicksOf(food)) return held(m, 1)
    payBerry(b, food)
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
  sawMove(b.name, move)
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
  // Your trainer come over into its row, it stands where it is, never walking over them, as the
  // lead does on its strip
  else if (S.trainerWalk?.buddy === b.name) b.crew = [held(m, 1)]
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
  // A buddy over that was put away, made the lead, or reset with its row leaves no visitor, and
  // so does either of two over together
  const isAway = (name) => S.buddies.some((b) => b.name === name && b.play?.away)
  if (S.visitor?.buddy && (!isAway(S.visitor.buddy) || (S.visitor.second && !isAway(S.visitor.second.mon)))) S.visitor = null
  startVisits()
  for (const b of S.buddies) {
    if (b.play?.away) stepAway(b)
    else stepBuddy(b)
  }
  if (!S.visitor?.buddy) {
    S.leadLift = 0
    S.leadStill = false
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

// The games a play can be: ball, those two of their types make together, and those of the
// buddy's types and the lead's that have one of their own; each play picks one at random, a
// game of their types TYPE_GAME_WEIGHT times as likely as ball or a bond's, so the games only
// some mons have show the most
const GAMES = { Psychic: 'float', Ghost: 'hide', Water: 'splash', Electric: 'spark' }
const DUETS = [
  { types: ['Fire', 'Water'], game: 'steam' },
  { types: ['Electric', 'Water'], game: 'storm' },
  { types: ['Grass', 'Water'], game: 'bloom' },
  { types: ['Fire', 'Grass'], game: 'smoke' },
  { types: ['Ghost', 'Psychic'], game: 'mind' },
  { types: ['Electric', 'Flying'], game: 'kite' },
  { types: ['Ice', 'Water'], game: 'slide' },
  { types: ['Rock', 'Ground'], game: 'tower' },
  { types: ['Bug', 'Grass'], game: 'flutter' },
  { types: ['Fighting', 'Normal'], game: 'wrestle' },
]
// Every game two types make that the buddy and the lead have between them, one type each
function duetsOf(buddy, lead) {
  const [a, b] = [MON_TYPES[buddy] ?? [], MON_TYPES[lead] ?? []]
  return DUETS.filter(({ types: [x, y] }) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x))).map((d) => d.game)
}
export const gamesOf = (buddy, lead) =>
  [...new Set(['ball', ...duetsOf(buddy, lead), ...[...(MON_TYPES[buddy] ?? []), ...(MON_TYPES[lead] ?? [])].map((t) => GAMES[t])].filter(Boolean))]
const TYPE_GAME_WEIGHT = 3
function gameOf(buddy, lead) {
  const own = gamesOf(buddy, lead).filter((game) => game !== 'ball')
  const games = ['ball', ...bondGames(buddy), ...own.flatMap((game) => Array(TYPE_GAME_WEIGHT).fill(game))]
  return games[Math.floor(Math.random() * games.length)]
}

// Out, awake, idle, your trainer not in its row, no friend over, and small enough for the strip;
// to play, spar, or bring a gift, the lead free too, and for the rest, no foe in sight
const canVisit = (b, kind) =>
  !(S.cozy && COZY_ASIDE.includes(kind)) &&
  b.shown &&
  canShowBuddy(b) &&
  !isFainted(b.name) &&
  !isHealing(b.name) &&
  !isBuddyAsleep(b) &&
  !b.food &&
  !b.attack &&
  S.trainerWalk?.buddy !== b.name &&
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
// it fights, or the other of two coming together no longer does
const keepsVisiting = (b) =>
  b.shown && canShowBuddy(b) && !b.food && !b.attack && !S.wild && !isBuddyAsleep(b) && !(S.visitor && !S.visitor.buddy) && (!b.play?.with || buddyNamed(b.play.with)?.play?.with === b.name)
// Small enough for the strip, and with room for its body left of the lead's at home
function fitsStrip(b) {
  const own = idleBox(b.name, crewVariant(b.name, S.dexShiny))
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
// null for none. A game of three needs two of them, and comes with two now and then.
export function visitNow(kind = 'play', game = null) {
  const ready = S.buddies.filter((b) => canVisit(b, kind))
  const trio = kind === 'play' ? trioNow(ready, game) : null
  if (trio) return trio
  if (ready.length === 0 || TRIO_GAMES.includes(game)) return null
  const b = ready[Math.floor(Math.random() * ready.length)]
  b.play = { kind, game: game ?? (kind === 'play' ? gameOf(b.name, S.mon) : null), away: false, x: null, since: S.tick }
  return b
}

// Trios: with two buddies free to come over and room left of the lead for both their bodies, one
// play in TRIO_ODDS has the two come together for a game of three picked at random, tag, a ring
// dance, or a ball passed round a triangle. The one picked first stands nearer the lead, and is
// the one returned, the other its play's with; or null for no trio.
const TRIO_ODDS = 4
export const TRIO_GAMES = ['tag', 'circle', 'triangle']
function trioNow(ready, game) {
  const named = TRIO_GAMES.includes(game)
  if (ready.length < 2 || (!named && (game !== null || Math.random() >= 1 / TRIO_ODDS))) return null
  const near = ready[Math.floor(Math.random() * ready.length)]
  const rest = ready.filter((b) => b !== near)
  const far = rest[Math.floor(Math.random() * rest.length)]
  if (!trioSpots([near, far].map(homeBox))) return null
  const chosen = named ? game : TRIO_GAMES[Math.floor(Math.random() * TRIO_GAMES.length)]
  for (const [b, other] of [[near, far], [far, near]]) b.play = { kind: 'play', game: chosen, with: other.name, near: b === near, away: false, x: null, since: S.tick }
  return near
}
export const VISIT_KINDS = Object.keys(STAYS)
export const PLAY_GAMES = ['ball', ...Object.values(GAMES), ...DUETS.map((d) => d.game), 'dance', 'ride', ...TRIO_GAMES]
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
  smoke: 'light a campfire',
  mind: 'play catch with their minds',
  kite: 'fly a kite',
  slide: 'slide along a strip of ice',
  tower: 'stack a tower of stones',
  flutter: 'watch a butterfly over a flower',
  wrestle: 'have a play fight',
  dance: 'dance',
  ride: 'go for a piggyback ride',
  tag: 'play tag',
  circle: 'dance in a ring',
  triangle: 'pass a ball around in a triangle',
}

// Off its row: it walks to the row's left end, as far as its row lets it, a bubble's room
// kept, and once it's stood there STALL_TICKS, gone from there, walks into the lead's strip
// from its left edge to a spot left of the lead's home, the lead going home for it
const STALL_TICKS = 20
function stepPlay(b, m) {
  const { lo } = buddyReach(b)
  if (b.play.x !== m.x) b.play = { ...b.play, x: m.x, since: S.tick }
  if (m.x !== lo && S.tick - b.play.since < STALL_TICKS) return { ...m, target: lo }
  // Your trainer on the strip goes first: it waits at its row's end till you've walked out
  if (S.trainerWalk && !S.trainerWalk.buddy) return { ...m, target: lo }
  if (b.play.with) return setOffTogether(b, m)
  const own = idleBox(b.name, m.variant)
  const lead = idleBox(S.mon, S.variant)
  const [stop] = spotsLeftOfLead([own])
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
  // A kite flies high over their heads, so in a pane too short for it they kick a ball instead
  const kiting = what.game === 'kite' ? { rows: Math.ceil((Math.max(SPRITES[S.mon].height, SPRITES[b.name].height) + KITE_ROOM) / 2) } : null
  const kite = kiting && roomFor(kiting.rows) ? kiting : null
  if (kiting && !kite) what.game = 'ball'
  const lifting = what.game === 'float' ? planLift(b.name, own) : null
  const float = lifting && roomFor(lifting.rows) ? lifting : null
  const tower = what.game === 'tower' ? planTower(b.name) : null
  const slide = what.game === 'slide' ? planSlide(stop, own, lead) : null
  const extra = { ...(race ? { race } : {}), ...(leadAt !== null ? { leadAt } : {}), ...(ride ?? {}), ...(float ?? {}), ...(kite ?? {}), ...(tower ?? {}), ...(slide ?? {}) }
  S.visitor = { mon: b.name, variant: m.variant, start: S.tick, stop, stay: race?.stay ?? ride?.stay ?? stayOf(kind), buddy: b.name, lead: S.mon, kind, ...what, ...extra }
  b.play = { kind, away: true }
  b.crew = []
  return null
}

// Where bodies own, the nearest first, stand left of the lead's at home, as their frames' columns:
// each body apart from the next by the room they have, BALL_ROOM at least and FAR_ROOM at most, as
// much left of the farthest, not their pictures' clear edges, or in a narrow strip as close as its
// left edge lets them
function spotsLeftOfLead(owns) {
  const lead = idleBox(S.mon, S.variant)
  const spare = homeX() + lead.left - owns.reduce((sum, own) => sum + own.right - own.left + 1, 0)
  const room = Math.max(BALL_ROOM, Math.min(FAR_ROOM, Math.floor(spare / (owns.length + 1))))
  let edge = homeX() + lead.left
  return owns.map((own) => {
    const stop = Math.max(-own.left, edge - room - own.right - 1)
    edge = stop + own.left
    return stop
  })
}
// Two bodies' spots left of the lead's, the nearer first, with BALL_ROOM between each and the
// next, or null for a strip too narrow
function trioSpots(owns) {
  const stops = spotsLeftOfLead(owns)
  return stops[0] + owns[0].left - (stops[1] + owns[1].right) > BALL_ROOM ? stops : null
}

// Two over together set off once both are done walking to their rows' left ends: the nearer one
// walks into the strip first and the other right behind it, so both get to their spots at once.
// With the strip too narrow for them by then, neither comes.
function setOffTogether(b, m) {
  b.play = { ...b.play, ready: true }
  const other = buddyNamed(b.play.with)
  if (!other.play?.ready) return held(m, 1)
  const [near, far] = b.play.near ? [b, other] : [other, b]
  const variants = [near, far].map((o) => (o === b ? m : o.crew[0]).variant)
  const owns = [near, far].map((o, i) => idleBox(o.name, variants[i]))
  const stops = trioSpots(owns)
  if (!stops) {
    near.play = null
    far.play = null
    return held(m, 1)
  }
  const [nearWalk, farWalk] = [near, far].map((o, i) => walkInTicks(SPRITES[o.name].width, stops[i]))
  const game = b.play.game
  const tag = game === 'tag' ? planTag(stops, owns) : null
  const second = { mon: far.name, variant: variants[1], stop: stops[1], delay: nearWalk - farWalk }
  S.visitor = { mon: near.name, variant: variants[0], start: S.tick, stop: stops[0], stay: tag?.stay ?? stayOf('play'), buddy: near.name, lead: S.mon, kind: 'play', game, second, ...(tag ? { tag } : {}) }
  for (const o of [near, far]) {
    o.play = { kind: 'play', away: true }
    o.crew = []
  }
  return null
}

// The second of two over walks in delay ticks after the first: where it is age ticks into their
// visit, as visitorAt gives the first, or null once it's gone
export const secondAt = (v, age) => visitorAt(age - v.second.delay, SPRITES[v.second.mon].width, v.second.stop, v.stay)

// Tag: one is "it" and runs after another, who runs off from it, across the strip and back past it
// when there's no room the other way; it tags it with a star, both walk back to their spots, and
// the one tagged is "it" next, never chasing who just tagged it, so in TAG_ROUNDS each is "it" once.
// The lead runs too. A column every TAG_PACE ticks for the farther runner, TAG_WAY columns at most,
// a run of TAG_SHORT columns or fewer taken the other way.
const TAG_ROUNDS = 3
const TAG_PACE = 2
const TAG_WAY = 16
const TAG_SHORT = 4
const TAG_HOLD = 12
const TAG_REST = 8
const TAG_PLAYERS = ['second', 'buddy', 'lead']
function planTag(stops, owns) {
  const lead = idleBox(S.mon, S.variant)
  const home = homeX()
  // Each one's spot and body, and how far it may run either way: a buddy no farther right than the
  // lead's body at home, nor left than the strip's edge, and the lead as moveLead lets it
  const players = {
    second: { x: stops[1], box: owns[1] },
    buddy: { x: stops[0], box: owns[0] },
    lead: { x: home, box: lead },
  }
  const reach = (who) => {
    const { x, box } = players[who]
    return who === 'lead' ? [leadLeftmost() - home, 0] : [-(x + box.left), home + lead.left - 1 - box.right - x]
  }
  const middle = (who, dx = 0) => players[who].x + dx + (players[who].box.left + players[who].box.right) / 2
  // A body's columns moved dx from its spot, and whether two have a column between them
  const span = (who, dx = 0) => [players[who].x + dx + players[who].box.left, players[who].x + dx + players[who].box.right]
  const apart = ([l1, r1], [l2, r2]) => r1 < l2 - 1 || l1 > r2 + 1
  // Who is "it" first, and which way round it goes from there, at random
  const first = Math.floor(Math.random() * 3)
  const turn = Math.random() < 0.5 ? 1 : 2
  const order = [0, 1, 2].map((k) => TAG_PLAYERS[(first + k * turn) % 3])
  let at = TAG_REST
  const rounds = Array.from({ length: TAG_ROUNDS }, (_, k) => {
    const [it, chased, by] = [order[k % 3], order[(k + 1) % 3], order[(k + 2) % 3]]
    const [lo, hi] = reach(chased)
    const [itLo, itHi] = reach(it)
    // It runs up beside where the other stopped, its body just touching it, on the side it came from
    const chase = (fled) => {
      const own = players[it].box
      const theirs = players[chased].box
      const to = players[chased].x + fled
      const itLeft = middle(it) < middle(chased, fled)
      const touch = itLeft ? to + theirs.left - 1 - own.right : to + theirs.right + 1 - own.left
      return { fled, ran: Math.max(itLo, Math.min(itHi, touch - players[it].x)), itLeft }
    }
    // The other runs away from it as far as it can, or back past it with no more than TAG_SHORT
    // columns that way, both stopping clear of the one looking on; the farthest run that does,
    // or in a strip too full for one, the farthest away from it, each runner stopping short of
    // the one looking on on its own side, the tag made from a step away
    const away = middle(chased) > middle(it) ? 1 : -1
    const room = (dir) => Math.max(0, Math.min(TAG_WAY, dir > 0 ? hi : -lo))
    const runs = [away, -away].flatMap((dir) => Array.from({ length: room(dir) - TAG_SHORT }, (_, i) => chase(dir * (room(dir) - i))))
    const clear = (c) => apart(span(chased, c.fled), span(by)) && apart(span(it, c.ran), span(by))
    const short = (who, dx) => {
      const [l, r] = span(who, dx)
      const [byLeft, byRight] = span(by)
      if (apart([l, r], [byLeft, byRight])) return dx
      return middle(who) < middle(by) ? dx - (r - byLeft + 2) : dx + (byRight + 2 - l)
    }
    const picked = runs.find(clear) ?? runs[0] ?? chase(0)
    const [fled, ran] = [short(chased, picked.fled), short(it, picked.ran)]
    const itLeft = middle(it, ran) < middle(chased, fled)
    const run = Math.max(1, Math.abs(ran), Math.abs(fled)) * TAG_PACE
    const round = { it, chased, by, start: at, run, ran, fled, itLeft }
    at += 2 * run + TAG_HOLD + TAG_REST
    return round
  })
  return { home, rounds, stay: at }
}
// Each one in a game of tag stayed ticks in: how far it has run from its spot, which way it faces,
// whether it runs, and whether it hops, the one "it" hopping as it tags; who is tagged and by
// whom, while the star shows; and the one looking on through a round, drawn behind the two
export function tagAt(tag, stayed) {
  const round = tag.rounds.filter((r) => r.start <= stayed).at(-1) ?? null
  const t = round ? stayed - round.start : -1
  const resting = { second: 'right', buddy: 'right', lead: 'left' }
  const out = Object.fromEntries(TAG_PLAYERS.map((who) => [who, { dx: 0, facing: resting[who], running: false, hop: false }]))
  if (!round || t >= 2 * round.run + TAG_HOLD) return { ...out, tagged: null, by: null }
  const away = (gone) => (gone > 0 ? 'right' : 'left')
  const back = (gone) => (gone > 0 ? 'left' : 'right')
  const legs = [[round.it, round.ran], [round.chased, round.fled]]
  for (const [who, gone] of legs) {
    if (t < round.run) out[who] = { dx: Math.round((gone * t) / round.run), facing: gone === 0 ? out[who].facing : away(gone), running: gone !== 0, hop: false }
    else if (t < round.run + TAG_HOLD) out[who] = { dx: gone, facing: out[who].facing, running: false, hop: false }
    else out[who] = { dx: Math.round((gone * (2 * round.run + TAG_HOLD - t)) / round.run), facing: gone === 0 ? out[who].facing : back(gone), running: gone !== 0, hop: false }
  }
  // Face to face while the star shows, it hopping, the lead on the first tick as the lead hops
  const holding = t >= round.run && t < round.run + TAG_HOLD
  if (holding) {
    out[round.it].facing = round.itLeft ? 'right' : 'left'
    out[round.chased].facing = round.itLeft ? 'left' : 'right'
    out[round.it].hop = round.it === 'lead' ? t === round.run : t - round.run < 4
  }
  return { ...out, tagged: holding ? { who: round.chased, by: round.it } : null, by: round.by }
}

// A ring dance of three: in turn, left to right, the far buddy, the near one, and the lead hop,
// a step of DANCE_STEP ticks each, each turning about as it hops
export function circleAt(stayed) {
  const step = Math.floor(stayed / DANCE_STEP)
  const beat = stayed % DANCE_STEP
  const hopper = TAG_PLAYERS[step % 3]
  const first = { second: 'right', buddy: 'left', lead: 'left' }
  const one = (who, i) => {
    const hops = Math.floor(step / 3) + (step % 3 >= i ? 1 : 0)
    const facing = hops % 2 === 0 ? first[who] : first[who] === 'left' ? 'right' : 'left'
    return { facing, hop: hopper === who && (who === 'lead' ? beat === 0 : beat < 4) }
  }
  return { hopper, beat, ...Object.fromEntries(TAG_PLAYERS.map((who, i) => [who, one(who, i)])) }
}

// A ball passed round a triangle, a pass every KICK_TICKS: the far buddy kicks it up to the near
// one, who heads it on to the lead, who lobs it back over the near one's head to the far one.
// Whose pass it is, how far it has gone, and the ticks since it began.
export function passAt(stayed) {
  const pass = Math.floor(stayed / KICK_TICKS)
  const since = stayed % KICK_TICKS
  return { kicker: TAG_PLAYERS[pass % 3], t: since / KICK_TICKS, since }
}

// The pixel rows a kite takes over the taller one's head: the kite, high on its line, its tug,
// and a gap
const KITE_ROOM = 20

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
const leadLeftmost = () => (S.crew.some((m) => m.outAt !== null) ? leadFloor() : -idleBox(S.mon, S.variant).left)
function moveLead(x, facing) {
  S.x = Math.max(leadLeftmost(), Math.min(homeX(), x))
  S.facing = facing
}

// While it's over: hearts as it gets there, a gift brought, the lead hopping to the game, or
// with the buddy as they celebrate, a comfort leaving once the lead is better, and once it's
// walked back out, it's out of its ball in its row again, the visit told to the play layer
function stepAway(b) {
  const v = S.visitor
  // The second of two over is stepped with the first, and goes back with it
  if (v?.second?.mon === b.name) return
  const width = SPRITES[b.name].width
  const age = v?.buddy === b.name ? S.tick - v.start : null
  const walk = walkInTicks(width, v?.stop ?? 0)
  const over = [b.name, ...(v?.second ? [v.second.mon] : [])]
  // A foe coming sends it back to its row, the visit cut short and nothing paid for it
  if (age !== null && (S.wild || isAsleep() || over.some((name) => isFainted(name) || isHealing(name)))) {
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
    if (['play', 'spar', 'race'].includes(kind)) S.owed.push(...[S.mon, ...over].map((name) => ({ name, happiness: PLAY_HAPPINESS })))
    // One that came with a berry let go meanwhile brought none, and none is told
    if (kind !== 'feed' || v.brought) S.buddyVisits.push({ kind, game: v?.game ?? null, name: b.name, second: v?.second?.mon ?? null, winner: v?.race?.winner ?? null, lead: v?.lead ?? null })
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
    if (v.second) S.hearts.push(...newHearts(v.second.stop, SPRITES[v.second.mon].width, bandRows() * 2 - 6))
    if (v.kind === 'gift') S.buddyVisits.push({ kind: 'brought', name: b.name, item: v.item })
  }
  // The berry it carried over, put down in front of the lead, falling from over its head
  if (v.kind === 'feed' && stayed === FEED_DROP && S.food?.carried) {
    const [lowest, highest] = berrySpan()
    const held = visitBerryAt(v, bandRows())
    S.food = letGo(S.food, Math.max(lowest, Math.min(highest, held.x)), held.top)
    v.brought = true
  }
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
  // Away from home in tag or on the ice, the lead stands or glides, drawn walking only as it runs
  S.leadStill = false
  if (v.tag && leading) {
    const { lead } = tagAt(v.tag, stayed)
    moveLead(v.tag.home + lead.dx, lead.facing)
    S.leadStill = !lead.running
  }
  if (v.slide && leading) {
    const { lead } = slideAt(v.slide, stayed)
    moveLead(v.slide.home + lead.dx, lead.facing)
    S.leadStill = !lead.walking
  }
  if (v.game === 'circle' && leading) S.facing = circleAt(stayed).lead.facing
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
  if (v.tag) return tagAt(v.tag, stayed).lead.hop
  if (v.game === 'circle') return circleAt(stayed).lead.hop
  if (v.game === 'triangle') return passAt(stayed).kicker === 'lead' && passAt(stayed).since === 0
  if (v.game === 'tower') return towerAt(v.tower, stayed).leadHop
  if (v.game === 'slide') return false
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
// A map of pairs, as { 'a+b': n }, with from renamed into, as a mon evolves: of two pairs that
// become one, the higher kept
export function renamedPairs(pairs, from, into) {
  const moved = {}
  for (const [key, n] of Object.entries(pairs)) {
    const to = pairKey(...key.split('+').map((name) => (name === from ? into : name)))
    moved[to] = Math.max(moved[to] ?? 0, n)
  }
  return moved
}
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

// A tower of stones a Rock and a Ground stack in turn, a stone at each turn of KICK_TICKS, the
// Rock one's grey first and the Ground one's brown, the one placing it hopping, till the stone
// that topples it, picked as the visit starts, from TOWER_FALLS[0] to TOWER_FALLS[1]: TIP_FROM
// ticks after it's placed the tower tips over TIP_TICKS toward a side picked then too, and the
// one who didn't place that stone wins, hopping for TOWER_CHEER ticks as a race's winner does.
// A Rock lead places the first stone on its own first turn, the buddy's going by.
const TOWER_FALLS = [4, 6]
const TIP_FROM = 6
const TIP_TICKS = 8
const TOWER_CHEER = 48
function planTower(name) {
  const buddyRock = (MON_TYPES[name] ?? []).includes('Rock') && (MON_TYPES[S.mon] ?? []).includes('Ground')
  const falls = TOWER_FALLS[0] + Math.floor(Math.random() * (TOWER_FALLS[1] - TOWER_FALLS[0] + 1))
  return { tower: { falls, side: Math.random() < 0.5 ? 'left' : 'right', first: buddyRock ? 0 : 1 } }
}
// The tower stayed ticks in: the stones placed, how far it has tipped, 0 standing to 1 lying, who
// wins, and whether the buddy and the lead hop, the lead on a hop's first tick
export function towerAt(tower, stayed) {
  const turn = Math.floor(stayed / KICK_TICKS)
  const since = stayed % KICK_TICKS
  const whose = (k) => (k % 2 === 0 ? 'buddy' : 'lead')
  const last = tower.first + tower.falls - 1
  const fell = last * KICK_TICKS + TIP_FROM
  const cheer = stayed - fell - TIP_TICKS
  const cheering = cheer >= 0 && cheer < TOWER_CHEER
  const winner = whose(last + 1)
  const placing = turn >= tower.first && turn <= last ? whose(turn) : null
  return {
    stones: Math.max(0, Math.min(tower.falls, turn - tower.first + 1)),
    tip: Math.max(0, Math.min(1, (stayed - fell) / TIP_TICKS)),
    winner,
    buddyHop: (placing === 'buddy' && since < 4) || (cheering && winner === 'buddy' && cheer % 12 < 4),
    leadHop: (placing === 'lead' && since === 0) || (cheering && winner === 'lead' && cheer % 12 === 0),
  }
}

// An ice slide over the whole strip, the buddy and the lead sliding on it in turn, SLIDE_TURNS
// turns: the slider glides out to the strip's end behind it, the buddy to its left edge and the
// lead to home, a column every SLIDE_PACE ticks; glides back the other way past its spot till
// SLIDE_SHORT columns short of the other; and walks back to its spot, a column every SLIDE_WALK
// ticks, the other standing, SLIDE_REST ticks between turns. Planned from the strip as the visit
// starts, the stay as long as the turns.
const SLIDE_TURNS = 4
const SLIDE_PACE = 1
const SLIDE_WALK = 2
const SLIDE_SHORT = 2
const SLIDE_REST = 10
function planSlide(stop, own, lead) {
  const home = homeX()
  // How far each goes from its spot, out and over, the lead's left of home
  const buddy = { out: -(stop + own.left), over: Math.max(0, home + lead.left - SLIDE_SHORT - 1 - own.right - stop) }
  const leadLeg = { out: 0, over: Math.min(0, Math.max(leadLeftmost(), stop + own.right + SLIDE_SHORT + 1 - lead.left) - home) }
  let at = 0
  const turns = Array.from({ length: SLIDE_TURNS }, (_, k) => {
    const who = k % 2 === 0 ? 'buddy' : 'lead'
    const turn = { who, start: at }
    at += legTicks({ buddy, lead: leadLeg }[who]).reduce((sum, n) => sum + n, 0) + SLIDE_REST
    return turn
  })
  return { slide: { home, buddy, lead: leadLeg, turns }, stay: at }
}
const legTicks = (leg) => [Math.abs(leg.out) * SLIDE_PACE, Math.abs(leg.over - leg.out) * SLIDE_PACE, Math.abs(leg.over) * SLIDE_WALK]
// Where a slider is t ticks into its turn, from its spot, which way it faces, and whether it
// walks rather than glides; or null once it's back
function slideLeg(leg, t) {
  const [out, over, back] = legTicks(leg)
  const along = (from, to, p) => ({ dx: Math.round(from + (to - from) * p), facing: to > from ? 'right' : 'left' })
  if (t < out) return { ...along(0, leg.out, t / out), walking: false }
  if (t < out + over) return { ...along(leg.out, leg.over, (t - out) / over), walking: false }
  if (t < out + over + back) return { ...along(leg.over, 0, (t - out - over) / back), walking: true }
  return null
}
// The slide stayed ticks in: the buddy's and the lead's offsets from their spots, facing, and
// walking, who slides, and the ticks since its turn began
export function slideAt(slide, stayed) {
  const turn = slide.turns.filter((r) => r.start <= stayed).at(-1)
  const still = { buddy: { dx: 0, facing: 'right', walking: false }, lead: { dx: 0, facing: 'left', walking: false } }
  const moved = turn ? slideLeg(slide[turn.who], stayed - turn.start) : null
  return { ...still, ...(moved ? { [turn.who]: moved } : {}), slider: moved ? turn.who : null, since: turn ? stayed - turn.start : 0 }
}

// A buddy bringing a berry holds it up for FEED_DROP ticks once there, then drops it for the lead
export const FEED_DROP = 10
// Where a buddy over, standing at x, its stop unless given, holds the lead's berry on a strip
// rows tall: the berry's left column and top pixel row, up over both their heads with the rows
// for it, else in front of its body, at its middle
export function visitBerryAt(v, rows, x = v.stop) {
  const own = idleBox(v.mon, v.variant)
  const lead = idleBox(S.mon, S.variant)
  const ground = rows * 2
  const top = ground - SPRITES[v.mon].height
  const heads = Math.min(top + own.top, ground - SPRITES[S.mon].height + lead.top)
  if (heads >= BERRY_SIZE + 2) return { x: x + Math.floor((own.left + own.right) / 2) - BERRY_SIZE / 2, top: heads - BERRY_SIZE - 1 }
  return { x: x + own.right + 1, top: Math.max(0, top + Math.round((own.top + own.bottom) / 2) - BERRY_SIZE / 2) }
}
// Whether a buddy is on its way with a berry, or there with it, so none other is tossed; one
// in its row out of sight, as the pane is left, brings none
export const bringsBerry = () => S.buddies.some((b) => b.play?.kind === 'feed' && (b.play.away || b.shown))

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
