import { DEX, dexKey, encounterOf, isCaught, SPECIAL, tierOf } from './dex.js'
import { preEvolutionOf } from './evolutions.js'
import { MYSTERY } from './present.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// Events by the calendar, and the special encounters: the legendary mons, Snorlax, and the
// mons that come for a reason, which never turn up at random, each coming only of its own
// condition.

// Each event: its days, from and to as [month, day] in local time and wrapping the year when
// from comes after to, the mons that turn up more often meanwhile, the types whose shinies
// come twice as often, and what the sky shows. Some change the play too: friendship grown
// so many times as fast, Ditto hiding at its own odds, and the wild mons' colors swapped.
// On a day two events share, the first wins, your birthday ahead of them all.
// gifts is what its present, once a year, is drawn from: one of its items, or an Egg holding
// one of its eggs' mons, each a base form of the Pokédex no special encounter brings.
export const EVENTS = [
  {
    name: 'New Year', icon: '🎆', from: [12, 31], to: [1, 1], mons: ['vulpix', 'growlithe', 'ponyta', 'magmar'], sky: 'fireworks',
    about: 'Fire types turn up more often, and fireworks light the sky around midnight',
    gifts: { items: ['Lucky Egg', 'Fire Stone', 'Rare Candy'], eggs: ['vulpix', 'growlithe', 'ponyta', 'magmar'] },
  },
  {
    name: 'Halloween', icon: '🎃', from: [10, 24], to: [11, 1], mons: ['gastly', 'haunter', 'zubat', 'golbat', 'cubone', 'drowzee'],
    shinyTypes: ['Ghost'], sky: 'halloween', about: 'Ghosts and creatures of the night turn up more often, shiny Ghosts twice as often',
    gifts: { items: ['Rare Candy', 'Moon Stone', 'Revive'], eggs: ['gastly', 'zubat', 'cubone', 'drowzee'] },
  },
  {
    name: 'Winter', icon: '❄️', from: [12, 20], to: [12, 31], mons: ['seel', 'shellder', 'jynx', 'lapras', 'delibird'], sky: 'snow',
    about: 'Ice types turn up more often, and the rain falls as snow',
    gifts: { items: ['Water Stone', 'Poké Flute', 'Super Potion'], eggs: ['seel', 'shellder', 'jynx'] },
  },
  {
    name: "Valentine's Day", icon: '💝', from: [2, 14], to: [2, 14], mons: ['clefairy', 'jigglypuff', 'chansey', 'nidoran_female', 'nidoran_male'],
    friendship: 2, about: 'Clefairy, Jigglypuff, Chansey, and the Nidoran turn up more often, and friendship grows twice as fast',
    gifts: { items: ['Soothe Bell', 'Moon Stone', 'Potion'], eggs: ['clefairy', 'jigglypuff', 'chansey', 'nidoran_female', 'nidoran_male'] },
  },
  {
    name: 'Pokémon Day', icon: '🎮', from: [2, 27], to: [2, 27], mons: ['pikachu', 'bulbasaur', 'charmander', 'squirtle'],
    about: 'Pikachu and the Kanto starters turn up more often, for the day Red and Green came out in 1996',
    gifts: { items: ['Rare Candy', 'Thunder Stone', 'Link Cable'], eggs: ['pikachu', 'bulbasaur', 'charmander', 'squirtle'] },
  },
  {
    name: 'April Fools', icon: '🤡', from: [4, 1], to: [4, 1], mons: [], dittoOdds: 1 / 3, swapColors: true,
    about: 'Ditto hides as every third wild mon, and the wild mons come in the wrong colors',
    gifts: { items: ['Everstone', 'Poké Flute'], eggs: [] },
  },
]

// A birthday's present: one of the items it always gave, or an Egg holding a rare base form
const RARE_BASES = DEX.filter((key) => tierOf(key) === 'rare' && preEvolutionOf(key) === null && !SPECIAL.includes(key))
const BIRTHDAY_GIFTS = { items: ['Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Link Cable', 'Max Revive'], eggs: RARE_BASES }
// A Mystery box holds an everyday item or now and then a better one, or an Egg of a common or
// uncommon base form
const EVERYDAY_BASES = DEX.filter((key) => tierOf(key) !== 'rare' && tierOf(key) !== 'legendary' && preEvolutionOf(key) === null && !SPECIAL.includes(key))
const MYSTERY_GIFTS = { items: ['Potion', 'Potion', 'Super Potion', 'Super Potion', 'Revive', 'Rare Candy', 'Lucky Egg', 'Soothe Bell'], eggs: EVERYDAY_BASES }

// What the present of the event named name is drawn from, or null for none
export const giftsOf = (name) =>
  name === 'Birthday' ? BIRTHDAY_GIFTS : name === MYSTERY ? MYSTERY_GIFTS : (EVENTS.find((event) => event.name === name)?.gifts ?? null)

// Your birthday as an event, from the day before the day /pokemon birthday saved as
// [month, day] to the day after, as the calendar of ms's year has them, with a present
function birthdayOf([month, day], ms) {
  const around = (shift) => dayOf(new Date(new Date(ms).getFullYear(), month - 1, day + shift).getTime())
  return { name: 'Birthday', icon: '🎂', from: around(-1), to: around(1), mons: [], gifts: BIRTHDAY_GIFTS, about: 'Happy birthday! A party for three days, and a present for you' }
}

const dayOf = (ms) => [new Date(ms).getMonth() + 1, new Date(ms).getDate()]
const before = ([m1, d1], [m2, d2]) => m1 < m2 || (m1 === m2 && d1 < d2)
function inRange(day, { from, to }) {
  const after = !before(day, from)
  const until = !before(to, day)
  return before(to, from) ? after || until : after && until
}

// The event on at ms, birthday the [month, day] saved or none
export const eventOn = (ms, birthday = S.birthday) =>
  [...(birthday ? [birthdayOf(birthday, ms)] : []), ...EVENTS].find((event) => inRange(dayOf(ms), event)) ?? null
// The event on now, unless /pokemon events turned them off
export const activeEvent = (ms) => (S.eventsOn ? eventOn(ms) : null)

// The next event to start after ms, for /pokemon event when none is on
export function nextEvent(ms) {
  const now = eventOn(ms)
  for (let days = 1; days <= 366; days++) {
    const event = eventOn(ms + days * 24 * 60 * 60 * 1000)
    if (event && event !== now) return { event, ms: ms + days * 24 * 60 * 60 * 1000 }
  }
  return null
}

// During an event, EVENT_SHARE of the encounters are one of its mons with a sprite, as
// available says
const EVENT_SHARE = 1 / 2
export function eventPick(event, random, available) {
  const mons = event ? event.mons.filter(available) : []
  if (mons.length === 0 || random() >= EVENT_SHARE) return null
  return encounterOf(mons[Math.floor(random() * mons.length)])
}

// A wild mon of an event's shiny types gets a second roll at being shiny
export const twiceAsShiny = (event, mon) => Boolean(event?.shinyTypes?.some((type) => MON_TYPES[dexKey(mon)]?.includes(type)))

// How many answered turns bring Mew, again each time it's missed
export const MEW_TURNS = 1000

// How each special mon comes, for its Pokédex entry
export const SPECIAL_HOW = {
  zapdos: 'Comes in the rain, now and then, and on Power Plant days',
  articuno: "Comes in Winter's snow, now and then, and on Seafoam Islands days",
  moltres: "Comes with New Year's fireworks, now and then, and on Victory Road days",
  mew: 'Comes once every ' + MEW_TURNS + ' answered turns',
  mewtwo: 'Comes once every other mon is caught, and on Cerulean Cave days after the Hall of Fame',
  snorlax: 'Comes to sleep in the way when the context is nearly full',
  porygon: 'Comes when Claude first uses a new MCP tool or skill',
  abra: 'Comes after Claude thinks for over a minute',
  dratini: 'Comes after two hours of work with no failed call',
  omanyte: 'Comes when Claude digs into a file untouched for over a year',
  kabuto: 'Comes when Claude digs into a file untouched for over a year',
  aerodactyl: 'Comes when Claude digs into a file untouched for over a year',
  lapras: 'Comes on Friday afternoons, now and then',
  gyarados: 'Comes in a downpour, when the errors keep coming in the rain',
  ditto: 'Hides as another wild mon, now and then, until a ball or a move gives it away',
}

// The special encounters and the level each comes at. The ones a moment brings come as it
// happens: Snorlax, Mew, and the mons that come for a reason. The ones a state of things
// brings take the place of a wild mon's encounter, when one is due while it holds: a rain
// lasts three minutes and an encounter comes every 20 to 40, so the encounter that falls in
// the rain, about one rain in ten, is Zapdos. The legendaries come until caught.
const LAPRAS_SHARE = 1 / 2
export const LEGEND_LEVEL = 50
const SNORLAX_LEVEL = 30
const FOSSILS = ['omanyte', 'kabuto', 'aerodactyl']
// Friday from 15:00 on is Lapras's time, as the games gave it out on Friday afternoons
const LAPRAS_DAY = 5
const LAPRAS_HOUR = 15
export const isLaprasTime = (ms) => new Date(ms).getDay() === LAPRAS_DAY && new Date(ms).getHours() >= LAPRAS_HOUR

const legend = (mon) => encounterOf(mon, LEGEND_LEVEL)
const unmet = (dex, mon) => !isCaught(dex[mon])

// The mon a moment brings now, if any. when holds what was read: sleepy (the context nearly
// full), turns answered and the turn Mew is due at, the Pokédex, whether Snorlax and Dratini
// came this session, newTool (a new MCP tool or skill just used), longThought (Claude just
// thought over a minute), clean (two hours of work with no failed call), oldFile (a file
// untouched for a year just dug into), and random.
export function specialPick(when) {
  const { sleepy, turns, mewAt, dex, snorlaxCame, dratiniCame, newTool, longThought, oldFile, clean, random } = when
  if (sleepy && !snorlaxCame) return { ...encounterOf('snorlax', SNORLAX_LEVEL), asleep: true }
  if (unmet(dex, 'mew') && turns >= mewAt) return legend('mew')
  if (newTool) return encounterOf('porygon')
  if (longThought) return encounterOf('abra')
  if (oldFile) return encounterOf(FOSSILS[Math.floor(random() * FOSSILS.length)])
  if (clean && !dratiniCame) return encounterOf('dratini')
  return null
}

// The mon that takes the place of a due encounter while a state of things holds, if any:
// raining, snowing, fireworks, downpour (rain with errors still coming), laprasTime, the
// Pokédex all but complete for Mewtwo, and random
export function encounterPick(when) {
  const { raining, snowing, fireworks, downpour, laprasTime, dex, random } = when
  if (unmet(dex, 'mewtwo') && DEX.every((key) => key === 'mewtwo' || isCaught(dex[key]))) return legend('mewtwo')
  if (unmet(dex, 'zapdos') && raining && !snowing) return legend('zapdos')
  if (unmet(dex, 'articuno') && snowing) return legend('articuno')
  if (unmet(dex, 'moltres') && fireworks) return legend('moltres')
  if (downpour) return encounterOf('gyarados')
  if (laprasTime && random() < LAPRAS_SHARE) return encounterOf('lapras')
  return null
}

// Now and then a wild mon is Ditto in disguise, given away by a ball or a move; odds as an
// event has them, or DITTO_ODDS
const DITTO_ODDS = 1 / 15
export const disguised = (pick, random, odds = DITTO_ODDS) => (random() < odds ? { ...pick, ditto: true } : pick)
export const revealedDitto = (wild) => ({ ...wild, mon: 'ditto', key: 'ditto', variant: 'default', tier: tierOf('ditto'), ditto: false })
