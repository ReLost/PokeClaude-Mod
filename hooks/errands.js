// Errands: people met at Kanto's places, each asking for a hand and giving something for it,
// as in the games: a Super Nerd digging fossils at Mt. Moon, the Pewter Museum's scientist,
// the Cinnabar Lab that revives fossils, a girl in Celadon with an Eevee, the Saffron Dojo's
// Karate Master, and the Magikarp salesman on Route 4. Each is met on its place's day once
// what it waits for holds, and its task then moves on by your work on any day: turns, hours,
// catches of a type, care, foes worn out with no hit taken. The store keeps them under 'errands' as { [key]:
// { met, done, given?, pick?, took? } }; the Lab, met again for each fossil, keeps the ones
// it brought back under revived. Cozy mode sets them aside, as it does the places.

import { dexKey } from './dex.js'
import { andList, displayName } from './names.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'
import { bySurface } from './surface.js'
import { itemName, t } from './i18n.js'

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export const FOSSILS = { 'Helix Fossil': 'omanyte', 'Dome Fossil': 'kabuto', 'Old Amber': 'aerodactyl' }
const HOUR_MS = 60 * 60 * 1000

// Super Nerd Miguel, digging at Mt. Moon for both of his errands
const MIGUEL = { npc: 'nerd', who: 'Super Nerd Miguel', short: 'Miguel', at: 'Mt. Moon', opens: 'bag', goal: 25, on: 'turn' }

// A mon by its name with a or an, as a Trader asks for it
const anOf = (mon) => (/^[AEIOU]/.test(displayName(mon)) ? 'an ' : 'a ') + displayName(mon)

// A trade of Red and Blue's: a Trader at a place asks for a mon of yours, wants, and gives
// theirs, gives, at its level, once you say so; their words' marks filled from vars, and what
// they say instead while you have one of the kind they give
const trade = (at, wants, gives) => {
  const vars = { a: anOf(wants), mon: displayName(wants), gives: displayName(gives), aGives: anOf(gives) }
  return {
    npc: 'trader', who: 'Trader', short: 'Trader', at, opens: 'collection', goal: 0, on: null, trade: { wants, gives }, vars,
    task: () => t('Trade {a} for their {gives}', vars),
    meet: "I'm looking for {a}. Trade me one, and my {gives} goes with you!",
    thanks: 'Thanks, pal! Take good care of my {gives}.',
    owned: "Oh, you have {aGives} of your own! I was hoping to trade mine for {a}, but it looks like you're set. Take good care of it!",
  }
}

// Each errand: who asks, by a short name too, where they are met, the feature it waits on,
// what else it waits for, said as when it comes, its task's goal and the event that moves it
// on, its task in words with its count, the words said, in English as t takes them, and what it gives: an item, a mon at
// level as the games give it, one of picks, chosen, or a mon of theirs traded for yours
export const ERRANDS = {
  dig: {
    ...MIGUEL,
    task: (count) => t('Dig for fossils: {count} turns of work', { count }),
    meet: "Hey, these fossils are mine! ...Fine, they're stuck fast. Dig with me for 25 turns of your work and we'll share.",
    thanks: 'We did it, two fossils! Pick one, and I keep the other for now.',
    picks: ['Helix Fossil', 'Dome Fossil'],
  },
  dig2: {
    ...MIGUEL,
    after: (e) => isGiven(e.dig) && !sameDay(e.dig.given, S.nowMs),
    task: (count) => t('Dig out the other fossil: {count} turns of work', { count }),
    meet: "You again! I can't get the other fossil out on my own. Another 25 turns of digging?",
    thanks: "There, it's out. Take it, it's yours. The Cinnabar Lab can bring it back to life!",
    gives: (e) => ERRANDS.dig.picks.find((p) => p !== e.dig?.pick),
  },
  amber: {
    npc: 'museum', who: 'Museum Scientist', short: 'Museum', at: 'Route 3', opens: 'bag', goal: 3, on: 'caught', after: () => Boolean(S.gyms.brock), waits: "after Brock's badge",
    counts: (mon) => Boolean(MON_TYPES[dexKey(mon)]?.includes('Rock')),
    task: (count) => t('Catch Rock-type mons for the Pewter Museum: {count}', { count }),
    meet: "You beat Brock, so you know your rocks! Catch 3 Rock-type mons, and the museum will trust you with one of its finds.",
    thanks: 'Splendid! Take this Old Amber. There is a mon inside, they say. The Cinnabar Lab would know.',
    gives: () => 'Old Amber',
  },
  lab: {
    npc: 'lab', who: 'Cinnabar Lab Scientist', short: 'Cinnabar Lab', at: 'Cinnabar Mansion', opens: 'bag', goal: 3 * HOUR_MS, on: 'work', again: true, level: 30,
    task: (count) => t('The Cinnabar Lab revives your fossil: {count} of work', { count }),
    meet: "A fossil! I can bring it back to life. Leave it with me, and in 3 hours of your work it's done.",
    thanks: "It's alive! Here, your mon from long ago.",
  },
  eevee: {
    npc: 'girl', who: 'Girl in Celadon Mansion', short: 'Celadon girl', at: 'Celadon City', opens: 'collection', goal: 10, on: 'care', level: 25,
    task: (count) => t('Show you care for your mons: {count} pets and feeds', { count }),
    meet: 'My Eevee needs a trainer who cares. Pet and feed your mons 10 times, and I will know it should go with you.',
    thanks: "You're so kind! Eevee, go with them. A stone will show what it becomes.",
    gives: () => 'eevee',
  },
  dojo: {
    npc: 'karate', who: 'Karate Master', short: 'Karate Master', at: 'Route 5', opens: 'collection', goal: 10, on: 'cleanWin', after: () => Boolean(S.gyms.sabrina), waits: "after Sabrina's badge", level: 30,
    task: (count) => t('Prove your strength to the Saffron Dojo: {count} wild mons worn out before they land a hit', { count }) + (S.foesFight ? '' : t(', which counts only while wild mons hit back (/pokemon foes)')),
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
  // The starters as Yellow gives them
  giftBulbasaur: {
    npc: 'girl', who: 'Girl from Cerulean', short: 'Cerulean girl', at: 'Route 4', opens: 'collection', goal: 15, on: 'care', level: 10,
    task: (count) => t('Show Bulbasaur how you care for your mons: {count} pets and feeds', { count }),
    meet: "My Bulbasaur won't listen to anyone. If it sees how kind you are to your mons, maybe it will go with you. Pet and feed them 15 times!",
    thanks: 'Bulbasaur trusts you now. Please take good care of it!',
    gives: () => 'bulbasaur',
  },
  giftCharmander: {
    npc: 'ace', who: 'Trainer on Nugget Bridge', short: 'Trainer', at: 'Route 24', opens: 'collection', goal: 0, on: null, level: 10,
    task: () => '',
    meet: "This Charmander is too weak for me. I left it here to wait for a trainer who wants it.",
    thanks: "Take it. It'll be happier with you than it ever was with me.",
    gives: () => 'charmander',
  },
  giftSquirtle: {
    npc: 'officer', who: 'Officer Jenny', short: 'Jenny', at: 'Vermilion Harbor', opens: 'collection', goal: 0, on: null, level: 10,
    after: () => Boolean(S.gyms.surge), waits: "after Lt. Surge's badge",
    task: () => '',
    meet: 'The Squirtle Squad caused trouble all over town, but their leader has turned over a new leaf.',
    thanks: "You beat Lt. Surge! Squirtle wants to go with a trainer like you. Take care of it!",
    gives: () => 'squirtle',
  },
  // Bill, past Nugget Bridge, his ticket for the S.S. Anne the way to Lt. Surge's HM Cut
  bill: {
    npc: 'bill', who: 'Bill', short: 'Bill', at: 'Route 24', opens: 'gyms', goal: 0, on: null,
    after: () => Number.isFinite(S.story?.beats?.rival2?.won) && !Number.isFinite(S.story?.beats?.rival3?.won), waits: 'after your rival on Nugget Bridge',
    task: () => '',
    meet: "Hiya! I'm a Pokémon! ...No, wait, I'm Bill! An experiment went wrong and mixed me up with a Clefairy. Could you run my Cell Separation System? ...There, I'm me again!",
    thanks: "Thanks a bunch! Take this S.S. Ticket: the S.S. Anne is in Vermilion Harbor, and its captain is a friend of mine.",
    key: 'ticket',
  },
  // A scientist in the old Cinnabar Mansion, with the Secret Key to Blaine's gym
  secretKey: {
    npc: 'lab', who: 'Scientist in Cinnabar Mansion', short: 'Scientist', at: 'Cinnabar Mansion', opens: 'gyms', goal: 0, on: null,
    after: () => Boolean(S.gyms.sabrina) && !S.gyms.blaine, waits: "after Sabrina's badge",
    task: () => '',
    meet: "This burnt-out mansion was a lab once. Look what I found in the rubble: the Secret Key to Blaine's gym!",
    thanks: 'Take it to Blaine. He locks himself in to think up quizzes, they say.',
    key: 'secretKey',
  },
  // Mr. Psychic on Route 5, at Saffron's gate, once Silph Co. is freed, with his TM29 Psychic
  psychic: {
    npc: 'psychic', who: 'Mr. Psychic', short: 'Mr. Psychic', at: 'Route 5', opens: 'bag', goal: 0, on: null,
    after: () => Number.isFinite(S.story?.beats?.silph?.won), waits: 'once Silph Co. is freed',
    task: () => '',
    meet: "...I knew you would come. I saw it in a dream: the one who freed Saffron from Team Rocket.",
    thanks: 'Take this TM29 Psychic. My mind told me you would need it.',
    gives: () => 'TM29 Psychic',
  },
  tradeMime: trade('Route 2', 'abra', 'mrmime'),
  tradeJynx: trade('Route 24', 'poliwhirl', 'jynx'),
  tradeFarfetchd: trade('Vermilion Harbor', 'spearow', 'farfetchd'),
  tradeNidorina: trade('Route 11', 'nidorino', 'nidorina'),
  tradeLickitung: trade('Cycling Road', 'slowbro', 'lickitung'),
  tradeElectrode: trade('Cinnabar Mansion', 'raichu', 'electrode'),
  tradeSeel: trade('Cinnabar Mansion', 'ponyta', 'seel'),
  tradeTangela: trade('Cinnabar Mansion', 'venonat', 'tangela'),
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
// A task with no choice in what it gives, its reward waiting for your Take once done: a count
// of catches, care, or work, the Lab's too; a gift given as it is met has none
export const isClaim = (key) => !ERRANDS[key].picks && !ERRANDS[key].trade && ERRANDS[key].goal > 0
// One done, waiting for you to pick what it gives or take it, or a trade waiting for you to
// make it
export const isPicking = (key, e) => Boolean(ERRANDS[key].picks || ERRANDS[key].trade || isClaim(key)) && isFinished(key, e) && !isGiven(e)
// What a done task gives, mons by their keys and items by their names: the Lab the mons of the
// fossils it took, the rest their one gift
export const rewardsOf = (key, errands) => (ERRANDS[key].again ? (errands[key]?.took ?? []).map((fossil) => FOSSILS[fossil]) : [ERRANDS[key].gives(errands)])
// A done task's rewards in words, like "the Old Amber" or "Omanyte and Kabuto"
export const rewardWords = (key, errands) => andList(rewardsOf(key, errands).map((r) => (FOSSILS[r] ? t('the {fossil}', { fossil: itemName(r) }) : displayName(r))))

// The errands met and still running, or done and waiting on a pick
// Whether a running errand still wants a catch of this mon
export const errandWantsCatch = (errands, mon) =>
  Object.keys(ERRANDS).some((key) => errands?.[key] && !isGiven(errands[key]) && ERRANDS[key].on === 'caught' && !isFinished(key, errands[key]) && (!ERRANDS[key].counts || ERRANDS[key].counts(mon)))
export const runningErrands = (errands) => Object.keys(ERRANDS).filter((key) => errands[key] && !isGiven(errands[key]))

// Whether you have a mon of the kind a trade gives, one that ran away included, as it would
// only come back, so the trade waits; a guest shown in Free or Cozy mode isn't yours. Read off
// the records as status.js reads them, which errands.js can't import without a cycle back to it.
export function tradeHas(key) {
  const held = S.stats[ERRANDS[key].trade.gives]
  return Boolean(held) && !held.dead && !held.guest
}

// A trade you can make now: the mon it wants in your box, and none of the kind it gives
export function tradeReady(key) {
  const sent = S.stats[ERRANDS[key].trade.wants]
  return Boolean(sent) && !sent.dead && !sent.ranAway && !sent.guest && !tradeHas(key)
}

// The running errands to tell of, a trade only once you can make it, so the ones waiting on a
// mon you lack stay quiet
export const errandsToTell = (errands) => runningErrands(errands).filter((key) => !ERRANDS[key].trade || tradeReady(key))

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

// The running errand a courier runs a step of: of those with a task still to do, no trade, the one
// furthest from done, or null
export const errandToHelp = (errands) =>
  runningErrands(errands)
    .filter((key) => !ERRANDS[key].trade && ERRANDS[key].goal > 0 && !isFinished(key, errands[key]))
    .toSorted((a, b) => errands[a].done / ERRANDS[a].goal - errands[b].done / ERRANDS[b].goal)[0] ?? null
// A courier's step of an errand: a tenth of its goal, at least one
const courierStep = (key) => Math.max(1, Math.ceil(ERRANDS[key].goal / 10))
// The errands with a courier's step run: that errand's task moved on by a step
export function errandsHelped(errands) {
  const key = errandToHelp(errands)
  if (!key) return errands
  return { ...errands, [key]: { ...errands[key], done: Math.min(ERRANDS[key].goal, errands[key].done + courierStep(key)) } }
}
// How many steps couriers may still run of the errands, till none is left to help
export const errandStepsLeft = (errands) =>
  runningErrands(errands)
    .filter((key) => !ERRANDS[key].trade && ERRANDS[key].goal > 0 && !isFinished(key, errands[key]))
    .reduce((sum, key) => sum + Math.ceil((ERRANDS[key].goal - errands[key].done) / courierStep(key)), 0)

// The errand to meet at place, by its name, with what you have now: one not met yet, or the
// Lab, again, while fossils wait in the bag. isOpen says whether a feature is open, bag is
// the bag's items.
export function errandToMeet(errands, place, isOpen, bag) {
  return Object.keys(ERRANDS).find((key) => ERRANDS[key].at === place && canMeet(errands, key, isOpen, bag) && (!ERRANDS[key].after || ERRANDS[key].after(errands))) ?? null
}

// Whether an errand can be met, what it waits for aside: not met yet, its feature open, and the
// Lab only with fossils in the bag
export const canMeet = (errands, key, isOpen, bag) => !errands[key] && isOpen(ERRANDS[key].opens) && (!ERRANDS[key].again || fossilsIn(bag).length > 0)

// The fossils in the bag, in FOSSILS' order
export const fossilsIn = (bag) => Object.keys(FOSSILS).filter((fossil) => bag[fossil] > 0)

// A task's count, short: hours of work in hours, the rest as they are
export const countOf = (key, done) => (ERRANDS[key].on === 'work' ? Math.floor(done / HOUR_MS) + '/' + ERRANDS[key].goal / HOUR_MS + ' h' : done + '/' + ERRANDS[key].goal)
// An errand's task in words, with its count so far
export const taskLine = (key, done) => ERRANDS[key].task(countOf(key, done))

// A pick as said: a fossil by its name, a mon by its own
export const pickLabel = (pick) => (FOSSILS[pick] ? pick : displayName(pick))
// A pick in short, a fossil by its first word
export const pickShort = (pick) => pickLabel(pick).split(' ')[0]
// An errand's picks in words, like "Helix Fossil or Dome Fossil"
export const picksWords = (key) => ERRANDS[key].picks.map((pick) => itemName(pickLabel(pick))).join(t(' or '))
// How to pick what a done errand gives, or to make a trade
export const pickHint = (key) =>
  ERRANDS[key].trade
    ? t(bySurface('Trade {a} for their {gives} on their day in the Pokémon tab, or with /pokemon pick {wants}.', 'Trade {a} for their {gives} on their day with /pokemon pick {wants}.'), { ...ERRANDS[key].vars, wants: ERRANDS[key].trade.wants })
    : isClaim(key)
      ? t(bySurface('Take {rewards} in the Pokémon tab, or with /pokemon pick.', 'Take {rewards} with /pokemon pick.'), { rewards: rewardWords(key, S.errands) })
      : t(bySurface('Pick {picks} in the Pokémon tab, or with /pokemon pick.', 'Pick {picks} with /pokemon pick.'), { picks: picksWords(key) })
// What a waiting errand asks of you, in a word
export const pickWord = (key) => (ERRANDS[key].trade ? t('trade') : isClaim(key) ? t('take') : t('pick'))
// How a mon only given comes, a trade's or a pick's, or null
export function givenHow(mon) {
  const errand = Object.values(ERRANDS).find((e) => e.picks?.includes(mon) || e.trade?.gives === mon)
  if (!errand) return null
  return errand.trade ? t('Traded for {a} at {at}', { ...errand.vars, at: errand.at }) : t('Given by the {who} at {at}', { who: t(errand.who), at: errand.at })
}

// The errands still running, a line each, for the Bag
export const errandLine = (key) => '💬 ' + t(ERRANDS[key].who) + ': ' + (isPicking(key, S.errands[key]) ? pickHint(key) : taskLine(key, S.errands[key].done))
export const errandLines = () => (S.cozy ? [] : errandsToTell(S.errands).map(errandLine))

// A pick by what was typed, like "helix" or "hitmonchan", of the errand waiting on one
export const pickNamed = (key, typed) => ERRANDS[key].picks.find((p) => p.toLowerCase().startsWith(typed.trim().toLowerCase())) ?? null
