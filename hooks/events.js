import { PACZEK } from './art.js'
import { birdHeldBack, DEX, dexKey, encounterOf, isCaught, tierOf, WILD } from './dex.js'
import { EGG_MONS } from './egg.js'
import { BABIES, kantoEvolutionsOf, preEvolutionOf } from './evolutions.js'
import { MYSTERY } from './present.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// Events by the calendar, and the special encounters: the legendary mons, Snorlax, and the
// mons that come for a reason, which never turn up at random, each coming only of its own
// condition.

// Fat Thursday's mons that love their food, Dyngus Day's Water types, and Children's Day's
// first forms, of the families that grow up. Children's Day's present is an Egg holding a gen
// 2 baby. Programmers' Day's Porygon line, Porygon-Z fetched from gen 4.
const FOOD_LOVERS = ['slowpoke', 'jigglypuff', 'chansey', 'exeggcute', 'rattata']
const SPLASHERS = ['squirtle', 'psyduck', 'poliwag', 'horsea', 'staryu', 'goldeen']
const FIRST_FORMS = WILD.filter((key) => preEvolutionOf(key) === null && kantoEvolutionsOf(key).length > 0)
const PORYGONS = ['porygon', 'porygon2', 'porygonz']

// Each event: its days, from and to as [month, day] in local time and wrapping the year when
// from comes after to, or for a day that moves with Easter, easter, the days from Easter
// Sunday to it, or for a day by its count in the year, yearDay; the mons that turn up more
// often meanwhile, the types and the mons whose shinies come twice as often, and what the sky
// shows. Some change the play too: friendship grown so many
// times as fast, Ditto hiding at its own odds, the wild mons' colors swapped, a treat tossed
// in place of every berry, and an Egg's steps counted so many times over.
// On a day two events share, the first wins, your birthday ahead of them all.
// gifts is what its present, once a year, is drawn from: one of its items, or an Egg holding
// one of its eggs' mons, each a mon of EGG_MONS, half the time or at its eggOdds.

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
  {
    name: 'Fat Thursday', icon: '🍩', easter: -52, mons: FOOD_LOVERS, berry: PACZEK,
    about: 'Mons that love their food turn up more often, and every feed is a pączek that fills twice as much',
    gifts: { items: ['Rare Candy', 'Rare Candy', 'Sitrus Berry', 'Razz Berry', 'Pecha Berry', 'Oran Berry'], eggs: FOOD_LOVERS },
  },
  {
    name: 'Dyngus Day', icon: '💦', easter: 1, mons: SPLASHERS, shinyTypes: ['Water'],
    about: 'Water types turn up more often, shiny Water types twice as often, and water splashes all day',
    gifts: { items: ['Water Stone', 'Super Potion'], eggs: SPLASHERS },
  },
  {
    name: "Children's Day", icon: '🧸', from: [6, 1], to: [6, 1], mons: FIRST_FORMS, eggSteps: 2,
    about: 'First forms turn up more often, and an Egg hatches twice as fast',
    gifts: { items: ['Soothe Bell', 'Rare Candy'], eggs: BABIES, eggOdds: 1 },
  },
  {
    name: "Programmers' Day", icon: '💻', yearDay: 256, mons: PORYGONS, shinyMons: PORYGONS, sky: 'bits',
    about: 'Porygon, Porygon2, and Porygon-Z turn up more often, their shinies twice as often, and bits fall down the sky',
    gifts: { items: ['Link Cable', 'Rare Candy'], eggs: [] },
  },
]

// A birthday's present: one of the items it always gave, or an Egg holding a rare base form
const RARE_BASES = EGG_MONS.filter((key) => tierOf(key) === 'rare')
const BIRTHDAY_GIFTS = { items: ['Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Link Cable', 'Max Revive'], eggs: RARE_BASES }
// A Mystery box holds an everyday item or now and then a better one, or an Egg of a common or
// uncommon base form or a baby
const EVERYDAY_BASES = EGG_MONS.filter((key) => tierOf(key) !== 'rare')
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
// Whether the day of ms is the birthday [month, day], a 29 February one on 1 March in other years,
// as its event's days fall
export function isBirthdayOn(birthday, ms) {
  if (!birthday) return false
  const date = new Date(ms)
  const day = new Date(date.getFullYear(), birthday[0] - 1, birthday[1])
  return day.getMonth() === date.getMonth() && day.getDate() === date.getDate()
}

// Easter Sunday of a year as [month, day], by the anonymous Gregorian algorithm
export function easterOf(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return [Math.floor(n / 31), (n % 31) + 1]
}

// An event with its days as the calendar of ms's year has them: one that moves with Easter,
// or that falls on a day by its count, on its day that year, a leap year's coming a day
// sooner, kept for the year so it stays the same event all day
const dated = new Map()
function datedOf(event, ms) {
  if (event.easter === undefined && event.yearDay === undefined) return event
  const year = new Date(ms).getFullYear()
  const id = event.name + ' ' + year
  if (!dated.has(id)) {
    const [month, day] = event.easter === undefined ? [1, event.yearDay] : easterOf(year)
    const on = dayOf(new Date(year, month - 1, day + (event.easter ?? 0)).getTime())
    dated.set(id, { ...event, from: on, to: on })
  }
  return dated.get(id)
}

const before = ([m1, d1], [m2, d2]) => m1 < m2 || (m1 === m2 && d1 < d2)
function inRange(day, { from, to }) {
  const after = !before(day, from)
  const until = !before(to, day)
  return before(to, from) ? after || until : after && until
}

// The calendar's own event on at ms, the one a birthday falling on it leaves beneath, so what it
// brings, as New Year's fireworks, its present, and its words, still comes
export const calendarEventOn = (ms) => EVENTS.map((event) => datedOf(event, ms)).find((event) => inRange(dayOf(ms), event)) ?? null
// The event on at ms, birthday the [month, day] saved or none, a birthday before the calendar's
// Kept for the day and the birthday asked last, as the scene asks several times a frame
let lastOn = { key: null, event: null }
export function eventOn(ms, birthday = S.birthday) {
  const key = new Date(ms).toDateString() + '|' + (birthday ? birthday.join('-') : '')
  if (lastOn.key !== key) {
    const party = birthday ? birthdayOf(birthday, ms) : null
    lastOn = { key, event: party && inRange(dayOf(ms), party) ? party : calendarEventOn(ms) }
  }
  return lastOn.event
}
// The event on now, and the calendar's beneath a birthday, unless /pokemon events turned them off
export const activeEvent = (ms) => (S.eventsOn ? eventOn(ms) : null)
export const activeCalendarEvent = (ms) => (S.eventsOn ? calendarEventOn(ms) : null)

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

// A wild mon of an event's shiny types, or one of its shiny mons, gets a second roll at being shiny
export const twiceAsShiny = (event, mon) =>
  Boolean(event?.shinyMons?.includes(mon) || event?.shinyTypes?.some((type) => MON_TYPES[dexKey(mon)]?.includes(type)))

// How many answered turns bring Mew, again each time it's missed
export const MEW_TURNS = 1500
// How many test runs passing in a row bring a heat wave, and the odds of the day's first rain, heat
// wave, and focus session bringing its bird
export const HEAT_RUNS = 20
export const HEAT_LEGEND_ODDS = 4
export const RAIN_LEGEND_ODDS = 4
export const FOCUS_LEGEND_ODDS = 8

// How each special mon comes, for its Pokédex entry
export const SPECIAL_HOW = {
  zapdos: 'Comes in the rain, now and then',
  articuno: 'Comes now and then in the calm after deep focus',
  moltres: 'Comes in a heat wave, now and then',
  mew: 'Comes once in a great many answered turns',
  mewtwo: 'Shows itself only to the very best trainers',
  snorlax: 'Comes to sleep in the way when the context is nearly full',
  porygon: 'Comes when Claude first uses a new MCP tool or skill',
  abra: 'Comes after Claude thinks a long while without a break',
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
// Johto's legends come stronger, as Johto's League is past Kanto's: the roaming beasts, and the
// great birds most of all
const LEGEND_LEVELS = { raikou: 60, entei: 60, suicune: 60, lugia: 70, hooh: 70 }
export const legendLevelOf = (mon) => LEGEND_LEVELS[mon] ?? LEGEND_LEVEL
export const SNORLAX_LEVEL = 30
const FOSSILS = ['omanyte', 'kabuto', 'aerodactyl']
// Friday from 15:00 on is Lapras's time, as the games gave it out on Friday afternoons
const LAPRAS_DAY = 5
const LAPRAS_HOUR = 15
export const isLaprasDay = (ms) => new Date(ms).getDay() === LAPRAS_DAY
export const isLaprasTime = (ms) => isLaprasDay(ms) && new Date(ms).getHours() >= LAPRAS_HOUR

const legend = (mon) => encounterOf(mon, LEGEND_LEVEL)
const unmet = (dex, mon) => !isCaught(dex[mon])

// The mon a moment brings now, if any. when holds what was read: sleepy (the context nearly
// full), turns answered and the turn Mew is due at, the Pokédex, whether Snorlax and Dratini
// came this session, newTool (a new MCP tool or skill just used), longThought (Claude just
// thought over a minute), clean (two hours of work with no failed call), oldFile (a file
// untouched for a year just dug into), resting (the legends resting after one came, Mew waiting
// it out), and random.
export function specialPick(when) {
  const { sleepy, turns, mewAt, dex, snorlaxCame, dratiniCame, newTool, longThought, oldFile, clean, due = [], awake = false, resting = false, firstRound = false, random } = when
  if (sleepy && !snorlaxCame) return { ...encounterOf('snorlax', SNORLAX_LEVEL), asleep: true }
  if (unmet(dex, 'mew') && turns >= mewAt && !resting) return legend('mew')
  // A bird the day's rain, heat wave, or focus session brought, as play/birds.js has them due
  const bird = due.find((mon) => awake && birdFree(mon, dex, firstRound))
  if (bird) return legend(bird)
  if (newTool) return encounterOf('porygon')
  if (longThought) return encounterOf('abra')
  if (oldFile) return encounterOf(FOSSILS[Math.floor(random() * FOSSILS.length)])
  if (clean && !dratiniCame) return encounterOf('dratini')
  return null
}

// A bird not caught yet that may come, the first round of Kanto letting no third one
const birdFree = (mon, dex, firstRound) => unmet(dex, mon) && !birdHeldBack(mon, dex, firstRound)

// The mon that takes the place of a due encounter while a state of things holds, if any:
// downpour (rain with errors still coming), laprasTime, the Pokédex all but complete for Mewtwo,
// awake (the legends neither asleep till the journey first reaches one's place nor resting after
// one came), and random
export function encounterPick(when) {
  const { downpour, laprasTime, dex, awake = false, random } = when
  if (awake && unmet(dex, 'mewtwo') && DEX.every((key) => key === 'mewtwo' || isCaught(dex[key]))) return legend('mewtwo')
  if (downpour) return encounterOf('gyarados')
  if (laprasTime && random() < LAPRAS_SHARE) return encounterOf('lapras')
  return null
}

// Now and then a wild mon is Ditto in disguise, given away by a ball or a move; odds as an
// event has them, or DITTO_ODDS
const DITTO_ODDS = 1 / 15
export const disguised = (pick, random, odds = DITTO_ODDS) => (random() < odds ? { ...pick, ditto: true } : pick)
// An Unown's letter goes with its disguise
export const revealedDitto = ({ letter, ...wild }) => ({ ...wild, mon: 'ditto', key: 'ditto', variant: 'default', tier: tierOf('ditto'), ditto: false })
