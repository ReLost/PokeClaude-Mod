// The errands in play: met on their place's day, moved on by what happens in any session,
// and done, giving what they give, or waiting for you to pick it. play/errandpane.js draws
// the person.

import { displayName } from '../names.js'
import { ERRANDS, errandsAfter, errandsOf, errandToMeet, FOSSILS, fossilsIn, isFinished, isPicking, pickHint, pickLabel, pickNamed, runningErrands } from '../errands.js'
import { bagOf } from '../items.js'
import { realPlaceIndex, ROUTES } from '../routes.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { bagNow, giveItem, takeItem, withArticle } from './bag.js'
import { keepCaught } from './battling.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'

// How long the person stays under the scene after a word, while nothing waits on you
const SAID_MS = 10 * 60 * 1000

const placeOf = (errand) => ROUTES.find((p) => p.name === errand.at)
export const whoAt = (errand) => errand.who + ' at ' + placeOf(errand).icon + ' ' + errand.at
const said = (key, words) => {
  S.npcSaid = { key, words, until: S.nowMs + SAID_MS }
}

// What happened moves the errands on: turn, with the turn's ms of work, after which today's
// place's errand may be met; caught, with the mon; care; or cleanWin. A pick too. One at a
// time, as the store is read and written for each.
let errandWrites = Promise.resolve()
export function errandEvent($, event, detail = null) {
  errandWrites = errandWrites.then(() => moveErrands($, event, detail)).catch((err) => logOnce($, err))
  return errandWrites
}

// The errands as saved, written again with only reads between, so another session's write in
// the meantime is lost as rarely as can be
async function moveErrands($, event, detail) {
  if (S.cozy) return
  const meeting = event === 'turn' ? await meetErrand($) : null
  const saved = errandsOf(await $.store.get('errands'))
  let errands = event === 'turn' ? errandsAfter(errandsAfter(saved, 'turn'), 'work', detail) : errandsAfter(saved, event, detail)
  // Met by another session meanwhile, the fossils the Lab took here go back
  const meets = meeting && !errands[meeting.key]
  if (meeting && !meets) for (const fossil of meeting.record.took ?? []) await giveItem($, fossil, 'back from the Cinnabar Lab')
  if (meets) errands = { ...errands, [meeting.key]: meeting.record }
  if (JSON.stringify(errands) === JSON.stringify(saved)) return
  // Done ones that give without a pick are marked given before they give, so no other session
  // gives them twice; one of the Bag's waits for the Bag to open
  const giving = runningErrands(errands).filter((key) => isFinished(key, errands[key]) && !ERRANDS[key].picks && (ERRANDS[key].opens !== 'bag' || isOpen('bag')))
  for (const key of giving) errands = withGiven(errands, key)
  await $.store.set('errands', errands)
  S.errands = errands
  panesChanged()
  $.ui.invalidate('ui.render')
  if (meets) meetSaid($, meeting.key)
  for (const key of runningErrands(errands).filter((k) => isPicking(k, errands[k]) && !isPicking(k, saved[k]))) {
    said(key, ERRANDS[key].thanks)
    $.ui.toast('💬 ' + whoAt(ERRANDS[key]) + ': “' + ERRANDS[key].thanks + '” ' + pickHint(key))
  }
  for (const key of giving) await giveFor($, key, saved[key] ?? errands[key], errands)
}

// The errand of today's place to meet, if any, as { key, record }: the Lab takes the fossils
// in the bag as last saved, and is met only with some it took
async function meetErrand($) {
  const place = ROUTES[realPlaceIndex()]
  if (!place) return null
  const bag = bagOf(await $.store.get('bag'))
  const key = errandToMeet(errandsOf(await $.store.get('errands')), place.name, isOpen, bag)
  if (!key) return null
  if (!ERRANDS[key].again) return { key, record: { met: S.nowMs, done: 0 } }
  const took = []
  for (const fossil of fossilsIn(bag)) if (await takeItem($, fossil)) took.push(fossil)
  return took.length > 0 ? { key, record: { met: S.nowMs, done: 0, took } } : null
}

// What the person met says, with their task
function meetSaid($, key) {
  const errand = ERRANDS[key]
  said(key, errand.meet)
  const task = errand.goal > 0 ? ' ' + errand.task(0) + '.' : ''
  $.ui.toast('💬 ' + whoAt(errand) + ': “' + errand.meet + '”' + task)
  note($, 'errand', 'Met ' + whoAt(errand) + (task ? ':' + task : ''))
}

// An errand marked given, the Lab's put aside, its fossils counted revived, so it can be met again
function withGiven(errands, key) {
  if (!ERRANDS[key].again) return { ...errands, [key]: { ...errands[key], given: S.nowMs } }
  const { [key]: done, ...rest } = errands
  return { ...rest, revived: [...(errands.revived ?? []), ...(done.took ?? [])] }
}

// What a done errand gives: an item, a mon, or the Lab's fossils brought back
async function giveFor($, key, record, errands) {
  const errand = ERRANDS[key]
  said(key, errand.thanks)
  if (errand.again) {
    for (const fossil of record.took ?? []) await giveMon($, errand, FOSSILS[fossil], 'Revived from the ' + fossil + ' at the Cinnabar Lab')
    return
  }
  const gift = errand.gives(errands)
  if (FOSSILS[gift]) {
    $.ui.toast('💬 ' + whoAt(errand) + ': “' + errand.thanks + '”')
    await giveItem($, gift, 'from ' + errand.who)
  } else await giveMon($, errand, gift, 'A gift from the ' + errand.who + ' at ' + errand.at)
}

// A mon given joins at the errand's level; one of a kind already in the box comes as a Rare
// Candy instead, while the Bag is open, and one that ran away comes back
async function giveMon($, errand, mon, story) {
  const kept = await keepCaught($, { mon, key: mon, variant: 'default', story, joinLevel: errand.level })
  const name = displayName(mon)
  const candy = kept === 'known' && isOpen('bag')
  const joined = {
    back: name + ' came back to you!',
    known: candy ? 'You have ' + withArticle(name) + ' already? Then take this Rare Candy instead!' : name + ' is already in your box, so it is marked in your Pokédex.',
    joined: name + ' (Lv. ' + errand.level + ') joined your box!',
  }[kept]
  $.ui.toast('💬 ' + whoAt(errand) + ': “' + errand.thanks + '” ' + joined)
  note($, 'gift', story + ': ' + name, mon)
  if (candy) await giveItem($, 'Rare Candy', 'from the ' + errand.who)
}

// /pokemon pick <what>: the pick of an errand waiting on one, given, in turn with the events
export function pickCommand($, typed) {
  const reply = errandWrites.then(() => pickNow($, typed.trim()))
  errandWrites = reply.catch((err) => logOnce($, err))
  return reply
}

async function pickNow($, typed) {
  if (S.cozy) return { text: 'Errands wait while Cozy mode is on.' }
  const errands = errandsOf(await $.store.get('errands'))
  const key = runningErrands(errands).find((k) => isPicking(k, errands[k]))
  if (!key) return { text: 'Nobody is waiting on a pick of yours.' }
  const errand = ERRANDS[key]
  const pick = typed ? pickNamed(key, typed) : null
  if (!pick) return { text: 'Pick ' + errand.picks.map(pickLabel).join(' or ') + ', like /pokemon pick ' + pickLabel(errand.picks[0]).split(' ')[0].toLowerCase() + '.' }
  if (FOSSILS[pick] && !isOpen('bag')) return { text: 'The ' + pick + ' waits for your Bag to open.' }
  const next = { ...errands, [key]: { ...errands[key], pick, given: S.nowMs } }
  await $.store.set('errands', next)
  S.errands = next
  panesChanged()
  $.ui.invalidate('ui.render')
  said(key, 'Good choice!')
  if (FOSSILS[pick]) {
    await giveItem($, pick, 'from ' + errand.who)
    return { text: 'You took the ' + pick + '. The Cinnabar Lab can bring it back to life.' }
  }
  await giveMon($, errand, pick, 'A gift from the ' + errand.who + ' at ' + errand.at)
  return { text: 'You picked ' + displayName(pick) + '.' }
}

// /pokemon errand <key>, with debug on: meets that errand now, wherever you are, a turn or a
// minute short of its goal, so the next one of its kind finishes it; the Lab takes the
// fossils in the bag as it does on its day
export async function errandCommand($, typed) {
  if ((await $.store.get('debug')) !== true) return null
  if (S.cozy) return { text: 'Errands wait while Cozy mode is on.' }
  if (typed.startsWith('off')) return errandOff($, typed.slice('off'.length).trim())
  const key = Object.keys(ERRANDS).find((k) => k === typed)
  if (!key) return { text: 'Errands: ' + Object.keys(ERRANDS).join(', ') + '.' }
  const errand = ERRANDS[key]
  if (errand.again && errandsOf(await $.store.get('errands'))[key]) return { text: 'The Lab is at work already. /pokemon errand off lab sets it aside, its fossils back in the bag.' }
  const bag = await bagNow($)
  const took = errand.again ? fossilsIn(bag) : null
  if (took?.length === 0) return { text: 'The Lab needs a fossil in the bag.' }
  if (took) for (const fossil of took) await takeItem($, fossil)
  const step = errand.on === 'work' ? 60 * 1000 : 1
  const errands = { ...errandsOf(await $.store.get('errands')), [key]: { met: S.nowMs, done: Math.max(0, errand.goal - step), ...(took ? { took } : {}) } }
  await $.store.set('errands', errands)
  S.errands = errands
  said(key, errand.meet)
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: 'Met ' + whoAt(errand) + '. ' + (errand.goal > 0 ? errand.task(errands[key].done) + '.' : '') }
}

// /pokemon errand off <key>, with debug on: that errand as if never met, the Lab's fossils
// back in the bag; what it gave already stays
async function errandOff($, key) {
  const errands = errandsOf(await $.store.get('errands'))
  if (!ERRANDS[key] || !errands[key]) return { text: 'Errands met: ' + (runningErrands(errands).join(', ') || 'none') + '. /pokemon errand off <name> sets one aside.' }
  const { [key]: record, ...rest } = errands
  for (const fossil of record.took ?? []) await giveItem($, fossil, 'back from the Cinnabar Lab')
  await $.store.set('errands', rest)
  S.errands = rest
  if (S.npcSaid?.key === key) S.npcSaid = null
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: ERRANDS[key].who + ' is gone, as if never met.' }
}
