import { autoEvolves, isAuto } from './autopilot.js'
import { DEX, dexCompletedAt, dexKey, dexNumber, inPokedex, isCaught, JOHTO_DEX, tierOf } from './dex.js'
import { difficultyOf } from './difficulty.js'
import { eggWords, waitingWords } from './egg.js'
import { evolutionsOf, itemsFor, ownWaysOf, preEvolutionOf } from './evolutions.js'
import { hpLine } from './hp.js'
import { levelAt, MAX_LEVEL, xpAt } from './levels.js'
import { iconsFor, statNow } from './meters.js'
import { COZY_SETTINGS, currentMode } from './modes.js'
import { andList, displayName, orList, withArticle } from './names.js'
import {
  conditionOf, downReply, EVOLVE_FRIENDSHIP, favoriteBerryOf, FRIENDSHIP_MAX, friendshipLine, friendshipOf, friendshipWords, fullNameOf, goneLine, levelOf,
  nameOf, ownsKind, readyToEvolve, recordXp, ribbonsAt, ribbonTitle, stoneButtonLevel, togetherOf, tricksOf, xpOf,
} from './records.js'
import { placeByName, placeOfKey } from './routes.js'
import { MONS } from './sprites.js'
import { S } from './state.js'
import { hasRunAway, inBox, isDead, isFainted, isGone, isGuest } from './status.js'
import { errandLines, ERRANDS, FOSSILS } from './errands.js'
import { lockedAt } from './trainerlevel.js'
import { inTerminal } from './surface.js'
import { goldSilver } from './johto.js'
import { itemName, t } from './i18n.js'
import { caughtShiny, hasGlyph, isFull, lettersCaught, panelLetters, panelOpen, PANELS, reportGlyphs, signsOpen } from './unown.js'
import { fullDate, pad2, shortDate } from './dates.js'
import { ITEMS, itemUse } from './items.js'
import { errandsAhead, storyAhead } from './ahead.js'
import { BALLS, isBallName, keyItemsComing, keyItemsHeld, MASTER_BALL } from './keyitems.js'
import { FRIEND_BALL_FRIENDSHIP, KURT_BALL_NAMES } from './apricorns.js'
import { lootLines } from './story.js'
import { rodText } from './fishing.js'

// The replies that tell you things: stats, the box, the Pokédex, the Bag, and help

// The time of day an evolution waits for, like " by night", or nothing for any time
const byTime = (time) => (time ? t(' by {time}', { time }) : '')

// How one entry evolves the mon, like "Jolteon with a Thunder Stone" or "Espeon with high
// friendship by day"
export function evolutionText(entry) {
  const into = displayName(entry.into)
  if (entry.trade && entry.item) return t('{into} by trade holding {anItem}', { into, anItem: withArticle(entry.item), item: entry.item })
  if (entry.item) return t('{into} with a {item}', { into, item: entry.item })
  if (entry.friendship) return t('{into} with high friendship', { into }) + byTime(entry.time)
  return entry.trade ? t('{into} by trade', { into }) : t('{into} at Lv. {level}', { into, level: entry.level }) + byTime(entry.time) + (entry.balanced ? t(', one in three') : '')
}

// The mon's name and level, then a row for each thing about it, its label padded so the
// values line up, like:
// Pikachu, Lv. 12
//   XP          1820, 377 to Lv. 13
//   Evolution   Can become Raichu with a Thunder Stone
//   Food        50%
// daycare is the Day Care pair getting along, if any.
const STATS_LABEL_WIDTH = 12
export const statsRow = (label, value) => '  ' + label.padEnd(STATS_LABEL_WIDTH) + value
export function statsText(pets, feeds, daycare = null) {
  if (isGone(S.mon)) return goneLine(S.mon) + t(' /pokemon <mon> picks another.')
  const level = levelOf(S.mon)
  const next = level < MAX_LEVEL ? t(', {xp} to Lv. {level}', { xp: xpAt(level + 1) - xpOf(S.mon), level: level + 1 }) : ''
  const evolutions = ownWaysOf(S.mon, S.stats[S.mon])
  const ready = readyToEvolve()
  const becomes = ready
    ? t('Ready to evolve into {into}. /pokemon evolve lets it', { into: displayName(ready) })
    : evolutions.length > 0 ? t('Can become {list}', { list: orList(evolutions.map(evolutionHeld)) }) : null
  const meters = S.needsOn
    ? [statsRow(t('Food'), Math.round(statNow(S.mon, 'food')) + '%'), statsRow(t('Happiness'), Math.round(statNow(S.mon, 'happiness')) + '%')]
    : [statsRow(t('Needs'), t('Off'))]
  return [
    fullNameOf(S.mon) + ', Lv. ' + level,
    statsRow('HP', hpLine(S.mon).slice('HP '.length)),
    statsRow('XP', xpOf(S.mon) + next),
    becomes && statsRow(t('Evolution'), becomes),
    isFainted(S.mon) && statsRow(t('Status'), downReply().text),
    ...meters,
    statsRow(t('Friendship'), friendshipOf(S.mon) + '/' + FRIENDSHIP_MAX + ', ' + t(friendshipWords(S.mon))),
    tricksOf(S.mon).length > 0 && statsRow(t('Tricks'), andList(tricksOf(S.mon).map((trick) => t('the {trick}', { trick: t(trick) })))),
    S.stats[S.mon]?.lovesBerry === favoriteBerryOf(S.mon) && statsRow(t('Favorite'), berryTitle(favoriteBerryOf(S.mon))),
    tirednessLine() && statsRow(t('Context'), tirednessLine()),
    S.restedTurns > 0 && statsRow(t('Rested'), t('Half again the XP for {turns}', moreTurns(S.restedTurns))),
    S.luckyTurns > 0 && statsRow('Lucky Egg', luckyText()),
    S.sootheTurns > 0 && statsRow('Soothe Bell', sootheText()),
    S.stats[S.mon]?.everstone && statsRow(t('Holds'), t("An Everstone, so it won't evolve")),
    S.egg && statsRow(t('Egg'), eggText()),
    daycare && statsRow('Day Care', t('{mons} are getting along', { mons: andList(daycare) })),
    statsRow(t('Care'), t('{pets} pets, {feeds} feeds', { pets, feeds })),
  ].filter(Boolean).join('\n')
}

// How tired the session's context leaves the mon, as fatigue.js tires it, like "Sleepy,
// context 77% full", or null until the context is read
const TIREDNESS_WORDS = ['Wide awake', 'Sleepy', 'Very sleepy', 'Dozing off']
// The turns a bonus has left, as t's vars: the words, like "7 more turns", and the count
const moreTurns = (n) => ({ turns: plural(n, 'more turn'), n })
// The XP bonus left from a compact, like "Rested: half again the XP for 7 more turns"
const restedLine = () => (S.restedTurns > 0 ? t('Rested: half again the XP for {turns}', moreTurns(S.restedTurns)) : null)
// What a Lucky Egg or a Soothe Bell used still does, and the card's line for each while it
// works, which Cozy mode, setting items aside, pauses
const luckyText = () => t('Double the XP for {turns}', moreTurns(S.luckyTurns))
const sootheText = () => t('Double the friendship for {turns}', moreTurns(S.sootheTurns))
const boostLines = () => (S.cozy ? [] : [S.luckyTurns > 0 && '🥚 Lucky Egg: ' + luckyText(), S.sootheTurns > 0 && '🔔 Soothe Bell: ' + sootheText()])
const tirednessLine = (step = 1) =>
  S.contextPercent === null ? null : t('{tired}, context {percent}% full', { tired: t(TIREDNESS_WORDS[S.tiredness]), percent: (step > 1 ? '~' : '') + Math.round(S.contextPercent / step) * step })
// The card on the desktop is drawn by a Client, drawn again each time its lines change, so it
// tells the context to the nearest CARD_CONTEXT_STEP percent
export const CARD_CONTEXT_STEP = 10

// The Egg carried, in words that never tell what's inside, and the Eggs waiting in line behind
// it, like "It moves around inside sometimes. 1 more Egg is waiting."
const eggText = () => eggWords(S.egg, S.hatching)
const eggLine = () => t('Egg: {words}', { words: eggText() })

// The card the desktop shows while the pointer is over a mon, like ["Pikachu, Lv. 12",
// "377 XP to Lv. 13", "Can become Raichu with a Thunder Stone", "Friendship 82/255, wary of you"];
// with final false, a mon fully evolved has no evolution line, as the pointer's card keeps narrow
export function monCard(name, bag = null, { final = true } = {}) {
  const level = levelOf(name)
  const next = level < MAX_LEVEL ? t('{xp} XP to Lv. {level}', { xp: xpAt(level + 1) - xpOf(name), level: level + 1 }) : t('Top level')
  // The Egg's row says how it's doing, so the card does only while the Egg sits in the scene
  const own = name === S.mon ? [S.egg && !S.eggInRow ? eggLine() : null, tirednessLine(CARD_CONTEXT_STEP), restedLine(), ...boostLines()].filter(Boolean) : []
  const traded = typeof S.stats[name]?.traded?.from === 'string' ? [t('Came in a trade from {from}', { from: S.stats[name].traded.from })] : []
  const evolution = final || evolutionsOf(name).length > 0 ? [evolutionLine(name, bag)] : []
  return [fullNameOf(name) + ', Lv. ' + level, hpLine(name), next, ...evolution, friendshipLine(name), ...traded, ...own]
}

// A mon's card cut to who it is: its name and level, and its friendship, as the Ranch shows it
// under the pointer
export const shortCard = (name) => [fullNameOf(name) + ', Lv. ' + levelOf(name), friendshipLine(name)]

// A mon's kind and the kinds it evolved from, like ['blastoise', 'wartortle', 'squirtle']
function lineOf(name) {
  const keys = []
  for (let key = dexKey(name); key; key = preEvolutionOf(key)) keys.push(key)
  return keys
}

// When you met the mon: as its record keeps it, or, for one met before that was kept, its
// trade, else the first catch of its kind or of a kind it evolved from, as the Pokédex has
// it. One whose first catch evolved into a mon still in the box was caught again later, so
// it takes the last catch of its kind
export function metAt(name, dex) {
  const record = S.stats[name]
  if (typeof record?.met === 'number') return record.met
  if (typeof record?.traded?.at === 'number') return record.traded.at
  const key = dexKey(name)
  const caughtAgain = Object.keys(S.stats).some((other) => other !== name && !isGone(other) && lineOf(other).slice(1).includes(key))
  if (caughtAgain && typeof dex?.[key]?.lastCaught === 'number') return dex[key].lastCaught
  const caught = lineOf(name).map((kind) => dex?.[kind]?.caught).filter((at) => typeof at === 'number')
  return caught.length > 0 ? Math.min(...caught) : null
}

// The Box card's diary of a mon, like ["Met on Sep 3, 2026", "Together: 41 h of work over
// 23 days, 212 turns", "Favorite place: 🌲 Viridian Forest", "🎀 Work Ribbon", "Caught in a
// Moon Ball"], its time counted from the turns it was on show or a buddy for, and its ball unless
// asked not to, as the Box tells it by the name. Cozy mode leaves the place and the ribbons out.
export function diaryLines(name, dex, { ball = true } = {}) {
  const met = metAt(name, dex)
  const together = togetherOf(name)
  const ribbons = together && !S.cozy ? ribbonsAt(together.ms).map(ribbonTitle) : []
  const [favorite] = Object.entries(together?.places ?? {}).filter(([key, ms]) => placeOfKey(key) && Number.isFinite(ms)).sort((a, b) => b[1] - a[1])
  const place = favorite && !S.cozy ? placeOfKey(favorite[0]) : null
  return [
    met === null ? null : t('Met on {date}, {year}', { date: shortDate([new Date(met).getMonth() + 1, new Date(met).getDate()]), year: new Date(met).getFullYear() }),
    together?.turns > 0
      ? t('Together: {hours} of work over {days}, {turns}', { hours: hours(together.ms), days: plural(together.days, 'day'), turns: plural(together.turns, 'turn'), dayCount: together.days, turnCount: together.turns })
      : null,
    place ? t('Favorite place: {place}', { place: place.icon + ' ' + place.name }) : null,
    ribbons.length > 0 ? '🎀 ' + ribbons.join(', ') : null,
    ball ? caughtLine(name) : null,
  ].filter(Boolean)
}

// The ball noted on a mon's record, or null with none, as from before mons kept theirs, or one a
// broken save holds that is no ball's name
export const notedBall = (record) => (isBallName(record?.ball) ? record.ball : null)
// The balls a mon keeps once caught in one, from 1.4.7: Kurt's and the Master Ball, which a later
// catch of its kind never replaces, party or not
export const PRIZED_BALLS = [...KURT_BALL_NAMES, MASTER_BALL.name]
// Whether a mon's ball may still rise to a prized one, from 1.4.8: while it's in a plain ball, or
// none noted, and never joined the party, its ball kept; never a guest's, nor a lost or runaway mon's
export const ballMayRise = (record) => Boolean(record) && !record.ballKept && !record.guest && !record.dead && !record.ranAway && !PRIZED_BALLS.includes(record.ball)
// A record caught again in a ball, or meeting another's record of its kind as it evolves, from
// 1.4.8: risen to it while it's prized and the record's ball may rise, the Friend Ball's mon a friend
// at once as on a first catch; else as it is, a plain ball never taking another's place
export function withBallRisen(record, ball) {
  if (!PRIZED_BALLS.includes(ball) || !ballMayRise(record)) return record
  return { ...record, ball, ...(ball === 'Friend Ball' ? { friendship: Math.max(record.friendship ?? 0, FRIEND_BALL_FRIENDSHIP) } : {}) }
}
// The ball a mon was caught in, one with none noted a Poké Ball, the one its party ball shows, from
// 1.4.5; none for a guest, nor for a grave, its record given up with its ball
export const shownBall = (name) => (S.stats[name]?.guest || S.stats[name]?.dead ? null : notedBall(S.stats[name]) ?? BALLS[0].name)
// That ball in words
export function caughtLine(name) {
  const ball = shownBall(name)
  return ball ? t('Caught in {a} {ball}', { a: ball === 'Ultra Ball' ? 'an' : 'a', ball: itemName(ball) }) : null
}

// An evolution in words, one into a kind your box holds already, which it can't take, marked
const heldWords = (mon) => t(hasRunAway(mon) ? 'yours ran away' : 'you have one already')
const evolutionHeld = (e) => evolutionText(e) + (ownsKind(e.into) ? ' (' + heldWords(e.into) + ')' : '')

// How far the mon is from evolving: a level's levels to go, a friendship's points of those it
// needs, a stone's or a trade's item, whether the bag given holds one, and the level its Evolve
// button shows from: two ways, as Slowpoke's, each told so, and more, as Eevee's, listed
const WAYS_TOLD = 2
export function evolutionLine(name, bag = null) {
  const evolutions = ownWaysOf(name, S.stats[name])
  if (evolutions.length === 0) return t('Fully evolved')
  if (S.stats[name]?.everstone && !S.cozy) return t("Holds an Everstone, so it won't evolve")
  if (evolutions.length > WAYS_TOLD) return t('Can become {list}', { list: orList(evolutions.map(evolutionHeld)) })
  return evolutions.map((entry) => wayLine(name, entry, bag)).join(' · ')
}

// How far the mon is from one way of evolving
function wayLine(name, entry, bag) {
  const into = displayName(entry.into)
  if (ownsKind(entry.into)) return t('Would evolve into {into}, but {held}', { into, held: heldWords(entry.into) })
  const when = byTime(entry.time)
  if (entry.level) {
    const left = entry.level - levelOf(name)
    return (left <= 0 ? t('Ready to evolve into {into}', { into }) : t('Evolves into {into} in {levels}', { into, levels: plural(left, 'level'), n: left })) + when
  }
  if (entry.friendship) {
    const friendship = friendshipOf(name)
    const said = friendship >= EVOLVE_FRIENDSHIP ? t('Ready to evolve into {into}', { into }) : t('Evolves into {into} at friendship {need}: {now}/{need}', { into, need: EVOLVE_FRIENDSHIP, now: friendship })
    return said + when
  }
  const [item, other] = itemsFor(entry)
  const button = levelOf(name) < stoneButtonLevel(name) ? t(', its button from Lv. {level}', { level: stoneButtonLevel(name) }) : ''
  const cozy = other ? t(', no {item} or {other} needed in Cozy mode', { item, other }) : t(', no {item} needed in Cozy mode', { item })
  const needed = other ? t(' with {anItem} and {another}', { anItem: withArticle(item), item, another: withArticle(other), other }) : t(' with a {item}', { item })
  return t('Evolves into {into}', { into }) + (S.cozy ? cozy : needed + (bag ? heldInBag(itemsFor(entry), bag) : '')) + button
}

// Whether the bag holds the items an evolution spends, like " (one in your Bag)"
function heldInBag(items, bag) {
  const missing = items.filter((item) => !bag[item])
  if (missing.length === 0) return t(items.length > 1 ? ' (both in your Bag)' : ' (one in your Bag)')
  return missing.length === items.length ? t(' (none in your Bag yet)') : t(' (no {item} in your Bag yet)', { item: missing[0] })
}

// Every mon with a saved record, one a line, like "Charizard ◓, Lv. 36 ●●●○○ ♥♥♥♡♡ (active)",
// highest level first, where ◓ marks a mon caught in the wild. A record caught since carries
// caught, and one saved before that counts as caught when its species is in the dex.
export function boxText(dex = {}) {
  const raised = Object.keys(S.stats).filter((name) => MONS.includes(name) && inBox(name) && !isDead(name))
  if (raised.length === 0 && isGuest(S.mon)) return t('Your box is empty, {name} on show as a guest. Catch a wild mon to start filling it.', { name: displayName(S.mon) })
  if (raised.length === 0) return t('Your box is empty. Pet or feed {name}, or finish a turn, to start raising it.', { name: displayName(S.mon) })
  const caught = (name) => Boolean(S.stats[name].caught || isCaught(dex[dexKey(name)]))
  raised.sort((a, b) => levelOf(b) - levelOf(a) || displayName(a).localeCompare(displayName(b)) || a.localeCompare(b))
  const lines = raised.map((name) => {
    const meters = S.needsOn && !hasRunAway(name) ? ' ' + iconsFor('food', name).trimEnd() + ' ' + iconsFor('happiness', name).trimEnd() : ''
    const tags = [name === S.mon && !hasRunAway(name) ? t('active') : null, conditionOf(name)].filter(Boolean)
    return fullNameOf(name) + (caught(name) ? ' ◓' : '') + ', Lv. ' + levelOf(name) + meters + (tags.length > 0 ? ' (' + tags.join(', ') + ')' : '')
  })
  const count = t(raised.length === 1 ? '{n} mon in your box:' : '{n} mons in your box:', { n: raised.length })
  const alone = raised.length === 1 && raised[0] === S.mon ? '\n' + t('Only {name} so far. /pokemon <mon> picks another.', { name: nameOf(S.mon) }) : ''
  return count + '\n' + lines.join('\n') + alone
}

const dexLabel = (key) => '#' + String(dexNumber(key)).padStart(3, '0') + ' ' + displayName(key)

// † marks a species lost for good until a new one is caught, and a mon that ran away says so
const LOST_MARK = ' †'
function dexMark(key) {
  const own = Object.keys(S.stats).filter((name) => dexKey(name) === key && inBox(name))
  if (own.some(isDead)) return LOST_MARK
  return own.some(hasRunAway) ? t(' (ran away)') : ''
}

// The graveyard as saved, a list of { mon, level, nickname?, at }, like
// "Rest well: Spoon (Abra), Lv. 35, on 2026-10-10."
function graveyardText(graveyard) {
  if (!Array.isArray(graveyard) || graveyard.length === 0) return ''
  const lines = graveyard.map((g) =>
    t('{mon}, Lv. {level}, on {date}', { mon: g.nickname ? g.nickname + ' (' + displayName(g.mon) + ')' : displayName(g.mon), level: g.level, date: fullDate(new Date(g.at)) }),
  )
  return '\n' + t('Rest well: {list}.', { list: lines.join('; ') })
}

// The Unown Report's panels as the riddle they are, as /pokemon dex unown and the Pokédex tell
// them: one whose mon is caught awake, named with its letters; before, a clue to the mon carved on
// it, plainer as you come closer, its fossil in your Bag, the mon it grows from caught, another
// ancient mon caught, or Ho-Oh seen in your Pokédex. The clues know your Bag and the kinds seen.
const PANEL_CLUES = {
  kabuto: { icon: '🪨', clue: 'A small Pokémon under a dome-shaped shell, as if from ancient seas.', near: 'That dome... just like your Dome Fossil! The Cinnabar Lab could bring it back to life.' },
  omastar: { icon: '🌀', young: 'omanyte', clue: 'A great spiral shell with many tentacles, from the floor of an ancient sea.', near: 'That spiral... just like your Helix Fossil! The Cinnabar Lab could bring it back to life, and in time it might grow into this one.', grown: 'Your Omanyte has that spiral shell, only smaller. Raised well, it might grow into the one carved here.' },
  aerodactyl: { icon: '🦴', clue: 'A winged hunter with sharp fangs, from the days when reptiles ruled the sky.', near: 'That amber... just like your Old Amber! The Cinnabar Lab could bring back what is inside.' },
  hooh: { icon: '🌈', clue: 'A great bird in rainbow colors. Not Articuno, Zapdos, or Moltres... A legend of Johto, maybe?', seen: "Why, it's the rainbow bird in your Pokédex: Ho-Oh!" },
}
export const ANCIENT = Object.values(FOSSILS)
const fossilOf = (mon) => Object.keys(FOSSILS).find((fossil) => FOSSILS[fossil] === mon)
export function panelWords(panel, { bag = {}, seen = [] } = {}) {
  if (panelOpen(panel)) return '✨ ' + t('{mon} panel awake: letters {from} to {to}', { mon: displayName(panel.mon), from: panel.from.toUpperCase(), to: panel.to.toUpperCase() })
  const { icon, clue, near, young, grown, seen: known } = PANEL_CLUES[panel.mon]
  if (S.cozy && panel.cozyByLetters) return icon + ' ' + t('In Cozy mode this panel wakes once every other letter is caught.')
  const fossil = fossilOf(young ?? panel.mon)
  const kin = ANCIENT.find((mon) => mon !== panel.mon && mon !== young && S.caughtKinds.includes(mon))
  if (young && S.caughtKinds.includes(young)) return icon + ' ' + t(grown)
  if (fossil && bag[fossil] > 0) return icon + ' ' + t(near)
  if (fossil && kin) return icon + ' ' + t('Another ancient Pokémon, like your {mon}. Look for what is left of it.', { mon: displayName(kin) })
  if (known && seen.includes(panel.mon)) return icon + ' ' + t(known)
  return icon + ' ' + t(clue)
}
// The Unown Report: the letters caught, a dot for each still to catch, ! and ? once in reach, the
// panels, and the letter shown
export function unownText(report, clues) {
  const groups = [...PANELS.map(panelLetters), signsOpen(report)].filter((group) => group.length > 0)
  const letters = groups.map((group) => group.map((letter) => (hasGlyph(report, letter) ? letter.toUpperCase() + (caughtShiny(report, letter) ? '✨' : '') : '·')).join(' ')).join('   ')
  return [
    t('Unown Report: {n} of {total} letters', { n: lettersCaught(report), total: reportGlyphs(report).length }) + (isFull(report) ? ' ✓' : ''),
    letters,
    ...PANELS.map((panel) => panelWords(panel, clues)),
    t('Your Unown shows {letter}. /pokemon unown <letter> shows another you caught.', { letter: report.shown.toUpperCase() }),
  ].join('\n')
}

// The Pokédex as saved, { [dexKey]: { seen, caught?, shiny? } }, where shiny marks a shiny
// catch. The whole dex is a count, the caught mons in dex order, and the ones only seen.
// One mon is its number, tier, and status. Once Johto opens, Johto's kinds count on a line of
// their own, with Professor Elm's diploma, and are listed after Kanto's.
export function dexText(dex, wanted, graveyard) {
  const met = (key) => dex[key] && typeof dex[key] === 'object'
  const entries = [...DEX, ...JOHTO_DEX].filter((key) => inPokedex(key) && met(key))
  if (wanted) {
    if (!MONS.includes(wanted)) return t('Unknown mon "{mon}". See /pokemon list for every mon.', { mon: wanted })
    const key = dexKey(wanted)
    if (!inPokedex(key)) return t("{name} isn't in the Pokédex. Only gen 1 mons appear in the wild.", { name: displayName(wanted) })
    const entry = dex[key] && typeof dex[key] === 'object' ? dex[key] : null
    const status = isCaught(entry) ? t('Caught ◓') + (entry.shiny ? ' ✦' : '') + '.' : t(entry ? 'Seen, not caught yet.' : 'Not seen yet.')
    const mark = dexMark(key)
    const lost = mark === LOST_MARK ? t(' Gone for good †. Catch a new one to raise it again.') : mark ? t(' Ran away. It may turn up in the wild.') : ''
    const report = key === 'unown' && lettersCaught(S.unown) > 0 ? '\n' + unownText(S.unown, { bag: S.bagRead?.bag ?? {}, seen: Object.keys(dex) }) : ''
    return dexLabel(key) + ', ' + t(tierOf(key)) + '. ' + status + lost + report
  }
  const caught = entries.filter((key) => isCaught(dex[key]))
  const seen = entries.filter((key) => !isCaught(dex[key]))
  const diploma = diplomaLine(dex)
  const kanto = DEX.filter(met)
  const shiny = kanto.filter((key) => isCaught(dex[key]) && dex[key].shiny).length
  const head = t('Pokédex: seen {seen}, caught {caught} of {total}', { seen: kanto.length, caught: kanto.filter((key) => isCaught(dex[key])).length, total: DEX.length }) + (shiny ? ' (' + shiny + ' shiny)' : '') + '.' + (diploma ? '\n🎓 ' + diploma : '') + johtoHead(dex, met)
  const rest = graveyardText(graveyard)
  if (entries.length === 0) return head + t(' No wild mons met yet.') + rest
  const lines = caught.map((key) => dexLabel(key) + ' ◓' + (dex[key].shiny ? ' ✦' : '') + dexMark(key))
  if (seen.length > 0) lines.push(t('Seen: {list}', { list: seen.map((key) => displayName(key) + dexMark(key)).join(', ') }))
  return head + '\n' + lines.join('\n') + rest
}

// Johto's count, and Professor Elm's diploma, as a line under Kanto's once Johto opens
function johtoHead(dex, met) {
  if (!goldSilver()) return ''
  const johto = JOHTO_DEX.filter(met)
  const diploma = diplomaLine(dex, 'johto')
  return '\n' + t('Johto: seen {seen}, caught {caught} of {total}.', { seen: johto.length, caught: johto.filter((key) => isCaught(dex[key])).length, total: JOHTO_DEX.length }) + (diploma ? '\n🎓 ' + diploma : '')
}

// Professor Oak's diploma for the Kanto Pokédex completed, or Professor Elm's for Johto's, with
// the day it was, or null while it isn't
const DIPLOMAS = {
  kanto: 'Professor Oak certifies that you caught all {n} kinds of the Kanto Pokédex, completing it on {date}, {year}.',
  johto: 'Professor Elm certifies that you caught all {n} kinds of the Johto Pokédex, completing it on {date}, {year}.',
}
export function diplomaLine(dex, region = 'kanto') {
  const keys = region === 'kanto' ? DEX : JOHTO_DEX
  const at = dexCompletedAt(dex, keys)
  if (at === null) return null
  const day = new Date(at)
  return t(DIPLOMAS[region], { n: keys.length, date: shortDate([day.getMonth() + 1, day.getDate()]), year: day.getFullYear() })
}

// Like "1 turn" or "3 turns"
// A count as an ordinal, like "1st", "2nd", "11th", or "23rd"
export const ordinal = (n) => n + (Math.floor(n / 10) % 10 === 1 ? 'th' : (['st', 'nd', 'rd'][(n % 10) - 1] ?? 'th'))
export const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's')
// Like "41 h", "35 min", or "under a minute"
export const hours = (ms) => (ms >= 3600000 ? Math.round(ms / 3600000) + ' h' : ms > 0 && ms < 30000 ? t('under a minute') : Math.round(ms / 60000) + ' min')
const localStamp = (at) => {
  const d = new Date(at)
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}

// A mon's whole Pokédex entry, as the Pokédex pane shows it: its dex line, when it was first
// seen, first and last caught, how many times, and the level of each of its kind in the box
export function dexEntryLines(dex, key) {
  const entry = dex[key] && typeof dex[key] === 'object' ? dex[key] : null
  if (!entry) return ['#' + String(dexNumber(key)).padStart(3, '0') + ' ???. ' + t('Not seen yet.')]
  const lines = [dexText(dex, key)]
  const met = placeByName(entry.at) ? entry.at : null
  if (typeof entry.seen === 'number') {
    lines.push(met ? t('First seen {at}, at {place}', { at: localStamp(entry.seen), place: met }) : t('First seen {at}', { at: localStamp(entry.seen) }))
  }
  if (isCaught(entry)) {
    lines.push(t('First caught {at}', { at: localStamp(entry.caught) }))
    if (typeof entry.lastCaught === 'number' && entry.lastCaught !== entry.caught) lines.push(t('Last caught {at}', { at: localStamp(entry.lastCaught) }))
    // Catches made before they were counted leave only the first one known
    lines.push(entry.catches === undefined ? t('Caught at least once') : t(entry.catches === 1 ? 'Caught {n} time' : 'Caught {n} times', { n: entry.catches }))
    if (typeof entry.story === 'string') lines.push(entry.story)
  }
  const raised = Object.keys(S.stats).filter((name) => dexKey(name) === key && inBox(name) && !isGone(name))
  if (raised.length > 0) lines.push(t('In your box: {list}', { list: raised.map((name) => fullNameOf(name) + ', Lv. ' + levelOf(name)).join('; ') }))
  return lines
}

// A backup as its slot, when it was made, and the mon it shows, like
// "recent-3, 2026-10-27 18:40: Spoon (Abra) Lv. 35, 12 mons"
export function backupLine({ slot, at, data }) {
  const stats = data.stats && typeof data.stats === 'object' ? data.stats : {}
  const record = stats[data.mon]
  const mon = typeof data.mon === 'string' ? (record?.nickname ? record.nickname + ' (' + displayName(data.mon) + ')' : displayName(data.mon)) : t('no mon')
  const level = MONS.includes(data.mon) ? ' Lv. ' + levelAt(recordXp(data.mon, record)) : ''
  const mons = Object.values(stats).filter((r) => r && typeof r === 'object' && !r.dead && !r.guest).length
  return slot + ', ' + localStamp(at) + ': ' + mon + level + ', ' + t(mons === 1 ? '{n} mon' : '{n} mons', { n: mons })
}

// /pokemon restore with no backup named lists them all, newest first
export function backupsText(dir, slots) {
  if (!dir) return t('No home folder to keep backups in.')
  if (slots.length === 0) return t('No backups in {dir} yet. /pokemon backup makes one.', { dir })
  const restoring = t('/pokemon restore <backup> brings one back, like /pokemon restore {slot}. The save as it stands is backed up first.', { slot: slots[0].slot })
  return t('Backups in {dir}, newest first:', { dir }) + '\n' + slots.map(backupLine).join('\n') + '\n' + restoring
}

// Every option with what it does, in groups for /pokemon help. A setting's third field
// reads its current value.
const onOff = (on) => (on ? 'on' : 'off')
export const HELP = [
  ['Your mon', [
    ['<mon>', 'Show a mon, like /pokemon charmander'],
    ['default', 'Show its default colors'],
    ['shiny', 'Show its shiny colors'],
    ['choose', 'Choose your partner as a save with no mon starts: Bulbasaur, Charmander, or Squirtle in Trainer mode, any gen 1 mon in Free or Cozy mode'],
    ['pet', 'Pet it'],
    ['feed', 'Toss it a berry, the middle dropped to any buddies out'],
    ['sleep', 'Tuck it in, or wake it'],
    ['stats', 'Its level, XP, evolution, meters, and friendship, and once found its favorite berry and tricks'],
    ['nickname <name>', 'Nickname it, up to 12 characters'],
    ['buddy <mon>|off', "Show a mon of Lv. 30+ beside yours, taking one of the party's places; off [mon] puts one or all away"],
    ['center', 'Take the mon on show to a Pokémon Center to get its HP back; how long it takes goes by the difficulty'],
    ['revive [mon]', 'Take a fainted mon to a Pokémon Center'],
    ['joy [mon|auto|none|list]', "Nurse Joy's helpers at the Pokémon Center: auto has your healing mons from the Box, out of your party, take turns helping her, a mon named or manual picks one by hand, and none does without; while one helps, a mon you take to the Center is back sooner and every other job's helpers rest sooner; list shows the register of healers, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it"],
    ['dojo [mon|auto|none|train]', "The dojo by the gym: auto has your Fighting mons from the Box, out of your party, take turns sparring, a mon named or manual picks one by hand, and none does without; while one spars, a mon of your Box, the lowest level first or the one train and a mon picks (train alone tells which, train auto goes back to the lowest), grows a little with each of your turns, never as far as evolving nor past your mon on show's level; list shows the register of sparring partners, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it"],
    ['evolve [mon]', 'Evolve with a stone, a trade, or high friendship, or pick what Eevee becomes'],
    ['stop', 'Cancel an evolution'],
  ]],
  ['Battles and gyms', [
    ['attack [move]', 'Use a random move, or the one named'],
    ['moves [mon]', 'List its moves, or another mon\'s'],
    ['catch', 'Throw your ball at the wild mon: a Poké Ball, a Great or Ultra Ball as the badges bring them'],
    ['run', 'Send the wild mon away, or give up a gym battle'],
    ['gym', "Challenge the next gym's leader, once one of your mons is strong enough, after eight badges the Elite Four, and while you sail the Orange Islands the island's trial; types matter"],
    ['gyms', 'Your gym badges, and the next gym. On the desktop it also opens the Gyms tab'],
    ['rematch [name]', 'From Trainer Lv. 10, a rematch with a leader you beat, once a day each, for an item'],
    ['tower [leave]', 'From Trainer Lv. 10, the Battle Tower: battle after battle till one is lost; leave ends the run'],
  ]],
  ['Your collection', [
    ['box', "Every mon you've raised"],
    ['dex [mon]', "The wild mons you've seen and caught. On the desktop it also opens the Pokédex as a grid"],
    ['unown <letter>', 'Your Unown shows a letter you caught; /pokemon dex unown lists the Unown Report, every letter from the Ruins of Alph'],
    ['unown read [name]', "Professor Elm's weekly riddle, a Pokémon's name spelled in Unown: with a name, your reading of it; with none, the riddle"],
    ['radio', 'Tune in to the strange radio signal while it lasts, a quarter of an hour or longer with a reader at the Ruins, and a wild Unown comes'],
    ['dig [mon|auto|none|list]', 'The dig site at the Ruins of Alph: how far to the next find, and what it found; auto has your Ground or Rock mons from the Box, out of your party, take turns helping, a mon named or manual picks one by hand, and none digs alone; list shows the register of diggers, with the gifts and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it'],
    ['reader [mon|auto|none|list]', 'The reader at the Ruins of Alph: auto has your Psychic mons from the Box, out of your party, take turns reading with you, a mon named or manual picks one by hand, and none does without; list shows the register of readers, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it'],
    ['courier [mon|auto|none|list]', "The couriers in your room: auto has your Flying mons from the Box, out of your party, take turns flying errands for you, a mon named or manual picks one by hand, and none does without; list shows the register of couriers, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it; scout and a mon sends a Sky courier once a day for a mon of today's place you name, the next wild mon to come"],
    ['research [mon]', "A kind's research tasks in the Pokédex, each counted as it happens, 15 points making it researched with a ★; with no mon named, how far your research is"],
    ['map', "Kanto's places, a new one each day of work: today's, whose wild mons come more often and whose scenery the band shows, and each one's mons caught"],
    ['photo', 'A photo of the scene as it is now, saved as a page under ~/.claude/pokemon-photos and opened'],
    ['back', 'From a day in the past, go back to today with Celebi once it offers'],
    ['travel <place>|back', "Fast Travel for the day to a place you've worked a day at, once one holds something for you; back returns"],
    ['travel stay <place>', "Once you've set off for Johto, takes the journey back to the other region for good, from a place you've worked a day at there"],
    ['johto [go|intro|<mon>]', "With the S.S. Aqua Ticket, go sets off for Johto on the S.S. Aqua; there, picks Professor Elm's starter; intro tells what Johto brings, and on the desktop opens its tab"],
    ['party', 'Your party of 5, who come out for subagents: party add, remove, up, or down <mon> changes it, party auto fills it, party picked shows it, and party assign <agent> <mon> or unassign <agent> pairs one with an agent'],
    ['favorite [mon]', 'Pick your Card partner, the mon your Trainer Card shows'],
    ['card [name]', 'Save your Trainer Card as a page, under your name if given; card simple the simple one, card png a picture; card theme red|blue|yellow|gold|default colors its frame'],
    ['trade <mon>|import <code>', 'Trade a mon away as a code to send a friend, or bring one in from a code; a mon that evolves by trade does as it arrives'],
    ['release <mon>', 'Release a mon, so it starts over'],
    ['release undo [mon]', 'List the mons released in the last week, or bring one back as it was'],
    ['list', 'List every mon name'],
    ['new <mon>', 'Fetch a mon from gen 2 to 5, or new random, new gen3'],
  ]],
  ['Items, Eggs, and events', [
    ['bag', 'Your items: stones, Rare Candy, and the rest; on the desktop the Bag tab, where a click on one tells what it does and uses it on a mon'],
    ['use <item> [mon]', 'Use an item from the bag, on the mon on show unless you name another'],
    ['garden [role [mon|auto|list]]', "Your berry garden: each tool call that works waters its plots and its Apricorn trees, and ripe berries go to the Bag, the next feed using one. A role named, water, grass, bug, or night, tells its helpers from the Box; auto has them take turns, a mon named picks one by hand, none does without, and list tells its register. On the desktop it also opens the Garden tab"],
    ['kurt [color|auto]', 'Kurt in Azalea Town makes a ball a day of the Apricorns your mon picks at the Johto places with a tree, once you have been to Azalea Town; it is yours the next day. He uses the color you name, by its color or its ball, while you hold one; else the one whose ball best suits the wild mons not yet in your Box at the next few places, else the one you hold most, auto going back to his own pick. Each ball is thrown by itself at a wild mon it suits, one new to your Box or, all but the Level Ball, one there still in a plain ball and never in your party: Level, Lure, Moon, Friend, Love, Heavy, and Fast'],
    ['forge [mon|auto|none|list]', "Kurt's forge in Azalea Town, once he has given you his box: auto has your Steel mons from the Box, and those that evolve into one, out of your party, take turns at its fire, a mon named or manual picks one by hand, and none does without; while one works, Kurt makes a second ball after a few hours of your work, one a day at most, of the Apricorn he would make his next of; list shows the register of helpers, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it"],
    ['icecream [mon|auto|none|list]', "The ice cream stand on the Ranch: auto has your Ice mons from the Box, out of your party, take turns serving, a mon named or manual picks one by hand, and none does without; while one serves, an Ice Cream goes to the Bag every few hours of your work, sooner in summer, later in winter, up to 5, and the next time you pet your mon, it gets one first; list shows the register of servers, with the gifts, knack, and rank of each kind, sorted by power, stamina, rest, knack, or rank when one follows it"],
    ['hatch', 'Hatch the Egg once it is ready. On the desktop its row has a Hatch button too'],
    ['incubator [role [mon|auto]]', "The helpers from your Box at Professor Oak's incubator: a role named, fire to warm its Egg or electric to power it, tells its helpers; auto has them take turns, a mon named picks one by hand, none does without, and list tells its register"],
    ['open', 'Open a present an event brought. On the desktop its row has an Open button too'],
    ['gift [note]', "Today's Mystery box code to send a friend, one a day, good for 7 days; words given, up to 40 characters, go in it as a note with your name, hidden in the code till they open it"],
    ['redeem <code>', 'Open what a friend sent: a Mystery box, a thank-you, or a cheer'],
    ['friend [code]', "Your friend code and your friends; a friend's code adds them, friend remove <name> takes one off"],
    ['thanks', "A thank-you for the friend whose Mystery box you opened today, as a code to send them"],
    ['cheer <friend>', 'A cheer for a friend, as a code to send them, one a day'],
    ['event', 'The event on now, or the next one'],
    ['birthday', 'Save your birthday, month first, like /pokemon birthday 12-03, for a party from the day before to the day after, and a present; off forgets it'],
    ['quests', "Today's three quests and how far along they are; quests off turns them off, quests on back on"],
    ['truck', "Look under the old truck by the pier at Vermilion Harbor, which stands there once Lt. Surge is beaten, on a day you're there. On the desktop it stands under the scene with its own button"],
    ['pick <what>', "Take a reward: what someone you helped on an errand gives, like the Helix or the Dome Fossil, what a finished task gives, or a Trader's swap, confirmed with pick <mon> confirm"],
  ]],
  ['Your story', [
    ['journal', 'What happened to your mons lately: Eggs, catches, levels, evolutions, friendship, unlocks, Bugs. On the desktop it also opens the Journal tab'],
    ['oak', "Professor Oak's notes: everything he told you, newest first; on the desktop his Lab shows them all, and the Journal too"],
    ['diary', "The mon's diary: the newest page, a day of work as the mon most on show that day tells it. On the desktop it also opens its tab, with the drawings and the pages before"],
    ['rumours', "Lenny's notebook: the rumours Lenny the legend fan brought, each stamped as you look into it, with Professor Oak's notes. On the desktop it also opens its tab"],
    ['lab', "Professor Oak's Lab: his tip of the day, his rating of your Pokédex, and the research desk. On the desktop it also opens the Lab tab, with his quiz mons and notes"],
    ['room', 'Your room in Pallet Town: the decorations you earned and those nearest, what is on TV, and your week. On the desktop it also opens the Your room tab'],
    ['call [who]', "Call Professor Oak (oak) for a tip, Mom (mom) for a chat and her parcel, or one of the day's contacts by name; alone, who you can call"],
    ['guess <name>', "Answer Professor Oak's Who's that Pokémon? with one of the names he gave, his type quiz with one of the types, or his lore quiz with a, b or c"],
    ['today', "The day at a glance: today's place, the quests, your streak, the errands and the story under way, and your next Trainer level"],
    ['name <name>', 'Your name, up to 24 characters, for your Trainer Card, your friend codes, gifts, and trades'],
    ['year', 'Your year so far, in review; on the desktop a tab of its own'],
    ['trainer', 'Your Trainer level and XP, and what each level opens: a new save starts with the mon alone and meets the rest as it plays'],
    ['look [roll|boy|girl]', 'Make your trainer: gender, skin, hair, cap, clothes, and backpack, with up to six looks kept as presets, on the desktop in a tab of its own. Elsewhere roll rolls a new look, the old one kept as a preset, and boy or girl picks the gender. More parts come as you play: Trainer levels, the gyms, the story, your collection, and friends'],
    ['news [all]', "What the updates since your previous version added, or the latest when there are none, or with all every update. On the desktop the What's new tab, which also opens by itself once after each update; in a terminal a toast tells it"],
    ['backup', 'Back up the save now, in ~/.claude/pokeclaude-mod-backups; it also backs itself up as a session starts'],
    ['restore [backup]', 'List the backups, or bring one back, with confirm when its slot changed since listed'],
    ['check', "Look the save over: its mons, its Pokédex, and its backups, healthy or what's wrong named"],
  ]],
  ['Settings', [
    ['settings', 'Every setting at once; on the desktop a tab of its own, with a button for each'],
    ['update [check]', 'Look for a new version of the mod now and install it, for the next start of Claude Code, or with check only look; a mod run from its own folder has none'],
    ['help [all]', 'The options to start with, or with all every one'],
    ['showall on|off', 'In Free and Cozy mode, open every feature at once, whatever your Trainer level; Trainer mode opens them with the level', () => onOff(S.showAll)],
    ['difficulty', 'Pallet Town or Indigo League: how hard wild mons hit, how fast HP comes back, how long the Pokémon Center takes, and how long neglect takes to make a mon faint', () => difficultyOf(S.difficulty).name],
    ['foes', 'A wild mon plays its own moves at yours in a battle, so HP drops and a mon can faint; off, wild mons only take hits', () => onOff(S.foesFight)],
    ['mode trainer|free|cozy', 'Trainer mode shows only mons from your box, shiny only once one was caught or hatched shiny; free mode any mon, a guest till caught; cozy mode any mon, with fights, fainting, items, Eggs, quests, the Journal, and the difficulty set aside', () => currentMode()],
    ['quests on|off', 'Three small goals a day, like catching a Water type, all three done paying a Rare Candy and an item', () => onOff(S.questsOn)],
    ['capsule', "Once a month, each session sums up its topic in a few words, and the next day Claude joins them into one sentence for Celebi's memories, the words then forgotten. Off: the day is kept without that sentence", () => onOff(S.capsuleOn)],
    ['specimen auto|ask', "Every few days Professor Oak borrows a mon of your Box for a day of study, sending it back with a gift: by himself, or once you send it, from the Lab or with /pokemon specimen send", () => (S.specimenAsk ? 'ask' : 'auto')],
    ['wander', 'Your mon walks about the scene while Claude is idle; off, it waits in its place', () => onOff(S.wander)],
    ['needs', 'Your mon grows hungry and lonely over time, and a fed, happy mon earns more XP; off, its meters hide and none faints from neglect', () => onOff(S.needsOn)],
    ['autogarden', 'Plant and pick the garden for you', () => onOff(S.autoGarden)],
    ['autocatch', 'Throw a ball at a worn out wild mon for you; on by default in Cozy mode', () => onOff(isAuto('catch'))],
    ['autohatch', 'Hatch the Egg for you once it is ready; on by default in Cozy mode', () => onOff(isAuto('hatch'))],
    ['autoopen', 'Open a present for you as it comes; on by default in Cozy mode', () => onOff(isAuto('open'))],
    ['autofeed', 'Feed a hungry mon a berry for you, up to half its food; on by default in Cozy mode, where it feeds up to a berry short of full', () => onOff(isAuto('feed'))],
    ['autopet', 'Pet a lonely mon for you, up to half its happiness; on by default in Cozy mode, where it pets up to a pet short of full', () => onOff(isAuto('pet'))],
    ['emoji', 'The food and happiness meters as 🍓 and 💗 instead of ● and ♥', () => onOff(S.emojiOn)],
    ['size small|large', 'The band above the prompt at half size or full size', () => S.size],
    ['monsize large|big|medium|small', 'How big the mon grows at most on the desktop, as the pane widens', () => S.monSize],
    ['images auto|on|off', 'In the terminal, the band and the hearts as pixel images or half blocks; auto picks by the terminal', () => S.imageMode],
    ['motion smooth|balanced|saver', 'How smoothly the mon moves: smooth draws the most frames, saver the fewest and the least work', () => S.motion],
    ['pane', 'The mon in a pane docked beside the chat rather than in the band above the prompt', () => onOff(S.paneOn)],
    ['width [n|auto]', "The pane's columns, or auto to fit the mon", () => (S.paneWidth === null ? 'auto' : String(S.paneWidth))],
    ['sync', 'On, every open session shows the mon picked last in any of them; off, each session keeps its own', () => onOff(S.syncOn)],
    ['autoevolve', 'Evolve on its own at its level, the evolution playing out over the scene; on by default in Cozy mode', () => onOff(autoEvolves())],
    ['stones', "A button for a stone's or a trade's evolution, from Lv. 30, or 40 for a third form", () => onOff(S.stoneButton)],
    ['bugs', 'A failed command may call a wild Bug, worn down by each command that works and caught once weak', () => onOff(S.bugsOn)],
    ['events', 'Holidays and your birthday dress the scene, bring their own mons, and give a present once a year', () => onOff(S.eventsOn)],
    ['weather', 'Stars and the moon at night, clouds at dawn and dusk, rain after a run of errors', () => onOff(S.weatherOn)],
    ['map on|off', "Where the map and Fast Travel show: on, in the Pokédex tab; off, in a Map tab of their own, opened from the Pokédex", () => onOff(S.mapOn)],
    ['language en|pl', 'The language the mod speaks: English, or Polish', () => S.language],
    ['toasts all|important', 'Which toasts show: all, or only the important ones, a catch, a level, an evolution, a badge, the story', () => (S.toastsImportant ? 'important' : 'all')],
    ['focus off|30|60|120', 'Focus for a while: no wild mons, fishing, Bugs, rival, or Team Rocket, and only the important toasts, for 30, 60, or 120 minutes', () => (S.nowMs < S.focusUntil ? String(S.focusMinutes) : 'off')],
    ['bicycle on|off', 'Ride the Bicycle once a 15-day streak brings it: on, wild mons come every 15 to 30 minutes of work; off, every 20 to 40', () => onOff(S.bikeOn)],
    ['nuzlocke', 'A fainted mon is lost for good', () => onOff(S.nuzlockeOn)],
    ['updates', 'Professor Oak tells you once of each new version of the mod, unless its marketplace updates by itself', () => onOff(S.updateNotes)],
  ]],
]
// The hidden debug options, at the top of /pokemon help only while debug is on
const DEBUG_HELP = ['Debug', [
  ['wild [mon]', 'Call a wild mon now, or the one named; add shiny for its shiny colors, pink for one as pink as on Pinkan Island, or buddy to send it to a buddy; an Unown takes a letter, ! or ? too once the 26 are in, as wild unown q'],
  ['kill', 'Faint the mon now, or lose it under nuzlocke'],
  ['fault', 'Pause the desktop buttons as a fault would, until the wait passes'],
  ['letter', 'Have your rival Blue write a letter now, into the Journal'],
  ['grandparents', "Have Grandparents' Day's couple drop by now, Machoke and all"],
  ['past [day]', 'Have Celebi take you back now to your first week, or to a day the time capsule kept, ready to go back at once'],
  ['teamvisit [mon]', 'Have a team mon drop by now, or the one named, with its gag'],
  ['quiz', "Have Professor Oak ask this week's Who's that Pokémon? now"],
  ['typequiz', "Have Professor Oak ask this week's type quiz now"],
  ['lorequiz', "Have Professor Oak ask this week's lore quiz now"],
  ['visit', "A friend's partner drops by now"],
  ['play [kind|game]', 'A buddy comes to play with the mon now, or over for a spar, gift, race, feed, cheer, comfort, or greet, or to play ball, float, hide, splash, spark, steam, storm, bloom, smoke, mind, kite, slide, tower, flutter, or wrestle, or two come to play tag, circle, or triangle'],
  ['uncatch <mon> [mon…]', 'Release mons from the box to the bin, and have the Pokédex forget they were caught, seen only'],
  ['met <mon> <YYYY-MM-DD>', 'Set the day you met a mon, for its anniversary'],
  ['installed [folder]', 'Take the mod as installed at that folder, as Claude Code installs it from a marketplace, so its updates are looked for; with no folder, as it runs'],
  ['anniversary [mon]', "Show the mon's anniversary now, the named one's, or with journey your journey's, with nothing kept"],
  ['alph riddle|puzzle|signal', "Bring Professor Elm's riddle, a panel's puzzle, or the strange radio signal now, in Johto or not, for a try this session"],
  ['alph notebook', "Have the researchers at the Ruins of Alph write their notebook's entry up to now"],
  ['unown spell <word> [word]', 'Have the Unown letters over the Ruins of Alph spell a word in the sky for 10 minutes, a second under the buildings, in this session alone'],
  ['unown preview [full|whole|off]', "Show a Report of a dozen Unown letters, with full all 26 and the room's frame, or with whole all 28 and a shiny K, in the Pokédex and here, for this session alone, nothing saved; off ends it"],
  ['switchrow [pictures|off]', "Have a trainer's battle show the Party's row of buttons in the pane even where its pictures have room, or with pictures its pictures even with no room, for this session alone; off ends it"],
  ['trainerlevel <n>', 'Set the Trainer level, each level up to it told as if reached; never under what your XP counts'],
  ['present [event]', "Wrap an event's present now, the one on unless you name another"],
  ['place <name>|off', "Try a place in this session, its scenery, mood, legend, and fishing; the save's journey stays as it is"],
  ['fish [old|good|super]', "A bite on the line now at the place you're at, on the rod in hand or the one named, your trainer coming with it"],
  ['story <beat>|off <beat>', 'Battle a beat of the story now, your rival or Team Rocket at the step it has come to, the ghost of Marowak, or jj for Jessie and James, jjmotto with their whole motto; off sets a beat aside as if never met'],
  ['guide [level]|off', "Show Professor Oak telling a Trainer level, or with travel, key, call, rating, or queue Fast Travel, a key item, this week's call, his rating of the Pokédex, or three news in turn, and each tab's first look, in this session; off puts them away"],
  ['errand <name>|off <name>', 'Meet an errand now, a turn or a minute short of its goal, or set one met aside as if never met: ' + Object.keys(ERRANDS).join(', ')],
  ['errand try <trade>|try off', "Show a Trader in this session as if you could trade with them, to see their trade; its buttons trade nothing, and the save stays as it is"],
  ['courier test', 'Let any courier scout for a mon in this session, whatever its rank, once a day as ever'],
  ['kurt preview [what]|off', "Show Kurt's workshop in the Bag as though his box were yours, for this session alone, nothing of Kurt's saved; what is any of slowpoke, study (the GS Ball), night, doze (no Apricorn), and a season (spring, summer, autumn, winter); off ends it"],
  ['debug', 'Turn debug off'],
]]

const usageWidth = (rows) => Math.max(...rows.map(([usage]) => usage.length)) + 2
const USAGE_WIDTH = usageWidth([DEBUG_HELP, ...HELP].flatMap(([, rows]) => rows))
// The options only the desktop has a use for, which a terminal's help marks
const DESKTOP_ONLY = ['monsize large|big|medium|small', 'stones', 'map on|off']
// What /pokemon answers while no partner is chosen
export const WHILE_CHOOSING = ['choose', 'birthday', 'difficulty', 'mode', 'showall', 'settings', 'help', 'list', 'language', 'name']

// The options Trainer mode has no use for, left out of its help and its Settings: every
// feature opens there with the Trainer level
const TRAINER_HIDES = ['showall']
export const hiddenNow = (usage) => S.trainerMode && TRAINER_HIDES.includes(usage.split(' ')[0])
// What auto feed and auto pet do in Cozy mode, filling to a berry and a pet short of full
export const COZY_DOES = {
  'call [who]': 'Call Professor Oak (oak) for a tip, or Mom (mom) for a chat; alone, who you can call',
  autofeed: 'Feed a hungry mon a berry for you, up to a berry short of full; on by default in Cozy mode',
  autopet: 'Pet a lonely mon for you, up to a pet short of full; on by default in Cozy mode',
}
export const doesNow = ([usage, does]) => (S.cozy && COZY_DOES[usage]) || does

// What a row says after what it does: 🔒 and the Trainer level it waits for, but for what the
// welcome lets you pick while choosing, and in a terminal (desktop) for an option only the
// desktop uses
const marksOf = (usage) => {
  const verb = usage.split(' ')[0]
  const level = S.choosing && WHILE_CHOOSING.includes(verb) ? null : lockedAt(verb)
  return (level ? ' 🔒 Lv. ' + level : '') + (inTerminal() && DESKTOP_ONLY.includes(usage) ? t(' (desktop)') : '') + (S.cozy && COZY_SETTINGS.includes(verb) ? t(' (set aside in Cozy mode)') : '')
}
// A setting shows its value ahead of what it does, the values padded to the longest of them and
// two spaces, so they line up in a column clear of the words after them
const helpRows = (all, width = USAGE_WIDTH) => {
  const rows = all.filter(([usage]) => !hiddenNow(usage))
  const values = rows.map(([, , value]) => (value ? value() : null))
  const valueWidth = Math.max(0, ...values.map((value) => value?.length ?? 0)) + 2
  return rows.map(([usage, does], i) => '  ' + usage.padEnd(width) + (values[i] === null ? '' : values[i].padEnd(valueWidth)) + t(doesNow([usage, does])) + marksOf(usage)).join('\n')
}
export function helpText(debug) {
  const groups = (debug ? [DEBUG_HELP, ...HELP] : HELP).map(([title, rows]) => t(title) + '\n' + helpRows(rows))
  return t('Usage: /pokemon <option>') + '\n\n' + groups.join('\n\n')
}

// The options a new trainer needs first, by their first word, as /pokemon help lists them, and
// while the partner is still to be chosen, the welcome's own
const GETTING_STARTED = ['pet', 'feed', 'sleep', 'attack', 'catch', 'run', 'evolve', 'today', 'dex', 'box', 'pane', 'trainer', 'oak', 'name', 'mode', 'language']
const CHOOSING_FIRST = ['choose', 'mode', 'difficulty', 'name', 'language', 'birthday']
const rowNamed = (word) => HELP.flatMap(([, rows]) => rows).find(([usage]) => usage.split(' ')[0] === word)
export function startHelpText(choosing) {
  const rows = (choosing ? CHOOSING_FIRST : GETTING_STARTED).map(rowNamed)
  return [t('Getting started, /pokemon <option>:'), helpRows(rows, usageWidth(rows)), '', t('/pokemon help all lists every option.')].join('\n')
}

// Every option's word, as /pokemon takes it
export const OPTIONS = [...new Set([...HELP.flatMap(([, rows]) => rows.map(([usage]) => usage.split(' ')[0])), 'help'])]

// The settings, as /pokemon help has them, each with its value
export const SETTINGS = HELP.find(([title]) => title === 'Settings')[1].filter(([, , value]) => value)
export const settingsText = () => t('Settings, /pokemon <option> to change one:') + '\n' + helpRows(SETTINGS)

// A setting the list shows as on or off, asked with on or off as it reads there, like "needs off":
// its bare word, which flips it, or null with it so already; anything else as typed
export function toggleAsked(typed) {
  const [word, wanted, ...rest] = typed.split(' ')
  const row = SETTINGS.find(([usage]) => usage === word)
  const now = row?.[2]()
  if (rest.length > 0 || (wanted !== 'on' && wanted !== 'off') || (now !== 'on' && now !== 'off')) return typed
  return now === wanted ? null : word
}

// An option's usage and what it does, for one typed without what it takes, or null for a word
// that names none
export function usageOf(word) {
  const row = rowNamed(word)
  return row ? t('Usage: /pokemon {usage}. {does}.', { usage: row[0], does: t(doesNow(row)) }) : null
}

// A berry's name as a title, like "Oran Berry"
export const berryTitle = (berry) => berry.replace(/\b\w/g, (c) => c.toUpperCase())

// A line longer than LONG_LINE, split in two at the space nearest its middle, so a column of
// text stays narrow; a shorter one, or one with no space, whole
const LONG_LINE = 40
export function halvedLine(text) {
  if (text.length <= LONG_LINE) return [text]
  const middle = text.length / 2
  let best = -1
  for (let i = text.indexOf(' '); i !== -1; i = text.indexOf(' ', i + 1)) {
    if (best === -1 || Math.abs(i - middle) < Math.abs(best - middle)) best = i
  }
  return best === -1 ? [text] : [text.slice(0, best), text.slice(best + 1)]
}

// /pokemon bag's answer: each item held, its count, and what it does
// The key items as lines: the rod, the others held, and the ones still to come
function keyItemsText(bag) {
  const coming = keyItemsComing()
  return [rodText(), ...keyItemsHeld().map((item) => '🗝 ' + itemName(item.label ?? item.name) + ': ' + item.does + '.'), ...(coming.length > 0 ? [t('Still to come: {items}', { items: coming.join(', ') }) + '.'] : []), ...errandLines(), ...errandsAhead(bag), ...storyAhead(), ...lootLines()]
}

export function bagText(bag) {
  const held = ITEMS.filter((item) => bag[item])
  // The Eggs waiting in line, each starting as the one carried hatches
  const waiting = S.eggsWaiting > 0 ? ['🥚 ' + waitingWords(S.eggsWaiting)] : []
  if (held.length === 0) return [t('Your bag is empty. Items turn up from catches, fixed Bugs, hatched Eggs, and Trainer Card unlocks.'), ...waiting, ...keyItemsText(bag)].join('\n')
  const width = Math.max(...held.map((item) => itemName(item).length)) + 2
  const rows = held.map((item) => '  ' + (itemName(item) + ' ×' + bag[item]).padEnd(width + 3) + itemUse(item))
  return [t('Your bag:'), ...rows, t('/pokemon use <item> [mon] uses one.'), ...waiting, ...keyItemsText(bag)].join('\n')
}
