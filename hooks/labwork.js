// What Professor Oak's Lab works out for you: the day's assignment, a research task nearest its next
// tier among your Box's kinds; what to catch next, from today's place, the evolutions near, and the
// stones they wait for; your week of work as he studies it; the trophies his lab shows; the Box mon
// he asks to study; and the incubator's pace. The save's side is play/labwork.js.

import { KURT_BALL_NAMES } from './apricorns.js'
import { caughtCountOf, DEX, dexKey, isCaught, LEGENDARY, tierOf } from './dex.js'
import { EGG_MONS, EGG_TURNS, eggAmong, eggsFor, newEgg, tierEgg } from './egg.js'
import { evolutionsOf, itemsFor, levelEvolutionOf } from './evolutions.js'
import { SPRITES } from './frames.js'
import { GYMS } from './gyms.js'
import { KNACK_EGG_ONCE, rarerChance, rarerTier, sharesType } from './incubatorwork.js'
import { counted } from './journal.js'
import { BALLS, MASTER_BALL } from './keyitems.js'
import { andList, displayName } from './names.js'
import { hashBy, merged } from './periods.js'
import { levelOf, ownsKind } from './records.js'
import { entryOf, researchOf, taskParts } from './research.js'
import { placeWild } from './routes.js'
import { pinkAt, PROTECTED } from './orange.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'
import { hours } from './texts.js'
import { weekOf } from './weekly.js'
import { itemName, t } from './i18n.js'
import { dayKey, shortDate } from './dates.js'

const SEED = 4441
const DAY_MS = 24 * 60 * 60 * 1000

// The day's assignment: of the tasks counting what you do, those of the catch's night and rain and
// Oak's own left to chance, and one counted once a day unless one more, not counted today yet, takes
// it to its tier, the one nearest its next tier among the kinds of your Box not researched yet, one
// of those as near picked by the day. { day, key, task, target }, or null with none.
const LEFT_TO_CHANCE = ['night', 'rain', 'oak']
export function pickAssignment(research, facts, kinds, day) {
  const open = kinds.flatMap((key) => {
    const r = researchOf(key, research[key], facts)
    if (r.done) return []
    const countedToday = entryOf(research[key]).days
    const doable = (task) => !task.daily || (task.tiers[task.reached] - task.count === 1 && countedToday[task.key] !== day)
    return r.tasks.filter((task) => task.events && !LEFT_TO_CHANCE.includes(task.key) && task.reached < task.tiers.length && doable(task)).map((task) => ({ key, task: task.key, target: task.tiers[task.reached], left: task.tiers[task.reached] - task.count }))
  })
  if (open.length === 0) return null
  const least = Math.min(...open.map((o) => o.left))
  const nearest = open.filter((o) => o.left === least)
  const { left, ...picked } = nearest[hashBy(day, SEED) % nearest.length]
  return { day, ...picked }
}
// How an assignment stands, as the research does now: its task, the count, and what's left
export function assignmentNow(assignment, research, facts) {
  const task = researchOf(assignment.key, research[assignment.key], facts).tasks.find((one) => one.key === assignment.task) ?? null
  const count = task?.count ?? 0
  return { task, count, left: Math.max(0, assignment.target - count) }
}
// An assignment in words: the kind, its task, and how many to go
export function assignmentLine(assignment, now) {
  const name = displayName(assignment.key)
  if (!now.task) return name
  const task = taskParts(now.task, assignment.key).label
  return now.left > 0 ? t('{name}: {task}, {left} to go', { name, task, left: now.left }) : name + ': ' + task
}

// What to catch next, a short line each: the kinds at today's place still to catch, or Pinkan
// Island's told as protected, the Box's mons a few levels short of evolving, as
// "Charmander +2 → Charmeleon", and the stones a mon of the Box waits for, ✓ for one the Bag holds.
// Each evolution only into a kind not owned yet.
const LEVELS_NEAR = 3
const NAMED_MOST = 6
const MONS_MOST = 3
const JOINED = ' · '
export function catchAdvice({ dex, place, names, bag, now }) {
  const lines = []
  if (pinkAt(place)) lines.push(t(PROTECTED))
  else if (place) {
    const here = placeWild(place, dex).filter((key) => !isCaught(dex[key]))
    lines.push('🗺️ ' + (here.length > 0 ? place.name + ': ' + here.slice(0, NAMED_MOST).map(displayName).join(', ') : t('{place}: every kind caught', { place: place.name })))
  }
  const near = names
    .map((name) => ({ name, evolution: levelEvolutionOf(name, now, S.stats[name]), left: (levelEvolutionOf(name, now, S.stats[name])?.level ?? 0) - levelOf(name) }))
    .filter(({ evolution, left }) => evolution && !ownsKind(evolution.into) && left > 0 && left <= LEVELS_NEAR)
    .slice(0, MONS_MOST)
  if (near.length > 0) lines.push('🧬 ' + near.map(({ name, evolution, left }) => displayName(name) + ' +' + left + ' → ' + displayName(evolution.into)).join(JOINED))
  const stones = names.flatMap((name) => evolutionsOf(name).filter((e) => e.item && !ownsKind(e.into)).map((e) => ({ name, items: itemsFor(e) }))).slice(0, MONS_MOST)
  if (stones.length > 0) lines.push('💎 ' + stones.map(({ name, items }) => displayName(name) + ': ' + items.map(itemName).join(' + ') + (items.every((item) => bag[item] > 0) ? ' ✓' : '')).join(JOINED))
  return lines
}

// Your work by week, from the days kept, today's among them: this week's time and turns, and last
// week's up to the same weekday, so a week partway compares fairly; the hour you worked most; and the
// tools used most this week; last null with none of it kept
const TOOLS_SHOWN = 3
const dayShifted = (day, by) => {
  const [year, month, date] = day.split('-').map(Number)
  return dayKey(new Date(year, month - 1, date + by).getTime())
}
export function workWeeks(days, today) {
  const sum = (week, until) => {
    const kept = Object.entries(days).filter(([day]) => weekOf(day) === week && day <= until).map(([, d]) => d)
    if (kept.length === 0) return null
    const add = (field) => kept.reduce((all, d) => merged(all, d[field]), {})
    return { workMs: kept.reduce((n, d) => n + d.workMs, 0), turns: kept.reduce((n, d) => n + d.turns, 0), hours: add('hours'), tools: add('tools') }
  }
  const week = weekOf(today)
  const now = sum(week, today) ?? { workMs: 0, turns: 0, hours: {}, tools: {} }
  const last = sum(dayShifted(week, -7), dayShifted(today, -7))
  const top = (counts) => Object.entries(counts).toSorted((a, b) => b[1] - a[1])
  const hour = top(Object.keys(now.hours).length > 0 ? now.hours : (last?.hours ?? {}))[0]?.[0] ?? null
  return { now, last, hour: hour === null ? null : Number(hour), tools: top(now.tools).slice(0, TOOLS_SHOWN).map(([tool]) => tool) }
}
// The days kept for it: each day's time, turns, hours, and tools, the last KEPT_DAYS of them
export const KEPT_DAYS = 14
const DAY_STAMP = /^\d{4}-\d\d-\d\d$/
const countsOf = (saved) => (saved && typeof saved === 'object' ? Object.fromEntries(Object.entries(saved).filter(([, n]) => Number.isFinite(n))) : {})
export const workDayOf = (tally) => ({ workMs: Number(tally?.workMs) || 0, turns: Number(tally?.turns) || 0, hours: countsOf(tally?.hours), tools: countsOf(tally?.tools) })
export function workDaysKept(saved, day, tally) {
  const sound = saved && typeof saved === 'object' && !Array.isArray(saved) ? Object.entries(saved).filter(([key, d]) => DAY_STAMP.test(key) && d && typeof d === 'object') : []
  const all = { ...Object.fromEntries(sound.map(([key, d]) => [key, workDayOf(d)])), [day]: workDayOf(tally) }
  return Object.fromEntries(Object.entries(all).toSorted(([a], [b]) => a.localeCompare(b)).slice(-KEPT_DAYS))
}
// The week's lines, and Professor Oak's word on it: by the hour you work most, and how the week
// compares with the last
const MORE_BY = 1.2
export function workLines(weeks, streak) {
  const lines = [t('This week: {time} of work over {turns}.', { time: hours(weeks.now.workMs), turns: counted(weeks.now.turns, 'turn') })]
  if (weeks.last) lines.push(t('Last week by this day: {time} over {turns}.', { time: hours(weeks.last.workMs), turns: counted(weeks.last.turns, 'turn') }))
  if (weeks.hour !== null) lines.push(t('The hour you work most: {hour}:00.', { hour: String(weeks.hour).padStart(2, '0') }))
  if (weeks.tools.length > 0) lines.push(t('Tools used most: {tools}.', { tools: andList(weeks.tools) }))
  if (streak > 1) lines.push(t('Days of work in a row: {n}.', { n: streak }))
  return [...lines, '“' + oakOnWork(weeks) + '”']
}
// The hours his words go by: from NIGHT_FROM a night owl till MORNING_FROM, then an early riser till
// AFTERNOON_FROM, steady through the afternoon till EVENING_FROM, and in the evening till night
const NIGHT_FROM = 21
const MORNING_FROM = 5
const AFTERNOON_FROM = 12
const EVENING_FROM = 17
function oakOnWork({ now, last, hour }) {
  const trend = !last || last.workMs === 0 ? '' : now.workMs > last.workMs * MORE_BY ? t('More work than last week! ') : now.workMs * MORE_BY < last.workMs ? t('A lighter week than the last. Good for you! ') : ''
  if (hour === null) return trend + t('Work a little, and I will have something to study.')
  if (hour >= NIGHT_FROM || hour < MORNING_FROM) return trend + t('A night owl, like a Zubat! Mind you get your sleep.')
  if (hour < AFTERNOON_FROM) return trend + t('An early riser, like a Pidgey at dawn!')
  if (hour < EVENING_FROM) return trend + t('Steady through the afternoon, like a Snorlax... only awake!')
  return trend + t('You hit your stride in the evening, like a Growlithe after its walk!')
}

// The trophies his lab shows: the badges won, the League's cup, the fossil kinds and legends caught,
// and the Pokédex's posters, at so many kinds caught and once enough are researched
export const POSTERS_AT = [50, 100, 151]
export const RESEARCH_POSTER_AT = 25
export const FOSSIL_KINDS = ['omanyte', 'kabuto', 'aerodactyl']
export function labTrophies({ gyms, champion, dex, researched }) {
  const caught = caughtCountOf(dex)
  return {
    badges: GYMS.map((gym) => Boolean(gyms?.[gym.key])),
    champion: Boolean(champion),
    fossils: FOSSIL_KINDS.map((key) => isCaught(dex[key])),
    legends: LEGENDARY.map((key) => isCaught(dex[key])),
    photo: isCaught(dex.celebi),
    posters: POSTERS_AT.map((n) => caught >= n),
    research: researched >= RESEARCH_POSTER_AT,
    researched,
  }
}

// The ball registry, from 1.4.7, of the balls the Box's mons rest in, one a mon: how many in each,
// most first, a tie in the balls' own order, the badges' first, then Kurt's and the Master Ball; and
// the kinds of Kurt's balls among them, all seven hanging a ball rack on the lab's wall
const BALL_ORDER = [...BALLS.map((ball) => ball.name), ...KURT_BALL_NAMES, MASTER_BALL.name]
const orderOf = (ball) => (BALL_ORDER.includes(ball) ? BALL_ORDER.indexOf(ball) : BALL_ORDER.length)
export function ballRegistry(balls) {
  const counts = new Map()
  for (const ball of balls) counts.set(ball, (counts.get(ball) ?? 0) + 1)
  const kurt = KURT_BALL_NAMES.filter((name) => counts.has(name))
  return {
    counts: [...counts].map(([ball, n]) => ({ ball, n })).sort((a, b) => b.n - a.n || orderOf(a.ball) - orderOf(b.ball)),
    kurt,
    rack: kurt.length === KURT_BALL_NAMES.length,
  }
}

// The Box mon he asks to study: of those the save can spare, one whose kind isn't researched yet
// before the rest, picked by the day
export function pickSpecimen(names, research, day) {
  const fresh = names.filter((name) => !researchOf(dexKey(name), research[dexKey(name)]).done)
  const from = fresh.length > 0 ? fresh : names
  return from.length > 0 ? from[hashBy(day, SEED) % from.length] : null
}
// Every SPECIMEN_DAYS days he asks, a mon away a day, and back with OBSERVED of his observations
export const SPECIMEN_DAYS = 3
export const SPECIMEN_MS = DAY_MS
export const OBSERVED = 3

// The incubator: an Egg in it hatches by your work's time, about twice as slow as one carried; empty,
// it takes the line's first Egg it may, or after EGG_TURNS answered turns one of Oak's own
const HOUR_MS = 60 * 60 * 1000
export const INCUBATOR_MS = { common: 4 * HOUR_MS, uncommon: 6 * HOUR_MS, rare: 8 * HOUR_MS }
export const INCUBATOR_TURNS = EGG_TURNS
// Its upgrades as the research grows, at so many kinds researched: a better heater, Oak's own Eggs
// sooner, the best heater, rare Eggs too, and shinies twice as often
export const INCUBATOR_UPGRADES = [
  { at: 10, heat: 0.75, words: 'a better heater, the Eggs warm 25% faster' },
  { at: 25, turns: 25, words: "Oak's own Eggs after 25 turns" },
  { at: 50, heat: 0.5, words: 'the best heater, the Eggs warm twice as fast' },
  { at: 100, rare: true, words: 'rare Eggs too' },
  { at: 151, shiny: true, words: 'shinies twice as often' },
]
// What the upgrades come to at so many kinds researched: its level, the heat's share of the time,
// the turns before Oak's own Egg, rare Eggs taken, shinies twice as often, and the next upgrade
export function incubatorPerks(researched) {
  const got = INCUBATOR_UPGRADES.filter((upgrade) => researched >= upgrade.at)
  return {
    level: got.length,
    heat: Math.min(1, ...got.map((upgrade) => upgrade.heat ?? 1)),
    turns: Math.min(INCUBATOR_TURNS, ...got.map((upgrade) => upgrade.turns ?? INCUBATOR_TURNS)),
    rare: got.some((upgrade) => upgrade.rare),
    shiny: got.some((upgrade) => upgrade.shiny),
    next: INCUBATOR_UPGRADES[got.length] ?? null,
  }
}
// An Egg of a tier it keeps, and one it takes in with the upgrades it has; the warmth one needs
export const incubates = (egg) => Object.hasOwn(INCUBATOR_MS, egg?.tier)
export const takesIn = (egg, perks) => incubates(egg) && (egg.tier !== 'rare' || perks.rare)
export const warmthNeeded = (egg, perks) => INCUBATOR_MS[egg.tier] * perks.heat
// Where the incubator stands: empty, warming an Egg, or with one ready to hand over
export const incubatorStage = (incubator, perks) => (!incubator.egg ? 'empty' : incubator.worked < warmthNeeded(incubator.egg, perks) ? 'warming' : 'ready')
// Oak's own Egg for it, by the wild's odds, an uncommon one in place of a rare one it doesn't take
// yet; with an Electric helper powering it, { state, name } as it stood, once in KNACK_EGG_ONCE of
// a mon sharing a type with it, else a tier rarer as often as its pace says
export function oakEgg(dex, perks, powering, johto) {
  const found = newEgg(dex, Math.random, johto)
  const egg = takesIn(found, perks) ? found : tierEgg(dex, 'uncommon', Math.random, johto)
  if (!powering) return egg
  const { state, name } = powering
  const kin = Math.random() * KNACK_EGG_ONCE < 1 ? eggAmong(dex, eggsFor(EGG_MONS, johto).filter((key) => sharesType(name, key) && takesIn({ tier: tierOf(key) }, perks)), Math.random) : null
  if (kin) return kin
  const tier = Math.random() < rarerChance(state, name) ? rarerTier(egg.tier, perks.rare) : egg.tier
  return tier === egg.tier ? egg : tierEgg(dex, tier, Math.random, johto)
}

// The Lab as the research grows: the aquarium at 20 kinds researched, its fish up to GROWTH_MONS of
// your caught Water kinds, the terrarium at 40 with your Grass kinds, and the telescope at 75; the
// kinds picked anew each day. Null for one not in yet.
export const GROWTH_AT = { aquarium: 20, terrarium: 40, telescope: 75 }
const GROWTH_MONS = 3
const caughtOfType = (dex, type) => DEX.filter((key) => isCaught(dex[key]) && MON_TYPES[key]?.includes(type) && SPRITES[key])
const pickedOf = (kinds, day) => kinds.toSorted((a, b) => hashBy(day + a, SEED) - hashBy(day + b, SEED)).slice(0, GROWTH_MONS)
export function labGrowth(researched, dex, day) {
  return {
    aquarium: researched >= GROWTH_AT.aquarium ? pickedOf(caughtOfType(dex, 'Water'), day) : null,
    terrarium: researched >= GROWTH_AT.terrarium ? pickedOf(caughtOfType(dex, 'Grass'), day) : null,
    telescope: researched >= GROWTH_AT.telescope,
  }
}

// What he wrote of a mon he studied, one of his notes by the mon and the day
const STUDY_NOTES = [
  '{name} ate twice its weight in berries.',
  '{name} slept through every test. Fascinating.',
  '{name} was braver than I expected.',
  '{name} tried to eat my notebook.',
  '{name} loved the seat by the window.',
  '{name} would not stop staring at the aquarium.',
  '{name} was a perfect patient.',
  '{name} made friends with Daisy at once.',
  '{name} was shy at first, then would not stop playing.',
  '{name} sorted my books by color. Helpful, I suppose.',
]
export const studyNote = (name, day) => STUDY_NOTES[hashBy(day + name, SEED) % STUDY_NOTES.length]
// The mons he studied as saved, newest last, each { key, day, note }, of the mons drawn
export const studiedOf = (saved) => (Array.isArray(saved) ? saved.filter((one) => typeof one?.key === 'string' && Object.hasOwn(SPRITES, one.key) && typeof one.day === 'string' && STUDY_NOTES.includes(one.note)) : [])
// The day a mon was studied, like "Nov 20"
export const studiedDay = (one) => shortDate([Number(one.day.slice(5, 7)), Number(one.day.slice(8, 10))])
