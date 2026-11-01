// Errands: people met at Kanto's places, each asking for a hand and giving something for it,
// as in the games: a Super Nerd digging fossils at Mt. Moon, the Pewter Museum's scientist,
// the Cinnabar Lab that revives fossils, a girl in Celadon with an Eevee, the Saffron Dojo's
// Karate Master, and the Magikarp salesman on Route 4. Each is met on its place's day once
// what it waits for holds, and its task then moves on by your work on any day: turns, hours,
// catches of a type, care, foes worn out with no hit taken. The store keeps them under 'errands' as { [key]:
// { met, done, given?, pick?, took? } }; the Lab, met again for each fossil, keeps the ones
// it brought back under revived. Cozy mode sets them aside, as it does the places.

import { dexKey } from './dex.js'
import { displayName } from './names.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export const FOSSILS = { 'Helix Fossil': 'omanyte', 'Dome Fossil': 'kabuto', 'Old Amber': 'aerodactyl' }
const HOUR_MS = 60 * 60 * 1000

// Each errand: who asks, by a short name too, where they are met, the feature it waits on, what else it waits
// for, said as when it comes, its task's goal and the event that moves it on, the words said,
// and what it gives: an item, a mon at level as the games give it, or one of picks, chosen
export const ERRANDS = {
  dig: {
    npc: 'nerd', who: 'Super Nerd Miguel', short: 'Miguel', at: 'Mt. Moon', opens: 'bag', goal: 25, on: 'turn',
    task: (done) => 'Dig for fossils: ' + done + '/25 turns of work',
    meet: "Hey, these fossils are mine! ...Fine, they're stuck fast. Dig with me for 25 turns of your work and we'll share.",
    thanks: 'We did it, two fossils! Pick one, and I keep the other for now.',
    picks: ['Helix Fossil', 'Dome Fossil'],
  },
  dig2: {
    npc: 'nerd', who: 'Super Nerd Miguel', short: 'Miguel', at: 'Mt. Moon', opens: 'bag', goal: 25, on: 'turn', after: (e) => isGiven(e.dig) && !sameDay(e.dig.given, S.nowMs),
    task: (done) => 'Dig out the other fossil: ' + done + '/25 turns of work',
    meet: "You again! I can't get the other fossil out on my own. Another 25 turns of digging?",
    thanks: "There, it's out. Take it, it's yours. The Cinnabar Lab can bring it back to life!",
    gives: (e) => ERRANDS.dig.picks.find((p) => p !== e.dig.pick),
  },
  amber: {
    npc: 'museum', who: 'Museum Scientist', short: 'Museum', at: 'Route 3', opens: 'bag', goal: 3, on: 'caught', after: () => Boolean(S.gyms.brock), waits: "after Brock's badge",
    counts: (mon) => Boolean(MON_TYPES[dexKey(mon)]?.includes('Rock')),
    task: (done) => 'Catch Rock-type mons for the Pewter Museum: ' + done + '/3',
    meet: "You beat Brock, so you know your rocks! Catch 3 Rock-type mons, and the museum will trust you with one of its finds.",
    thanks: 'Splendid! Take this Old Amber. There is a mon inside, they say. The Cinnabar Lab would know.',
    gives: () => 'Old Amber',
  },
  lab: {
    npc: 'lab', who: 'Cinnabar Lab Scientist', short: 'Cinnabar Lab', at: 'Cinnabar Mansion', opens: 'bag', goal: 3 * HOUR_MS, on: 'work', again: true, level: 30,
    task: (done) => 'The Cinnabar Lab revives your fossil: ' + Math.floor(done / HOUR_MS) + '/3 hours of work',
    meet: "A fossil! I can bring it back to life. Leave it with me, and in 3 hours of your work it's done.",
    thanks: "It's alive! Here, your mon from long ago.",
  },
  eevee: {
    npc: 'girl', who: 'Girl in Celadon Mansion', short: 'Celadon girl', at: 'Celadon City', opens: 'collection', goal: 10, on: 'care', level: 25,
    task: (done) => 'Show you care for your mons: ' + done + '/10 pets and feeds',
    meet: 'My Eevee needs a trainer who cares. Pet and feed your mons 10 times, and I will know it should go with you.',
    thanks: "You're so kind! Eevee, go with them. A stone will show what it becomes.",
    gives: () => 'eevee',
  },
  dojo: {
    npc: 'karate', who: 'Karate Master', short: 'Karate Master', at: 'Route 5', opens: 'collection', goal: 10, on: 'cleanWin', after: () => Boolean(S.gyms.sabrina), waits: "after Sabrina's badge", level: 30,
    task: (done) => 'Prove your strength to the Saffron Dojo: ' + done + '/10 wild mons worn out before they land a hit' + (S.foesFight ? '' : ', which counts only while wild mons hit back (/pokemon foes)'),
    meet: 'Hwaah! You beat Sabrina, but can you fight? Wear out 10 wild mons before they land a single hit on you, then come to my dojo!',
    thanks: 'Hiyah! You are strong. Take one of my fighting mons!',
    picks: ['hitmonlee', 'hitmonchan'],
  },
  magikarp: {
    npc: 'salesman', who: 'Magikarp Salesman', short: 'Salesman', at: 'Route 4', opens: 'collection', goal: 0, on: null, level: 5,
    task: () => '',
    meet: "Hello there! A secret deal, just for you: a Magikarp, only 500 ¥! ...No money? Take it anyway. No refunds!",
    thanks: 'Treat it well! It may grow into something big. Maybe.',
    gives: () => 'magikarp',
  },
}

// The saved errands, leaving out any that aren't one, and of each its count no less than 0
// and the Lab's fossils only fossils
export function errandsOf(saved) {
  if (!saved || typeof saved !== 'object') return {}
  const fossils = (list) => (Array.isArray(list) ? list.filter((f) => FOSSILS[f]) : [])
  const kept = Object.entries(saved).flatMap(([key, e]) => {
    if (key === 'revived') return Array.isArray(e) ? [[key, fossils(e)]] : []
    if (!ERRANDS[key] || !e || typeof e !== 'object' || !Number.isFinite(e.done)) return []
    return [[key, { ...e, done: Math.max(0, e.done), ...('took' in e ? { took: fossils(e.took) } : {}) }]]
  })
  return Object.fromEntries(kept)
}

// Whether an errand's task is done, and whether it has given what it gives
export const isFinished = (key, e) => (e?.done ?? 0) >= ERRANDS[key].goal
export const isGiven = (e) => typeof e?.given === 'number'
// One done, waiting for you to pick what it gives
export const isPicking = (key, e) => Boolean(ERRANDS[key].picks) && isFinished(key, e) && !isGiven(e)

// The errands met and still running, or done and waiting on a pick
export const runningErrands = (errands) => Object.keys(ERRANDS).filter((key) => errands[key] && !isGiven(errands[key]))

// An event moves each running errand on, as ERRANDS has it: turn, work with its ms, caught
// with its mon, care, and cleanWin, a foe worn out with no hit taken
export function errandsAfter(errands, event, detail) {
  const next = { ...errands }
  for (const key of runningErrands(errands)) {
    const errand = ERRANDS[key]
    const e = errands[key]
    if (errand.on !== event || isFinished(key, e) || (errand.counts && !errand.counts(detail))) continue
    const by = event === 'work' ? Number(detail) || 0 : 1
    next[key] = { ...e, done: Math.min(errand.goal, e.done + by) }
  }
  return next
}

// The errand to meet at place, by its name, with what you have now: one not met yet, or the
// Lab, again, while fossils wait in the bag. isOpen says whether a feature is open, bag is
// the bag's items.
export function errandToMeet(errands, place, isOpen, bag) {
  return (
    Object.keys(ERRANDS).find((key) => {
      const errand = ERRANDS[key]
      if (errand.at !== place || !isOpen(errand.opens) || (errand.after && !errand.after(errands))) return false
      if (errand.again) return !errands[key] && fossilsIn(bag).length > 0
      return !errands[key]
    }) ?? null
  )
}

// The fossils in the bag, in FOSSILS' order
export const fossilsIn = (bag) => Object.keys(FOSSILS).filter((fossil) => bag[fossil] > 0)

// A task's count, short: hours of work in hours, the rest as they are
export const countOf = (key, done) => (ERRANDS[key].on === 'work' ? Math.floor(done / HOUR_MS) + '/' + ERRANDS[key].goal / HOUR_MS + ' h' : done + '/' + ERRANDS[key].goal)

// A pick as said: a fossil by its name, a mon by its own
export const pickLabel = (pick) => (FOSSILS[pick] ? pick : displayName(pick))
// How to pick what a done errand gives
export const pickHint = (key) => 'Pick ' + ERRANDS[key].picks.map(pickLabel).join(' or ') + ' in the Pokémon tab, or with /pokemon pick.'

// The errands still running, a line each, for the Bag
export const errandLines = () =>
  S.cozy ? [] : runningErrands(S.errands).map((key) => '💬 ' + ERRANDS[key].who + ': ' + (isPicking(key, S.errands[key]) ? pickHint(key) : ERRANDS[key].task(S.errands[key].done)))

// A pick by what was typed, like "helix" or "hitmonchan", of the errand waiting on one
export const pickNamed = (key, typed) => ERRANDS[key].picks.find((p) => p.toLowerCase().startsWith(typed.trim().toLowerCase())) ?? null
