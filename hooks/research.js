// Each species' research tasks in the Pokédex, as Legends: Arceus has them: things seen and
// done with it, each counted on its own as it happens, with tiers to reach. Every tier reached is
// a point of research, and RESEARCHED_AT points make the species researched, a ★ in the
// Pokédex; every tier of every task reached makes it a gold ⭐. A task the mode sets aside, as the
// weather turned off does the rain, keeps the points it has, and a ⭐ asks nothing of it while it's
// aside.
//
// The research saved, under 'research', is one entry a species: n, its counts by event and the
// best its save-read tasks reached, kept so a mon let go never takes its research with it;
// places, where it was caught; and days, the day an event counted once a day last counted.

import { DEX, dexKey, isCaught, shinyRolled, SPECIAL, WILD } from './dex.js'
import { kantoEvolutionsOf } from './evolutions.js'
import { levelAt } from './levels.js'
import { SIGNATURE_MOVES } from './moves.js'
import { flies } from './ranch.js'
import { recordXp } from './records.js'
import { PAL_MOMENTS, palsOf, TYPE_JOBS } from './ranchlife.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'
import { displayName } from './names.js'
import { t } from './i18n.js'
import { isOpen } from './trainerlevel.js'
import { dayKey } from './journal.js'
import { DEX_KEY, EVOLVED_KEY, RANCH_PALS_KEY, RESEARCH_KEY, SHINY_DAY_KEY } from './storekeys.js'

export const RESEARCHED_AT = 15

// Whether the research shows: from the Trainer level that opens it, and never in Cozy mode, which
// asks no reading of it. It counts all along, quietly while it doesn't show.
export const researchOn = () => isOpen('research') && !S.cozy

const wild = (key) => WILD.includes(key)
const evolves = (key) => kantoEvolutionsOf(key).length > 0
const caughtEntry = (facts, key) => (isCaught(facts.dex?.[key]) ? facts.dex[key] : null)
// The best of the box's records of a species, its level and its days together, the records gone
// through once for the facts given
const bests = new WeakMap()
function bestOf(facts, key) {
  if (!bests.has(facts)) {
    const best = {}
    for (const [name, record] of Object.entries(facts.records ?? {}).filter(([, record]) => record)) {
      const kind = (best[dexKey(name)] ??= { level: 0, days: 0 })
      kind.level = Math.max(kind.level, levelAt(recordXp(name, record)))
      kind.days = Math.max(kind.days, Number.isInteger(record.together?.days) ? record.together.days : 0)
    }
    bests.set(facts, best)
  }
  return bests.get(facts)[key] ?? { level: 0, days: 0 }
}
const EEVEELUTIONS = ['vaporeon', 'jolteon', 'flareon']

// The tasks every species has, those of when only where it applies, and those of now only while the
// mode has them. A task counts its events, or reads the save with derive, kept at its best.
const COMMON = [
  { key: 'seen', icon: '👀', words: 'Seen', tiers: [1], derive: (facts, key) => (facts.dex?.[key] && typeof facts.dex[key] === 'object' ? 1 : 0) },
  { key: 'caught', icon: '🎯', words: 'Times caught', tiers: (key) => (wild(key) ? [1, 3, 5, 10] : [1]), derive: (facts, key) => (caughtEntry(facts, key) ? Number(caughtEntry(facts, key).catches) || 1 : 0) },
  { key: 'night', icon: '🌙', words: 'Caught at night', tiers: [1], when: wild, events: ['night'] },
  { key: 'rain', icon: '🌧️', words: 'Caught in the rain', tiers: [1], when: wild, now: () => S.weatherOn !== false, events: ['rain'] },
  { key: 'places', icon: '🗺️', words: 'Places caught at', tiers: [3], when: wild, derive: (facts, key, entry) => entry.places.length },
  { key: 'pet', icon: '💗', words: 'Times petted', tiers: [5, 15, 30], events: ['pet'] },
  { key: 'berry', icon: '🍓', words: 'Favorite berries eaten', tiers: [1, 5, 15], events: ['berry'] },
  { key: 'level', icon: '📈', words: 'Level reached', tiers: [25, 50], derive: (facts, key) => bestOf(facts, key).level },
  { key: 'evolve', icon: '🧬', words: 'Seen evolving', tiers: [1], when: evolves, derive: (facts, key) => (Object.keys(facts.evolved ?? {}).some((from) => dexKey(from) === key) ? 1 : 0) },
  { key: 'days', icon: '🤝', words: 'Days together', tiers: [3, 10, 30], derive: (facts, key) => bestOf(facts, key).days },
  { key: 'ranch', icon: '🏡', words: 'Days on the Ranch', tiers: [1, 5, 15], events: ['ranch'], daily: true },
  { key: 'win', icon: '⚔️', words: 'Battles won in your team', tiers: [1, 5, 15], events: ['win'] },
  { key: 'move', icon: '💥', words: 'Seen using {move}', tiers: [1, 5, 15], events: ['move'], daily: true },
  // Professor Oak's own, as he comes by the Ranch, a point only after a few of them
  { key: 'oak', icon: '📓', words: 'Observed by Professor Oak', tiers: [3, 6, 10], events: ['oak'] },
]

// The task of a species' first type, from what it does on the Ranch: a flier's perching, the
// Fighting, Psychic, and Ghost ones' ways, else the chore its type does there, as the Ranch gives
// them; one with none of these makes friends.
const TYPE_WAYS = {
  Fighting: { icon: '🥊', words: 'Sparred or trained on the Ranch', events: ['spar', 'train'] },
  Psychic: { icon: '🔮', words: 'Teleported on the Ranch', events: ['blink'] },
  Ghost: { icon: '👻', words: 'Faded away on the Ranch', events: ['fade'] },
}
const CHORE_TASKS = {
  bush: { icon: '🌿', words: 'Tended the berries on the Ranch' },
  water: { icon: '💧', words: 'Watered the meadow on the Ranch' },
  power: { icon: '⚡', words: 'Powered the barn on the Ranch' },
  warm: { icon: '🔥', words: 'Warmed the night by the campfire' },
  rocks: { icon: '💪', words: 'Moved the rocks on the Ranch' },
}
const FLIER_TASK = { icon: '🕊️', words: 'Perched on the barn or a treetop', events: ['perch'] }
// The friends a kind has made on the Ranch, as the save keeps them, a pair of its kind counted once
const friendsMade = (facts, key) => Object.entries(facts.pals ?? {}).filter(([pair, n]) => n >= PAL_MOMENTS && pair.split('+').some((name) => dexKey(name) === key)).length
const FRIEND_TASK = { icon: '🐾', words: 'Made friends on the Ranch', tiers: [1, 3, 5], derive: friendsMade }
function ownTypeTask(key) {
  const type = (MON_TYPES[key] ?? [])[0]
  const job = TYPE_JOBS[type]
  if (flies(key)) return FLIER_TASK
  if (TYPE_WAYS[type]) return TYPE_WAYS[type]
  return job ? { ...CHORE_TASKS[job], events: ['chore'] } : FRIEND_TASK
}
// Its ways on the Ranch count once a day, so a tier tells days of them, not how busy one day was
export const typeTaskOf = (key) => ({ tiers: [1, 5, 15], ...ownTypeTask(key), key: 'type', daily: true })

// The tasks of the favorites, each its own, from their ways on the Ranch, and Eevee's evolutions
const FAVORITES = [
  { mons: ['magikarp'], icon: '🐟', words: 'Leapt out of the pond', events: ['leap'], tiers: [10, 25, 50] },
  { mons: ['slowpoke', 'slowbro'], icon: '🎣', words: 'Fished with its tail', events: ['fish'], tiers: [1, 5, 15] },
  { mons: ['snorlax'], icon: '😴', words: 'Napped across the path', events: ['path'], tiers: [1, 3, 10] },
  { mons: ['jigglypuff'], icon: '🎤', words: 'Sang its lullaby by the campfire', events: ['lullaby'], tiers: [1, 3, 10] },
  { mons: ['ditto'], icon: '🧢', words: 'Turned into your trainer', events: ['trainerCopy'], tiers: [1, 3, 10] },
  { mons: ['eevee'], icon: '🌈', words: 'Its evolutions caught', tiers: [1, 2, 3], derive: (facts) => EEVEELUTIONS.filter((key) => caughtEntry(facts, key)).length },
  { mons: ['drowzee', 'hypno'], icon: '🌀', words: 'Put a friend to sleep with its pendulum', events: ['hypno'], tiers: [1, 5, 15] },
  { mons: ['nidoran_female', 'nidorina', 'nidoqueen', 'nidoran_male', 'nidorino', 'nidoking'], icon: '💕', words: 'Kept close to its mate', events: ['mate'], tiers: [1, 5, 15] },
  { mons: ['diglett', 'dugtrio', 'sandshrew', 'sandslash'], icon: '🕳️', words: 'Dug under the meadow', events: ['dig'], tiers: [1, 5, 15] },
  { mons: ['gastly', 'haunter', 'gengar'], icon: '😱', words: 'Gave a sleeper a start', events: ['scare'], tiers: [1, 3, 10] },
  { mons: ['zubat', 'golbat'], icon: '🦇', words: 'Napped hanging under the eaves', events: ['roost'], tiers: [1, 5, 15] },
  { mons: ['squirtle', 'wartortle', 'blastoise'], icon: '♨️', words: 'Squirted a fire friend', events: ['squirt'], tiers: [1, 3, 10] },
]
const favoriteOf = (key) => FAVORITES.find((favorite) => favorite.mons.includes(key)) ?? null

// A species' tasks, those the mode sets aside among them, in the order the Pokédex lists them
export function tasksOf(key) {
  const favorite = favoriteOf(key)
  return [...COMMON.filter((task) => !task.when || task.when(key)), typeTaskOf(key), ...(favorite ? [{ ...favorite, key: 'fav', daily: true }] : [])]
}
const tiersOf = (task, key) => (typeof task.tiers === 'function' ? task.tiers(key) : task.tiers)

// A saved entry as one to read and change: its counts, places, and days, each its own copy
export function entryOf(saved) {
  const entry = saved && typeof saved === 'object' ? saved : {}
  const n = entry.n && typeof entry.n === 'object' ? Object.fromEntries(Object.entries(entry.n).filter(([, v]) => Number.isFinite(v) && v > 0)) : {}
  const places = Array.isArray(entry.places) ? entry.places.filter((place) => typeof place === 'string') : []
  const days = entry.days && typeof entry.days === 'object' ? Object.fromEntries(Object.entries(entry.days).filter(([, v]) => typeof v === 'string')) : {}
  return { n, places, days }
}
// What the save knows that the research reads: the Pokédex, the evolutions, the box's records, and
// the friendships on the Ranch
export async function researchFacts($) {
  const dex = await $.store.get(DEX_KEY)
  const evolved = await $.store.get(EVOLVED_KEY)
  return { dex: dex && typeof dex === 'object' ? dex : {}, evolved: evolved && typeof evolved === 'object' ? evolved : {}, records: S.stats, pals: palsOf(await $.store.get(RANCH_PALS_KEY)), shinyDay: await shinyKindToday($, dex) }
}
// The research as saved, the species of the Pokédex alone
export const researchFrom = (saved) => Object.fromEntries(DEX.filter((key) => saved?.[key] && typeof saved[key] === 'object').map((key) => [key, entryOf(saved[key])]))

// How far a task is: its count, read from the save at its best when it reads it, given the facts
const countOf = (task, key, entry, facts) => {
  const kept = entry.n[task.key] ?? 0
  if (task.derive) return facts ? Math.max(kept, task.derive(facts, key, entry)) : kept
  return task.events.reduce((sum, event) => sum + (entry.n[event] ?? 0), 0)
}

// A species' research: the tasks the mode has, each with its count, tiers, and the tiers reached,
// its points, those of the tasks set aside too, its level out of RESEARCHED_AT, and whether it's
// researched and every tier of the tasks shown reached. The facts, the Pokédex, the evolutions, and
// the box's records, read the save's own tasks fresh; without them the best kept stands.
export function researchOf(key, saved, facts = null) {
  const entry = entryOf(saved)
  const all = tasksOf(key).map((task) => {
    const tiers = tiersOf(task, key)
    const count = countOf(task, key, entry, facts)
    return { ...task, tiers, count, reached: tiers.filter((tier) => count >= tier).length }
  })
  const tasks = all.filter((task) => !task.now || task.now())
  const points = all.reduce((sum, task) => sum + task.reached, 0)
  // A ⭐ once reached stays, whatever tasks a mode brings back after
  const perfect = Boolean(entry.n.perfect) || tasks.every((task) => task.reached === task.tiers.length)
  return { key, tasks, points, level: Math.min(RESEARCHED_AT, points), done: points >= RESEARCHED_AT, perfect }
}
// The kinds researched, and with every tier reached, not told yet, as saved: its entry's told is 1
// once its ★ is, 2 once its ⭐ is too
export function untold(research) {
  const keys = DEX.filter((key) => research[key])
  const toldOf = (key) => research[key].n?.told ?? 0
  return {
    done: keys.filter((key) => toldOf(key) < 1 && researchOf(key, research[key]).done),
    perfect: keys.filter((key) => toldOf(key) < 2 && researchOf(key, research[key]).perfect),
  }
}
// The research with those told marked so
export function withTold(research, { done, perfect }) {
  const next = { ...research }
  for (const key of new Set([...done, ...perfect])) {
    const entry = entryOf(next[key])
    entry.n.told = perfect.includes(key) ? 2 : Math.max(entry.n.told ?? 0, 1)
    next[key] = entry
  }
  return next
}
// How many kinds' ★ were told, as Professor Oak counts them
export const toldCount = (research) => DEX.filter((key) => (research[key]?.n?.told ?? 0) >= 1).length
// The species researched, by their ★, and those with every tier reached, as saved
export const researchedKeys = (research) => DEX.filter((key) => research?.[key] && researchOf(key, research[key]).done)
export const perfectKeys = (research) => DEX.filter((key) => research?.[key] && researchOf(key, research[key]).perfect)

// What was seen since the research was last saved: { key, event, day }, the day it was seen, so one
// counted once a day counts for that day though saved after midnight, or the place for a catch's
export function researchSaw(name, event, more = {}) {
  const key = dexKey(name)
  if (DEX.includes(key)) S.researchDue.push({ key, event, day: dayKey(S.nowMs), ...more })
}
// A move used, by a mon of yours, a buddy, or a foe: its species' signature move counts
export const sawMove = (name, move) => {
  if (move?.name && move.name === SIGNATURE_MOVES[dexKey(name)]) researchSaw(name, 'move')
}

// The research with what was seen added: each event a task of the species counts till every tier of
// it is reached, so a night owl's ways on the Ranch stop changing the save, a daily task's once a day,
// its day saved under the task's key, and each place caught at once
const countingTask = (key, entry, event) => tasksOf(key).find((task) => task.events?.includes(event) && countOf(task, key, entry) < tiersOf(task, key).at(-1)) ?? null
export function withDue(research, due) {
  const next = { ...research }
  for (const { key, event, day = dayKey(S.nowMs), place } of due) {
    const entry = entryOf(next[key])
    const task = place ? null : countingTask(key, entry, event)
    if (place) {
      if (entry.places.includes(place)) continue
      entry.places.push(place)
    } else if (!task || (task.daily && entry.days[task.key] === day)) {
      continue
    } else {
      entry.n[event] = (entry.n[event] ?? 0) + 1
      if (task.daily) entry.days[task.key] = day
    }
    next[key] = entry
  }
  return next
}
// The research with the counts of a daily task saved before it was one, as its day unsaved tells,
// cut to one, its day the one given, and a ⭐ that rested on them worked out anew
export function dailyTrimmed(research, day) {
  const next = { ...research }
  for (const key of Object.keys(research)) {
    const entry = entryOf(research[key])
    let changed = false
    for (const task of tasksOf(key).filter((task) => task.daily && task.events && !entry.days[task.key])) {
      const counted = task.events.filter((event) => entry.n[event])
      if (counted.length === 0) continue
      if (counted.length > 1 || entry.n[counted[0]] > 1) delete entry.n.perfect
      for (const event of counted) delete entry.n[event]
      entry.n[counted[0]] = 1
      entry.days[task.key] = day
      changed = true
    }
    if (changed) next[key] = entry
  }
  return next
}

// The research with the best each save-read task reached kept, and a ⭐ reached, for every species
// seen
export function withBest(research, facts) {
  const next = { ...research }
  for (const key of DEX.filter((key) => facts.dex[key])) {
    const entry = entryOf(next[key])
    let changed = false
    for (const task of tasksOf(key).filter((task) => task.derive)) {
      const count = countOf(task, key, entry, facts)
      if (count > (entry.n[task.key] ?? 0)) {
        entry.n[task.key] = count
        changed = true
      }
    }
    if (!entry.n.perfect && researchOf(key, entry, facts).perfect) {
      entry.n.perfect = 1
      changed = true
    }
    if (changed) next[key] = entry
  }
  return next
}

// What a kind's research shows of it, by its level: its favorite berry from 3, its signature move with
// a button playing it from 5, a field note from 7, and its shiny colors once it's researched
export const REVEALS = { berry: 3, signature: 5, note: 7 }

// The task of a kind nearest its next tier, by what it still takes, and that; none with every tier
export function nearestTask(research) {
  const open = research.tasks.filter((task) => task.reached < task.tiers.length).map((task) => ({ task, left: task.tiers[task.reached] - task.count }))
  return open.length > 0 ? open.reduce((best, one) => (one.left < best.left ? one : best)) : null
}

// What a rank brings, by the kinds researched: from 25 the kinds nearest their ★ named in the
// Pokédex, from 50 a wild kind of the day coming shiny twice as often, and from 100 a chain of catches
// growing two a catch
const PERKS = { nearest: 25, shinyDay: 50, chain: 100 }
export const hasPerk = (research, perk) => researchOn() && researchedKeys(research).length >= PERKS[perk]
// The wild kind seen the day favors, or none with none seen
export function shinyOfDay(dex, day) {
  const seen = WILD.filter((key) => dex?.[key] && typeof dex[key] === 'object')
  let hash = 0
  for (const ch of day) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  return seen.length > 0 ? seen[hash % seen.length] : null
}
// The day's own, the same all day in every session: picked from the kinds seen by the first to ask
// that day, and kept under shinyDay, so a kind seen later in the day doesn't move it
export async function shinyKindToday($, dex) {
  const day = dayKey(S.nowMs)
  const kept = await $.store.get(SHINY_DAY_KEY)
  if (kept?.day === day && (kept.key === null || WILD.includes(kept.key))) return kept.key
  const key = shinyOfDay(dex, day)
  await $.store.set(SHINY_DAY_KEY, { day, key })
  return key
}
const NEAREST_SHOWN = 3
// The kinds seen still short of their ★ with points, most points first, count of them at most
export const nearestToStar = (research, facts, count) => DEX.filter((key) => facts.dex[key]).map((key) => researchOf(key, research[key], facts)).filter((r) => !r.done && r.points > 0).toSorted((a, b) => b.points - a.points).slice(0, count)
// The research's lines under the Pokédex's goals: its count as a bar, and the rank's perks
export function researchGoals(research, facts) {
  const done = researchedKeys(research).length
  const filled = Math.round((done / DEX.length) * BAR)
  const lines = ['🔬 ' + '█'.repeat(filled) + '░'.repeat(BAR - filled) + ' ' + t('{n} of {total} researched', { n: done, total: DEX.length })]
  const nearest = hasPerk(research, 'nearest') ? nearestToStar(research, facts, NEAREST_SHOWN) : []
  if (nearest.length > 0) lines.push(t('Nearest to ★: {list}.', { list: nearest.map((r) => displayName(r.key) + ' ' + r.level + '/' + RESEARCHED_AT).join(', ') }))
  const shiny = hasPerk(research, 'shinyDay') ? facts.shinyDay : null
  if (shiny) lines.push(t('✨ Professor Oak says shiny {name} are about today: they come twice as often.', { name: displayName(shiny) }))
  return lines
}
const BAR = 20

// Every kind in the order of the research: those seen still short of their ★, most points first,
// then those researched, then those with every tier, each so, and last those not seen yet, each by
// number, as saved
export function researchOrder(research, dex) {
  const stage = (key, r) => (!dex?.[key] || typeof dex[key] !== 'object' ? 3 : r.perfect ? 2 : r.done ? 1 : 0)
  const ranked = DEX.map((key, number) => ({ key, number, r: researchOf(key, research?.[key]) }))
  return ranked.toSorted((a, b) => stage(a.key, a.r) - stage(b.key, b.r) || b.r.points - a.r.points || a.number - b.number).map(({ key }) => key)
}

// The ranks of a researcher, by the species researched, as the Trainer Card names them
export const RESEARCH_RANKS = [
  { at: 1, name: 'Research Assistant' },
  { at: 10, name: 'Field Researcher' },
  { at: 25, name: 'Senior Researcher' },
  { at: 50, name: 'Lead Researcher' },
  { at: 100, name: "Professor Oak's Right Hand" },
  { at: DEX.length, name: 'Pokédex Scholar' },
]
export const rankOf = (researched) => RESEARCH_RANKS.findLast((rank) => researched >= rank.at) ?? null
// The counts of species researched Professor Oak speaks of, each once
export const RESEARCH_MILESTONES = [10, 25, 50, 100, DEX.length]

// A task's parts: its icon and words, its tiers as dots, and its count against the next tier, or a ✓
// once every tier is reached; and as one line
export function taskParts(task, key) {
  const next = task.tiers[task.reached]
  return {
    label: task.icon + ' ' + t(task.words, { move: SIGNATURE_MOVES[key] }),
    dots: '●'.repeat(task.reached) + '○'.repeat(task.tiers.length - task.reached),
    count: next === undefined ? task.count + ' ✓' : task.count + ' / ' + next,
  }
}
export function taskLine(task, key) {
  const { label, dots, count } = taskParts(task, key)
  return label + '  ' + dots + '  ' + count
}

// The research's head: its level as a bar, and ★ or ⭐ once reached
export function researchHead(research) {
  const mark = research.perfect ? ' ⭐' : research.done ? ' ★' : ''
  return t('🔬 Research Lv. {level} / {most}', { level: research.level, most: RESEARCHED_AT }) + '  ' + '▰'.repeat(research.level) + '▱'.repeat(RESEARCHED_AT - research.level) + mark
}
// The more rolls at a shiny of a species its research brings, as Legends: Arceus gives them: one
// once researched, three with every tier reached
const RESEARCH_ROLLS = { done: 1, perfect: 3 }
export function researchRolls(research, key) {
  if (!researchOn()) return 0
  const { done, perfect } = researchOf(key, research?.[key])
  return perfect ? RESEARCH_ROLLS.perfect : done ? RESEARCH_ROLLS.done : 0
}
// The rolls a wild mon of a kind gets from the research as last saved
export async function researchRollsOf($, key) {
  const research = researchFrom(await $.store.get(RESEARCH_KEY))
  const day = hasPerk(research, 'shinyDay') && (await shinyKindToday($, await $.store.get(DEX_KEY))) === key ? 1 : 0
  return researchRolls(research, key) + day
}
// Whether a wild mon comes shiny: a special one coming of itself, never shiny of its own, by its
// research's rolls alone, the Shiny Charm's none; any other, one an event or the full moon brought
// among them, by its own rolls and its research's, on top of the Shiny Charm's
export async function shinyRoll($, pick, dex, { random = Math.random, own = 0 } = {}) {
  const research = await researchRollsOf($, pick.key)
  const special = SPECIAL.includes(pick.key) && !pick.event && !pick.moon
  return special ? shinyRolled(pick, {}, random, research) : shinyRolled(pick, dex, random, own + research)
}
// A special mon as it comes, shiny by its research's rolls
export async function researchShiny($, pick, random) {
  return (await shinyRoll($, pick, {}, { random })) ? { ...pick, variant: 'shiny' } : pick
}
// How a kind's research brings its shinies: more often for one that comes wild, at all for a special
// one, never for one that comes only by evolving or as a gift, nor for Ditto, which only ever comes
// in another's guise
const COMES_DISGUISED = ['ditto']
export const shinyWay = (key) => (WILD.includes(key) ? 'wild' : SPECIAL.includes(key) && !COMES_DISGUISED.includes(key) ? 'special' : 'none')
// The Trainer XP the research gives: a point for each tier reached, those of the tasks the mode sets
// aside too
export const RESEARCH_XP = 1
export const researchXp = (research) => RESEARCH_XP * DEX.filter((key) => research?.[key]).reduce((sum, key) => sum + researchOf(key, research[key]).points, 0)
// The ★ or ⭐ a species' cell in the Pokédex carries, or none
export const researchMark = (research) => (research.perfect ? ' ⭐' : research.done ? ' ★' : '')

// A species' research as lines: its head, then each task's
export const researchLines = (research) => [researchHead(research), ...research.tasks.map((task) => taskLine(task, research.key))]

// The research in short, for /pokemon research with no mon named: the species researched and
// with every tier reached, the rank, and the nearest to researched still to go
const NEAREST = 5
export function researchSummary(research, facts) {
  const all = DEX.filter((key) => research[key] || facts.dex?.[key]).map((key) => researchOf(key, research[key], facts))
  const done = all.filter((r) => r.done).length
  const rank = rankOf(done)
  const nearest = all.filter((r) => !r.done && r.points > 0).toSorted((a, b) => b.points - a.points).slice(0, NEAREST)
  return [
    t('🔬 Researched {done} of {total} kinds, every task done for {perfect}.', { done, total: DEX.length, perfect: all.filter((r) => r.perfect).length }),
    ...(rank ? [t('Your rank: {rank}.', { rank: t(rank.name) })] : []),
    ...(nearest.length > 0 ? [t('Nearest: {list}.', { list: nearest.map((r) => displayName(r.key) + ' ' + r.level + '/' + RESEARCHED_AT).join(', ') })] : []),
    t('/pokemon research <mon> shows its tasks.'),
  ]
}
